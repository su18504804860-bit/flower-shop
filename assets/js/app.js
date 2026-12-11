/* ============================================================
 * app.js —— 全站框架层
 * 公共头尾渲染 / 深色模式 / 移动导航 / 购物车徽标 /
 * 事件委托（加购、收藏）/ 回到顶部 / 滚动入场
 * ============================================================ */
(function () {
  'use strict';
  const $ = FY.ui.qs, $$ = FY.ui.qsa, icon = FY.icon, ROOT = FY.api.ROOT;
  const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();

  /* ---------------- 主题 ---------------- */
  function applyTheme(mode, silent) {
    document.documentElement.setAttribute('data-theme', mode);
    FY.store.theme.set(mode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', mode === 'dark' ? '#101512' : '#FAF6EE');
    const btn = $('#theme-toggle');
    if (btn) {
      btn.setAttribute('data-state', mode === 'dark' ? 'dark' : 'light');
      btn.setAttribute('aria-checked', mode === 'dark' ? 'true' : 'false');
      btn.setAttribute('aria-label', mode === 'dark' ? '切换到日间模式' : '切换到夜间模式');
    }
    if (!silent) FY.ui.toast(mode === 'dark' ? '已切换到夜间模式' : '已切换到日间模式', 'info');
  }

  /* ---------------- 头尾 ---------------- */
  function navLink(href, label, key) {
    const active = key && page.indexOf(key) > -1 ? ' aria-current="page"' : '';
    return '<a href="' + href + '"' + active + '>' + label + '</a>';
  }

  function renderHeader() {
    const host = $('#site-header');
    if (!host) return;
    const home = ROOT + 'index.html';
    const list = ROOT + 'pages/list.html';
    const occ = ROOT + 'pages/occasion.html';
    const cartCount = FY.store.cart.count();
    const wishCount = FY.store.wish.count();
    const loginHref = ROOT + 'pages/' + (FY.store.user.isLogin() ? 'user.html' : 'login.html');

    host.innerHTML = '' +
      '<div class="announce" id="announce">' +
        '<div class="container announce__inner">' +
          '<span>' + icon('truck') + '<b>今日 18:00 前下单</b><span class="ann-extra"> · 呼和浩特同城 3 小时达 · 满 199 免运费</span><span class="ann-mob"> · 同城 3 小时达</span></span>' +
          '<button class="announce__close" type="button" aria-label="关闭公告">' + icon('close') + '</button>' +
        '</div>' +
      '</div>' +
      '<header class="site-header" id="sticky-header">' +
        '<div class="container header__inner">' +
          '<a class="brand" href="' + home + '" aria-label="花啦啦 HUALALA 首页">' +
            '<span class="brand__mark">' + icon('logo') + '</span>' +
            '<span class="brand__text"><b>花啦啦</b><i>HUALALA</i></span>' +
          '</a>' +
          '<nav class="nav" id="primary-nav" aria-label="主导航">' +
            navLink(home, '首页', 'index') +
            navLink(list, '全部花束', 'list') +
            navLink(occ, '按场合挑', 'occasion') +
            navLink(ROOT + 'pages/about.html', '关于花啦啦', 'about') +
            navLink(ROOT + 'pages/help.html', '帮助中心', 'help') +
          '</nav>' +
          '<div class="header__actions">' +
            '<div class="search" id="search-wrap">' +
              '<button class="icon-btn search__toggle" id="search-toggle" type="button" aria-label="展开搜索" aria-expanded="false" aria-controls="search-form">' + icon('search') + '</button>' +
              '<form class="search__form" id="search-form" role="search" action="' + list + '">' +
                '<label class="sr-only" for="search-input">搜索花束</label>' +
                '<input id="search-input" name="q" type="search" placeholder="搜「玫瑰」「送妈妈」" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="search-suggest" aria-autocomplete="list">' +
                '<button class="search__submit" type="submit" aria-label="搜索">' + icon('arrow-right') + '</button>' +
              '</form>' +
              '<div class="search__suggest" id="search-suggest" role="listbox" aria-label="搜索联想" hidden></div>' +
            '</div>' +
            '<button class="theme-switch" id="theme-toggle" type="button" role="switch" aria-checked="false" aria-label="切换夜间模式" data-state="light">' +
              '<span class="theme-switch__track">' +
                '<span class="theme-switch__ico theme-switch__ico--sun">' + icon('sun') + '</span>' +
                '<span class="theme-switch__ico theme-switch__ico--moon">' + icon('moon') + '</span>' +
              '</span>' +
              '<span class="theme-switch__thumb"></span>' +
            '</button>' +
            '<a class="icon-btn header__wish" href="' + ROOT + 'pages/user.html?tab=wish" aria-label="我的收藏">' + icon('heart') +
              (wishCount ? '<span class="badge">' + wishCount + '</span>' : '') + '</a>' +
            '<a class="icon-btn header__cart" href="' + ROOT + 'pages/cart.html" aria-label="购物车">' + icon('cart') +
              '<span class="badge" data-cart-count' + (cartCount ? '' : ' hidden') + '>' + cartCount + '</span></a>' +
            '<a class="icon-btn header__user" href="' + loginHref + '" aria-label="' + (FY.store.user.isLogin() ? '进入个人中心' : '登录或注册') + '">' + icon('user') + '</a>' +
          '</div>' +
          '<button class="icon-btn menu-toggle" id="menu-toggle" type="button" aria-label="打开菜单" aria-expanded="false" aria-controls="primary-nav">' + icon('menu') + '</button>' +
        '</div>' +
      '</header>';
  }

  function renderFooter() {
    const host = $('#site-footer');
    if (!host) return;
    const ROOTL = ROOT;
    host.innerHTML = '' +
      '<footer class="site-footer">' +
        '<div class="container footer__grid">' +
          '<div class="footer__brand">' +
            '<a class="brand brand--footer" href="' + ROOTL + 'index.html">' +
              '<span class="brand__mark">' + icon('logo') + '</span>' +
              '<span class="brand__text"><b>花啦啦</b><i>HUALALA</i></span>' +
            '</a>' +
            '<p>把情绪包成一束花。当日鲜切、手绑、同城三小时达——花不该只在节日出现。</p>' +
            '<div class="footer__social">' +
              '<a href="' + ROOTL + 'pages/contact.html" aria-label="微信">' + icon('wechat') + '</a>' +
              '<a href="' + ROOTL + 'pages/contact.html" aria-label="微博">' + icon('weibo') + '</a>' +
            '</div>' +
          '</div>' +
          '<div class="footer__col"><h3>选购</h3><ul>' +
            '<li><a href="' + ROOTL + 'pages/list.html">全部花束</a></li>' +
            '<li><a href="' + ROOTL + 'pages/list.html?categoryId=rose">玫瑰</a></li>' +
            '<li><a href="' + ROOTL + 'pages/list.html?categoryId=box">花盒礼盒</a></li>' +
            '<li><a href="' + ROOTL + 'pages/list.html?categoryId=basket">开业花篮</a></li>' +
          '</ul></div>' +
          '<div class="footer__col"><h3>服务</h3><ul>' +
            '<li><a href="' + ROOTL + 'pages/help.html">配送范围与时效</a></li>' +
            '<li><a href="' + ROOTL + 'pages/help.html">退换与售后</a></li>' +
            '<li><a href="' + ROOTL + 'pages/help.html">花材养护指南</a></li>' +
            '<li><a href="' + ROOTL + 'pages/about.html">关于我们</a></li>' +
          '</ul></div>' +
          '<div class="footer__col"><h3>联系</h3><ul>' +
            '<li><a href="' + ROOTL + 'pages/contact.html">门店地址</a></li>' +
            '<li><a href="tel:0471-8888888">0471-888 8888</a></li>' +
            '<li><a href="' + ROOTL + 'pages/contact.html">商务合作</a></li>' +
            '<li><a href="' + ROOTL + 'pages/admin.html">后台管理（演示）</a></li>' +
          '</ul></div>' +
        '</div>' +
        '<div class="container footer__bottom">' +
          '<p>© 2026 花啦啦 HUALALA · 内蒙古师范大学《Web 前端技术开发》课程大作业 · 纯静态演示，不构成真实交易</p>' +
          '<div class="footer__pay"><span>微信支付</span><span>支付宝</span><span>货到付款</span></div>' +
        '</div>' +
      '</footer>';
  }

  /* ---------------- 交互 ---------- */
  function updateCartBadge() {
    const count = FY.store.cart.count();
    $$('[data-cart-count]').forEach(el => {
      el.textContent = count;
      el.classList.toggle('hidden', count === 0);
      el.classList.remove('is-pop');
      void el.offsetWidth;
      el.classList.add('is-pop');
    });
    const wish = FY.store.wish.count();
    $$('.header__wish .badge').forEach(el => { el.textContent = wish; el.classList.toggle('hidden', wish === 0); });
  }

  function toggleMenu(open) {
    const nav = $('#primary-nav');
    const btn = $('#menu-toggle');
    const now = typeof open === 'boolean' ? open : !document.body.classList.contains('nav-open');
    document.body.classList.toggle('nav-open', now);
    if (nav) nav.setAttribute('aria-hidden', now ? 'false' : 'true');
    if (btn) {
      btn.setAttribute('aria-expanded', now ? 'true' : 'false');
      btn.innerHTML = icon(now ? 'close' : 'menu');
      btn.setAttribute('aria-label', now ? '关闭菜单' : '打开菜单');
    }
  }

  function toggleSearch(open) {
    const wrap = $('#search-wrap');
    if (!wrap) return;
    wrap.classList.toggle('is-open', open);
    const btn = $('#search-toggle');
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      const input = $('#search-input');
      if (input) setTimeout(() => input.focus(), 60);
    }
  }

  function handleAddCart(btn) {
    const id = btn.getAttribute('data-add-cart');
    const name = btn.getAttribute('data-name') || '';
    const spec = btn.getAttribute('data-spec') || '默认';
    const delta = Number(btn.getAttribute('data-delta')) || 0;
    const stock = Number(btn.getAttribute('data-stock')) || 99;
    FY.store.cart.add(id, spec, delta, 1, stock);
    btn.classList.add('is-added');
    btn.innerHTML = icon('check');
    setTimeout(() => { btn.classList.remove('is-added'); btn.innerHTML = icon('plus'); }, 1200);
    updateCartBadge();
    FY.ui.toast('「' + name + '」已加入购物车', 'success');
  }

  function handleWish(btn) {
    const id = btn.getAttribute('data-wish');
    const on = FY.store.wish.toggle(id);
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    updateCartBadge();
    FY.ui.toast(on ? '已加入收藏' : '已取消收藏', on ? 'success' : 'info');
  }

  function bindGlobal() {
    document.addEventListener('click', function (e) {
      const add = e.target.closest('[data-add-cart]');
      if (add) { e.preventDefault(); handleAddCart(add); return; }

      const wish = e.target.closest('[data-wish]');
      if (wish) { e.preventDefault(); handleWish(wish); return; }

      if (e.target.closest('#theme-toggle')) { applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); return; }

      if (e.target.closest('#menu-toggle')) { toggleMenu(); return; }
      if (e.target.closest('#search-toggle')) { e.preventDefault(); toggleSearch(true); return; }
      if (e.target.closest('.nav a')) { toggleMenu(false); return; }

      if (e.target.closest('.announce__close')) {
        const bar = $('#announce');
        if (bar) { bar.style.display = 'none'; FY.store.write('fy_announce_closed', 1); }
        return;
      }
      if (!e.target.closest('#search-wrap')) toggleSearch(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { toggleMenu(false); toggleSearch(false); }
    });

    const top = $('#back-to-top');
    const header = $('#sticky-header');
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop;
      if (header) header.classList.toggle('is-scrolled', y > 12);
      if (top) top.classList.toggle('is-show', y > 560);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    if (top) top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  function mountExtras() {
    if (!document.getElementById('back-to-top')) {
      const btn = document.createElement('button');
      btn.id = 'back-to-top';
      btn.className = 'back-to-top';
      btn.type = 'button';
      btn.setAttribute('aria-label', '回到顶部');
      btn.innerHTML = icon('arrow-right');
      document.body.appendChild(btn);
    }
    if (FY.store.read('fy_announce_closed', 0)) {
      const bar = $('#announce');
      if (bar) bar.style.display = 'none';
    }
    const header = $('#site-header');
    if (header) {
      const skip = document.createElement('a');
      skip.className = 'skip-link';
      skip.href = '#main';
      skip.textContent = '跳到主要内容';
      document.body.insertBefore(skip, header);
    }
  }

  /* ---------------- 启动 ---------------- */
  function boot() {
    applyTheme(FY.store.theme.get(), true);
    /* 允许通过 ?theme=dark / ?theme=light 直接指定，便于演示与截图 */
    const themeParam = new URLSearchParams(location.search).get('theme');
    if (themeParam === 'dark' || themeParam === 'light') applyTheme(themeParam, true);
    renderHeader();
    renderFooter();
    mountExtras();
    bindGlobal();
    updateCartBadge();
    $$('[data-icon]').forEach(el => {
      if (!el.firstChild) el.innerHTML = icon(el.getAttribute('data-icon'));
    });
    registerSW();
    FY.ui.reveal();
    document.dispatchEvent(new CustomEvent('fy:ready'));
  }

  /* PWA：只在 http(s)/localhost 下注册，file:// 打开时自动跳过 */
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    const okProto = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!okProto) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(ROOT + 'sw.js').catch(err => console.warn('[sw] 注册失败：', err && err.message));
    });
  }

  window.FY.app = { boot, updateCartBadge, applyTheme, toggleMenu, toggleSearch, renderHeader, renderFooter };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
