renderSidebar('estoque');
$('#sIcon').innerHTML = ICONS.search;
$('#fBtn').innerHTML = ICONS.filter + 'Filtros';

let status = 'todos';
const CATS = ['Mercearia', 'Bebidas', 'Produto de Limpeza', 'Laticínios', 'Hortifruti', 'Padaria', 'Outros'];
const pct = m => m === null ? '—' : String(Math.round(m)).padStart(2, '0') + '%';
const num = v => parseFloat(String(v).replace(',', '.'));

function render() {
  const t = $('#q').value.trim().toLowerCase();
  const list = DB.products.filter(p =>
    (!t || p.name.toLowerCase().includes(t) || p.cat.toLowerCase().includes(t) || p.code.includes(t)) &&
    (status === 'todos' || stockStatus(p) === status));
  $('#rows').innerHTML = list.length ? list.map(p => {
    const s = stockStatus(p);
    return `<tr><td>${esc(p.name)}</td><td>${esc(p.cat)}</td><td class="code">${esc(p.code)}</td>
      <td>${p.qty}</td><td>${minOf(p)}</td><td>${pct(marginOf(p))}</td>
      <td><span class="badge ${s}">${STATUS_LABEL[s]}</span></td>
      <td class="r"><div class="row-actions">
        <button class="btn sm primary" data-a="in" data-id="${p.id}">Registrar entrada</button>
        <button class="btn sm" data-a="adj" data-id="${p.id}">Ajuste</button>
        <button class="icon-btn" data-a="edit" data-id="${p.id}" title="Editar">${ICONS.edit}</button></div></td></tr>`;
  }).join('') : '<tr class="empty-row"><td colspan="8">Nenhum produto encontrado</td></tr>';
}

/* ---------- cadastro / edição (nome, categoria, código, estoque mínimo) ---------- */
function productForm(p = {}) {
  return `<div class="field"><label>Nome</label><input id="fName" value="${esc(p.name || '')}"></div>
    <div class="field"><label>Categoria</label><select id="fCat">${CATS.map(c => `<option ${c === p.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
    <div class="field"><label>Código (opcional)</label><input id="fCode" value="${esc(p.code || '')}" placeholder="Gerado automaticamente se vazio">
      <div class="hint">Se você não informar, o sistema gera um código.</div></div>
    <div class="field"><label>Estoque mínimo (opcional)</label><input id="fMin" type="number" min="0" step="1" value="${p.min ?? ''}" placeholder="Padrão: ${DB.config.min} (Configurações)">
      <div class="hint">Em branco = usa o padrão das Configurações.</div></div>`;
}
function saveProduct(ov, p) {
  const name = $('#fName', ov).value.trim();
  if (!name) { toast('Informe o nome do produto'); return false; }
  let code = $('#fCode', ov).value.trim();
  if (code && DB.products.some(x => x.code === code && x !== p)) { toast('Já existe um produto com esse código'); return false; }
  const minRaw = $('#fMin', ov).value.trim();
  const min = minRaw === '' ? null : Math.max(0, parseInt(minRaw, 10) || 0);
  if (p) { Object.assign(p, { name, cat: $('#fCat', ov).value, code: code || p.code, min }); }
  else { DB.products.push({ id: DB.nextId++, name, cat: $('#fCat', ov).value, code: code || genCode(), min, qty: 0, cost: null, price: null, expiry: null }); }
  saveDB(); render(); toast(p ? 'Produto atualizado' : 'Produto cadastrado — registre a primeira entrada');
}

/* ---------- registrar entrada ---------- */
function entryModal(p) {
  const ov = openModal({
    title: 'Registrar entrada', confirmText: 'Registrar entrada',
    body: `<div class="info-line"><b>${esc(p.name)}</b> · estoque atual: <b>${p.qty}</b> un</div>
      <div class="field-row">
        <div class="field"><label>Quantidade</label><input id="eQty" type="number" min="1" step="1"></div>
        <div class="field"><label>Custo unitário (R$)</label><input id="eCost" type="number" min="0" step="0.01" value="${p.cost ?? ''}"></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Preço de venda (R$)</label><input id="ePrice" type="number" min="0" step="0.01" value="${p.price ?? ''}"></div>
        <div class="field"><label>Validade (opcional)</label><input id="eExp" type="date"></div>
      </div>
      <div class="info-line" id="eMargin">Margem calculada: —</div>`,
    onConfirm: ov => {
      const q = parseInt($('#eQty', ov).value, 10), cost = num($('#eCost', ov).value), price = num($('#ePrice', ov).value);
      const exp = $('#eExp', ov).value || null;
      if (!(q > 0)) { toast('Informe a quantidade'); return false; }
      if (!(cost >= 0) || isNaN(cost)) { toast('Informe o custo unitário'); return false; }
      if (!(price > 0)) { toast('Informe o preço de venda'); return false; }
      applyMove(p, q, 'entrada', `custo ${cost.toFixed(2)}`);
      p.cost = cost; p.price = price;
      if (exp) p.expiry = (p.expiry && daysUntil(p.expiry) >= 0 && p.expiry < exp) ? p.expiry : exp;
      saveDB(); render(); toast(`Entrada de ${q} un registrada`);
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
    body: `<div class="info-line"><b>${esc(p.name)}</b> · estoque atual: <b>${p.qty}</b> un</div>
      <div class="field"><label>Motivo</label><select id="aWhy"><option value="perda">Perda</option><option value="quebra">Quebra</option><option value="contagem">Contagem</option></select></div>
      <div class="field"><label id="aLbl">Quantidade perdida</label><input id="aQty" type="number" min="0" step="1"></div>
      <div class="field"><label>Observação (opcional)</label><input id="aNote"></div>`,
    onConfirm: ov => {
      const why = $('#aWhy', ov).value, n = parseInt($('#aQty', ov).value, 10);
      if (isNaN(n) || n < 0) { toast('Informe a quantidade'); return false; }
      let delta;
      if (why === 'contagem') delta = n - p.qty;
      else { if (n <= 0) { toast('Informe a quantidade'); return false; } if (n > p.qty) { toast('Maior que o estoque atual'); return false; } delta = -n; }
      if (delta === 0) { toast('Nenhuma diferença para ajustar'); return false; }
      applyMove(p, delta, 'ajuste', why + ($('#aNote', ov).value ? ': ' + $('#aNote', ov).value : ''));
      render(); toast('Ajuste registrado');
    }
  });
  $('#aWhy', ov).onchange = e => { $('#aLbl', ov).textContent = e.target.value === 'contagem' ? 'Quantidade contada' : (e.target.value === 'quebra' ? 'Quantidade quebrada' : 'Quantidade perdida'); };
}

$('#add').onclick = () => openModal({ title: 'Adicionar produto', body: productForm(), onConfirm: ov => saveProduct(ov, null) });
$('#rows').onclick = e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const p = DB.products.find(x => x.id === +b.dataset.id); if (!p) return;
  if (b.dataset.a === 'in') entryModal(p);
  else if (b.dataset.a === 'adj') adjustModal(p);
  else openModal({ title: 'Editar produto', body: productForm(p), onConfirm: ov => saveProduct(ov, p) });
};
$('#q').addEventListener('input', render);
setupFilter('#fBtn', [['todos', 'Todos'], ['critico', 'Crítico'], ['baixo', 'Baixo'], ['ok', 'Ok']], v => { status = v; render(); });
render();
