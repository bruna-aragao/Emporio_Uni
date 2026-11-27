import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Perfil, Prisma, StatusVenda, TipoMovimentacao, Usuario } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { fimDoDia, inicioDoDia } from '../common/fuso';
import { UsuarioAutenticado } from '../common/types';
import { PrismaService } from '../prisma/prisma.service';
import { CancelarVendaDto } from './dto/cancelar-venda.dto';
import { CriarVendaDto } from './dto/criar-venda.dto';
import { ListarVendasDto } from './dto/listar-vendas.dto';

const INCLUIR = {
  vendedor: { select: { id: true, nome: true } },
  canceladaPor: { select: { id: true, nome: true } },
  itens: { include: { produto: { select: { codigo: true, nome: true } } }, orderBy: { id: 'asc' } },
} satisfies Prisma.VendaInclude;
type VendaCompleta = Prisma.VendaGetPayload<{ include: typeof INCLUIR }>;

// Dinheiro é calculado em centavos (inteiros) para não acumular erro de arredondamento.
const centavos = (d: Prisma.Decimal): number => Math.round(d.toNumber() * 100);
const reais = (c: number): number => c / 100;

@Injectable()
export class VendasService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Finaliza uma venda (UC07). Tudo na mesma transação: confere preço e estoque, grava a venda
   * com o custo e o preço da hora, baixa o estoque e registra as movimentações.
   */
  async criar(dto: CriarVendaDto, usuarioId: number) {
    // Junta itens repetidos do mesmo produto.
    const quantidades = new Map<number, number>();
    for (const item of dto.itens) {
      quantidades.set(item.produtoId, (quantidades.get(item.produtoId) ?? 0) + item.quantidade);
    }
    const ids = [...quantidades.keys()].sort((a, b) => a - b); // ordem fixa evita deadlock entre vendas simultâneas
    const descontoC = Math.round((dto.desconto ?? 0) * 100);

    return this.prisma.$transaction(
      async (tx) => {
        // Trava os produtos: duas vendas simultâneas não passam do saldo.
        await tx.$queryRaw`SELECT "id" FROM "Produto" WHERE "id" IN (${Prisma.join(ids)}) ORDER BY "id" FOR UPDATE`;
        const produtos = await tx.produto.findMany({ where: { id: { in: ids } }, orderBy: { id: 'asc' } });
        if (produtos.length !== ids.length) throw new BadRequestException('Há produto inexistente na venda.');

        const invalidos: string[] = [];
        const faltando: string[] = [];
        let subtotalC = 0;
        for (const p of produtos) {
          const q = quantidades.get(p.id) as number;
          if (!p.ativo) {
            invalidos.push(`${p.nome}: produto inativo.`);
          } else if (p.precoVenda === null || p.precoCusto === null || p.precoVenda.toNumber() <= 0) {
            invalidos.push(`${p.nome}: produto sem preço. Registre uma entrada no Estoque.`);
          } else if (q > p.quantidade) {
            faltando.push(`${p.nome}: estoque insuficiente (disponível: ${p.quantidade}).`);
          } else {
            subtotalC += centavos(p.precoVenda) * q;
          }
        }
        if (invalidos.length) throw new BadRequestException(invalidos);
        if (faltando.length) throw new ConflictException(faltando); // a venda inteira é recusada, nada é baixado
        if (descontoC > subtotalC) throw new BadRequestException('O desconto não pode ser maior que o subtotal.');

        const venda = await tx.venda.create({
          data: {
            vendedorId: usuarioId,
            subtotal: reais(subtotalC),
            desconto: reais(descontoC),
            total: reais(subtotalC - descontoC),
            formaPagamento: dto.formaPagamento,
            itens: {
              create: produtos.map((p) => ({
                produtoId: p.id,
                quantidade: quantidades.get(p.id) as number,
                precoVenda: p.precoVenda as Prisma.Decimal, // gravados da hora da venda (relatórios não mudam depois)
                precoCusto: p.precoCusto as Prisma.Decimal,
              })),
            },
          },
          include: INCLUIR,
        });

        for (const p of produtos) {
          const q = quantidades.get(p.id) as number;
          await tx.produto.update({ where: { id: p.id }, data: { quantidade: { decrement: q } } });
          await tx.movimentacaoEstoque.create({
            data: { produtoId: p.id, tipo: TipoMovimentacao.VENDA, quantidade: -q, usuarioId, vendaId: venda.id },
          });
        }

        return this.paraDto(venda);
      },
      { timeout: 10000 },
    );
  }

  /** Gerente vê todas as vendas; Vendedor vê só as próprias. */
  async listar(filtro: ListarVendasDto, ator: UsuarioAutenticado) {
    const where: Prisma.VendaWhereInput = {};
    if (ator.perfil !== Perfil.GERENTE) where.vendedorId = ator.id;
    if (filtro.status) where.status = filtro.status;

    const periodo: Prisma.DateTimeFilter = {};
    if (filtro.de) periodo.gte = this.data(inicioDoDia(filtro.de));
    if (filtro.ate) periodo.lte = this.data(fimDoDia(filtro.ate));
    if (filtro.de || filtro.ate) where.criadaEm = periodo;

    const vendas = await this.prisma.venda.findMany({
      where,
      include: INCLUIR,
      orderBy: [{ criadaEm: 'desc' }, { id: 'desc' }],
      take: 200,
    });
    return vendas.map((v) => this.paraDto(v));
  }

  /**
   * Cancela uma venda finalizada (UC08), devolve os itens ao estoque (ESTORNO) e registra quem autorizou e por quê.
   * Gerente confirma com a própria senha. Vendedor só cancela venda própria e precisa da senha de um gerente.
   */
  async cancelar(id: number, dto: CancelarVendaDto, ator: UsuarioAutenticado) {
    const autorizador = await this.autorizador(dto, ator);

    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Venda" WHERE "id" = ${id} FOR UPDATE`;
      const venda = await tx.venda.findUnique({ where: { id }, include: { itens: true } });
      if (!venda) throw new NotFoundException('Venda não encontrada.');
      if (venda.status === StatusVenda.CANCELADA) throw new ConflictException('Esta venda já foi cancelada.');
      if (ator.perfil !== Perfil.GERENTE && venda.vendedorId !== ator.id) {
        throw new ForbiddenException('Você só pode cancelar as suas próprias vendas.');
      }

      for (const item of venda.itens) {
        await tx.produto.update({ where: { id: item.produtoId }, data: { quantidade: { increment: item.quantidade } } });
        await tx.movimentacaoEstoque.create({
          data: {
            produtoId: item.produtoId,
            tipo: TipoMovimentacao.ESTORNO,
            quantidade: item.quantidade,
            observacao: `Cancelamento da venda #${venda.id}`,
            usuarioId: ator.id,
            vendaId: venda.id,
          },
        });
      }

      const cancelada = await tx.venda.update({
        where: { id },
        data: {
          status: StatusVenda.CANCELADA,
          canceladaEm: new Date(),
          canceladaPorId: autorizador.id,
          motivoCancelamento: dto.motivo.trim(),
        },
        include: INCLUIR,
      });
      return this.paraDto(cancelada);
    });
  }

  // ---------- auxiliares ----------

  /** Quem confirma o cancelamento: o próprio gerente, ou o gerente informado pelo vendedor. */
  private async autorizador(dto: CancelarVendaDto, ator: UsuarioAutenticado): Promise<Usuario> {
    let quem: Usuario | null;
    if (ator.perfil === Perfil.GERENTE) {
      quem = await this.prisma.usuario.findUnique({ where: { id: ator.id } });
    } else {
      if (!dto.gerenteEmail) {
        throw new BadRequestException('Informe o e-mail de um gerente para autorizar o cancelamento.');
      }
      quem = await this.prisma.usuario.findUnique({ where: { email: dto.gerenteEmail.trim().toLowerCase() } });
    }

    // 403 (e não 401) para o front não confundir com sessão expirada.
    const ok = !!quem && quem.ativo && quem.perfil === Perfil.GERENTE && (await bcrypt.compare(dto.senha, quem.senhaHash));
    if (!ok || !quem) throw new ForbiddenException('Senha inválida ou gerente não autorizado.');
    return quem;
  }

  private data(d: Date): Date {
    if (Number.isNaN(d.getTime())) throw new BadRequestException('Data inválida.');
    return d;
  }

  /** Nunca expõe o custo (só o preço de venda). */
  private paraDto(v: VendaCompleta) {
    return {
      id: v.id,
      criadaEm: v.criadaEm,
      status: v.status,
      formaPagamento: v.formaPagamento,
      subtotal: v.subtotal.toNumber(),
      desconto: v.desconto.toNumber(),
      total: v.total.toNumber(),
      vendedor: v.vendedor,
      canceladaEm: v.canceladaEm,
      canceladaPor: v.canceladaPor,
      motivoCancelamento: v.motivoCancelamento,
      itens: v.itens.map((i) => ({
        produtoId: i.produtoId,
        codigo: i.produto.codigo,
        nome: i.produto.nome,
        quantidade: i.quantidade,
        precoVenda: i.precoVenda.toNumber(),
        subtotal: reais(centavos(i.precoVenda) * i.quantidade),
      })),
    };
  }
}
