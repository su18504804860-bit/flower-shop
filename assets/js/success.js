/* ============================================================
 * success.js —— 下单成功页：读取订单号回显订单信息
 * ============================================================ */
(function () {
  'use strict';
  const $ = FY.ui.qs;

  function fmtTime(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '—';
    const pad = n => (n < 10 ? '0' + n : n);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function boot() {
    const no = (new URLSearchParams(location.search)).get('orderNo');
    const order = no ? FY.store.orders.find(no) : FY.store.orders.all()[0];
    if (!order) {
      const info = $('#order-info');
      if (info) info.innerHTML = '<p style="font-size:.8125rem;color:var(--ink-3)">没有找到对应订单，可能是浏览器数据被清理了。你可以在用户中心查看全部订单。</p>';
      const copy = $('#copy-order');
      if (copy) copy.disabled = true;
      return;
    }

    document.title = '下单成功 · ' + order.orderNo + ' · 花啦啦 HUALALA';
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set('#s-order-no', order.orderNo);
    set('#s-time', fmtTime(order.createdAt));
    set('#s-total', FY.ui.money(order.total));
    set('#s-receiver', order.receiver + ' · ' + order.phone);
    set('#s-address', order.city + order.district + ' ' + order.address);
    set('#s-slot', order.date + ' ' + order.slot);
    set('#s-pay', order.pay);

    const copy = $('#copy-order');
    if (copy) {
      copy.addEventListener('click', () => {
        const text = order.orderNo;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => FY.ui.toast('订单号已复制', 'success'))
            .catch(() => FY.ui.toast('复制失败，请手动记录：' + text, 'error'));
        } else {
          FY.ui.toast('订单号：' + text, 'info');
        }
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
