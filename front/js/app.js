document.documentElement.style.zoom = "0.9"; // zoom fixo em todas as telas
/* Empório Uni – shared UI + dados de exemplo */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const brl = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const ICONS = {
  cash: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 6h18v12H3zm2 2v8h14V8zm7 1a3 3 0 110 6 3 3 0 010-6zM1 9v10h18v2H1z"/></svg>',
  dash: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h8v10H3zm10 0h8v6h-8zM3 15h8v6H3zm10-4h8v10h-8z"/></svg>',
  stock: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 20h18v2H3zm2-4h14v2H5zm2-4h10v2H7zm9.5-9l1.4 1.4-3.6 3.6H17V9H8V0h2v5.6z" transform="translate(0 1)"/></svg>',
  people: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 11a3 3 0 100-6 3 3 0 000 6zM8 11a3 3 0 100-6 3 3 0 000 6zm0 2c-2.3 0-7 1.2-7 3.5V19h14v-2.5C15 14.2 10.3 13 8 13zm8 0c-.3 0-.6 0-1 .1 1.2.9 2 2 2 3.400V19h6v-2.500c0-2.300-4.700-3.500-7-3.500z"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h2v16h16v2H3zm4 8h3v7H7zm5-5h3v12h-3zm5 7h3v5h-3z"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.4 13a7.800 7.800 0 000-2l2.100-1.600-2-3.500-2.500 1a7.500 7.500 0 00-1.700-1L15 3h-4l-.4 2.900a7.500 7.500 0 00-1.700 1l-2.500-1-2 3.500L6.600 11a7.800 7.800 0 000 2l-2.100 1.600 2 3.500 2.500-1c.5.400 1.100.7 1.700 1L11 21h4l.4-2.900c.6-.3 1.200-.6 1.700-1l2.500 1 2-3.500zM13 15.500a3.500 3.500 0 110-7 3.500 3.500 0 010 7z"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 12a4 4 0 100-8 4 4 0 000 8zm0 2c-3 0-8 1.500-8 4v2h16v-2c0-2.500-5-4-8-4z"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7h12M19 7h2M3 17h2M9 17h12"/><circle cx="17" cy="7" r="2"/><circle cx="7" cy="17" r="2"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.500 3.500a2.100 2.100 0 013 3L7 19l-4 1 1-4z"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
  cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.500"/><circle cx="18" cy="20" r="1.500"/><path d="M2 3h3l2.700 12.500h10.800L21 7H6"/></svg>'
};

const LOGO_SVG = '<svg viewBox="0 0 32 32" fill="none" stroke="#0b9ed9" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="27" r="1.600" fill="#0b9ed9"/><circle cx="23" cy="27" r="1.600" fill="#0b9ed9"/><path d="M3 5h4l3 15h14l3-11H8"/><path d="M11 12h14M12 16h12" stroke-width="1.600"/></svg>';

/* ---------- sidebar ---------- */
const ACCESS = {
  Gerente: ['caixa', 'dashboard', 'estoque', 'colaboradores', 'lucratividade', 'configuracoes'],
  Vendedor: ['caixa']
};
function renderSidebar(active) {
  const me = currentUser();
  if (!me) { location.replace('index.html'); return; }
  const allowed = ACCESS[me.role] || ['caixa'];
  if (!allowed.includes(active)) { location.replace('caixa.html'); return; }
  const items = [
    ['dashboard', 'Dashboard', 'dash'],
    ['estoque', 'Estoque', 'stock'],
    ['colaboradores', 'Colaboradores', 'people'],
    ['lucratividade', 'Lucratividade', 'chart']
  ].filter(i => allowed.includes(i[0]));
  $('#sidebar').innerHTML = `
    <a class="brand" href="caixa.html"><div class="logo">${LOGO_SVG}</div><span>EMPÓRIO UNI</span></a>
    <nav class="nav">
      <a class="nav-caixa" href="caixa.html">${ICONS.cash.replace('<svg','<svg width="24" height="24"')}Caixa</a>
      ${items.length ? '<div class="nav-label">Gestão</div>' : ''}
      ${items.map(([id, label, ic]) =>
        `<a class="item ${active === id ? 'active' : ''}" href="${id}.html">${ICONS[ic]}${label}</a>`).join('')}
    </nav>
    <div class="user">
      <div class="user-menu" id="userMenu"><button id="logout">Sair</button></div>
      <button class="user-btn" id="userBtn" title="Clique para sair">
        <div class="avatar">${ICONS.user}</div>
        <div class="info"><b>${esc(me.name)}</b><small>${esc(me.email)}</small></div>
      </button>
      ${allowed.includes('configuracoes') ? `<a href="configuracoes.html" title="Configurações">${ICONS.gear}</a>` : ''}
    </div>`;
  $('#userBtn').onclick = e => { e.stopPropagation(); $('#userMenu').classList.toggle('open'); };
  document.addEventListener('click', () => $('#userMenu') && $('#userMenu').classList.remove('open'));
  $('#logout').onclick = () => { logout(); location.href = 'index.html'; };

  // Confere a sessão no servidor. Se expirou, o api() já volta para o login; se o perfil mudou, recarrega.
  apiMe().then(u => { if (u && (u.role !== me.role || u.name !== me.name || u.email !== me.email)) location.reload(); }).catch(() => {});
}

/* ---------- toast / modal ---------- */
function toast(msg) {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2200);
}

function openModal({ title, body, confirmText = 'Salvar', cancelText = 'Cancelar', onConfirm, hideCancel }) {
  const ov = document.createElement('div');
  ov.className = 'overlay open';
  ov.innerHTML = `<div class="modal" role="dialog"><h3>${title}</h3><div class="mbody">${body}</div>
    <div class="actions">${hideCancel ? '' : `<button class="btn" data-x>${cancelText}</button>`}
    <button class="btn primary" data-ok>${confirmText}</button></div></div>`;
  document.body.appendChild(ov);
  const close = () => ov.remove();
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  const x = $('[data-x]', ov); if (x) x.onclick = close;
  // onConfirm pode ser assíncrono (chamadas à API): o modal só fecha se ele não devolver false.
  $('[data-ok]', ov).onclick = async () => {
    const ok = $('[data-ok]', ov);
    if (ok.disabled) return;
    ok.disabled = true;
    let r;
    try { r = onConfirm ? await onConfirm(ov) : undefined; }
    catch (e) { toast(e.message || 'Erro inesperado'); r = false; }
    ok.disabled = false;
    if (r !== false) close();
  };
  ov.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); $('[data-ok]', ov).click(); } if (e.key === 'Escape') close(); });
  const first = $('input,select', ov); if (first) first.focus();
  return ov;
}

/* dropdown de filtro genérico */
function setupFilter(btnSel, options, onPick) {
  const btn = $(btnSel), wrap = btn.parentElement;
  const dd = document.createElement('div'); dd.className = 'dropdown';
  dd.innerHTML = options.map((o, i) => `<button data-v="${o[0]}" class="${i === 0 ? 'sel' : ''}">${o[1]}</button>`).join('');
  wrap.appendChild(dd);
  btn.onclick = e => { e.stopPropagation(); dd.classList.toggle('open'); };
  dd.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('button', dd).forEach(x => x.classList.toggle('sel', x === b));
    dd.classList.remove('open'); onPick(b.dataset.v);
  };
  document.addEventListener('click', () => dd.classList.remove('open'));
}

/* ---------- banco local (localStorage) ---------- */
const DB_KEY = 'emporio-db-v6', SESSION_KEY = 'emporio-session';
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
function daysUntil(s) {
  if (!s) return null;
  const a = new Date(s + 'T00:00:00'), b = new Date(); b.setHours(0, 0, 0, 0);
  return Math.round((a - b) / 864e5);
}
function seedDB() {
  const P = (id, name, cat, code, min, qty, cost, price, expiry) => ({ id, name, cat, code, min, qty, cost, price, expiry });
  return {
    config: { nome: '', cnpj: '', end: '', min: 10, mail: true },
    nextId: 100,
    moves: [],
    products: [
      P(1, 'Sabão em Pó 1kg', 'Produto de Limpeza', '7891000100158', 10, 5, 11.64, 12.00, null),
      P(2, 'Feijão Carioca 1kg', 'Mercearia', '7891000100110', 10, 4, 8.01, 8.90, null),
      P(3, 'Café Torrado 500g', 'Mercearia', '7891000100127', null, 10, 19.00, 20.00, null),
      P(4, 'Refrigerante Cola 2L', 'Bebidas', '7891000100134', 15, 11, 8.50, 10.00, null),
      P(5, 'Refrigerante Guaraná 2L', 'Bebidas', '7891000100141', null, 21, 7.60, 9.50, null),
      P(6, 'Arroz 5Kg', 'Mercearia', '7891000100103', null, 40, 4.70, 5.60, null),
      P(7, 'Leite Integral 1L', 'Laticínios', '7891000100165', null, 12, 4.30, 5.20, addDays(2)),
      P(8, 'Iogurte Natural 170g', 'Laticínios', '7891000100172', null, 18, 2.60, 3.40, addDays(3)),
      P(9, 'Queijo Mussarela 500g', 'Laticínios', '7891000100189', null, 6, 20.00, 24.90, addDays(7)),
      P(10, 'Água 1,5L', 'Bebidas', '7891000100196', null, 60, 1.70, 2.50, null),
      P(11, 'Suco Laranja 1L', 'Bebidas', '7891000100202', null, 25, 6.00, 7.80, null)
    ],
    users: [
      { id: 1, name: 'Yelena Belova', email: 'yelena@emporio.com', password: '123456', role: 'Vendedor', active: true },
      { id: 2, name: 'Peter Parker', email: 'peter@emporio.com', password: '123456', role: 'Gerente', active: true },
      { id: 3, name: 'Stephen Strange', email: 'stephen@emporio.com', password: '123456', role: 'Vendedor', active: false }
    ]
  };
}
let DB = null;
try { DB = JSON.parse(localStorage.getItem(DB_KEY)); } catch (e) {}
if (!DB || !DB.products || !DB.users) DB = seedDB();
function saveDB() { try { localStorage.setItem(DB_KEY, JSON.stringify(DB)); } catch (e) {} }

/* sessão — agora vem da API (veja js/api.js) */
function currentUser() { return getSessionUser(); }
function logout() { clearSession(); }

/* regras de produto */
const minOf = p => (p.min === null || p.min === undefined || p.min === '') ? DB.config.min : p.min;
// crítico: até metade do mínimo · baixo: até o mínimo · ok: acima do mínimo
function stockStatus(p) { const m = minOf(p); return p.qty <= m / 2 ? 'critico' : p.qty <= m ? 'baixo' : 'ok'; }
const STATUS_LABEL = { critico: 'Crítico', baixo: 'Baixo', ok: 'Ok' };
// margem = (venda − custo) ÷ venda — sempre calculada
const marginOf = p => (p.price > 0 && p.cost !== null && p.cost !== undefined) ? (p.price - p.cost) / p.price * 100 : null;
function genCode() {
  let n = 100000 + DB.products.length, c;
  do { c = '789' + String(++n).padStart(10, '0'); } while (DB.products.some(p => p.code === c));
  return c;
}
// única porta para alterar quantidade: entrada, venda ou ajuste
function applyMove(p, delta, type, note) {
  p.qty = Math.max(0, p.qty + delta);
  const u = currentUser();
  DB.moves.push({ pid: p.id, type, delta, note: note || '', date: new Date().toISOString(), by: u ? u.email : '' });
  saveDB();
}
