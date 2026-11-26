/* Empório Uni – acesso à API (um único ponto para todas as telas) */

// Para apontar para outro endereço, defina window.EMPORIO_API_URL antes de carregar este arquivo.
const API_URL = window.EMPORIO_API_URL || 'http://localhost:3000/api';
const TOKEN_KEY = 'emporio-token', USER_KEY = 'emporio-user';
const ROLE_LABEL = { GERENTE: 'Gerente', VENDEDOR: 'Vendedor' };

class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

/* ---------- sessão (token + dados do usuário) ---------- */
function getToken() { try { return localStorage.getItem(TOKEN_KEY); } catch (e) { return null; } }
function saveSession(token, u) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(u));
  } catch (e) {}
}
function clearSession() {
  try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); } catch (e) {}
}
/** Usuário logado no formato que as telas já usam: { id, name, email, role: 'Gerente' | 'Vendedor' } */
function getSessionUser() {
  try {
    if (!getToken()) return null;
    const u = JSON.parse(localStorage.getItem(USER_KEY));
    if (!u) return null;
    return { id: u.id, name: u.nome, email: u.email, role: ROLE_LABEL[u.perfil] || 'Vendedor', active: true };
  } catch (e) { return null; }
}

/* ---------- chamada genérica ---------- */
async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && getToken()) headers['Authorization'] = 'Bearer ' + getToken();

  let res;
  try {
    res = await fetch(API_URL + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch (e) {
    throw new ApiError('Não foi possível conectar ao servidor.', 0);
  }

  let data = null;
  try { data = await res.json(); } catch (e) { /* resposta sem corpo */ }

  if (!res.ok) {
    // Sessão expirada ou usuário inativado: volta para o login.
    if (res.status === 401 && auth) {
      clearSession();
      if (!/(^|\/)(index\.html)?$/.test(location.pathname)) location.replace('index.html');
    }
    const msg = data && data.message ? [].concat(data.message).join(' ') : 'Erro ' + res.status;
    throw new ApiError(msg, res.status);
  }
  return data;
}

/* ---------- autenticação ---------- */
async function apiLogin(email, senha) {
  const r = await api('/auth/login', { method: 'POST', body: { email, senha }, auth: false });
  saveSession(r.accessToken, r.usuario);
  return getSessionUser();
}
/** Confere a sessão no servidor e atualiza nome, e-mail e perfil guardados. */
async function apiMe() {
  const u = await api('/auth/me');
  try { localStorage.setItem(USER_KEY, JSON.stringify(u)); } catch (e) {}
  return getSessionUser();
}
