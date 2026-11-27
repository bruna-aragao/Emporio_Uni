renderSidebar('dashboard');

const d = new Date();
const dateStr = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
$('#date').textContent = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);

const ROTULO = { hoje: 'hoje', 7: '(7 dias)', 30: '(30 dias)' };
const COMPARA = { hoje: 'ontem', 7: '7 dias anteriores', 30: '30 dias anteriores' };
const COR_ABC = { A: '#1b3a6b', B: '#4a86d6', C: '#b5b5b5' };
const VAZIO = txt => `<small style="color:#6b7280">${txt}</small>`;
let seq = 0; // ignora respostas atrasadas quando o período é trocado rápido

/** "2026-11-27" -> "Sex" (ou "Hoje" para o último dia) */
function diaSemana(dia, ehHoje) {
  if (ehHoje) return 'Hoje';
  const s = new Date(dia + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Variação do período atual sobre o anterior: texto e cor (verde sobe, vermelho cai). */
function variacao(atual, anterior, cmp) {
  if (!anterior) return { txt: atual ? `sem vendas em ${cmp}` : '', cor: '#6b7280' };
  const p = Math.round((atual - anterior) / Math.abs(anterior) * 100);
  return { txt: `${Math.abs(p)}% ${p >= 0 ? '↑' : '↓'} ${cmp}`, cor: p >= 0 ? '#059669' : '#dc2626' };
}

function kpis(r) {
  const l = ROTULO[r.periodo], cmp = COMPARA[r.periodo], a = r.atual, b = r.anterior;
  const cards = [
    ['Faturamento ' + l, brl(a.faturamento), variacao(a.faturamento, b.faturamento, cmp)],
    ['Lucro ' + l, brl(a.lucro), variacao(a.lucro, b.lucro, cmp)],
    ['Vendas ' + l, a.vendas.toLocaleString('pt-BR'), variacao(a.vendas, b.vendas, cmp)],
    ['Ticket médio ' + l, brl(a.ticketMedio), variacao(a.ticketMedio, b.ticketMedio, cmp)]
  ];
  cards.forEach(([t, v, dv], i) => {
    $(`#k${i + 1}t`).textContent = t;
    $(`#k${i + 1}`).textContent = v;
    const el = $(`#k${i + 1}d`); el.textContent = dv.txt; el.style.color = dv.cor;
  });
}

function barras(dias) {
  const max = Math.max(...dias.map(x => x.total), 1);
  $('#bars').innerHTML = dias.map((x, i) => {
    const h = Math.round(x.total / max * 150), hot = i === dias.length - 1;
    return `<div class="col">${hot ? `<span class="tip" style="bottom:${h + 4}px">${brl(x.total)}</span>` : ''}<div class="bar ${hot ? 'hot' : ''}" style="height:${h}px" title="${diaSemana(x.dia)}: ${brl(x.total)}"></div></div>`;
  }).join('');
  $('#barLabels').innerHTML = dias.map((x, i) => `<span>${diaSemana(x.dia, i === dias.length - 1)}</span>`).join('');
}

function curvaABC(lista) {
  if (!lista.length) {
    $('#abc').innerHTML = `<div style="margin:auto">${VAZIO('Nenhuma venda no período.')}</div>`;
    $('#abcLabels').innerHTML = '';
    return;
  }
  const max = Math.max(...lista.map(p => p.participacao), 1);
  $('#abc').innerHTML = lista.map(p => `<div class="col" title="${esc(p.nome)}: ${brl(p.receita)} · ${p.quantidade} un · acumulado ${p.acumulado}%">
      <span style="color:${COR_ABC[p.classe]}">${String(p.participacao).replace('.', ',')}%</span>
      <div class="bar" style="height:${Math.max(2, Math.round(p.participacao / max * 125))}px;background:${COR_ABC[p.classe]}"></div></div>`).join('');
  $('#abcLabels').innerHTML = lista.map(p => {
    const nome = p.nome.length > 14 ? p.nome.slice(0, 13) + '…' : p.nome;
    return `<div title="${esc(p.nome)}">${esc(nome)}<i style="color:${COR_ABC[p.classe]}">${p.classe}</i></div>`;
  }).join('');
}

function estoqueBaixo(lista) {
  $('#low').innerHTML = lista.length ? lista.map(p =>
    `<div class="list-item"><div><b>${esc(p.nome)}</b><small>mínimo: ${p.estoqueMinimo} un</small></div><span class="pill ${p.status === 'critico' ? 'r' : 'y'}">${p.quantidade} un</span></div>`).join('')
    : VAZIO('Nenhum produto abaixo do mínimo.');
}

function validade(lista) {
  $('#exp').innerHTML = lista.length ? lista.map(p => {
    const txt = p.dias < 0 ? 'vencido' : p.dias === 0 ? 'hoje' : p.dias + (p.dias === 1 ? ' dia' : ' dias');
    return `<div class="list-item"><div><b>${esc(p.nome)}</b><small>${p.quantidade} un</small></div><span class="pill ${p.dias <= 3 ? 'r' : 'y'}">${txt}</span></div>`;
  }).join('') : VAZIO('Nenhum produto vencendo em 7 dias.');
}

async function carregar(periodo) {
  const n = ++seq;
  $$('#period button').forEach(b => b.classList.toggle('on', b.dataset.p === String(periodo)));
  try {
    const r = await api('/dashboard?periodo=' + periodo);
    if (n !== seq) return;
    kpis(r);
    barras(r.ultimos7Dias);
    curvaABC(r.curvaABC);
    estoqueBaixo(r.estoqueBaixo);
    validade(r.validadeProxima);
  } catch (e) {
    if (n === seq) toast(e.message);
  }
}

$('#period').onclick = e => { const b = e.target.closest('button'); if (b) carregar(b.dataset.p); };
carregar('hoje');
