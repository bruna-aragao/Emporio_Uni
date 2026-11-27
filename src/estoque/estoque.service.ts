import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { MotivoAjuste, StatusVenda, TipoMovimentacao } from '@prisma/client';
import { diaLocal, diasEntre, inicioDoDia, somarDias } from '../common/fuso';
import { ConfiguracoesService } from '../configuracoes/configuracoes.service';
import { PrismaService } from '../prisma/prisma.service';
import { StatusEstoque } from '../produtos/dto/listar-produtos.dto';
import { ProdutosService } from '../produtos/produtos.service';
import { ListarMovimentacoesDto } from './dto/listar-movimentacoes.dto';
import { RegistrarAjusteDto } from './dto/registrar-ajuste.dto';
import { RegistrarEntradaDto } from './dto/registrar-entrada.dto';
import { calcularSugestao, JANELA_DIAS } from './sugestao-minimo';

@Injectable()
export class EstoqueService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly produtos: ProdutosService,
    private readonly configuracoes: ConfiguracoesService,
  ) {}

  /**
   * Novo carregamento. Grava a movimentação (com o custo desta compra) e atualiza o produto:
   * quantidade, custo e preço de venda (últimos informados) e validade (a mais próxima ainda válida).
   */
  async registrarEntrada(produtoId: number, dto: RegistrarEntradaDto, usuarioId: number) {
    const validade = dto.validade ? new Date(dto.validade.slice(0, 10)) : null;

    await this.prisma.$transaction(async (tx) => {
      const produto = await tx.produto.findUnique({ where: { id: produtoId } });
      if (!produto) throw new NotFoundException('Produto não encontrado.');
      if (!produto.ativo) throw new BadRequestException('Produto inativo.');

      // Mesma regra do front: mantém a validade atual se ainda vale e vence antes da nova.
      let novaValidade = produto.validade;
      if (validade) {
        const hoje = new Date();
        hoje.setUTCHours(0, 0, 0, 0);
        const atualAindaVale = produto.validade !== null && produto.validade.getTime() >= hoje.getTime();
        novaValidade =
          atualAindaVale && produto.validade !== null && produto.validade.getTime() < validade.getTime()
            ? produto.validade
            : validade;
      }

      await tx.produto.update({
        where: { id: produtoId },
        data: {
          quantidade: { increment: dto.quantidade },
          precoCusto: dto.custoUnitario,
          precoVenda: dto.precoVenda,
          validade: novaValidade,
        },
      });

      await tx.movimentacaoEstoque.create({
        data: {
          produtoId,
          tipo: TipoMovimentacao.ENTRADA,
          quantidade: dto.quantidade,
          custoUnitario: dto.custoUnitario,
          validade,
          usuarioId,
        },
      });
    });

    return this.produtos.obter(produtoId);
  }

  /**
   * Perda, quebra ou contagem. O estoque nunca fica negativo: a linha do produto é travada
   * durante a transação, então operações simultâneas não furam o saldo.
   */
  async registrarAjuste(produtoId: number, dto: RegistrarAjusteDto, usuarioId: number) {
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Produto" WHERE "id" = ${produtoId} FOR UPDATE`;

      const produto = await tx.produto.findUnique({ where: { id: produtoId } });
      if (!produto) throw new NotFoundException('Produto não encontrado.');
      if (!produto.ativo) throw new BadRequestException('Produto inativo.');

      let delta: number;
      if (dto.motivo === MotivoAjuste.CONTAGEM) {
        delta = dto.quantidade - produto.quantidade; // quantidade = o que foi contado
        if (delta === 0) throw new BadRequestException('Nenhuma diferença para ajustar.');
      } else {
        if (dto.quantidade <= 0) throw new BadRequestException('Informe a quantidade.');
        if (dto.quantidade > produto.quantidade) {
          throw new ConflictException('A quantidade informada é maior que o estoque atual.');
        }
        delta = -dto.quantidade;
      }

      await tx.produto.update({ where: { id: produtoId }, data: { quantidade: produto.quantidade + delta } });

      await tx.movimentacaoEstoque.create({
        data: {
          produtoId,
          tipo: TipoMovimentacao.AJUSTE,
          quantidade: delta, // com sinal
          motivo: dto.motivo,
          observacao: dto.observacao?.trim() || null,
          usuarioId,
        },
      });
    });

    return this.produtos.obter(produtoId);
  }

  async movimentacoes(filtro: ListarMovimentacoesDto) {
    const lista = await this.prisma.movimentacaoEstoque.findMany({
      where: filtro.produtoId ? { produtoId: filtro.produtoId } : undefined,
      include: {
        produto: { select: { id: true, codigo: true, nome: true } },
        usuario: { select: { id: true, nome: true } },
      },
      orderBy: [{ criadoEm: 'desc' }, { id: 'desc' }],
      take: filtro.limite ?? 100,
    });

    return lista.map((m) => ({
      id: m.id,
      tipo: m.tipo,
      quantidade: m.quantidade,
      custoUnitario: m.custoUnitario === null ? null : m.custoUnitario.toNumber(),
      validade: m.validade ? m.validade.toISOString().slice(0, 10) : null,
      motivo: m.motivo,
      observacao: m.observacao,
      produto: m.produto,
      usuario: m.usuario,
      vendaId: m.vendaId,
      criadoEm: m.criadoEm,
    }));
  }

  /**
   * Estoque mínimo sugerido para cada produto ativo, a partir das vendas FINALIZADAS dos últimos 30 dias
   * (canceladas não contam). Produto cadastrado há menos de 30 dias é analisado desde o cadastro.
   * É só uma sugestão: o gerente decide se aplica no cadastro do produto.
   */
  async sugestoesMinimo() {
    const { prazoReposicaoDias } = await this.configuracoes.obter();
    const hoje = diaLocal(new Date());
    const inicio = somarDias(hoje, -(JANELA_DIAS - 1));

    const [produtos, itens] = await Promise.all([
      this.prisma.produto.findMany({ where: { ativo: true }, select: { id: true, criadoEm: true } }),
      this.prisma.itemVenda.findMany({
        where: { venda: { status: StatusVenda.FINALIZADA, criadaEm: { gte: inicioDoDia(inicio) } } },
        select: { produtoId: true, quantidade: true, venda: { select: { criadaEm: true } } },
      }),
    ]);

    // unidades vendidas por produto e por dia (no fuso da loja)
    const vendidos = new Map<number, Map<string, number>>();
    for (const i of itens) {
      const dia = diaLocal(i.venda.criadaEm);
      const porDia = vendidos.get(i.produtoId) ?? new Map<string, number>();
      porDia.set(dia, (porDia.get(dia) ?? 0) + i.quantidade);
      vendidos.set(i.produtoId, porDia);
    }

    return produtos.map((p) => {
      const cadastro = diaLocal(p.criadoEm);
      const dias = diasEntre(cadastro > inicio ? cadastro : inicio, hoje);
      const porDia = vendidos.get(p.id);
      const serie = dias.map((d) => porDia?.get(d) ?? 0);
      return { produtoId: p.id, prazoReposicaoDias, ...calcularSugestao(serie, prazoReposicaoDias) };
    });
  }

  /** UC10: produtos no mínimo ou abaixo, do mais crítico para o menos. */
  async alertas() {
    const peso: Record<StatusEstoque, number> = { critico: 0, baixo: 1, ok: 2 };
    const lista = await this.produtos.listar({});
    return lista
      .filter((p) => p.status !== 'ok')
      .sort((a, b) => peso[a.status] - peso[b.status] || a.quantidade - b.quantidade);
  }
}
