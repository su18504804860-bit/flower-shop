/* ============================================================
 * cart.js —— 购物车：勾选 / 增减 / 删除 / 优惠券 / 运费与合计
 * 数据来自 localStorage，价格计算统一走 FY.store.calc()
 * ============================================================ */
(function () {
  'use strict';
  const $ = FY.ui.qs, $$ = FY.ui.qsa, icon = FY.icon;
  let DATA = null;
  let COUPON = null;

  function items() { return FY.store.cart.all(); }

  function currentCalc() {
    return FY.store.calc(items(), DATA ? DATA.products : [], COUPON);
  }

  function renderItems() {
    const host = $('#cart-list');
    if (!host) return;
    const list = items();
    const r = currentCalc();

    if (!list.length) {
      host.innerHTML = FY.ui.emptyState('cart', '购物车还是空的', '挑一束花吧，今天的日子也挺值得。',
        '<a class="btn btn--primary btn--sm" href="list.html">去挑花</a>');
      const rec = $('#cart-recommend');
      if (rec && DATA) {
        rec.hidden = false;
        const hot = DATA.products.slice().sort((a, b) => b.heat - a.heat).slice(0, 4);
        rec.innerHTML = '<div class="section-head"><div class="section-head__main"><p class="eyebrow">Popular now</p><h2 style="font-size:1.25rem">大家都在买</h2></div></div>' +
          '<div class="p-grid">' + hot.map(p => FY.ui.productCard(p)).join('') + '</div>';
      }
      return;
    }
    const rec = $('#cart-recommend');
    if (rec) rec.hidden = true;

    host.innerHTML = list.map((it, i) => {
      const line = r.lines.find(l => l.productId === it.productId && l.spec === it.spec);
      if (!line) return '';
      return '<article class="cart-item">' +
        '<div class="cart-item__check"><label class="sr-only" for="check-' + i + '">选择 ' + FY.ui.escapeHtml(line.name) + '</label>' +
          '<input type="checkbox" id="check-' + i + '" data-check="' + i + '"' + (it.checked ? ' checked' : '') + '></div>' +
        '<div class="cart-item__img"><a href="detail.html?id=' + line.productId + '"><img src="' + FY.api.asset(line.img) + '" alt="' + FY.ui.escapeHtml(line.name) + '" width="88" height="110" loading="lazy"></a></div>' +
        '<div class="cart-item__info">' +
          '<h3><a href="detail.html?id=' + line.productId + '">' + FY.ui.escapeHtml(line.name) + '</a></h3>' +
          '<span>' + FY.ui.escapeHtml(line.spec) + '</span>' +
          '<span class="cart-item__unit">' + FY.ui.money(line.unit) + ' / 束 · 库存 ' + line.stock + '</span>' +
        '</div>' +
        '<div class="cart-item__action">' +
          '<div class="stepper stepper--sm">' +
            '<button type="button" data-minus="' + i + '" aria-label="减少 ' + FY.ui.escapeHtml(line.name) + ' 数量"' + (it.qty <= 1 ? ' disabled' : '') + '>' + icon('minus') + '</button>' +
            '<input type="number" min="1" max="' + line.stock + '" value="' + it.qty + '" data-qty="' + i + '" aria-label="' + FY.ui.escapeHtml(line.name) + ' 数量">' +
            '<button type="button" data-plus="' + i + '" aria-label="增加 ' + FY.ui.escapeHtml(line.name) + ' 数量"' + (it.qty >= line.stock ? ' disabled' : '') + '>' + icon('plus') + '</button>' +
          '</div>' +
          '<button class="cart-item__del" type="button" data-del="' + i + '">' + icon('trash') + '删除</button>' +
        '</div>' +
        '<span class="cart-item__sum">' + FY.ui.money(line.amount) + '</span>' +
      '</article>';
    }).join('');
  }

  function renderSummary() {
    const r = currentCalc();
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set('#sum-subtotal', FY.ui.money(r.subtotal));
    set('#sum-ship', r.shipping ? FY.ui.money(r.shipping) : '免运费');
    set('#sum-discount', '-' + FY.ui.money(r.discount));
    set('#sum-total', FY.ui.money(r.total));

    const gap = Math.max(0, 199 - r.subtotal);
    const fill = $('#free-ship-fill'), text = $('#free-ship-text');
    if (fill) fill.style.width = Math.min(100, r.subtotal / 199 * 100) + '%';
    if (text) text.textContent = r.subtotal === 0 ? '满 ¥199 免运费（同城运费 ¥12）' : (gap > 0 ? '再买 ' + FY.ui.money(gap) + ' 免运费' : '已满足免运费');

    const all = items();
    const checkedCount = all.filter(i => i.checked).length;
    const goBtn = $('#go-checkout');
    if (goBtn) { goBtn.disabled = checkedCount === 0; goBtn.setAttribute('aria-disabled', checkedCount === 0 ? 'true' : 'false'); }
    const checkAll = $('#check-all');
    if (checkAll) {
      checkAll.checked = all.length > 0 && checkedCount === all.length;
      checkAll.indeterminate = checkedCount > 0 && checkedCount < all.length;
    }

    const label = $('#coupon-label');
    if (label) {
      if (!COUPON) {
        const count = (DATA ? DATA.coupons : []).filter(c => r.subtotal > 0 && r.subtotal >= (c.threshold || 0)).length;
        label.textContent = count ? count + ' 张可用' : '暂无可用';
      } else {
        label.textContent = COUPON.name + (r.discount ? ' · 已减 ' + FY.ui.money(r.discount) : ' · 未达门槛');
      }
    }
  }

  function refresh() {
    renderItems();
    renderSummary();
    FY.app.updateCartBadge();
  }

  function bind() {
    const host = $('#cart-list');
    if (host) {
      host.addEventListener('change', e => {
        const t = e.target;
        if (t.hasAttribute('data-check')) {
          const it = items()[Number(t.getAttribute('data-check'))];
          if (it) FY.store.cart.toggle(it.productId, it.spec, t.checked);
          refresh();
        }
        if (t.hasAttribute('data-qty')) {
          const idx = Number(t.getAttribute('data-qty'));
          const it = items()[idx];
          if (it) { FY.store.cart.qty(it.productId, it.spec, t.value, 99); refresh(); }
        }
      });

      host.addEventListener('click', e => {
        const minus = e.target.closest('[data-minus]');
        const plus = e.target.closest('[data-plus]');
        const del = e.target.closest('[data-del]');
        const all = items();

        if (minus) {
          const it = all[Number(minus.getAttribute('data-minus'))];
          if (it) { FY.store.cart.qty(it.productId, it.spec, Math.max(1, it.qty - 1), 99); refresh(); }
          return;
        }
        if (plus) {
          const it = all[Number(plus.getAttribute('data-plus'))];
          if (it) { FY.store.cart.qty(it.productId, it.spec, it.qty + 1, 99); refresh(); }
          return;
        }
        if (del) {
          const it = all[Number(del.getAttribute('data-del'))];
          if (it) {
            FY.store.cart.remove(it.productId, it.spec);
            refresh();
            FY.ui.toast('已从购物车移除', 'info');
          }
        }
      });
    }

    const checkAll = $('#check-all');
    if (checkAll) {
      checkAll.addEventListener('change', () => {
        FY.store.cart.toggleAll(checkAll.checked);
        refresh();
      });
    }

    const clear = $('#clear-cart');
    if (clear) {
      clear.addEventListener('click', () => {
        if (!items().length) { FY.ui.toast('购物车已经是空的', 'info'); return; }
        const m = FY.ui.openModal({
          title: '清空购物车？',
          content: '<p style="font-size:.875rem">购物车里的 ' + items().length + ' 件商品会被移除，这个操作不能撤销。</p>',
          footer: '<button class="btn btn--ghost btn--sm" type="button" data-modal-close>取消</button>' +
            '<button class="btn btn--primary btn--sm" type="button" id="confirm-clear">确认清空</button>'
        });
        m.querySelector('#confirm-clear').addEventListener('click', () => {
          FY.store.cart.clear();
          FY.store.coupon.select(null);
          COUPON = null;
          FY.ui.closeModal();
          refresh();
          FY.ui.toast('购物车已清空', 'info');
        });
      });
    }

    const couponRow = $('#coupon-row');
    if (couponRow) {
      couponRow.addEventListener('click', () => {
        const r = currentCalc();
        const list = (DATA ? DATA.coupons : []).map(c => {
          const usable = r.subtotal >= (c.threshold || 0);
          return '<button class="coupon' + (COUPON && COUPON.id === c.id ? ' is-active' : '') + '" type="button" data-coupon="' + c.id + '"' + (usable ? '' : ' disabled style="opacity:.5"') + '>' +
            '<span class="coupon__value"><small>¥</small>' + (c.type === 'percent' ? (100 - c.value) + '<small>折</small>' : c.value) + '</span>' +
            '<span class="coupon__info"><b>' + FY.ui.escapeHtml(c.name) + '</b><span>' + FY.ui.escapeHtml(c.desc) + (usable ? '' : ' · 差 ' + FY.ui.money((c.threshold || 0) - r.subtotal)) + '</span></span>' +
          '</button>';
        }).join('');
        const m = FY.ui.openModal({
          title: '选择优惠券',
          content: (list || '<p style="font-size:.875rem;color:var(--ink-3)">暂时没有可用优惠券</p>') +
            '<button class="btn btn--ghost btn--sm btn--block" type="button" id="no-coupon" style="margin-top:12px">不使用优惠券</button>'
        });
        m.addEventListener('click', e => {
          const b = e.target.closest('[data-coupon]');
          if (b) {
            COUPON = DATA.coupons.find(c => c.id === b.getAttribute('data-coupon')) || null;
            FY.store.coupon.select(COUPON);
            FY.ui.closeModal();
            refresh();
          }
          if (e.target.closest('#no-coupon')) {
            COUPON = null;
            FY.store.coupon.select(null);
            FY.ui.closeModal();
            refresh();
          }
        });
      });
    }

    const checkout = $('#go-checkout');
    if (checkout) {
      checkout.addEventListener('click', () => {
        if (!currentCalc().checked.length) {
          FY.ui.toast('先勾选要结算的商品', 'error');
          return;
        }
        location.href = 'checkout.html';
      });
    }
  }

  function boot() {
    FY.api.init().then(d => {
      DATA = d;
      COUPON = FY.store.coupon.selected();
      if (COUPON) {
        const real = (d.coupons || []).find(c => c.id === COUPON.id);
        COUPON = real || null;
      }
      bind();
      refresh();
      FY.ui.reveal();
    }).catch(err => {
      console.error('[cart]', err);
      FY.ui.toast('购物车数据加载失败', 'error');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
