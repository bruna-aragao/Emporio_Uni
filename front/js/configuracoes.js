renderSidebar('configuracoes');
const fields = { nomeLoja: '#nome', cnpj: '#cnpj', endereco: '#end', estoqueMinimoPadrao: '#min', prazoReposicaoDias: '#prazo' };
let cfg = { nomeLoja: '', cnpj: '', endereco: '', estoqueMinimoPadrao: 10, prazoReposicaoDias: 7, notificacaoEmail: true }; // vem da API

function load() {
  Object.entries(fields).forEach(([k, sel]) => { $(sel).value = cfg[k] ?? ''; });
  $('#mail').classList.toggle('on', cfg.notificacaoEmail !== false);
}
async function carregar() {
  try { cfg = await api('/configuracoes'); load(); }
  catch (e) { toast(e.message); }
}

$('#mail').onclick = () => $('#mail').classList.toggle('on');
$('#cnpj').addEventListener('input', e => {
  let v = e.target.value.replace(/\D/g, '').slice(0, 14);
  v = v.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
       .replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
  e.target.value = v;
});
$('#save').onclick = async () => {
  const min = parseInt($('#min').value, 10);
  const prazo = parseInt($('#prazo').value, 10);
  const body = {
    nomeLoja: $('#nome').value.trim(), cnpj: $('#cnpj').value, endereco: $('#end').value.trim(),
    estoqueMinimoPadrao: isNaN(min) || min < 0 ? 10 : min,
    prazoReposicaoDias: isNaN(prazo) ? 7 : Math.min(90, Math.max(1, prazo)), notificacaoEmail: $('#mail').classList.contains('on')
  };
  const btn = $('#save'); btn.disabled = true;
  try {
    cfg = await api('/configuracoes', { method: 'PUT', body });
    load();
    $('#msg').innerHTML = '<span class="i" style="background:#d1fae5;color:#059669">✓</span>Alterações salvas. O novo mínimo padrão vale para produtos sem mínimo próprio.';
    toast('Configurações salvas');
  } catch (e) { toast(e.message); }
  finally { btn.disabled = false; }
};
$('#cancel').onclick = () => {
  load();
  $('#msg').innerHTML = '<span class="i">i</span>Alterações não salvas. Salve para aplicar as mudanças.';
};
carregar();
