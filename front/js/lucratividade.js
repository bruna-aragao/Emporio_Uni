renderSidebar('lucratividade');
$('#sIcon').innerHTML = ICONS.search;

const DATA = {
  hoje: { rev: 8240.60, cost: 6959.90, mult: 1 },
  7:    { rev: 52480, cost: 44608, mult: 6.4 },
  30:   { rev: 214300, cost: 182155, mult: 26 }
};
const prods = [
  { name: 'Sabão em Pó 1kg', cat: 'Produto de Limpeza', qty: 20, cost: 11.64, price: 12.00 },
  { name: 'Café Torrado 500g', cat: 'Mercearia', qty: 35, cost: 19.00, price: 20.00 },
  { name: 'Refrigerante Cola 2L', cat: 'Bebidas', qty: 90, cost: 8.50, price: 10.00 }
];
const cats = [['Bebidas', 17], ['Mercearia', 8], ['Produto de Limpeza', 4]];
const dayLabels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Hoje'];
const sale = [6200, 7500, 5100, 6500, 8300, 9300, 9200];
const cost = [5300, 6300, 4300, 5700, 6900, 8200, 7800];

let period = '7';
const sit = m => m < 5 ? ['baixa', 'Baixa'] : m < 10 ? ['media', 'Média'] : ['alta', 'Alta'];

function render() {
  const P = DATA[period], profit = P.rev - P.cost;
  $('#k1').textContent = brl(P.rev); $('#k2').textContent = brl(P.cost);
  $('#k3').textContent = brl(profit);
  $('#k4').textContent = (profit / P.rev * 100).toFixed(1).replace('.', ',') + '%';

  const k = 10000;
  $('#chart').innerHTML = ['R$ 10 mil', 'R$ 7,5 mil', 'R$ 5 mil', 'R$ 2,5 mil', 'R$ 0'].map((l, i) =>
    `<span class="y" style="top:${i * 25}%">${l}</span>`).join('') +
    sale.map((s, i) => `<div class="col"><div class="pair">
      <i style="background:#b5b5b5;height:${cost[i] / k * 100}%" title="Custo: ${brl(cost[i])}"></i>
      <i style="background:${i === 6 ? 'linear-gradient(to top,#2f6bff,#22d3ee)' : '#1b3a6b'};height:${s / k * 100}%" title="Venda: ${brl(s)}"></i></div></div>`).join('');
  $('#chartLabels').innerHTML = dayLabels.map((l, i) => `<span style="${i === 6 ? 'color:#1b3a6b;font-weight:700' : ''}">${l}</span>`).join('');

  $('#cats').innerHTML = cats.map(([n, m]) =>
    `<div class="cat"><div class="t"><span>${n}</span><b>${m}%</b></div><div class="track"><div style="width:${m / 20 * 100}%"></div></div></div>`).join('');

  const t = $('#q').value.trim().toLowerCase();
  const m = P.mult / 6.4;
  $('#rows').innerHTML = prods.filter(p => !t || p.name.toLowerCase().includes(t) || p.cat.toLowerCase().includes(t)).map(p => {
    const unit = p.price - p.cost, mar = unit / p.price * 100, qty = Math.max(1, Math.round(p.qty * m)), s = sit(Math.round(mar));
    return `<tr><td>${p.name}</td><td>${p.cat}</td><td class="r">${qty}</td><td>${Math.round(mar)}%</td>
      <td><span class="badge ${s[0]}">${s[1]}</span></td><td class="r">${brl(p.cost)}</td><td class="r">${brl(p.price)}</td>
      <td class="r">${brl(unit)}</td><td class="r">${brl(unit * qty)}</td></tr>`;
  }).join('') || '<tr class="empty-row"><td colspan="9">Nenhum produto encontrado</td></tr>';
}

$('#period').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  period = b.dataset.p; $$('#period button').forEach(x => x.classList.toggle('on', x === b)); render();
};
$('#q').addEventListener('input', render);

$('#export').onclick = () => {
  const P = DATA[period], m = P.mult / 6.4;
  const rows = [['Produto', 'Categoria', 'Qtd vendida', 'Preço de custo', 'Preço de venda', 'Lucro unitário', 'Lucro total']];
  prods.forEach(p => { const q = Math.max(1, Math.round(p.qty * m)), u = p.price - p.cost;
    rows.push([p.name, p.cat, q, p.cost.toFixed(2), p.price.toFixed(2), u.toFixed(2), (u * q).toFixed(2)]); });
  const csv = '﻿' + rows.map(r => r.join(';')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = 'relatorio-lucratividade.csv'; a.click(); toast('Relatório exportado');
};
render();
