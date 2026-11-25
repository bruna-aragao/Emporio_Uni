renderSidebar('caixa');
$('#sIcon').innerHTML = ICONS.search;

let cart = [];      // {id, name, price, qty}
let discount = 0;   // valor em R$
const q = $('#q'), results = $('#results');
let hl = 0, found = [];
const TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg>';

const prod = id => DB.products.find(p => p.id === id);
const inCart = id => { const i = cart.find(c => c.id === id); return i ? i.qty : 0; };
const available = id => prod(id).qty - inCart(id);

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
  $('#btnFinal').disabled = !cart.length || !$('#pay').value;
}

/* escolha de quantidade antes de adicionar */
function askQty(p) {
  const max = available(p.id);
  if (max <= 0) return toast('Sem estoque disponível deste produto');
  const ov = openModal({
    title: 'Quantidade', confirmText: 'Adicionar ao carrinho',
    body: `<div class="info-line"><b>${esc(p.name)}</b> · ${brl(p.price)}<br>Disponível: <b>${max}</b> un</div>
      <div class="qty-ctl"><button type="button" data-d="-1" aria-label="Diminuir">−</button><input id="qQty" type="number" min="1" max="${max}" value="1"><button type="button" data-d="1" aria-label="Aumentar">+</button></div>`,
    onConfirm: ov => {
      const n = parseInt($('#qQty', ov).value, 10);
      if (!(n >= 1)) { toast('Informe a quantidade'); return false; }
      if (n > max) { toast(`Máximo disponível: ${max}`); return false; }
      const it = cart.find(c => c.id === p.id);
      if (it) it.qty += n; else cart.push({ id: p.id, name: p.name, price: p.price, qty: n });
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
  if (!p || !(p.price > 0)) return toast('Produto sem preço — registre uma entrada no Estoque');
  askQty(p);
}

function closeResults() { results.classList.remove('open'); }
function search() {
  const v = q.value.trim().toLowerCase();
  if (!v) return closeResults();
  found = DB.products.filter(p => p.name.toLowerCase().includes(v) || p.code.includes(v)).slice(0, 6);
  hl = 0;
  results.innerHTML = found.length
    ? found.map((p, i) => {
        const off = !(p.price > 0) ? 'sem preço' : p.qty <= 0 ? 'sem estoque' : '';
        return `<button class="${i === 0 ? 'hl' : ''}" data-i="${i}"><span>${esc(p.name)}<small>${esc(p.code)} · ${p.qty} un</small></span><b>${off || brl(p.price)}</b></button>`;
      }).join('')
    : '<button disabled>Nenhum produto encontrado</button>';
  results.classList.add('open');
}

q.addEventListener('input', search);
q.addEventListener('keydown', e => {
  if (e.key === 'Enter' && found.length && results.classList.contains('open')) { e.preventDefault(); select(found[hl]); }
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

$('#btnFinal').onclick = () => {
  const t = totals(), pay = $('#pay').value;
  cart.forEach(i => applyMove(prod(i.id), -i.qty, 'venda', pay));   // baixa no estoque
  openModal({
    title: 'Compra finalizada ✔',
    body: `<p style="line-height:1.7">Total: <b>${brl(t.total)}</b><br>Pagamento: <b>${esc(pay)}</b></p>`,
    confirmText: 'Nova venda', hideCancel: true,
    onConfirm: () => resetSale()
  });
};

render();
