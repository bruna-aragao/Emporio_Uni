renderSidebar('colaboradores');
$('#sIcon').innerHTML = ICONS.search;
$('#fBtn').innerHTML = ICONS.filter + 'Filtros';
$('#perm').innerHTML = ICONS.shield.replace('<svg', '<svg width="18" height="18"') + 'Permissões por Cargo';

let status = 'todos';
const ROLES = ['Gerente', 'Vendedor'];

function render() {
  const t = $('#q').value.trim().toLowerCase();
  const list = DB.users.filter(p =>
    (!t || p.name.toLowerCase().includes(t) || p.email.toLowerCase().includes(t) || p.role.toLowerCase().includes(t)) &&
    (status === 'todos' || (status === 'ativo') === p.active));
  $('#rows').innerHTML = list.length ? list.map(p => `<tr>
    <td>${esc(p.name)}</td><td>${esc(p.email)}</td><td>${p.role}</td>
    <td><span class="badge ${p.active ? 'ativo' : 'inativo'}">${p.active ? 'Ativo' : 'Inativo'}</span></td>
    <td class="r"><button class="icon-btn" data-id="${p.id}" title="Editar">${ICONS.edit}</button></td></tr>`).join('')
    : '<tr class="empty-row"><td colspan="5">Nenhum colaborador encontrado</td></tr>';
}

function form(p) {
  const n = !p; p = p || { active: true };
  return `<div class="field"><label>Nome</label><input id="fName" value="${esc(p.name || '')}"></div>
    <div class="field"><label>E-mail</label><input id="fMail" type="email" value="${esc(p.email || '')}" placeholder="nome@empresa.com"></div>
    <div class="field"><label>Senha</label><input id="fPass" type="password" autocomplete="new-password" placeholder="${n ? 'Mínimo de 6 caracteres' : 'Deixe em branco para manter a atual'}"></div>
    <div class="field-row">
      <div class="field"><label>Cargo</label><select id="fRole">${ROLES.map(r => `<option ${r === p.role ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
      <div class="field"><label>Status</label><select id="fAct"><option value="1" ${p.active ? 'selected' : ''}>Ativo</option><option value="0" ${!p.active ? 'selected' : ''}>Inativo</option></select></div>
    </div>`;
}
function save(ov, p) {
  const name = $('#fName', ov).value.trim(), email = $('#fMail', ov).value.trim().toLowerCase(), pass = $('#fPass', ov).value;
  if (!name) { toast('Informe o nome'); return false; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('Informe um e-mail válido'); return false; }
  if (DB.users.some(u => u.email.toLowerCase() === email && u !== p)) { toast('Este e-mail já está cadastrado'); return false; }
  if (!p && pass.length < 6) { toast('A senha deve ter ao menos 6 caracteres'); return false; }
  if (p && pass && pass.length < 6) { toast('A senha deve ter ao menos 6 caracteres'); return false; }
  const data = { name, email, role: $('#fRole', ov).value, active: $('#fAct', ov).value === '1' };
  if (p) { const old = p.email; Object.assign(p, data); if (pass) p.password = pass;
    try { if (localStorage.getItem(SESSION_KEY) === old) localStorage.setItem(SESSION_KEY, email); } catch (e) {} }
  else DB.users.push({ id: DB.nextId++, ...data, password: pass });
  saveDB(); render(); toast(p ? 'Colaborador atualizado' : 'Colaborador adicionado');
}

$('#add').onclick = () => openModal({ title: 'Adicionar colaborador', body: form(), onConfirm: ov => save(ov, null) });
$('#rows').onclick = e => {
  const b = e.target.closest('[data-id]'); if (!b) return;
  const p = DB.users.find(u => u.id === +b.dataset.id);
  openModal({ title: 'Editar colaborador', body: form(p), onConfirm: ov => save(ov, p) });
};

const PERMS = [['Caixa (vender)', 1, 1], ['Dashboard', 0, 1], ['Estoque', 0, 1], ['Colaboradores', 0, 1], ['Lucratividade', 0, 1], ['Configurações', 0, 1]];
$('#perm').onclick = () => openModal({
  title: 'Permissões por Cargo', hideCancel: true, confirmText: 'Fechar',
  body: `<table class="tbl small" style="width:100%"><thead><tr><th>Módulo</th><th>Vendedor</th><th>Gerente</th></tr></thead><tbody>` +
    PERMS.map(r => `<tr><td>${r[0]}</td>${r.slice(1).map(v => `<td>${v ? '✔' : '—'}</td>`).join('')}</tr>`).join('') + `</tbody></table>`
});

$('#q').addEventListener('input', render);
setupFilter('#fBtn', [['todos', 'Todos'], ['ativo', 'Ativos'], ['inativo', 'Inativos']], v => { status = v; render(); });
render();
