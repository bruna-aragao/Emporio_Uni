renderSidebar('caixa');
$('#sIcon').innerHTML = ICONS.search;

let cart = [];      // {id, name, price, qty, stock}  (stock = saldo conhecido quando o item foi adicionado)
let discount = 0;   // valor em R$
const q = $('#q'), results = $('#results');
let hl = 0, found = [], buscaSeq = 0, buscaTimer = null, ultimaBusca = '', finalizando = false;
const TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg>';

// Forma de pagamento: texto da tela -> valor da API
const FORMA = { 'Dinheiro': 'DINHEIRO', 'Cartão de débito': 'DEBITO', 'Cartão de crédito': 'CREDITO', 'Pix': 'PIX' };
const PAGTO = { DINHEIRO: 'Dinheiro', DEBITO: 'Cartão de débito', CREDITO: 'Cartão de crédito', PIX: 'Pix' };
const MOTIVOS = ['Erro de digitação', 'Desistência do cliente', 'Produto com defeito', 'Outro'];
const hora = s => new Date(s).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

const inCart = id => { const i = cart.find(c => c.id === id); return i ? i.qty : 0; };
const available = id => { const i = cart.find(c => c.id === id); return i ? i.stock - i.qty : 0; };

function totals() {
  const sub = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const d = Math.min(discount, sub);
  return { sub, d, total: sub - d };
}

function render() {
  const list = $('#cart');
  if (!cart.length) {
    list.innerHTML = `<div class="cart-empty"><div class="ic">${ICONS.cart}</div>
      <b>Nenhum produto no carrinho</b><small>Use a busca acima para encontrar e adicionar produtos</small></div>`;
  } else {
    list.innerHTML = cart.map(i => `
      <div class="cart-item" data-id="${i.id}">
        <div class="ci-main"><b>${esc(i.name)}</b><small>${brl(i.price)} cada</small>
          <div class="qty"><button data-a="dec" ${i.qty <= 1 ? 'disabled' : ''} aria-label="Diminuir">−</button><span>${i.qty}</span><button data-a="inc" ${available(i.id) <= 0 ? 'disabled' : ''} aria-label="Aumentar">+</button></div></div>
        <div class="ci-right"><span class="price">${brl(i.price * i.qty)}</span>
          <button class="trash" data-a="del" title="Remover item" aria-label="Remover item">${TRASH}</button></div>
      </div>`).join('');
  }
  const n = cart.reduce((s, i) => s + i.qty, 0);
  const c = $('#count'); c.style.display = n ? 'inline-block' : 'none'; c.textContent = `${n} ${n > 1 ? 'itens' : 'item'}`;
  const t = totals();
  $('#sub').textContent = brl(t.sub);
  $('#disc').textContent = t.d ? '- ' + brl(t.d) : '—';
  $('#total').textContent = brl(t.total);
  $('#btnCancel').disabled = !cart.length;
  $('#btnDisc').disabled = !cart.length;
  $('#btnFinal').disabled = finalizando || !cart.length || !$('#pay').value;
}

/* escolha de quantidade antes de adicionar */
function askQty(p) {
  const max = p.quantidade - inCart(p.id);
  if (max <= 0) return toast('Sem estoque disponível deste produto');
  const ov = openModal({
    title: 'Quantidade', confirmText: 'Adicionar ao carrinho',
    body: `<div class="info-line"><b>${esc(p.nome)}</b> · ${brl(p.precoVenda)}<br>Disponível: <b>${max}</b> un</div>
      <div class="qty-ctl"><button type="button" data-d="-1" aria-label="Diminuir">−</button><input id="qQty" type="number" min="1" max="${max}" value="1"><button type="button" data-d="1" aria-label="Aumentar">+</button></div>`,
    onConfirm: ov => {
      const n = parseInt($('#qQty', ov).value, 10);
      if (!(n >= 1)) { toast('Informe a quantidade'); return false; }
      if (n > max) { toast(`Máximo disponível: ${max}`); return false; }
      const it = cart.find(c => c.id === p.id);
      if (it) { it.qty += n; it.stock = p.quantidade; }
      else cart.push({ id: p.id, name: p.nome, price: p.precoVenda, qty: n, stock: p.quantidade });
      q.value = ''; render(); q.focus();
    }
  });
  const inp = $('#qQty', ov); inp.select();
  $$('.qty-ctl button', ov).forEach(b => b.onclick = () => {
    inp.value = Math.min(max, Math.max(1, (parseInt(inp.value, 10) || 1) + +b.dataset.d));
  });
}

function select(p) {
  closeResults();
  if (!p || !(p.precoVenda > 0)) return toast('Produto sem preço — registre uma entrada no Estoque');
  askQty(p);
}

function closeResults() { results.classList.remove('open'); }

/* busca na API (a lista de produtos vem do banco) */
async function buscar(v) {
  const seq = ++buscaSeq;
  try {
    const lista = await api('/produtos?q=' + encodeURIComponent(v));
    if (seq !== buscaSeq) return;               // chegou uma resposta de uma busca mais nova: ignora esta
    found = lista.slice(0, 6); hl = 0; ultimaBusca = v;
    results.innerHTML = found.length
      ? found.map((p, i) => {
          const off = !(p.precoVenda > 0) ? 'sem preço' : p.quantidade <= 0 ? 'sem estoque' : '';
          return `<button class="${i === 0 ? 'hl' : ''}" data-i="${i}"><span>${esc(p.nome)}<small>${esc(p.codigo)} · ${p.quantidade} un</small></span><b>${off || brl(p.precoVenda)}</b></button>`;
        }).join('')
      : '<button disabled>Nenhum produto encontrado</button>';
    results.classList.add('open');
  } catch (e) { if (seq === buscaSeq) toast(e.message); }
}
function search() {
  const v = q.value.trim();
  clearTimeout(buscaTimer);
  if (!v) { buscaSeq++; found = []; ultimaBusca = ''; return closeResults(); }
  buscaTimer = setTimeout(() => buscar(v), 200);
}

q.addEventListener('input', search);
q.addEventListener('keydown', async e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    const v = q.value.trim(); if (!v) return;
    clearTimeout(buscaTimer);
    // Resultado já na tela para este texto: usa o item destacado. Senão busca agora (leitor de código de barras).
    if (!(results.classList.contains('open') && ultimaBusca === v)) await buscar(v);
    if (found.length) select(found[hl]);
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); if (!found.length) return; hl = (hl + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length;
    $$('button', results).forEach((b, i) => b.classList.toggle('hl', i === hl));
  }
  if (e.key === 'Escape') closeResults();
});
results.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) select(found[+b.dataset.i]); });
document.addEventListener('click', e => { if (!e.target.closest('.caixa-left')) closeResults(); });

/* + / − / lixeira em cada item */
$('#cart').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const id = +b.closest('.cart-item').dataset.id, it = cart.find(c => c.id === id);
  if (b.dataset.a === 'inc' && available(id) > 0) it.qty++;
  if (b.dataset.a === 'dec' && it.qty > 1) it.qty--;
  if (b.dataset.a === 'del') cart = cart.filter(c => c !== it);
  render();
});

function resetSale() { cart = []; discount = 0; $('#pay').value = ''; render(); }

$('#btnCancel').onclick = () => openModal({
  title: 'Cancelar venda', body: '<p style="line-height:1.6">Cancelar esta venda? Os itens serão removidos</p>',
  confirmText: 'Sim', cancelText: 'Não', onConfirm: () => { resetSale(); toast('Venda cancelada'); }
});

$('#btnDisc').onclick = () => {
  openModal({
    title: 'Aplicar desconto',
    body: `<div class="field"><label>Tipo</label><select id="dType"><option value="v">Valor (R$)</option><option value="p">Percentual (%)</option></select></div>
           <div class="field"><label>Desconto</label><input id="dVal" type="number" min="0" step="0.01" value="0"></div>`,
    confirmText: 'Aplicar',
    onConfirm: ov => {
      const val = parseFloat($('#dVal', ov).value) || 0, sub = totals().sub;
      discount = $('#dType', ov).value === 'p' ? sub * Math.min(val, 100) / 100 : val;
      render();
    }
  });
};

$('#pay').addEventListener('change', render);

/* finalizar: o back confere preço e estoque, grava a venda e baixa o estoque */
$('#btnFinal').onclick = async () => {
  if (finalizando) return;
  const t = totals(), pay = $('#pay').value;
  finalizando = true; render();
  try {
    const v = await api('/vendas', {
      method: 'POST',
      body: {
        itens: cart.map(i => ({ produtoId: i.id, quantidade: i.qty })),
        desconto: Math.round(t.d * 100) / 100,
        formaPagamento: FORMA[pay]
      }
    });
    resetSale(); // limpa já: evita registrar a mesma venda duas vezes
    openModal({
      title: 'Compra finalizada ✔',
      body: `<p style="line-height:1.7">Venda <b>#${v.id}</b><br>Total: <b>${brl(v.total)}</b><br>Pagamento: <b>${esc(pay)}</b></p>`,
      confirmText: 'Nova venda', hideCancel: true
    });
  } catch (e) { toast(e.message); }
  finally { finalizando = false; render(); }
};

/* ---------- vendas de hoje + cancelamento de venda finalizada (UC08) ---------- */
async function loadSales(ov) {
  const hoje = iso(new Date());
  const vendas = await api(`/vendas?de=${hoje}&ate=${hoje}`);
  ov._vendas = vendas;
  $('.mbody', ov).innerHTML = vendas.length
    ? `<table class="tbl small" style="width:100%"><thead><tr><th>Nº</th><th>Hora</th><th>Itens</th><th class="r">Total</th><th>Status</th><th></th></tr></thead><tbody>` +
      vendas.map(v => `<tr><td>#${v.id}</td><td>${hora(v.criadaEm)}</td><td>${v.itens.reduce((s, i) => s + i.quantidade, 0)}</td>
        <td class="r">${brl(v.total)}</td>
        <td><span class="badge ${v.status === 'FINALIZADA' ? 'ativo' : 'inativo'}">${v.status === 'FINALIZADA' ? 'Finalizada' : 'Cancelada'}</span></td>
        <td class="r">${v.status === 'FINALIZADA' ? `<button class="btn sm danger" data-cancel="${v.id}">Cancelar</button>` : ''}</td></tr>`).join('') +
      '</tbody></table>'
    : '<p style="color:#6b7280">Nenhuma venda hoje.</p>';
}

async function openSales() {
  const ov = openModal({ title: 'Vendas de hoje', hideCancel: true, confirmText: 'Fechar', body: '<p>Carregando…</p>' });
  $('.modal', ov).style.maxWidth = '680px';
  try { await loadSales(ov); } catch (e) { $('.mbody', ov).innerHTML = `<p style="color:#dc2626">${esc(e.message)}</p>`; return; }
  ov.addEventListener('click', e => {
    const b = e.target.closest('[data-cancel]'); if (!b) return;
    const v = ov._vendas.find(x => x.id === +b.dataset.cancel); if (!v) return;
    cancelSaleModal(v, () => loadSales(ov).catch(err => toast(err.message)));
  });
}

function cancelSaleModal(v, onDone) {
  const gerente = currentUser().role === 'Gerente';
  openModal({
    title: `Cancelar venda #${v.id}`, confirmText: 'Cancelar venda', cancelText: 'Voltar',
    body: `<div class="info-line">Total: <b>${brl(v.total)}</b> · ${PAGTO[v.formaPagamento] || ''}<br>Os itens voltam ao estoque e a venda deixa de contar nos relatórios.</div>
      <div class="field"><label>Motivo</label><select id="cWhy">${MOTIVOS.map(m => `<option>${m}</option>`).join('')}</select></div>
      ${gerente ? '' : '<div class="field"><label>E-mail do gerente</label><input id="cMail" type="email" autocomplete="off"></div>'}
      <div class="field"><label>${gerente ? 'Sua senha' : 'Senha do gerente'}</label><input id="cPass" type="password" autocomplete="new-password"></div>`,
    onConfirm: async ov => {
      const senha = $('#cPass', ov).value;
      if (!senha) { toast('Informe a senha'); return false; }
      const body = { motivo: $('#cWhy', ov).value, senha };
      if (!gerente) {
        const mail = $('#cMail', ov).value.trim();
        if (!mail) { toast('Informe o e-mail do gerente'); return false; }
        body.gerenteEmail = mail;
      }
      try {
        await api(`/vendas/${v.id}/cancelar`, { method: 'POST', body });
        toast('Venda cancelada');
        onDone();
      } catch (e) { toast(e.message); return false; }
    }
  });
}

$('#btnSales').onclick = openSales;

render();
