/* ============================================================
 * user.js —— 个人中心：概览 / 订单 / 收藏 / 地址 / 浏览记录 / 设置
 * 所有数据来自 localStorage，刷新不丢
 * ============================================================ */
(function () {
  'use strict';
  const $ = FY.ui.qs, $$ = FY.ui.qsa;
  const esc = FY.ui.escapeHtml, money = FY.ui.money;

  const TABS = [
    { key: 'overview', label: '账户概览', icon: 'user' },
    { key: 'orders', label: '我的订单', icon: 'package' },
    { key: 'wish', label: '我的收藏', icon: 'heart' },
    { key: 'address', label: '收货地址', icon: 'location' },
    { key: 'history', label: '浏览记录', icon: 'clock' },
    { key: 'settings', label: '账号设置', icon: 'settings' }
  ];

  let DATA = null;
  let TAB = 'overview';
  let orderFilter = '全部';

  const catName = p => p.categoryName || ((DATA.categories || []).find(c => c.id === p.categoryId) || {}).name || '花啦啦精选';
  const findProduct = id => (DATA.products || []).find(p => p.id === id);
  const maskPhone = ph => String(ph || '').replace(/^(1\d{2})\d{4}(\d{4})$/, '$1****$2');

  function fmtDate(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    const p = n => (n < 10 ? '0' + n : n);
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  /* ---------------- 导航 ---------------- */
  function renderNav() {
    const host = $('#user-nav');
    if (!host) return;
    const u = FY.store.user.get();
    if (!u) {
      host.innerHTML = '<div class="user-nav__profile"><span class="user-nav__avatar">?</span><div><b>未登录</b><span>本机数据 · 登录可同步</span></div></div>' +
        TABS.filter(t => t.key !== 'settings').map(t => '<button type="button" data-tab="' + t.key + '" class="' + (TAB === t.key ? 'is-active' : '') + '"' + (TAB === t.key ? ' aria-current="page"' : '') + '>' + FY.icon(t.icon) + esc(t.label) + '</button>').join('') +
        '<a class="btn btn--primary btn--sm" href="login.html?redirect=user.html" style="justify-content:center">登录 / 注册</a>';
      $$('[data-tab]', host).forEach(b => b.addEventListener('click', () => switchTab(b.getAttribute('data-tab'))));
      return;
    }
    const initial = (u.nickname || '花').trim().charAt(0).toUpperCase();
    host.innerHTML =
      '<div class="user-nav__profile">' +
        '<span class="user-nav__avatar" aria-hidden="true">' + esc(initial) + '</span>' +
        '<div><b>' + esc(u.nickname) + '</b><span>' + esc(maskPhone(u.phone)) + '</span></div>' +
      '</div>' +
      TABS.map(t => '<button type="button" data-tab="' + t.key + '" class="' + (TAB === t.key ? 'is-active' : '') + '"' + (TAB === t.key ? ' aria-current="page"' : '') + '>' + FY.icon(t.icon) + esc(t.label) + '</button>').join('') +
      '<button type="button" class="user-nav__logout" data-act="logout">' + FY.icon('logout') + '退出登录</button>';

    $$('[data-tab]', host).forEach(b => b.addEventListener('click', () => switchTab(b.getAttribute('data-tab'))));
    const lo = $('[data-act="logout"]', host);
    if (lo) lo.addEventListener('click', () => {
      FY.store.user.logout();
      FY.ui.toast('已退出登录', 'info');
      setTimeout(() => { location.href = 'login.html'; }, 400);
    });
  }

  function switchTab(key) {
    TAB = TABS.some(t => t.key === key) ? key : 'overview';
    const url = new URL(location.href);
    url.searchParams.set('tab', TAB);
    history.replaceState(null, '', url.toString());
    renderNav();
    renderPanel();
  }

  /* ---------------- 面板 ---------------- */
  function renderPanel() {
    const panel = $('#user-panel');
    if (!panel) return;
    if (!FY.store.user.isLogin() && TAB === 'settings') {
      panel.innerHTML = '<div class="panel">' + FY.ui.emptyState('lock', '设置项需要登录',
        '昵称、密码和本机数据管理都跟账号绑定，先登录再改。',
        '<a class="btn btn--primary btn--sm" href="login.html?redirect=user.html%3Ftab%3Dsettings">去登录</a>')
        + '</div>';
      return;
    }
    const views = {
      overview: renderOverview,
      orders: renderOrders,
      wish: renderWish,
      address: renderAddress,
      history: renderHistory,
      settings: renderSettings
    };
    panel.innerHTML = (views[TAB] || renderOverview)();
    bindPanel();
    FY.ui.reveal();
  }

  /* ---------- 概览 ---------- */
  function renderOverview() {
    const guest = !FY.store.user.isLogin();
    const u = FY.store.user.get() || { nickname: '旅人' };
    const orders = FY.store.orders.all();
    const wishCount = FY.store.wish.count();
    const hisCount = FY.store.history.all().length;
    const coupons = (DATA.coupons || []).length;
    const latest = orders[0];

    return '<section class="panel">' +
        '<div class="panel__head"><h2>你好，' + esc(u.nickname) + '</h2><span>这是你在花啦啦的第 ' + (orders.length ? orders.length + ' 次下单' : '一段新开始') + '</span></div>' +
        (guest ? '<p class="guest-tip">' + FY.icon('user') + '当前展示的是本机数据（订单、收藏、地址都在这台设备上）。<a href="login.html?redirect=user.html">登录</a>后可同步昵称与地址。</p>' : '') +
        '<div class="user-stats">' +
          '<div class="user-stat"><b>' + orders.length + '</b><span>订单</span></div>' +
          '<div class="user-stat"><b>' + wishCount + '</b><span>收藏</span></div>' +
          '<div class="user-stat"><b>' + hisCount + '</b><span>浏览</span></div>' +
          '<div class="user-stat"><b>' + coupons + '</b><span>优惠券</span></div>' +
        '</div>' +
        '<p style="font-size:.8125rem;color:var(--ink-3);margin-top:14px">新客券会在结算页自动试算，满减和折扣会自动挑最省的那张。</p>' +
      '</section>' +
      (latest ? '<section class="panel"><div class="panel__head"><h2>最近一单</h2><span>' + fmtDate(latest.createdAt) + '</span></div>' + orderCard(latest, true) +
        '<div style="display:flex;gap:10px;margin-top:6px"><a class="btn btn--ghost btn--sm" href="user.html?tab=orders">全部订单</a><a class="btn btn--ghost btn--sm" href="list.html">再挑一束</a></div></section>'
        : '<section class="panel"><div class="panel__head"><h2>还没下过单</h2></div>' +
          FY.ui.emptyState('gift', '第一束花，从今天开始', '不用等节日，挑一束顺眼的就好。新客首单有 9 折。',
            '<a class="btn btn--primary btn--sm" href="list.html">去挑花</a><a class="btn btn--ghost btn--sm" href="occasion.html">按场合挑</a>') + '</section>');
  }

  /* ---------- 订单 ---------- */
  function orderCard(o, mini) {
    const items = o.items || [];
    const shown = mini ? items.slice(0, 1) : items.slice(0, 2);
    const statusCls = o.status === '已完成' ? ' order-status--done' : (o.status === '已取消' ? ' order-status--cancel' : '');
    return '<article class="order-card">' +
      '<div class="order-card__head">' +
        '<span>订单号 <b>' + esc(o.orderNo) + '</b> · ' + fmtDate(o.createdAt) + '</span>' +
        '<span class="order-status' + statusCls + '">' + esc(o.status) + '</span>' +
      '</div>' +
      '<div class="order-card__body">' +
        shown.map(it => '<div class="order-card__goods"><img src="' + FY.api.asset(it.img) + '" alt="' + esc(it.name) + '" width="48" height="60" loading="lazy">' +
          '<div><b>' + esc(it.name) + '</b><span>' + esc(it.spec) + ' · ×' + it.qty + '</span></div>' +
          '<span style="font-size:.8125rem;font-weight:600">' + money(it.amount) + '</span></div>').join('') +
        (items.length > shown.length ? '<p style="font-size:.6875rem;color:var(--ink-3)">另有 ' + (items.length - shown.length) + ' 件商品</p>' : '') +
        '<div class="order-card__foot"><span class="total">共 ' + items.reduce((s, i) => s + i.qty, 0) + ' 件 · 实付<strong>' + money(o.total) + '</strong></span>' +
          '<div class="order-card__actions">' +
            '<button class="btn btn--ghost btn--sm" type="button" data-act="order-detail" data-no="' + esc(o.orderNo) + '">订单详情</button>' +
            (o.status === '待配送' ? '<button class="btn btn--ghost btn--sm" type="button" data-act="order-cancel" data-no="' + esc(o.orderNo) + '">取消</button>' : '') +
            (o.status === '待配送' ? '<button class="btn btn--primary btn--sm" type="button" data-act="order-finish" data-no="' + esc(o.orderNo) + '">确认收货</button>' : '') +
            (o.status !== '待配送' ? '<button class="btn btn--primary btn--sm" type="button" data-act="order-again" data-no="' + esc(o.orderNo) + '">再来一单</button>' : '') +
          '</div></div>' +
      '</div></article>';
  }

  function renderOrders() {
    const all = FY.store.orders.all();
    const statuses = ['全部', '待配送', '已完成', '已取消'];
    const list = orderFilter === '全部' ? all : all.filter(o => o.status === orderFilter);
    return '<section class="panel"><div class="panel__head"><h2>我的订单</h2><span>共 ' + all.length + ' 单</span></div>' +
      '<div class="chip-group" style="margin-bottom:16px">' + statuses.map(s =>
        '<button class="chip' + (s === orderFilter ? ' is-active' : '') + '" type="button" data-filter="' + s + '">' + s + (s === '全部' ? ' · ' + all.length : '') + '</button>').join('') + '</div>' +
      (list.length ? list.map(o => orderCard(o, false)).join('')
        : FY.ui.emptyState('package', orderFilter === '全部' ? '还没有订单' : '没有「' + orderFilter + '」的订单', '下单后可以在这里查看配送进度。',
          '<a class="btn btn--primary btn--sm" href="list.html">去挑一束</a>')) +
      '</section>';
  }

  function updateOrder(no, patch) {
    const list = FY.store.orders.all();
    const o = list.find(x => x.orderNo === no);
    if (!o) return;
    Object.assign(o, patch);
    FY.store.write(FY.store.KEY.orders, list);
  }

  function orderDetailModal(no) {
    const o = FY.store.orders.find(no);
    if (!o) return;
    const rows = [
      ['订单号', o.orderNo], ['下单时间', fmtDate(o.createdAt)], ['状态', o.status],
      ['收货人', o.receiver + ' · ' + o.phone], ['地址', o.city + o.district + ' ' + o.address],
      ['送达时间', o.date + ' ' + o.slot], ['支付方式', o.pay],
      ['贺卡留言', o.cardText || '—'], ['备注', o.memo || '—']
    ];
    const goods = (o.items || []).map(it => '<div class="order-mini"><img src="' + FY.api.asset(it.img) + '" alt="' + esc(it.name) + '" width="56" height="70">' +
      '<div class="order-mini__info"><b>' + esc(it.name) + '</b><span>' + esc(it.spec) + ' × ' + it.qty + '</span></div><span class="order-mini__price">' + money(it.amount) + '</span></div>').join('');
    const m = FY.ui.openModal({
      title: '订单详情',
      content: '<div style="max-height:58vh;overflow:auto">' + goods +
        '<div class="summary-divider" style="margin:14px 0"></div>' +
        '<div class="order-info">' + rows.map(r => '<div class="order-info__row"><span>' + r[0] + '</span><b>' + esc(r[1]) + '</b></div>').join('') +
        '<div class="order-info__row"><span>实付</span><b style="color:var(--brand)">' + money(o.total) + '</b></div></div></div>',
      footer: '<button class="btn btn--primary btn--sm" type="button" data-modal-close>知道了</button>'
    });
    return m;
  }

  function orderAgain(no) {
    const o = FY.store.orders.find(no);
    if (!o) return;
    (o.items || []).forEach(it => {
      const p = findProduct(it.productId);
      const spec = p && (p.specs || []).find(s => s.label === it.spec);
      FY.store.cart.add(it.productId, it.spec, spec ? spec.delta : 0, it.qty, p ? p.stock : 99);
    });
    FY.app.updateCartBadge();
    FY.ui.toast('已把这一单加入购物车', 'success');
    setTimeout(() => { location.href = 'cart.html'; }, 600);
  }

  /* ---------- 收藏 ---------- */
  function renderWish() {
    const ids = FY.store.wish.all();
    const list = ids.map(findProduct).filter(Boolean);
    return '<section class="panel"><div class="panel__head"><h2>我的收藏</h2><span>' + list.length + ' 束</span></div>' +
      (list.length ? '<div class="wish-grid">' + list.map(p => FY.ui.productCard(p)).join('') + '</div>'
        : FY.ui.emptyState('heart', '还没有收藏', '看到喜欢的点一下右上角的心，它会留在这里。',
          '<a class="btn btn--primary btn--sm" href="list.html">去逛逛</a>')) +
      '</section>';
  }

  /* ---------- 地址 ---------- */
  function renderAddress() {
    const list = FY.store.address.all();
    return '<section class="panel"><div class="panel__head"><h2>收货地址</h2>' +
      '<button class="btn btn--primary btn--sm" type="button" data-act="addr-add">+ 新增地址</button></div>' +
      (list.length ? '<div class="addr-grid">' + list.map(a =>
        '<div class="addr-card' + (a.isDefault ? ' is-default' : '') + '">' +
          '<div class="addr-card__top"><b>' + esc(a.name) + '</b><span>' + esc(maskPhone(a.phone)) + '</span>' + (a.isDefault ? '<span class="addr-card__tag">默认</span>' : '') + '</div>' +
          '<p class="addr-card__text">' + esc((a.city || '') + (a.district || '') + ' ' + a.detail) + '</p>' +
          '<div class="addr-card__actions">' +
            '<button type="button" data-act="addr-edit" data-id="' + a.id + '">编辑</button>' +
            (a.isDefault ? '' : '<button type="button" data-act="addr-default" data-id="' + a.id + '">设为默认</button>') +
            '<button type="button" data-act="addr-del" data-id="' + a.id + '">删除</button>' +
          '</div></div>').join('') + '</div>'
        : FY.ui.emptyState('location', '还没有收货地址', '先存一个常用地址，结算时会自动带入。',
          '<button class="btn btn--primary btn--sm" type="button" data-act="addr-add">新增地址</button>')) +
      '</section>';
  }

  function addrModal(id) {
    const list = FY.store.address.all();
    const a = id ? list.find(x => x.id === id) : null;
    const v = k => (a && a[k]) ? esc(a[k]) : '';
    const m = FY.ui.openModal({
      title: a ? '编辑收货地址' : '新增收货地址',
      content:
        '<div class="form-grid">' +
          '<div class="field"><label for="m-name">收货人 <span class="req">*</span></label><input class="input" id="m-name" value="' + v('name') + '" maxlength="20" placeholder="姓名"></div>' +
          '<div class="field"><label for="m-phone">手机号 <span class="req">*</span></label><input class="input" id="m-phone" value="' + v('phone') + '" maxlength="11" inputmode="numeric" placeholder="11 位手机号"></div>' +
          '<div class="field"><label for="m-city">城市</label><select class="select" id="m-city"><option' + ((!a || a.city === '呼和浩特') ? ' selected' : '') + '>呼和浩特</option><option' + (a && a.city === '包头' ? ' selected' : '') + '>包头</option><option' + (a && a.city === '鄂尔多斯' ? ' selected' : '') + '>鄂尔多斯</option></select></div>' +
          '<div class="field"><label for="m-district">区域</label><select class="select" id="m-district">' +
            ['赛罕区', '新城区', '回民区', '玉泉区'].map(d => '<option' + (a && a.district === d ? ' selected' : '') + '>' + d + '</option>').join('') + '</select></div>' +
          '<div class="field" style="grid-column:1/-1"><label for="m-detail">详细地址 <span class="req">*</span></label><input class="input" id="m-detail" value="' + v('detail') + '" maxlength="60" placeholder="街道、门牌号、楼层房间号"></div>' +
        '</div>' +
        '<label class="check"><input type="checkbox" id="m-default"' + (a && a.isDefault ? ' checked' : '') + '><span>设为默认地址</span></label>',
      footer: '<button class="btn btn--ghost btn--sm" type="button" data-modal-close>取消</button>' +
        '<button class="btn btn--primary btn--sm" type="button" id="m-save">保存</button>'
    });
    const save = $('.modal__foot #m-save', m) || $('#m-save');
    if (!save) return;
    save.addEventListener('click', () => {
      const name = $('#m-name'), phone = $('#m-phone'), detail = $('#m-detail');
      const V = FY.ui.validators;
      const e1 = V.required(name.value) || (name.value.trim().length < 2 ? '至少 2 个字' : '');
      const e2 = V.required(phone.value) || V.phone(phone.value);
      const e3 = V.required(detail.value) || (detail.value.trim().length < 6 ? '地址再详细一点' : '');
      FY.ui.setFieldError(name, e1); FY.ui.setFieldError(phone, e2); FY.ui.setFieldError(detail, e3);
      if (e1 || e2 || e3) { (e1 ? name : e2 ? phone : detail).focus(); return; }
      const patch = { name: name.value.trim(), phone: phone.value.trim(), city: $('#m-city').value, district: $('#m-district').value, detail: detail.value.trim() };
      let rec;
      if (a) { FY.store.address.update(a.id, patch); rec = a.id; }
      else { rec = FY.store.address.add(patch).id; }
      if ($('#m-default').checked) FY.store.address.setDefault(rec);
      FY.ui.closeModal();
      FY.ui.toast(a ? '地址已更新' : '地址已保存', 'success');
      renderPanel();
    });
  }

  /* ---------- 浏览记录 ---------- */
  function renderHistory() {
    const ids = FY.store.history.all();
    const list = ids.map(findProduct).filter(Boolean);
    return '<section class="panel"><div class="panel__head"><h2>浏览记录</h2>' +
      (list.length ? '<button class="btn btn--ghost btn--sm" type="button" data-act="history-clear">清空记录</button>' : '') + '</div>' +
      (list.length ? '<div class="history-list">' + list.map(p =>
        '<a class="history-item" href="detail.html?id=' + encodeURIComponent(p.id) + '">' +
          '<img src="' + FY.api.asset(p.img) + '" alt="' + esc(p.name) + '" width="44" height="56" loading="lazy">' +
          '<div><b>' + esc(p.name) + '</b><span>' + esc(catName(p)) + ' · ' + money(p.price) + '</span></div>' +
          '<span style="font-size:.6875rem;color:var(--ink-3)">再看一眼</span></a>').join('') + '</div>'
        : FY.ui.emptyState('clock', '浏览记录是空的', '你看过的花束会按时间倒序排在这里，最多 30 条。',
          '<a class="btn btn--primary btn--sm" href="list.html">去挑花</a>')) +
      '</section>';
  }

  /* ---------- 设置 ---------- */
  function renderSettings() {
    const u = FY.store.user.get();
    const theme = document.documentElement.getAttribute('data-theme');
    return '<section class="panel"><div class="panel__head"><h2>账号设置</h2><span>数据都在本机</span></div>' +
        '<div class="field" style="max-width:360px"><label for="nick-input">昵称</label>' +
          '<input class="input" id="nick-input" value="' + esc(u.nickname) + '" maxlength="16">' +
          '<span class="field__hint">手机号 ' + esc(maskPhone(u.phone)) + ' 作为登录账号，暂不支持改绑。</span></div>' +
        '<button class="btn btn--primary btn--sm" type="button" data-act="save-nick">保存昵称</button>' +
      '</section>' +
      '<section class="panel"><div class="panel__head"><h2>显示模式</h2><span>会记住你的选择</span></div>' +
        '<div class="chip-group">' +
          ['light', 'dark'].map(m => '<button class="chip' + (theme === m ? ' is-active' : '') + '" type="button" data-act="theme" data-mode="' + m + '">' + (m === 'light' ? '浅色' : '深色') + '</button>').join('') +
          '<button class="chip' + (FY.store.read('fy_theme_auto', 0) ? ' is-active' : '') + '" type="button" data-act="theme" data-mode="auto">跟随系统</button>' +
        '</div></section>' +
      '<section class="panel"><div class="panel__head"><h2>本机数据</h2><span>教学演示用</span></div>' +
        '<p style="font-size:.8125rem;color:var(--ink-2)">购物车、订单、收藏、地址、浏览记录和账号都保存在浏览器 localStorage。清空后所有数据不可恢复（商品数据不受影响）。</p>' +
        '<button class="btn btn--ghost btn--sm" type="button" data-act="reset-data" style="align-self:flex-start;margin-top:12px">清空本机数据</button></section>';
  }

  /* ---------------- 面板事件 ---------------- */
  function bindPanel() {
    const panel = $('#user-panel');
    if (!panel || panel.dataset.bound === '1') return;
    panel.dataset.bound = '1';
    panel.addEventListener('click', e => {
      const filter = e.target.closest('[data-filter]');
      if (filter) { orderFilter = filter.getAttribute('data-filter'); renderPanel(); return; }

      const act = e.target.closest('[data-act]');
      if (!act) return;
      const no = act.getAttribute('data-no');
      const id = act.getAttribute('data-id');
      switch (act.getAttribute('data-act')) {
        case 'order-detail': orderDetailModal(no); break;
        case 'order-again': orderAgain(no); break;
        case 'order-finish':
          updateOrder(no, { status: '已完成' });
          FY.ui.toast('已确认收货，记得给花艺师留一句评价', 'success');
          renderPanel(); break;
        case 'order-cancel': {
          const m = FY.ui.openModal({
            title: '取消这一单？',
            content: '<p style="font-size:.875rem;color:var(--ink-2)">花艺师还没开始备花，现在可以免费取消。取消后订单会保留在列表里。</p>',
            footer: '<button class="btn btn--ghost btn--sm" type="button" data-modal-close>再想想</button><button class="btn btn--primary btn--sm" type="button" id="do-cancel">确认取消</button>'
          });
          const btn = $('.modal__foot #do-cancel', m) || $('#do-cancel');
          if (btn) btn.addEventListener('click', () => {
            updateOrder(no, { status: '已取消' });
            FY.ui.closeModal(); FY.ui.toast('订单已取消', 'info'); renderPanel();
          });
          break;
        }
        case 'addr-add': addrModal(null); break;
        case 'addr-edit': addrModal(id); break;
        case 'addr-default': FY.store.address.setDefault(id); FY.ui.toast('已设为默认地址', 'success'); renderPanel(); break;
        case 'addr-del': {
          const m = FY.ui.openModal({
            title: '删除这个地址？',
            content: '<p style="font-size:.875rem;color:var(--ink-2)">删除后不影响已提交的订单。</p>',
            footer: '<button class="btn btn--ghost btn--sm" type="button" data-modal-close>取消</button><button class="btn btn--primary btn--sm" type="button" id="do-del-addr">删除</button>'
          });
          const btn = $('.modal__foot #do-del-addr', m) || $('#do-del-addr');
          if (btn) btn.addEventListener('click', () => {
            FY.store.address.remove(id); FY.ui.closeModal(); FY.ui.toast('地址已删除', 'info'); renderPanel();
          });
          break;
        }
        case 'history-clear':
          FY.store.history.clear(); FY.ui.toast('浏览记录已清空', 'info'); renderPanel(); break;
        case 'save-nick': {
          const input = $('#nick-input');
          if (!input.value.trim() || input.value.trim().length < 2) { FY.ui.setFieldError(input, '昵称至少 2 个字'); input.focus(); return; }
          const nick = input.value.trim();
          const prof = Object.assign({}, FY.store.user.get(), { nickname: nick });
          FY.store.user.save(prof);
          const users = FY.store.read('fy_users', []);
          const idx = users.findIndex(x => x.id === prof.id);
          if (idx > -1) { users[idx].nickname = nick; FY.store.write('fy_users', users); }
          FY.ui.toast('昵称已更新', 'success');
          renderNav();
          $('#user-title').textContent = '我的花啦啦';
          break;
        }
        case 'theme': {
          const mode = act.getAttribute('data-mode');
          if (mode === 'auto') {
            FY.store.remove('fy_theme');
            FY.store.write('fy_theme_auto', 1);
            const sys = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            FY.app.applyTheme(sys, true);
          } else {
            FY.store.remove('fy_theme_auto');
            FY.app.applyTheme(mode);
          }
          renderPanel();
          break;
        }
        case 'reset-data': {
          const m = FY.ui.openModal({
            title: '清空这台设备上的数据？',
            content: '<p style="font-size:.875rem;color:var(--ink-2)">购物车、订单、收藏、地址、浏览记录、账号与后台演示改动都会被清除，且无法恢复。</p>',
            footer: '<button class="btn btn--ghost btn--sm" type="button" data-modal-close>取消</button><button class="btn btn--primary btn--sm" type="button" id="do-reset">确认清空</button>'
          });
          const btn = $('.modal__foot #do-reset', m) || $('#do-reset');
          if (btn) btn.addEventListener('click', () => {
            Object.keys(localStorage).filter(k => k.indexOf('fy_') === 0).forEach(k => localStorage.removeItem(k));
            FY.ui.closeModal();
            FY.ui.toast('本机数据已清空', 'info');
            setTimeout(() => { location.reload(); }, 700);
          });
          break;
        }
        default: break;
      }
    });

    // 收藏按钮由 app.js 全局处理，取消收藏后重绘
    panel.addEventListener('click', e => {
      if (e.target.closest('[data-wish]') && TAB === 'wish') {
        setTimeout(() => { if (TAB === 'wish') renderPanel(); }, 260);
      }
    });
  }

  /* ---------------- 启动 ---------------- */
  function boot() {
    const tabParam = (new URLSearchParams(location.search)).get('tab');
    TAB = TABS.some(t => t.key === tabParam) ? tabParam : 'overview';

    FY.api.init().then(d => {
      DATA = d;
      DATA.products = (d.products || []).map(p => Object.assign({}, p, {
        imgUrl: FY.api.asset(p.img),
        heat: FY.api.heat ? FY.api.heat(p) : p.heat
      }));
      renderNav();
      renderPanel();
      FY.ui.reveal();
    }).catch(err => {
      console.error('[user]', err);
      DATA = { products: [], categories: [], coupons: [] };
      renderNav();
      renderPanel();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
