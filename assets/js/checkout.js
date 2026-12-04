/* ============================================================
 * checkout.js —— 结算：地址预填 / 配送日期与时段 / 表单校验 / 生成订单
 * 订单写入 localStorage（fy_orders），跳转 success.html 回显
 * ============================================================ */
(function () {
  'use strict';
  const $ = FY.ui.qs, $$ = FY.ui.qsa;
  let DATA = null;
  let COUPON = null;
  let selectedDate = '';
  let selectedSlot = '';

  const SLOTS = [
    { label: '09:00–12:00', start: 9, end: 12 },
    { label: '12:00–15:00', start: 12, end: 15 },
    { label: '15:00–18:00', start: 15, end: 18 },
    { label: '18:00–21:00', start: 18, end: 21 }
  ];

  const pad = n => (n < 10 ? '0' + n : '' + n);
  function fmtDate(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function dateLabel(d, prefix) {
    const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
    return (prefix ? prefix + ' · ' : '') + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + week;
  }

  function calc() {
    return FY.store.calc(FY.store.cart.all(), DATA ? DATA.products : [], COUPON);
  }

  /* ---------- 摘要 ---------- */
  function renderSummary() {
    const r = calc();
    const items = $('#checkout-items');
    if (items) {
      items.innerHTML = r.checked.length ? r.checked.map(l => (
        '<div class="order-mini"><img src="' + FY.api.asset(l.img) + '" alt="' + FY.ui.escapeHtml(l.name) + '" width="56" height="70" loading="lazy">' +
          '<div class="order-mini__info"><b>' + FY.ui.escapeHtml(l.name) + '</b><span>' + FY.ui.escapeHtml(l.spec) + '</span><em>× ' + l.qty + '</em></div>' +
          '<span class="order-mini__price">' + FY.ui.money(l.amount) + '</span></div>'
      )).join('') : '<p style="font-size:.8125rem;color:var(--ink-3);padding:10px 0">还没有勾选商品，<a href="cart.html" style="color:var(--brand)">回购物车勾选</a></p>';
    }
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set('#co-subtotal', FY.ui.money(r.subtotal));
    set('#co-ship', r.shipping ? FY.ui.money(r.shipping) : '免运费');
    set('#co-discount', '-' + FY.ui.money(r.discount));
    set('#co-total', FY.ui.money(r.total));

    const label = $('#co-coupon-label');
    if (label) label.textContent = COUPON ? COUPON.name + (r.discount ? ' · 已减 ' + FY.ui.money(r.discount) : ' · 未达门槛') : '暂无可用';

    const submit = $('#submit-order');
    if (submit) submit.disabled = r.checked.length === 0;
  }

  /* ---------- 配送日期 ---------- */
  function renderDates() {
    const host = $('#date-chips');
    const input = $('#date-input');
    if (!host || !input) return;
    const days = [0, 1, 2].map(i => {
      const d = new Date();
      d.setDate(d.getDate() + i);
      return { value: fmtDate(d), label: dateLabel(d, i === 0 ? '今天' : (i === 1 ? '明天' : '后天')) };
    });
    selectedDate = selectedDate || days[0].value;
    input.min = days[0].value;
    input.value = selectedDate;

    host.innerHTML = days.map((d, i) => (
      '<button class="chip' + (d.value === selectedDate ? ' is-active' : '') + '" type="button" data-date="' + d.value + '">' + d.label + '</button>'
    )).join('');

    host.addEventListener('click', e => {
      const b = e.target.closest('[data-date]');
      if (!b) return;
      selectedDate = b.getAttribute('data-date');
      input.value = selectedDate;
      $$('.chip', host).forEach(c => c.classList.toggle('is-active', c === b));
      renderSlots();
    });
    input.addEventListener('change', () => {
      selectedDate = input.value || days[0].value;
      $$('.chip', host).forEach(c => c.classList.remove('is-active'));
      renderSlots();
    });
  }

  /* ---------- 时间段 ---------- */
  function renderSlots() {
    const host = $('#time-slots');
    if (!host) return;
    const now = new Date();
    const today = fmtDate(now);
    host.innerHTML = SLOTS.map(s => {
      const isToday = selectedDate === today;
      const disabled = isToday && (now.getHours() >= s.end - 1 || now.getHours() < 8);
      const active = selectedSlot === s.label && !disabled;
      return '<button class="slot' + (active ? ' is-active' : '') + (disabled ? ' is-disabled' : '') + '" type="button" data-slot="' + s.label + '"' + (disabled ? ' disabled' : '') + '>' + s.label + '</button>';
    }).join('');

    if (!selectedSlot || $$('.slot.is-disabled', host).some(s => s.getAttribute('data-slot') === selectedSlot)) {
      const first = $$('.slot:not(.is-disabled)', host)[0];
      selectedSlot = first ? first.getAttribute('data-slot') : '';
      $$('.slot', host).forEach(s => s.classList.toggle('is-active', s.getAttribute('data-slot') === selectedSlot));
    }

    host.addEventListener('click', e => {
      const s = e.target.closest('[data-slot]');
      if (!s || s.classList.contains('is-disabled')) return;
      selectedSlot = s.getAttribute('data-slot');
      $$('.slot', host).forEach(x => x.classList.toggle('is-active', x === s));
    });
  }

  /* ---------- 优惠券 ---------- */
  function pickCoupon() {
    const r = calc();
    const saved = FY.store.coupon.selected();
    if (saved) {
      COUPON = (DATA.coupons || []).find(c => c.id === saved.id) || null;
      return;
    }
    // 自动选最优可用券
    const usable = (DATA.coupons || []).filter(c => r.subtotal >= (c.threshold || 0))
      .map(c => Object.assign({}, c, { _off: c.type === 'percent' ? Math.min(c.maxDiscount || 999, Math.round(r.subtotal * c.value / 100)) : c.value }))
      .sort((a, b) => b._off - a._off);
    COUPON = usable[0] || null;
    if (COUPON) FY.store.coupon.select({ id: COUPON.id, name: COUPON.name });
  }

  function bindCoupon() {
    const row = $('#co-coupon');
    if (!row) return;
    row.addEventListener('click', () => {
      const r = calc();
      const list = (DATA.coupons || []).map(c => {
        const ok = r.subtotal >= (c.threshold || 0);
        return '<button class="coupon' + (COUPON && COUPON.id === c.id ? ' is-active' : '') + '" type="button" data-coupon="' + c.id + '"' + (ok ? '' : ' disabled style="opacity:.5"') + '>' +
          '<span class="coupon__value">' + (c.type === 'percent' ? (100 - c.value) + '<small>折</small>' : '<small>¥</small>' + c.value) + '</span>' +
          '<span class="coupon__info"><b>' + FY.ui.escapeHtml(c.name) + '</b><span>' + FY.ui.escapeHtml(c.desc) + (ok ? '' : ' · 还差 ' + FY.ui.money((c.threshold || 0) - r.subtotal)) + '</span></span></button>';
      }).join('');
      const m = FY.ui.openModal({
        title: '选择优惠券',
        content: list || '<p style="font-size:.875rem;color:var(--ink-3)">暂无可用优惠券</p>',
        footer: '<button class="btn btn--ghost btn--sm" type="button" id="coupon-none">不使用优惠券</button>'
      });
      m.addEventListener('click', e => {
        const b = e.target.closest('[data-coupon]');
        if (b) {
          const c = DATA.coupons.find(x => x.id === b.getAttribute('data-coupon'));
          COUPON = c || null;
          FY.store.coupon.select(c ? { id: c.id, name: c.name } : null);
          FY.ui.closeModal();
          renderSummary();
        }
        if (e.target.closest('#coupon-none')) {
          COUPON = null;
          FY.store.coupon.select(null);
          FY.ui.closeModal();
          renderSummary();
        }
      });
    });
  }

  /* ---------- 地址预填 ---------- */
  function prefill() {
    const a = FY.store.address.first();
    if (!a) return;
    const map = { receiver: a.name, phone: a.phone, address: a.detail, district: a.district };
    Object.keys(map).forEach(k => {
      const el = $('#' + k);
      if (el && map[k] && !el.value) el.value = map[k];
    });
    const hint = $('#addr-hint');
    if (hint) hint.textContent = '已带入默认地址';
  }

  /* ---------- 贺卡 / 发票 ---------- */
  function bindExtras() {
    const card = $('#card-text'), count = $('#card-count');
    if (card && count) card.addEventListener('input', () => { count.textContent = card.value.length; });

    const inv = $('#need-invoice'), fields = $('#invoice-fields');
    if (inv && fields) inv.addEventListener('change', () => { fields.hidden = !inv.checked; });
  }

  /* ---------- 校验 ---------- */
  function validate() {
    const errors = [];
    const V = FY.ui.validators;
    const receiver = $('#receiver'), phone = $('#phone'), address = $('#address');
    const check = (input, msg) => {
      FY.ui.setFieldError(input, msg);
      if (msg) errors.push(input);
    };
    check(receiver, V.required(receiver.value) || (receiver.value.trim().length < 2 ? '至少 2 个字' : ''));
    check(phone, V.phone(phone.value));
    check(address, V.required(address.value) || (address.value.trim().length < 6 ? '地址再详细一点（至少 6 个字）' : ''));

    if ($('#need-invoice') && $('#need-invoice').checked) {
      const title = $('#invoice-title'), tax = $('#invoice-tax');
      check(title, V.required(title.value));
      check(tax, V.required(tax.value) || (!/^[A-Za-z0-9]{15,20}$/.test(tax.value.trim()) ? '税号应为 15–20 位字母或数字' : ''));
    }
    if (!errors.length && !selectedSlot) {
      FY.ui.toast('请选择一个送达时间段', 'error');
      return false;
    }
    if (errors.length) {
      errors[0].focus();
      errors[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      FY.ui.toast('还有 ' + errors.length + ' 项需要检查', 'error');
      return false;
    }
    return true;
  }

  /* ---------- 提交 ---------- */
  function submit(e) {
    e.preventDefault();
    if (!validate()) return;
    const r = calc();
    if (!r.checked.length) { FY.ui.toast('还没有勾选商品', 'error'); return; }

    const btn = $('#submit-order');
    if (btn) { btn.disabled = true; btn.textContent = '提交中…'; }

    setTimeout(() => {
      const now = new Date();
      const orderNo = 'FY' + now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) + String(Math.floor(1000 + Math.random() * 9000));
      const payEl = document.querySelector('input[name="pay"]:checked');
      const order = {
        orderNo: orderNo,
        createdAt: now.toISOString(),
        status: '待配送',
        items: r.checked.map(l => ({ productId: l.productId, name: l.name, img: l.img, spec: l.spec, qty: l.qty, unit: l.unit, amount: l.amount })),
        subtotal: r.subtotal,
        shipping: r.shipping,
        discount: r.discount,
        total: r.total,
        receiver: $('#receiver').value.trim(),
        phone: $('#phone').value.trim(),
        city: $('#city').value,
        district: $('#district').value,
        address: $('#address').value.trim(),
        date: selectedDate,
        slot: selectedSlot,
        cardText: $('#card-text').value.trim(),
        memo: $('#order-memo').value.trim(),
        pay: payEl ? payEl.value : '微信支付',
        invoice: $('#need-invoice').checked ? { title: $('#invoice-title').value.trim(), tax: $('#invoice-tax').value.trim() } : null
      };
      FY.store.orders.add(order);

      if ($('#save-addr').checked) {
        const exists = FY.store.address.all().some(a => a.phone === order.phone && a.detail === order.address);
        if (!exists) {
          FY.store.address.add({ name: order.receiver, phone: order.phone, city: order.city, district: order.district, detail: order.address, isDefault: true });
        }
      }

      // 只清掉已结算的商品，未勾选的留在购物车
      const rest = FY.store.cart.all().filter(i => !i.checked);
      FY.store.cart.save(rest);
      FY.store.coupon.select(null);
      FY.app.updateCartBadge();

      location.href = 'success.html?orderNo=' + orderNo;
    }, 600);
  }

  /* ---------- 启动 ---------- */
  function boot() {
    FY.api.init().then(d => {
      DATA = d;
      pickCoupon();
      renderSummary();
      renderDates();
      renderSlots();
      bindCoupon();
      bindExtras();
      prefill();
      $('#checkout-form').addEventListener('submit', submit);
      $('#checkout-form').addEventListener('input', e => {
        if (e.target.matches('input, select, textarea') && e.target.type !== 'checkbox') {
          FY.ui.setFieldError(e.target, '');
        }
      });
      FY.ui.reveal();
    }).catch(err => {
      console.error('[checkout]', err);
      FY.ui.toast('结算数据加载失败', 'error');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
