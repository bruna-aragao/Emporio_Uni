renderSidebar('configuracoes');
const fields = { nome: '#nome', cnpj: '#cnpj', end: '#end', min: '#min' };

function load() {
  const c = DB.config;
  Object.entries(fields).forEach(([k, sel]) => { $(sel).value = c[k] ?? ''; });
  $('#mail').classList.toggle('on', c.mail !== false);
}
$('#mail').onclick = () => $('#mail').classList.toggle('on');
$('#cnpj').addEventListener('input', e => {
  let v = e.target.value.replace(/\D/g, '').slice(0, 14);
  v = v.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
       .replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
  e.target.value = v;
});
$('#save').onclick = () => {
  const min = parseInt($('#min').value, 10);
  DB.config = { nome: $('#nome').value, cnpj: $('#cnpj').value, end: $('#end').value,
    min: isNaN(min) || min < 0 ? 10 : min, mail: $('#mail').classList.contains('on') };
  saveDB(); load();
  $('#msg').innerHTML = '<span class="i" style="background:#d1fae5;color:#059669">✓</span>Alterações salvas. O novo mínimo padrão vale para produtos sem mínimo próprio.';
  toast('Configurações salvas');
};
$('#cancel').onclick = () => {
  load();
  $('#msg').innerHTML = '<span class="i">i</span>Alterações não salvas. Salve para aplicar as mudanças.';
};
load();
