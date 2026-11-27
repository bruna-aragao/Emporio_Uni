renderSidebar('colaboradores');
$('#sIcon').innerHTML = ICONS.search;
$('#fBtn').innerHTML = ICONS.filter + 'Filtros';
$('#perm').innerHTML = ICONS.shield.replace('<svg', '<svg width="18" height="18"') + 'Permissões por Cargo';

let status = 'todos';
let usuarios = []; // vêm da API (GET /usuarios)
const ROLES = ['Gerente', 'Vendedor'];
const cargo = perfil => ROLE_LABEL[perfil] || perfil;                  // GERENTE -> Gerente
const perfilDe = rotulo => rotulo === 'Gerente' ? 'GERENTE' : 'VENDEDOR'; // Gerente -> GERENTE

function render() {
  const t = $('#q').value.trim().toLowerCase();
  const list = usuarios.filter(p =>
    (!t || p.nome.toLowerCase().includes(t) || p.email.toLowerCase().includes(t) || cargo(p.perfil).toLowerCase().includes(t)) &&
    (status === 'todos' || (status === 'ativo') === p.ativo));
  $('#rows').innerHTML = list.length ? list.map(p => `<tr>
    <td>${esc(p.nome)}</td><td>${esc(p.email)}</td><td>${cargo(p.perfil)}</td>
    <td><span class="badge ${p.ativo ? 'ativo' : 'inativo'}">${p.ativo ? 'Ativo' : 'Inativo'}</span></td>
    <td class="r"><button class="icon-btn" data-id="${p.id}" title="Editar">${ICONS.edit}</button></td></tr>`).join('')
    : '<tr class="empty-row"><td colspan="5">Nenhum colaborador encontrado</td></tr>';
}

async function carregar() {
  $('#rows').innerHTML = '<tr class="empty-row"><td colspan="5">Carregando…</td></tr>';
  try {
    usuarios = await api('/usuarios');
    render();
  } catch (e) {
    $('#rows').innerHTML = `<tr class="empty-row"><td colspan="5">${esc(e.message)}</td></tr>`;
  }
}

function form(p) {
  const n = !p; p = p || { perfil: 'VENDEDOR', ativo: true };
  return `<div class="field"><label>Nome</label><input id="fName" value="${esc(p.nome || '')}"></div>
    <div class="field"><label>E-mail</label><input id="fMail" type="email" value="${esc(p.email || '')}" placeholder="nome@empresa.com"></div>
    <div class="field"><label>Senha</label><input id="fPass" type="password" autocomplete="new-password" placeholder="${n ? 'Mínimo de 6 caracteres' : 'Deixe em branco para manter a atual'}"></div>
    <div class="field-row">
      <div class="field"><label>Cargo</label><select id="fRole">${ROLES.map(r => `<option ${r === cargo(p.perfil) ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
      <div class="field"><label>Status</label><select id="fAct"><option value="1" ${p.ativo ? 'selected' : ''}>Ativo</option><option value="0" ${!p.ativo ? 'selected' : ''}>Inativo</option></select></div>
    </div>`;
}

async function save(ov, p) {
  const nome = $('#fName', ov).value.trim(), email = $('#fMail', ov).value.trim().toLowerCase(), senha = $('#fPass', ov).value;
  if (!nome) { toast('Informe o nome'); return false; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('Informe um e-mail válido'); return false; }
  if (!p && senha.length < 6) { toast('A senha deve ter ao menos 6 caracteres'); return false; }
  if (p && senha && senha.length < 6) { toast('A senha deve ter ao menos 6 caracteres'); return false; }

  const body = { nome, email, perfil: perfilDe($('#fRole', ov).value), ativo: $('#fAct', ov).value === '1' };
  if (senha) body.senha = senha; // em branco na edição = mantém a senha atual

  try {
    const r = p ? await api('/usuarios/' + p.id, { method: 'PATCH', body }) : await api('/usuarios', { method: 'POST', body });
    const i = usuarios.findIndex(u => u.id === r.id);
    if (i >= 0) usuarios[i] = r; else usuarios.push(r);
    usuarios.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    render();
    toast(p ? 'Colaborador atualizado' : 'Colaborador adicionado');

    // Editou o próprio cadastro: atualiza nome e e-mail no menu.
    const eu = currentUser();
    if (p && eu && eu.id === r.id) { await apiMe(); renderSidebar('colaboradores'); }
  } catch (e) { toast(e.message); return false; }
}

$('#add').onclick = () => openModal({ title: 'Adicionar colaborador', body: form(), onConfirm: ov => save(ov, null) });
$('#rows').onclick = e => {
  const b = e.target.closest('[data-id]'); if (!b) return;
  const p = usuarios.find(u => u.id === +b.dataset.id); if (!p) return;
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
carregar();
