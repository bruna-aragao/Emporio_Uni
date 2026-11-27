renderSidebar('estoque');
$('#sIcon').innerHTML = ICONS.search;

let produtos = [];   // vêm da API (GET /produtos?situacao=todos), ativos e inativos
let categorias = []; // vêm da API (GET /categorias)
let minPadrao = 10;  // vem da API (GET /configuracoes)
let sugestoes = new Map(); // produtoId -> estoque mínimo sugerido pelas vendas (GET /estoque/sugestoes-minimo)

// Filtros aplicados. Vazio = sem filtro. Sem "Inativo" marcado, os inativos ficam escondidos.
const filtro = { cats: new Set(), status: new Set() };
const STATUS_FILTRO = [['critico', 'Crítico'], ['baixo', 'Baixo'], ['ok', 'Ok'], ['inativo', 'Inativo']];
const CLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const POWER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 11-12.8 0"/></svg>';

const pct = m => m === null ? '—' : String(Math.round(m)).padStart(2, '0') + '%';
const num = v => parseFloat(String(v).replace(',', '.'));
const money2 = n => Math.round(n * 100) / 100;
const situacao = p => p.ativo ? p.status : 'inativo';

function visivel(p) {
  const t = $('#q').value.trim().toLowerCase();
  if (t && !(p.nome.toLowerCase().includes(t) || p.categoria.nome.toLowerCase().includes(t) || p.codigo.toLowerCase().includes(t))) return false;
  if (filtro.cats.size && !filtro.cats.has(p.categoria.id)) return false;
  if (filtro.status.size) return filtro.status.has(situacao(p));
  return p.ativo; // sem filtro de status: só os ativos
}

const fmt1 = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });

/** Seta ao lado do mínimo atual quando a sugestão pelas vendas é diferente dele. */
function dicaSugestao(p) {
  const sg = sugestoes.get(p.id);
  if (!sg || sg.sugerido === null || sg.sugerido === p.estoqueMinimoEfetivo) return '';
  const sobe = sg.sugerido > p.estoqueMinimoEfetivo;
  return `<small class="sug ${sobe ? 'up' : 'down'}" title="Sugerido pelas vendas dos últimos ${sg.diasAnalisados} dias: média de ${fmt1(sg.mediaDiaria)} un/dia e reposição em ${sg.prazoReposicaoDias} dias. Abra Editar para aplicar.">${sobe ? '↑' : '↓'} sug. ${sg.sugerido}</small>`;
}

/** Bloco do formulário de edição com o mínimo sugerido e o botão para aplicar. */
function blocoSugestao(p) {
  const sg = sugestoes.get(p.id);
  if (!sg) return '';
  if (sg.sugerido === null) return `<div class="sug-box off"><b>Mínimo sugerido pelas vendas:</b> indisponível. ${esc(sg.motivo)}</div>`;
  return `<div class="sug-box"><div><b>Mínimo sugerido pelas vendas: ${sg.sugerido} un</b>
      <small>${sg.vendidos} un vendidas em ${sg.diasAnalisados} dias (média ${fmt1(sg.mediaDiaria)} un/dia) × reposição em ${sg.prazoReposicaoDias} dias
      + margem de segurança para os dias de mais venda.</small></div>
    <button type="button" class="btn sm" data-usar="${sg.sugerido}">Usar sugestão</button></div>`;
}

function render() {
  const list = produtos.filter(visivel);
  $('#rows').innerHTML = list.length ? list.map(p => p.ativo
    ? `<tr><td>${esc(p.nome)}</td><td>${esc(p.categoria.nome)}</td><td class="code">${esc(p.codigo)}</td>
      <td>${p.quantidade}</td><td>${p.estoqueMinimoEfetivo}${dicaSugestao(p)}</td><td>${pct(p.margem)}</td>
      <td><span class="badge ${p.status}">${STATUS_LABEL[p.status]}</span></td>
      <td class="r"><div class="row-actions">
        <button class="btn sm primary" data-a="in" data-id="${p.id}">Registrar entrada</button>
        <button class="btn sm" data-a="adj" data-id="${p.id}">Ajuste</button>
        <button class="icon-btn" data-a="hist" data-id="${p.id}" title="Histórico de movimentações">${CLOCK}</button>
        <button class="icon-btn" data-a="edit" data-id="${p.id}" title="Editar">${ICONS.edit}</button>
        <button class="icon-btn danger" data-a="off" data-id="${p.id}" title="Inativar produto">${POWER}</button></div></td></tr>`
    : `<tr class="off"><td>${esc(p.nome)}</td><td>${esc(p.categoria.nome)}</td><td class="code">${esc(p.codigo)}</td>
      <td>${p.quantidade}</td><td>${p.estoqueMinimoEfetivo}</td><td>${pct(p.margem)}</td>
      <td><span class="badge inativo">Inativo</span></td>
      <td class="r"><div class="row-actions">
        <button class="btn sm" data-a="on" data-id="${p.id}">Reativar</button>
        <button class="icon-btn" data-a="hist" data-id="${p.id}" title="Histórico de movimentações">${CLOCK}</button>
        <button class="icon-btn" data-a="edit" data-id="${p.id}" title="Editar">${ICONS.edit}</button></div></td></tr>`).join('')
    : '<tr class="empty-row"><td colspan="8">Nenhum produto encontrado</td></tr>';
}

/* ---------- painel de filtros (Categoria + Status), como no protótipo ---------- */
function botaoFiltro() {
  const n = filtro.cats.size + filtro.status.size;
  $('#fBtn').innerHTML = ICONS.filter + 'Filtros' + (n ? ` <span class="n">${n}</span>` : '');
}
function montarPainel() {
  const chips = (grupo, itens, extra) => itens.map(([v, l]) =>
    `<button type="button" class="fchip ${extra ? v : ''} ${filtro[grupo].has(v) ? 'sel' : ''}" data-g="${grupo}" data-v="${v}">${esc(l)}</button>`).join('');
  $('#fPanel').innerHTML = `<h4>Categoria</h4><div class="fchips">${chips('cats', categorias.map(c => [c.id, c.nome]), false)}</div>
    <h4>Status</h4><div class="fchips">${chips('status', STATUS_FILTRO, true)}</div>
    <div class="filter-actions"><button type="button" class="btn" data-f="limpar">Limpar</button><button type="button" class="btn primary" data-f="aplicar">Aplicar filtro</button></div>`;
}
$('#fBtn').onclick = e => {
  e.stopPropagation();
  const painel = $('#fPanel');
  if (!painel.classList.contains('open')) montarPainel(); // abre mostrando o filtro que está aplicado
  painel.classList.toggle('open');
};
$('#fPanel').onclick = e => {
  e.stopPropagation();
  const chip = e.target.closest('.fchip');
  if (chip) { chip.classList.toggle('sel'); return; }
  const acao = e.target.closest('[data-f]'); if (!acao) return;
  if (acao.dataset.f === 'limpar') { filtro.cats.clear(); filtro.status.clear(); }
  else {
    const marcados = g => $$(`.fchip.sel[data-g="${g}"]`, $('#fPanel')).map(b => b.dataset.v);
    filtro.cats = new Set(marcados('cats').map(Number));
    filtro.status = new Set(marcados('status'));
  }
  $('#fPanel').classList.remove('open');
  botaoFiltro(); render();
};
document.addEventListener('click', () => $('#fPanel').classList.remove('open'));

/** Troca (ou inclui) o produto devolvido pela API na lista local e redesenha a tabela. */
function aplicar(p) {
  const i = produtos.findIndex(x => x.id === p.id);
  if (i >= 0) produtos[i] = p; else produtos.push(p);
  produtos.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  render();
}

async function carregar() {
  $('#rows').innerHTML = '<tr class="empty-row"><td colspan="8">Carregando…</td></tr>';
  try {
    const [prods, cats, cfg] = await Promise.all([api('/produtos?situacao=todos'), api('/categorias'), api('/configuracoes')]);
    produtos = prods; categorias = cats; minPadrao = cfg.estoqueMinimoPadrao;
    render();
    carregarSugestoes();
  } catch (e) {
    $('#rows').innerHTML = `<tr class="empty-row"><td colspan="8">${esc(e.message)}</td></tr>`;
  }
}

async function carregarSugestoes() {
  try {
    const lista = await api('/estoque/sugestoes-minimo');
    sugestoes = new Map(lista.map(x => [x.produtoId, x]));
    render();
  } catch (e) { /* sem sugestões, a tela continua funcionando normalmente */ }
}

/* ---------- cadastro / edição (nome, categoria, código, estoque mínimo) ---------- */
function productForm(p = {}) {
  const catId = p.categoria ? p.categoria.id : null;
  return `<div class="field"><label>Nome</label><input id="fName" value="${esc(p.nome || '')}"></div>
    <div class="field"><label>Categoria</label><select id="fCat">${categorias.map(c => `<option value="${c.id}" ${c.id === catId ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></div>
    <div class="field"><label>Código (opcional)</label><input id="fCode" value="${esc(p.codigo || '')}" placeholder="Gerado automaticamente se vazio">
      <div class="hint">Se você não informar, o sistema gera um código.</div></div>
    <div class="field"><label>Estoque mínimo (opcional)</label><input id="fMin" type="number" min="0" step="1" value="${p.estoqueMinimo ?? ''}" placeholder="Padrão: ${minPadrao} (Configurações)">
      <div class="hint">Em branco = usa o padrão das Configurações.</div>${p.id ? blocoSugestao(p) : ''}</div>`;
}
async function saveProduct(ov, p) {
  const nome = $('#fName', ov).value.trim();
  if (!nome) { toast('Informe o nome do produto'); return false; }
  const body = { nome, categoriaId: +$('#fCat', ov).value };
  const codigo = $('#fCode', ov).value.trim();
  if (codigo) body.codigo = codigo; // em branco: na criação o back gera; na edição mantém o atual
  const minRaw = $('#fMin', ov).value.trim();
  body.estoqueMinimo = minRaw === '' ? null : Math.max(0, parseInt(minRaw, 10) || 0);
  try {
    const r = p ? await api('/produtos/' + p.id, { method: 'PATCH', body }) : await api('/produtos', { method: 'POST', body });
    aplicar(r);
    toast(p ? 'Produto atualizado' : 'Produto cadastrado — registre a primeira entrada');
  } catch (e) { toast(e.message); return false; }
}

/* ---------- registrar entrada ---------- */
function entryModal(p) {
  const ov = openModal({
    title: 'Registrar entrada', confirmText: 'Registrar entrada',
    body: `<div class="info-line"><b>${esc(p.nome)}</b> · estoque atual: <b>${p.quantidade}</b> un</div>
      <div class="field-row">
        <div class="field"><label>Quantidade</label><input id="eQty" type="number" min="1" step="1"></div>
        <div class="field"><label>Custo unitário (R$)</label><input id="eCost" type="number" min="0" step="0.01" value="${p.precoCusto ?? ''}"></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Preço de venda (R$)</label><input id="ePrice" type="number" min="0" step="0.01" value="${p.precoVenda ?? ''}"></div>
        <div class="field"><label>Validade (opcional)</label><input id="eExp" type="date"></div>
      </div>
      <div class="info-line" id="eMargin">Margem calculada: —</div>`,
    onConfirm: async ov => {
      const q = parseInt($('#eQty', ov).value, 10), cost = num($('#eCost', ov).value), price = num($('#ePrice', ov).value);
      const exp = $('#eExp', ov).value || null;
      if (!(q > 0)) { toast('Informe a quantidade'); return false; }
      if (!(cost >= 0) || isNaN(cost)) { toast('Informe o custo unitário'); return false; }
      if (!(price > 0)) { toast('Informe o preço de venda'); return false; }
      const body = { quantidade: q, custoUnitario: money2(cost), precoVenda: money2(price) };
      if (exp) body.validade = exp;
      try {
        aplicar(await api('/produtos/' + p.id + '/entradas', { method: 'POST', body }));
        toast(`Entrada de ${q} un registrada`);
      } catch (e) { toast(e.message); return false; }
    }
  });
  const upd = () => {
    const c = num($('#eCost', ov).value), pr = num($('#ePrice', ov).value);
    $('#eMargin', ov).innerHTML = (pr > 0 && c >= 0) ? `Margem calculada: <b>${((pr - c) / pr * 100).toFixed(1).replace('.', ',')}%</b>` : 'Margem calculada: —';
  };
  $('#eCost', ov).addEventListener('input', upd); $('#ePrice', ov).addEventListener('input', upd); upd();
}

/* ---------- ajuste (perda, quebra, contagem) ---------- */
function adjustModal(p) {
  const ov = openModal({
    title: 'Ajuste de estoque', confirmText: 'Salvar ajuste',
    body: `<div class="info-line"><b>${esc(p.nome)}</b> · estoque atual: <b>${p.quantidade}</b> un</div>
      <div class="field"><label>Motivo</label><select id="aWhy"><option value="perda">Perda</option><option value="quebra">Quebra</option><option value="contagem">Contagem</option></select></div>
      <div class="field"><label id="aLbl">Quantidade perdida</label><input id="aQty" type="number" min="0" step="1"></div>
      <div class="field"><label>Observação (opcional)</label><input id="aNote"></div>`,
    onConfirm: async ov => {
      const why = $('#aWhy', ov).value, n = parseInt($('#aQty', ov).value, 10);
      if (isNaN(n) || n < 0) { toast('Informe a quantidade'); return false; }
      if (why === 'contagem') {
        if (n === p.quantidade) { toast('Nenhuma diferença para ajustar'); return false; }
      } else {
        if (n <= 0) { toast('Informe a quantidade'); return false; }
        if (n > p.quantidade) { toast('Maior que o estoque atual'); return false; }
      }
      const body = { motivo: why.toUpperCase(), quantidade: n }; // PERDA, QUEBRA ou CONTAGEM
      const obs = $('#aNote', ov).value.trim();
      if (obs) body.observacao = obs;
      try {
        aplicar(await api('/produtos/' + p.id + '/ajustes', { method: 'POST', body }));
        toast('Ajuste registrado');
      } catch (e) { toast(e.message); return false; }
    }
  });
  $('#aWhy', ov).onchange = e => { $('#aLbl', ov).textContent = e.target.value === 'contagem' ? 'Quantidade contada' : (e.target.value === 'quebra' ? 'Quantidade quebrada' : 'Quantidade perdida'); };
}

/* ---------- histórico de movimentações do produto (entradas, vendas, ajustes e estornos) ---------- */
const TIPO_MOV = { ENTRADA: 'Entrada', VENDA: 'Venda', AJUSTE: 'Ajuste', ESTORNO: 'Estorno' };
const MOTIVO_AJUSTE = { PERDA: 'Perda', QUEBRA: 'Quebra', CONTAGEM: 'Contagem' };
const LIMITE_HIST = 200;
const dataBR = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';

function detalheMov(m) {
  if (m.tipo === 'ENTRADA') return [m.custoUnitario !== null ? 'custo ' + brl(m.custoUnitario) + '/un' : '', m.validade ? 'validade ' + dataBR(m.validade) : ''].filter(Boolean).join(' · ');
  if (m.tipo === 'VENDA') return m.vendaId ? 'Venda #' + m.vendaId : '';
  if (m.tipo === 'ESTORNO') return m.vendaId ? 'Cancelamento da venda #' + m.vendaId : 'Cancelamento de venda';
  return [MOTIVO_AJUSTE[m.motivo] || '', m.observacao || ''].filter(Boolean).join(' — ');
}

async function historicoModal(p) {
  const ov = openModal({
    title: 'Histórico de movimentações', confirmText: 'Fechar', hideCancel: true,
    body: `<div class="hist-top"><div><b>${esc(p.nome)}</b><small>${esc(p.codigo)} · estoque atual: <b>${p.quantidade} un</b></small></div>
      <div class="fchips hist-filtro">${[['', 'Todas'], ...Object.entries(TIPO_MOV)].map(([v, l], i) =>
        `<button type="button" class="fchip ${i ? '' : 'sel'}" data-t="${v}">${l}</button>`).join('')}</div></div>
      <div class="hist-wrap"><table class="hist"><thead><tr><th>Data</th><th>Tipo</th><th class="r">Qtd</th><th>Por</th><th>Detalhe</th></tr></thead>
      <tbody><tr class="empty-row"><td colspan="5">Carregando…</td></tr></tbody></table></div><small class="hist-nota"></small>`
  });
  $('.modal', ov).classList.add('wide');

  let lista = [];
  const mostrar = tipo => {
    const vis = tipo ? lista.filter(m => m.tipo === tipo) : lista;
    $('.hist tbody', ov).innerHTML = vis.length ? vis.map(m => `<tr>
        <td>${new Date(m.criadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</td>
        <td><span class="mov ${m.tipo.toLowerCase()}">${TIPO_MOV[m.tipo]}</span></td>
        <td class="r q ${m.quantidade < 0 ? 'neg' : 'pos'}">${m.quantidade > 0 ? '+' : ''}${m.quantidade}</td>
        <td>${esc(m.usuario.nome)}</td><td class="det">${esc(detalheMov(m))}</td></tr>`).join('')
      : `<tr class="empty-row"><td colspan="5">${lista.length ? 'Nenhuma movimentação deste tipo' : 'Nenhuma movimentação registrada'}</td></tr>`;
  };
  $('.hist-filtro', ov).onclick = e => {
    const b = e.target.closest('.fchip'); if (!b) return;
    $$('.hist-filtro .fchip', ov).forEach(x => x.classList.toggle('sel', x === b));
    mostrar(b.dataset.t);
  };

  try {
    lista = await api(`/estoque/movimentacoes?produtoId=${p.id}&limite=${LIMITE_HIST}`);
    mostrar('');
    if (lista.length === LIMITE_HIST) $('.hist-nota', ov).textContent = `Mostrando as ${LIMITE_HIST} movimentações mais recentes.`;
  } catch (e) {
    $('.hist tbody', ov).innerHTML = `<tr class="empty-row"><td colspan="5">${esc(e.message)}</td></tr>`;
  }
}

/* ---------- inativar (UC05 – excluir produto) / reativar ---------- */
function inativarModal(p) {
  openModal({
    title: 'Inativar produto', confirmText: 'Inativar', cancelText: 'Voltar',
    body: `<p style="line-height:1.6">Inativar <b>${esc(p.nome)}</b>?</p>
      <div class="info-line" style="margin-top:12px">O produto deixa de aparecer no Caixa, nos alertas e no Dashboard.
      O histórico de vendas e os relatórios continuam. Você pode reativá-lo depois pelo filtro <b>Status → Inativo</b>.
      ${p.quantidade > 0 ? `<br><br>Ele ainda tem <b>${p.quantidade} un</b> em estoque.` : ''}</div>`,
    onConfirm: async () => {
      try {
        aplicar(await api(`/produtos/${p.id}/inativar`, { method: 'PATCH' }));
        toast('Produto inativado');
      } catch (e) { toast(e.message); return false; }
    }
  });
}
async function reativar(p) {
  try {
    aplicar(await api(`/produtos/${p.id}/reativar`, { method: 'PATCH' }));
    toast('Produto reativado');
  } catch (e) { toast(e.message); }
}

$('#add').onclick = () => {
  if (!categorias.length) return toast('Categorias não carregadas. Recarregue a página.');
  openModal({ title: 'Adicionar produto', body: productForm(), onConfirm: ov => saveProduct(ov, null) });
};
$('#rows').onclick = e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const p = produtos.find(x => x.id === +b.dataset.id); if (!p) return;
  if (b.dataset.a === 'in') entryModal(p);
  else if (b.dataset.a === 'adj') adjustModal(p);
  else if (b.dataset.a === 'off') inativarModal(p);
  else if (b.dataset.a === 'on') reativar(p);
  else if (b.dataset.a === 'hist') historicoModal(p);
  else {
    const ov = openModal({ title: 'Editar produto', body: productForm(p), onConfirm: ov => saveProduct(ov, p) });
    const usar = $('[data-usar]', ov);
    if (usar) usar.onclick = () => { $('#fMin', ov).value = usar.dataset.usar; $('#fMin', ov).focus(); toast('Sugestão aplicada no campo. Clique em Salvar para confirmar.'); };
  }
};
$('#q').addEventListener('input', render);
botaoFiltro();
carregar();
