/**
 * Estoque mínimo sugerido pelas vendas (ponto de pedido).
 *
 *   mínimo = consumo médio por dia × prazo de reposição  +  estoque de segurança
 *   estoque de segurança = Z × desvio padrão das vendas diárias × √prazo
 *
 * - O consumo médio cobre o que se vende enquanto o pedido ao fornecedor não chega.
 * - O estoque de segurança cobre os dias em que se vende mais que a média.
 *   Z = 1,65 → em 95% dos casos o produto não acaba antes de a reposição chegar.
 */
export const JANELA_DIAS = 30; // vendas analisadas: últimos 30 dias
export const MIN_DIAS_COM_VENDA = 3; // abaixo disso o histórico é pouco para estimar
export const Z_95 = 1.65;

export interface ResultadoSugestao {
  sugerido: number | null; // null = histórico insuficiente (ver motivo)
  motivo: string | null;
  mediaDiaria: number;
  desvioPadrao: number;
  diasAnalisados: number;
  diasComVenda: number;
  vendidos: number;
}

/**
 * @param vendasPorDia unidades vendidas em cada dia analisado (dias sem venda = 0)
 * @param prazoReposicaoDias dias que o fornecedor leva para entregar
 */
export function calcularSugestao(vendasPorDia: number[], prazoReposicaoDias: number): ResultadoSugestao {
  const n = vendasPorDia.length;
  const vendidos = vendasPorDia.reduce((s, q) => s + q, 0);
  const diasComVenda = vendasPorDia.filter((q) => q > 0).length;
  const media = n ? vendidos / n : 0;
  // desvio padrão amostral (n − 1): quanto as vendas de cada dia variam em torno da média
  const desvio = n > 1 ? Math.sqrt(vendasPorDia.reduce((s, q) => s + (q - media) ** 2, 0) / (n - 1)) : 0;
  const base = {
    mediaDiaria: Math.round(media * 100) / 100,
    desvioPadrao: Math.round(desvio * 100) / 100,
    diasAnalisados: n,
    diasComVenda,
    vendidos,
  };

  if (vendidos === 0) return { sugerido: null, motivo: `Sem vendas nos últimos ${JANELA_DIAS} dias.`, ...base };
  if (diasComVenda < MIN_DIAS_COM_VENDA) {
    return { sugerido: null, motivo: `Vendido em só ${diasComVenda} dia(s); são precisos pelo menos ${MIN_DIAS_COM_VENDA}.`, ...base };
  }

  const calculado = media * prazoReposicaoDias + Z_95 * desvio * Math.sqrt(prazoReposicaoDias);
  // toFixed evita que 14,0000000001 (erro de ponto flutuante) vire 15
  return { sugerido: Math.max(1, Math.ceil(Number(calculado.toFixed(6)))), motivo: null, ...base };
}
