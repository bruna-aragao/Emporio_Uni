import { Injectable } from '@nestjs/common';
import { Prisma, StatusVenda } from '@prisma/client';
import { diaLocal, diasEntre, diferencaDias, fimDoDia, inicioDoDia, somarDias } from '../common/fuso';
import { PrismaService } from '../prisma/prisma.service';
import { ProdutosService } from '../produtos/produtos.service';
import { Periodo } from './dto/periodo.dto';

const DIAS: Record<Periodo, number> = { hoje: 1, '7': 7, '30': 30 };

// Dinheiro é somado em centavos (inteiros) para não acumular erro de arredondamento.
const centavos = (d: Prisma.Decimal): number => Math.round(d.toNumber() * 100);
const reais = (c: number): number => c / 100;
/** margem = lucro ÷ receita, em % com 1 casa. Sem receita não há margem. */
const margem = (lucroC: number, receitaC: number): number | null =>
  receitaC > 0 ? Math.round((lucroC / receitaC) * 1000) / 10 : null;

// Só o necessário das vendas: os itens já guardam preço e custo da hora da venda.
const SELECT_VENDA = {
  id: true,
  criadaEm: true,
  subtotal: true,
  total: true,
  itens: {
    select: {
      produtoId: true,
      quantidade: true,
      precoVenda: true,
      precoCusto: true,
      produto: { select: { codigo: true, nome: true, categoria: { select: { id: true, nome: true } } } },
    },
    orderBy: { id: 'asc' },
  },
} satisfies Prisma.VendaSelect;
type VendaRelatorio = Prisma.VendaGetPayload<{ select: typeof SELECT_VENDA }>;

/** Um item vendido, já com a sua parte do desconto da venda descontada da receita. */
interface Linha {
  dia: string;
  produtoId: number;
  codigo: string;
  nome: string;
  categoriaId: number;
  categoria: string;
  quantidade: number;
  receitaC: number;
  custoC: number;
}

interface Dados {
  hoje: string;
  de: string; // início do período escolhido
  anteriorDe: string; // período anterior, de mesmo tamanho (para comparar)
  anteriorAte: string;
  linhas: Linha[];
  diasDasVendas: string[]; // um por venda (para contar vendas por período)
}

interface Totais {
  vendas: number;
  receitaC: number;
  custoC: number;
}

@Injectable()
export class RelatoriosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly produtos: ProdutosService,
  ) {}

  /** Dashboard: KPIs (com o período anterior), vendas dos últimos 7 dias, curva ABC, estoque baixo e validade. */
  async dashboard(periodo: Periodo) {
    const [d, produtos] = await Promise.all([this.carregar(periodo), this.produtos.listar({})]);
    const atual = this.totais(d, d.de, d.hoje);
    const anterior = this.totais(d, d.anteriorDe, d.anteriorAte);

    const receitaPorDia = this.somarPor(d.linhas, (l) => l.dia);
    const ultimos7Dias = diasEntre(somarDias(d.hoje, -6), d.hoje).map((dia) => ({
      dia,
      total: reais(receitaPorDia.get(dia)?.receitaC ?? 0),
    }));

    const peso = { critico: 0, baixo: 1, ok: 2 };
    const estoqueBaixo = produtos
      .filter((p) => p.status !== 'ok')
      .sort((a, b) => peso[a.status] - peso[b.status] || a.quantidade - b.quantidade)
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        nome: p.nome,
        quantidade: p.quantidade,
        estoqueMinimo: p.estoqueMinimoEfetivo,
        status: p.status,
      }));

    const validadeProxima = produtos
      .filter((p) => p.validade !== null && p.quantidade > 0)
      .map((p) => ({
        id: p.id,
        nome: p.nome,
        quantidade: p.quantidade,
        validade: p.validade as string,
        dias: diferencaDias(d.hoje, p.validade as string),
      }))
      .filter((p) => p.dias <= 7)
      .sort((a, b) => a.dias - b.dias)
      .slice(0, 5);

    return {
      periodo,
      de: d.de,
      ate: d.hoje,
      atual: this.kpis(atual),
      anterior: this.kpis(anterior),
      ultimos7Dias,
      curvaABC: this.curvaABC(this.noPeriodo(d.linhas, d.de, d.hoje)).slice(0, 8),
      estoqueBaixo,
      validadeProxima,
    };
  }

  /** Lucratividade: resumo (com o período anterior), custo x venda por dia, margem por categoria e lucro por produto. */
  async lucratividade(periodo: Periodo) {
    const d = await this.carregar(periodo);
    const linhas = this.noPeriodo(d.linhas, d.de, d.hoje);

    // "Hoje" teria uma barra só: o gráfico mostra os últimos 7 dias nesse caso.
    const diasDoGrafico = periodo === 'hoje' ? diasEntre(somarDias(d.hoje, -6), d.hoje) : diasEntre(d.de, d.hoje);
    const porDiaMapa = this.somarPor(d.linhas, (l) => l.dia);
    const porDia = diasDoGrafico.map((dia) => {
      const t = porDiaMapa.get(dia);
      return { dia, receita: reais(t?.receitaC ?? 0), custo: reais(t?.custoC ?? 0) };
    });

    const porCategoria = this.somarPor(linhas, (l) => l.categoriaId);
    const categorias = [...porCategoria.values()]
      .map((t) => ({ id: t.categoriaId, nome: t.categoria, ...this.dinheiro(t) }))
      .sort((a, b) => (b.margem ?? -Infinity) - (a.margem ?? -Infinity));

    const porProduto = this.somarPor(linhas, (l) => l.produtoId);
    const produtos = [...porProduto.values()]
      .map((t) => {
        const lucroC = t.receitaC - t.custoC;
        return {
          produtoId: t.produtoId,
          codigo: t.codigo,
          nome: t.nome,
          categoria: t.categoria,
          quantidade: t.quantidade,
          // Médias do período (a venda pode ter tido desconto e o preço pode ter mudado entre entradas).
          precoCustoMedio: reais(Math.round(t.custoC / t.quantidade)),
          precoVendaMedio: reais(Math.round(t.receitaC / t.quantidade)),
          lucroUnitario: reais(Math.round(lucroC / t.quantidade)),
          ...this.dinheiro(t),
        };
      })
      .sort((a, b) => b.lucro - a.lucro);

    return {
      periodo,
      de: d.de,
      ate: d.hoje,
      resumo: this.resumo(this.totais(d, d.de, d.hoje)),
      anterior: this.resumo(this.totais(d, d.anteriorDe, d.anteriorAte)),
      porDia,
      categorias,
      produtos,
    };
  }

  // ---------- auxiliares ----------

  /**
   * Lê de uma vez as vendas FINALIZADAS do período, do período anterior e dos últimos 7 dias.
   * Vendas canceladas não contam em nenhum relatório.
   */
  private async carregar(periodo: Periodo): Promise<Dados> {
    const n = DIAS[periodo];
    const hoje = diaLocal(new Date());
    const de = somarDias(hoje, -(n - 1));
    const anteriorDe = somarDias(de, -n);
    const anteriorAte = somarDias(de, -1);
    const seteDias = somarDias(hoje, -6);
    const inicio = anteriorDe < seteDias ? anteriorDe : seteDias; // AAAA-MM-DD compara certo como texto

    const vendas = await this.prisma.venda.findMany({
      where: { status: StatusVenda.FINALIZADA, criadaEm: { gte: inicioDoDia(inicio), lte: fimDoDia(hoje) } },
      select: SELECT_VENDA,
    });

    return {
      hoje,
      de,
      anteriorDe,
      anteriorAte,
      linhas: vendas.flatMap((v) => this.linhasDaVenda(v)),
      diasDasVendas: vendas.map((v) => diaLocal(v.criadaEm)),
    };
  }

  /**
   * Quebra a venda em itens. O desconto (em reais, na venda toda) é dividido entre os itens
   * na proporção do valor de cada um; o último item fica com a sobra do arredondamento,
   * assim a soma dos itens bate exatamente com o total da venda.
   */
  private linhasDaVenda(v: VendaRelatorio): Linha[] {
    const dia = diaLocal(v.criadaEm);
    const subtotalC = centavos(v.subtotal);
    const totalC = centavos(v.total);
    let restante = totalC;

    return v.itens.map((i, idx) => {
      const brutoC = centavos(i.precoVenda) * i.quantidade;
      const ultimo = idx === v.itens.length - 1;
      const receitaC = ultimo ? restante : subtotalC > 0 ? Math.round((brutoC * totalC) / subtotalC) : 0;
      restante -= receitaC;
      return {
        dia,
        produtoId: i.produtoId,
        codigo: i.produto.codigo,
        nome: i.produto.nome,
        categoriaId: i.produto.categoria.id,
        categoria: i.produto.categoria.nome,
        quantidade: i.quantidade,
        receitaC,
        custoC: centavos(i.precoCusto) * i.quantidade,
      };
    });
  }

  private noPeriodo(linhas: Linha[], de: string, ate: string): Linha[] {
    return linhas.filter((l) => l.dia >= de && l.dia <= ate);
  }

  private totais(d: Dados, de: string, ate: string): Totais {
    const t: Totais = { vendas: 0, receitaC: 0, custoC: 0 };
    for (const dia of d.diasDasVendas) if (dia >= de && dia <= ate) t.vendas++;
    for (const l of this.noPeriodo(d.linhas, de, ate)) {
      t.receitaC += l.receitaC;
      t.custoC += l.custoC;
    }
    return t;
  }

  /** Soma quantidade, receita e custo agrupando por uma chave (dia, produto, categoria...). */
  private somarPor<K>(linhas: Linha[], chave: (l: Linha) => K): Map<K, Linha> {
    const mapa = new Map<K, Linha>();
    for (const l of linhas) {
      const k = chave(l);
      const atual = mapa.get(k);
      if (atual) {
        atual.quantidade += l.quantidade;
        atual.receitaC += l.receitaC;
        atual.custoC += l.custoC;
      } else {
        mapa.set(k, { ...l });
      }
    }
    return mapa;
  }

  private dinheiro(t: { receitaC: number; custoC: number }) {
    const lucroC = t.receitaC - t.custoC;
    return { receita: reais(t.receitaC), custo: reais(t.custoC), lucro: reais(lucroC), margem: margem(lucroC, t.receitaC) };
  }

  private kpis(t: Totais) {
    return {
      faturamento: reais(t.receitaC),
      lucro: reais(t.receitaC - t.custoC),
      vendas: t.vendas,
      ticketMedio: t.vendas ? reais(Math.round(t.receitaC / t.vendas)) : 0,
    };
  }

  private resumo(t: Totais) {
    return { vendas: t.vendas, ...this.dinheiro(t) };
  }

  /**
   * Curva ABC por receita: ordena do que mais vendeu para o que menos vendeu e acumula a participação.
   * A = produtos que formam os primeiros 80% da receita, B = até 95%, C = o restante.
   */
  private curvaABC(linhas: Linha[]) {
    const porProduto = [...this.somarPor(linhas, (l) => l.produtoId).values()].sort((a, b) => b.receitaC - a.receitaC);
    const totalC = porProduto.reduce((s, p) => s + p.receitaC, 0);
    let acumuladoC = 0;

    return porProduto.map((p) => {
      const antes = totalC > 0 ? (acumuladoC / totalC) * 100 : 0; // o 1º produto é sempre A
      acumuladoC += p.receitaC;
      return {
        produtoId: p.produtoId,
        nome: p.nome,
        quantidade: p.quantidade,
        receita: reais(p.receitaC),
        participacao: totalC > 0 ? Math.round((p.receitaC / totalC) * 1000) / 10 : 0,
        acumulado: totalC > 0 ? Math.round((acumuladoC / totalC) * 1000) / 10 : 0,
        classe: antes < 80 ? 'A' : antes < 95 ? 'B' : 'C',
      };
    });
  }
}
