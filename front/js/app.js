/* Empório Uni – funções de interface compartilhadas por todas as telas */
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

/* ---------- utilidades ---------- */
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Data local no formato AAAA-MM-DD (usado nos filtros de período). */
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const STATUS_LABEL = { critico: 'Crítico', baixo: 'Baixo', ok: 'Ok' };

/* ---------- sessão (os dados vêm da API, veja js/api.js) ---------- */
function currentUser() { return getSessionUser(); }
function logout() { clearSession(); }

// Remove do navegador o "banco" de exemplo do front antigo (antes da API), se ainda existir.
try { localStorage.removeItem('emporio-db-v6'); localStorage.removeItem('emporio-session'); } catch (e) {}
