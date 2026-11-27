import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Categoria, Prisma, Produto } from '@prisma/client';
import { randomUUID } from 'crypto';
import { ConfiguracoesService } from '../configuracoes/configuracoes.service';
import { PrismaService } from '../prisma/prisma.service';
import { AtualizarProdutoDto } from './dto/atualizar-produto.dto';
import { CriarProdutoDto } from './dto/criar-produto.dto';
import { ListarProdutosDto, StatusEstoque } from './dto/listar-produtos.dto';

type ProdutoComCategoria = Produto & { categoria: Categoria };

const PREFIXO_GERADO = 'EMP-';
const numero = (d: Prisma.Decimal | null): number | null => (d === null ? null : d.toNumber());

@Injectable()
export class ProdutosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configuracoes: ConfiguracoesService,
  ) {}

  async listar(filtro: ListarProdutosDto) {
    // Inativo = "excluído" (UC05): some do Caixa, dos alertas e dos relatórios de estoque, mas o histórico fica.
    const situacao = filtro.situacao ?? 'ativos';
    const where: Prisma.ProdutoWhereInput = {};
    if (situacao !== 'todos') where.ativo = situacao === 'ativos';
    if (filtro.categoriaId) where.categoriaId = filtro.categoriaId;
    const q = filtro.q?.trim();
    if (q) {
      where.OR = [
        { nome: { contains: q, mode: 'insensitive' } },
        { codigo: { contains: q, mode: 'insensitive' } },
        { categoria: { nome: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const [produtos, cfg] = await Promise.all([
      this.prisma.produto.findMany({ where, include: { categoria: true }, orderBy: { nome: 'asc' } }),
      this.configuracoes.obter(),
    ]);

    const lista = produtos.map((p) => this.paraDto(p, cfg.estoqueMinimoPadrao));
    return filtro.status ? lista.filter((p) => p.status === filtro.status) : lista;
  }

  async obter(id: number) {
    const [produto, cfg] = await Promise.all([this.buscar(id), this.configuracoes.obter()]);
    return this.paraDto(produto, cfg.estoqueMinimoPadrao);
  }

  async criar(dto: CriarProdutoDto) {
    await this.garantirCategoria(dto.categoriaId);

    const codigo = dto.codigo?.trim();
    if (codigo) {
      this.validarCodigoManual(codigo);
      await this.garantirCodigoLivre(codigo);
    }

    try {
      const criado = await this.prisma.$transaction(async (tx) => {
        const produto = await tx.produto.create({
          data: {
            codigo: codigo || `tmp-${randomUUID()}`,
            nome: dto.nome.trim(),
            categoriaId: dto.categoriaId,
            estoqueMinimo: dto.estoqueMinimo ?? null,
          },
        });
        if (codigo) return produto;
        // Código gerado a partir do id (sequência do banco): único e fácil de digitar no caixa.
        return tx.produto.update({
          where: { id: produto.id },
          data: { codigo: `${PREFIXO_GERADO}${String(produto.id).padStart(6, '0')}` },
        });
      });
      return this.obter(criado.id);
    } catch (e) {
      throw this.traduzirErro(e);
    }
  }

  async atualizar(id: number, dto: AtualizarProdutoDto) {
    const atual = await this.buscar(id);
    const data: Prisma.ProdutoUncheckedUpdateInput = {};

    if (dto.nome !== undefined) data.nome = dto.nome.trim();
    if (dto.categoriaId !== undefined) {
      await this.garantirCategoria(dto.categoriaId);
      data.categoriaId = dto.categoriaId;
    }
    // Código em branco na edição = mantém o atual (igual ao front).
    const codigo = dto.codigo?.trim();
    if (codigo && codigo !== atual.codigo) {
      this.validarCodigoManual(codigo);
      await this.garantirCodigoLivre(codigo, id);
      data.codigo = codigo;
    }
    if (dto.estoqueMinimo !== undefined) data.estoqueMinimo = dto.estoqueMinimo; // null = volta ao padrão
    if (dto.ativo !== undefined) data.ativo = dto.ativo;

    try {
      await this.prisma.produto.update({ where: { id }, data });
    } catch (e) {
      throw this.traduzirErro(e);
    }
    return this.obter(id);
  }

  // ---------- regras (as mesmas do front v6) ----------

  /** crítico: até metade do mínimo · baixo: até o mínimo · ok: acima do mínimo */
  private status(quantidade: number, minimo: number): StatusEstoque {
    if (quantidade <= minimo / 2) return 'critico';
    if (quantidade <= minimo) return 'baixo';
    return 'ok';
  }

  /** margem = (venda − custo) ÷ venda, em %. Sempre calculada, nunca salva. */
  private margem(custo: number | null, venda: number | null): number | null {
    if (custo === null || venda === null || venda <= 0) return null;
    return Math.round(((venda - custo) / venda) * 10000) / 100;
  }

  private paraDto(p: ProdutoComCategoria, minimoPadrao: number) {
    const estoqueMinimoEfetivo = p.estoqueMinimo ?? minimoPadrao;
    const precoCusto = numero(p.precoCusto);
    const precoVenda = numero(p.precoVenda);
    return {
      id: p.id,
      codigo: p.codigo,
      nome: p.nome,
      categoria: { id: p.categoria.id, nome: p.categoria.nome },
      precoCusto,
      precoVenda,
      margem: this.margem(precoCusto, precoVenda),
      quantidade: p.quantidade,
      estoqueMinimo: p.estoqueMinimo, // o do produto (null = usa o padrão)
      estoqueMinimoEfetivo, // o que vale de fato
      status: this.status(p.quantidade, estoqueMinimoEfetivo),
      validade: p.validade ? p.validade.toISOString().slice(0, 10) : null,
      ativo: p.ativo,
    };
  }

  // ---------- auxiliares ----------

  private async buscar(id: number): Promise<ProdutoComCategoria> {
    const produto = await this.prisma.produto.findUnique({ where: { id }, include: { categoria: true } });
    if (!produto) throw new NotFoundException('Produto não encontrado.');
    return produto;
  }

  private async garantirCategoria(id: number) {
    const categoria = await this.prisma.categoria.findUnique({ where: { id } });
    if (!categoria) throw new BadRequestException('Categoria inexistente.');
  }

  private validarCodigoManual(codigo: string) {
    if (codigo.toUpperCase().startsWith(PREFIXO_GERADO)) {
      throw new BadRequestException(`O prefixo ${PREFIXO_GERADO} é reservado para códigos gerados pelo sistema.`);
    }
  }

  private async garantirCodigoLivre(codigo: string, ignorarId?: number) {
    const existe = await this.prisma.produto.findFirst({
      where: { codigo, NOT: ignorarId ? { id: ignorarId } : undefined },
    });
    if (existe) throw new ConflictException('Já existe um produto com esse código.');
  }

  private traduzirErro(e: unknown): unknown {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return new ConflictException('Já existe um produto com esse código.');
    }
    return e;
  }
}
