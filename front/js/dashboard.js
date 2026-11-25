renderSidebar('dashboard');

const d = new Date();
const dateStr = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
$('#date').textContent = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);

const KPI = {
  hoje: { l: 'hoje', fat: 8240.60, luc: 1280.70, v: 178, cmp: 'ontem', d: ['12%', '8%', '5%'] },
  7:    { l: '(7 dias)', fat: 52480, luc: 7872, v: 1120, cmp: 'semana anterior', d: ['9%', '8%', '6%'] },
  30:   { l: '(30 dias)', fat: 214300, luc: 32145, v: 4620, cmp: 'mês anterior', d: ['4%', '6%', '3%'] }
};
function setPeriod(p) {
  const k = KPI[p];
  $$('#period button').forEach(b => b.classList.toggle('on', b.dataset.p === String(p)));
  $('#k1t').textContent = 'Faturamento ' + k.l; $('#k2t').textContent = 'Lucro ' + k.l; $('#k3t').textContent = 'Vendas ' + k.l;
  $('#k1').textContent = brl(k.fat); $('#k2').textContent = brl(k.luc); $('#k3').textContent = k.v.toLocaleString('pt-BR');
  ['k1d', 'k2d', 'k3d'].forEach((id, i) => $('#' + id).textContent = `${k.d[i]} ↑ ${k.cmp}`);
}
$('#period').onclick = e => { const b = e.target.closest('button'); if (b) setPeriod(b.dataset.p); };
setPeriod('hoje');

/* vendas 7 dias */
const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Hoje'];
const vals = [3900, 5400, 3300, 4900, 6500, 7500, 8240.60];
const max = Math.max(...vals);
$('#bars').innerHTML = vals.map((v, i) => {
  const h = Math.round(v / max * 150), hot = i === vals.length - 1;
  return `<div class="col">${hot ? `<span class="tip" style="bottom:${h + 4}px">${brl(v)}</span>` : ''}<div class="bar ${hot ? 'hot' : ''}" style="height:${h}px" title="${days[i]}: ${brl(v)}"></div></div>`;
}).join('');
$('#barLabels').innerHTML = days.map(x => `<span>${x}</span>`).join('');

/* estoque baixo (usa o estoque mínimo de cada produto) */
const lowList = DB.products.filter(p => stockStatus(p) !== 'ok').sort((a, b) => a.qty - b.qty).slice(0, 4);
$('#low').innerHTML = lowList.length ? lowList.map(p =>
  `<div class="list-item"><div><b>${esc(p.name)}</b><small>mínimo: ${minOf(p)} un</small></div><span class="pill ${stockStatus(p) === 'critico' ? 'r' : 'y'}">${p.qty} un</span></div>`).join('')
  : '<small style="color:#6b7280">Nenhum produto abaixo do mínimo.</small>';

/* curva ABC */
const abc = [['Cola 2L', 100, 'A'], ['Guaraná 2L', 95, 'B'], ['Arroz 5Kg', 80, 'B'], ['Feijão 1kg', 65, 'B'],
             ['Café 500g', 50, 'B'], ['Sabão 1kg', 35, 'C'], ['Água 1,5L', 20, 'C'], ['Suco Laranja', 5, 'C']];
const col = { A: '#1b3a6b', B: '#4a86d6', C: '#b5b5b5' };
$('#abc').innerHTML = [100, 75, 50, 25, 0].map((v, i) => `<span class="y" style="top:${i * 25}%;transform:translateY(-50%)">${v}%</span>`).join('') +
  abc.map(([n, v, c]) => `<div class="col"><span style="color:${col[c]}">${v}%</span><div class="bar" style="height:${v * 1.35}px;background:${col[c]}"></div></div>`).join('');
$('#abcLabels').innerHTML = abc.map(([n, , c]) => `<div>${n}<i style="color:${col[c]}">${c}</i></div>`).join('');

/* validade (vem das entradas registradas) */
const expList = DB.products.filter(p => p.expiry && p.qty > 0 && daysUntil(p.expiry) <= 7).sort((a, b) => a.expiry.localeCompare(b.expiry)).slice(0, 4);
$('#exp').innerHTML = expList.length ? expList.map(p => {
  const d = daysUntil(p.expiry);
  return `<div class="list-item"><div><b>${esc(p.name)}</b><small>${p.qty} un</small></div><span class="pill ${d <= 3 ? 'r' : 'y'}">${d < 0 ? 'vencido' : d === 0 ? 'hoje' : d + (d === 1 ? ' dia' : ' dias')}</span></div>`;
}).join('') : '<small style="color:#6b7280">Nenhum produto vencendo em 7 dias.</small>';
