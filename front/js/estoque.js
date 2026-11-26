renderSidebar('estoque');
$('#sIcon').innerHTML = ICONS.search;
$('#fBtn').innerHTML = ICONS.filter + 'Filtros';

let status = 'todos';
let produtos = [];   // vêm da API (GET /produtos)
let categorias = []; // vêm da API (GET /categorias)
let minPadrao = 10;  // vem da API (GET /configuracoes)

const pct = m => m === null ? '—' : String(Math.round(m)).padStart(2, '0') + '%';
const num = v => parseFloat(String(v).replace(',', '.'));
const money2 = n => Math.round(n * 100) / 100;

function render() {
  const t = $('#q').value.trim().toLowerCase();
  const list = produtos.filter(p =>
    (!t || p.nome.toLowerCase().includes(t) || p.categoria.nome.toLowerCase().includes(t) || p.codigo.toLowerCase().includes(t)) &&
    (status === 'todos' || p.status === status));
  $('#rows').innerHTML = list.length ? list.map(p => `<tr><td>${esc(p.nome)}</td><td>${esc(p.categoria.nome)}</td><td class="code">${esc(p.codigo)}</td>
      <td>${p.quantidade}</td><td>${p.estoqueMinimoEfetivo}</td><td>${pct(p.margem)}</td>
      <td><span class="badge ${p.status}">${STATUS_LABEL[p.status]}</span></td>
      <td class="r"><div class="row-actions">
        <button class="btn sm primary" data-a="in" data-id="${p.id}">Registrar entrada</button>
        <button class="btn sm" data-a="adj" data-id="${p.id}">Ajuste</button>
        <button class="icon-btn" data-a="edit" data-id="${p.id}" title="Editar">${ICONS.edit}</button></div></td></tr>`).join('')
    : '<tr class="empty-row"><td colspan="8">Nenhum produto encontrado</td></tr>';
}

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
    const [prods, cats, cfg] = await Promise.all([api('/produtos'), api('/categorias'), api('/configuracoes')]);
    produtos = prods; categorias = cats; minPadrao = cfg.estoqueMinimoPadrao;
    render();
  } catch (e) {
    $('#rows').innerHTML = `<tr class="empty-row"><td colspan="8">${esc(e.message)}</td></tr>`;
  }
}

/* ---------- cadastro / edição (nome, categoria, código, estoque mínimo) ---------- */
function productForm(p = {}) {
  const catId = p.categoria ? p.categoria.id : null;
  return `<div class="field"><label>Nome</label><input id="fName" value="${esc(p.nome || '')}"></div>
    <div class="field"><label>Categoria</label><select id="fCat">${categorias.map(c => `<option value="${c.id}" ${c.id === catId ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></div>
    <div class="field"><label>Código (opcional)</label><input id="fCode" value="${esc(p.codigo || '')}" placeholder="Gerado automaticamente se vazio">
      <div class="hint">Se você não informar, o sistema gera um código.</div></div>
    <div class="field"><label>Estoque mínimo (opcional)</label><input id="fMin" type="number" min="0" step="1" value="${p.estoqueMinimo ?? ''}" placeholder="Padrão: ${minPadrao} (Configurações)">
      <div class="hint">Em branco = usa o padrão das Configurações.</div></div>`;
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

$('#add').onclick = () => {
  if (!categorias.length) return toast('Categorias não carregadas. Recarregue a página.');
  openModal({ title: 'Adicionar produto', body: productForm(), onConfirm: ov => saveProduct(ov, null) });
};
$('#rows').onclick = e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const p = produtos.find(x => x.id === +b.dataset.id); if (!p) return;
  if (b.dataset.a === 'in') entryModal(p);
  else if (b.dataset.a === 'adj') adjustModal(p);
  else openModal({ title: 'Editar produto', body: productForm(p), onConfirm: ov => saveProduct(ov, p) });
};
$('#q').addEventListener('input', render);
setupFilter('#fBtn', [['todos', 'Todos'], ['critico', 'Crítico'], ['baixo', 'Baixo'], ['ok', 'Ok']], v => { status = v; render(); });
carregar();
