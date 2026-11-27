renderSidebar('lucratividade');
$('#sIcon').innerHTML = ICONS.search;

let period = '7';
let dados = null; // resposta de GET /relatorios/lucratividade
let seq = 0;      // ignora respostas atrasadas quando o período é trocado rápido

const pct = m => m === null ? '—' : String(m).replace('.', ',') + '%';
const sit = m => m === null ? ['', '—'] : m < 5 ? ['baixa', 'Baixa'] : m < 10 ? ['media', 'Média'] : ['alta', 'Alta'];
const COMPARA = { hoje: 'ontem', 7: '7 dias anteriores', 30: '30 dias anteriores' };

/** "2026-11-27" -> "Sex" (até 7 barras) ou "27/11" (30 barras) */
function rotuloDia(dia, curto) {
  if (curto) return dia.slice(8, 10) + '/' + dia.slice(5, 7);
  const s = new Date(dia + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Escala "redonda" para o eixo do gráfico (ex.: 870 -> 1.000; 12.300 -> 15.000). */
function escala(max) {
  if (max <= 0) return 100;
  const base = Math.pow(10, Math.floor(Math.log10(max)));
  return [1, 1.5, 2, 2.5, 4, 5, 7.5, 10].map(f => f * base).find(v => v >= max);
}
const eixo = v => v >= 1000 ? 'R$ ' + (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : 'R$ ' + v.toLocaleString('pt-BR');

function resumo() {
  const r = dados.resumo, a = dados.anterior;
  $('#k1').textContent = brl(r.receita);
  $('#k2').textContent = brl(r.custo);
  $('#k3').textContent = brl(r.lucro);
  $('#k3').classList.toggle('green', r.lucro >= 0);
  $('#k4').textContent = pct(r.margem);

  const el = $('#k3d'), cmp = COMPARA[dados.periodo];
  if (!a.lucro) { el.textContent = a.vendas ? '' : `sem vendas em ${cmp}`; el.style.color = '#6b7280'; }
  else {
    const p = Math.round((r.lucro - a.lucro) / Math.abs(a.lucro) * 100);
    el.textContent = `${Math.abs(p)}% ${p >= 0 ? '↑' : '↓'} ${cmp}`;
    el.style.color = p >= 0 ? '#059669' : '#dc2626';
  }
}

function grafico() {
  const dias = dados.porDia, muitos = dias.length > 10, ultimo = dias.length - 1;
  const topo = escala(Math.max(...dias.map(x => Math.max(x.receita, x.custo))));
  const larg = muitos ? 'width:40%' : '';
  $('#chartTitle').textContent = dados.periodo === 'hoje' ? 'Custo x Venda por dia (últimos 7 dias)' : 'Custo x Venda por dia';
  $('#chart').innerHTML = [1, 0.75, 0.5, 0.25, 0].map((f, i) =>
    `<span class="y" style="top:${i * 25}%">${eixo(topo * f)}</span>`).join('') +
    dias.map((x, i) => `<div class="col"><div class="pair">
      <i style="background:#b5b5b5;height:${x.custo / topo * 100}%;${larg}" title="${rotuloDia(x.dia, true)} · Custo: ${brl(x.custo)}"></i>
      <i style="background:${i === ultimo ? 'linear-gradient(to top,#2f6bff,#22d3ee)' : '#1b3a6b'};height:${x.receita / topo * 100}%;${larg}" title="${rotuloDia(x.dia, true)} · Venda: ${brl(x.receita)}"></i></div></div>`).join('');
  $('#chartLabels').innerHTML = dias.map((x, i) => {
    const txt = i === ultimo ? 'Hoje' : (!muitos || i % 5 === 0) ? rotuloDia(x.dia, muitos) : '';
    return `<span style="${i === ultimo ? 'color:#1b3a6b;font-weight:700' : ''}">${txt}</span>`;
  }).join('');
}

function categorias() {
  const lista = dados.categorias;
  const max = Math.max(...lista.map(c => c.margem || 0), 1);
  $('#cats').innerHTML = lista.length ? lista.map(c =>
    `<div class="cat" title="Receita ${brl(c.receita)} · Lucro ${brl(c.lucro)}"><div class="t"><span>${esc(c.nome)}</span><b>${pct(c.margem)}</b></div>
      <div class="track"><div style="width:${Math.max(0, (c.margem || 0) / max * 100)}%"></div></div></div>`).join('')
    : '<small style="color:#6b7280">Nenhuma venda no período.</small>';
}

function filtrados() {
  const t = $('#q').value.trim().toLowerCase();
  return dados.produtos.filter(p => !t || p.nome.toLowerCase().includes(t) || p.categoria.toLowerCase().includes(t) || p.codigo.toLowerCase().includes(t));
}

function tabela() {
  if (!dados.produtos.length) { $('#rows').innerHTML = '<tr class="empty-row"><td colspan="9">Nenhuma venda no período</td></tr>'; return; }
  $('#rows').innerHTML = filtrados().map(p => {
    const s = sit(p.margem);
    return `<tr><td>${esc(p.nome)}</td><td>${esc(p.categoria)}</td><td class="r">${p.quantidade}</td><td>${pct(p.margem)}</td>
      <td>${s[0] ? `<span class="badge ${s[0]}">${s[1]}</span>` : '—'}</td><td class="r">${brl(p.precoCustoMedio)}</td><td class="r">${brl(p.precoVendaMedio)}</td>
      <td class="r">${brl(p.lucroUnitario)}</td><td class="r">${brl(p.lucro)}</td></tr>`;
  }).join('') || '<tr class="empty-row"><td colspan="9">Nenhum produto encontrado</td></tr>';
}

async function carregar() {
  const n = ++seq;
  $('#rows').innerHTML = '<tr class="empty-row"><td colspan="9">Carregando…</td></tr>';
  try {
    const r = await api('/relatorios/lucratividade?periodo=' + period);
    if (n !== seq) return;
    dados = r;
    resumo(); grafico(); categorias(); tabela();
  } catch (e) {
    if (n === seq) { $('#rows').innerHTML = `<tr class="empty-row"><td colspan="9">${esc(e.message)}</td></tr>`; toast(e.message); }
  }
}

$('#period').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  period = b.dataset.p; $$('#period button').forEach(x => x.classList.toggle('on', x === b)); carregar();
};
$('#q').addEventListener('input', () => dados && tabela());

/* exporta o que está na tela (período escolhido + busca) em CSV, que abre no Excel */
$('#export').onclick = () => {
  if (!dados) return toast('Aguarde o carregamento do relatório');
  const n2 = v => v === null ? '' : String(v.toFixed ? v.toFixed(2) : v).replace('.', ',');
  const rows = [['Produto', 'Código', 'Categoria', 'Qtd vendida', 'Preço de custo (médio)', 'Preço de venda (médio)', 'Lucro unitário', 'Receita', 'Custo', 'Lucro total', 'Margem (%)']];
  filtrados().forEach(p => rows.push([p.nome, p.codigo, p.categoria, p.quantidade, n2(p.precoCustoMedio), n2(p.precoVendaMedio),
    n2(p.lucroUnitario), n2(p.receita), n2(p.custo), n2(p.lucro), p.margem === null ? '' : String(p.margem).replace('.', ',')]));
  const r = dados.resumo;
  rows.push([], ['Período', `${dados.de} a ${dados.ate}`], ['Receita', n2(r.receita)], ['Custo', n2(r.custo)], ['Lucro bruto', n2(r.lucro)],
    ['Margem média (%)', r.margem === null ? '' : String(r.margem).replace('.', ',')], ['Vendas', r.vendas]);
  const cel = v => /[;"\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v;
  const csv = '﻿' + rows.map(l => l.map(cel).join(';')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `relatorio-lucratividade-${dados.de}_${dados.ate}.csv`; a.click(); toast('Relatório exportado');
};

carregar();
