/* ============================================================
 * ui.js —— 通用 UI 层：格式化、商品卡片、Toast、弹窗、灯箱、滚动入场
 * 不依赖任何框架，全部返回 HTML 字符串或操作真实 DOM。
 * ============================================================ */
(function () {
  'use strict';

  const icon = name => (window.FY && window.FY.icon ? window.FY.icon(name) : '');
  const ROOT = () => (window.FY && window.FY.api ? window.FY.api.ROOT : '');

  /* ---------- 基础工具 ---------- */
  const qs = (sel, ctx) => (ctx || document).querySelector(sel);
  const qsa = (sel, ctx) => Array.prototype.slice.call((ctx || document).querySelectorAll(sel));

  function money(n) {
    const v = Number(n) || 0;
    return '¥' + (v % 1 === 0 ? v : v.toFixed(2));
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function highlight(text, kw) {
    const t = escapeHtml(text);
    if (!kw) return t;
    const safe = escapeHtml(kw).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return t.replace(new RegExp('(' + safe + ')', 'gi'), '<mark>$1</mark>');
  }

  function debounce(fn, wait) {
    let timer = null;
    return function () {
      const args = arguments, ctx = this;
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(ctx, args), wait || 200);
    };
  }

  function stars(rating, size) {
    const r = Math.round(Number(rating) || 0);
    let out = '<span class="stars ' + (size === 'sm' ? 'stars--sm' : '') + '" role="img" aria-label="评分 ' + escapeHtml(rating) + ' 分">';
    for (let i = 1; i <= 5; i++) {
      out += '<svg class="icon stars__item' + (i <= r ? ' is-on' : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.6 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8L12 3.6Z"/></svg>';
    }
    return out + '</span>';
  }

  /* ---------- 商品卡片 ---------- */
  function productCard(p, opts) {
    opts = opts || {};
    const href = ROOT() + 'pages/detail.html?id=' + encodeURIComponent(p.id);
    const tag = (p.tags && p.tags[0]) || '';
    const spec = (p.specs && p.specs[0]) ? p.specs[0].label : '默认';
    const delta = (p.specs && p.specs[0]) ? p.specs[0].delta : 0;
    const wished = window.FY.store.wish.has(p.id);
    const rank = opts.rank ? '<span class="p-card__rank">' + opts.rank + '</span>' : '';
    const kw = opts.keyword || '';
    return '' +
      '<article class="p-card" data-id="' + p.id + '">' +
        '<div class="p-card__media">' +
          rank +
          '<a class="p-card__link" href="' + href + '" aria-label="查看 ' + escapeHtml(p.name) + ' 详情">' +
            '<img src="' + (p.imgUrl || ROOT() + p.img) + '" alt="' + escapeHtml(p.name + ' · ' + p.subtitle) + '" width="760" height="1013" loading="lazy" decoding="async">' +
          '</a>' +
          (tag ? '<span class="p-card__tag">' + escapeHtml(tag) + '</span>' : '') +
          '<button class="p-card__wish' + (wished ? ' is-on' : '') + '" type="button" data-wish="' + p.id + '" aria-label="收藏 ' + escapeHtml(p.name) + '" aria-pressed="' + wished + '">' + icon('heart') + '</button>' +
        '</div>' +
        '<div class="p-card__body">' +
          '<div class="p-card__meta">' + (p.categoryName ? '<span>' + escapeHtml(p.categoryName) + '</span>' : '<span>花啦啦严选</span>') +
            '<span class="p-card__rate">' + stars(p.rating, 'sm') + '<em>' + p.rating + '</em></span>' +
          '</div>' +
          '<h3 class="p-card__name"><a href="' + href + '">' + highlight(p.name, kw) + '</a></h3>' +
          '<p class="p-card__sub">' + highlight(p.subtitle, kw) + '</p>' +
          '<div class="p-card__foot">' +
            '<div class="p-card__price"><strong>' + money(p.price) + '</strong>' +
              (p.originalPrice ? '<del>' + money(p.originalPrice) + '</del>' : '') +
              '<span class="p-card__sales">已售 ' + p.sales + '</span>' +
            '</div>' +
            '<button class="btn btn--round" type="button" data-add-cart="' + p.id + '" data-name="' + escapeHtml(p.name) + '" data-spec="' + escapeHtml(spec) + '" data-delta="' + delta + '" data-stock="' + (p.stock || 99) + '" data-img="' + (p.imgUrl || ROOT() + p.img) + '" data-price="' + p.price + '" aria-label="把 ' + escapeHtml(p.name) + ' 加入购物车">' + icon('plus') + '</button>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  /* ---------- Toast ---------- */
  let toastTimer = null;
  function toast(message, type) {
    let box = qs('#fy-toast');
    if (!box) {
      box = document.createElement('div');
      box.id = 'fy-toast';
      box.className = 'toast';
      box.setAttribute('role', 'status');
      box.setAttribute('aria-live', 'polite');
      document.body.appendChild(box);
    }
    const iconName = type === 'error' ? 'close' : (type === 'info' ? 'sparkle' : 'check');
    box.className = 'toast is-show toast--' + (type || 'success');
    box.innerHTML = icon(iconName) + '<span>' + escapeHtml(message) + '</span>';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { box.className = 'toast'; }, 2200);
  }

  /* ---------- 通用弹窗 ---------- */
  function closeModal() {
    const m = qs('#fy-modal');
    if (!m) return;
    m.classList.remove('is-open');
    document.body.classList.remove('no-scroll');
    setTimeout(() => { if (m && !m.classList.contains('is-open')) m.remove(); }, 200);
  }

  function openModal(opt) {
    opt = opt || {};
    closeModal();
    const m = document.createElement('div');
    m.id = 'fy-modal';
    m.className = 'modal';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-label', opt.title || '弹窗');
    m.innerHTML = '' +
      '<div class="modal__mask" data-modal-close></div>' +
      '<div class="modal__panel' + (opt.wide ? ' modal__panel--wide' : '') + '">' +
        '<header class="modal__head">' +
          '<h2>' + escapeHtml(opt.title || '') + '</h2>' +
          '<button class="icon-btn" type="button" data-modal-close aria-label="关闭">' + icon('close') + '</button>' +
        '</header>' +
        '<div class="modal__body">' + (opt.content || '') + '</div>' +
        (opt.footer ? '<footer class="modal__foot">' + opt.footer + '</footer>' : '') +
      '</div>';
    document.body.appendChild(m);
    document.body.classList.add('no-scroll');
    requestAnimationFrame(() => m.classList.add('is-open'));
    m.addEventListener('click', e => {
      if (e.target.closest('[data-modal-close]')) closeModal();
    });
    const focusTarget = m.querySelector('input, select, textarea, button:not([data-modal-close])');
    if (focusTarget) setTimeout(() => focusTarget.focus(), 120);
    return m;
  }

  /* ---------- 图片灯箱 ---------- */
  function lightbox(src, alt) {
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', '查看大图');
    box.innerHTML = '<button class="icon-btn lightbox__close" type="button" aria-label="关闭大图">' + icon('close') + '</button>' +
      '<img src="' + src + '" alt="' + escapeHtml(alt || '') + '">';
    document.body.appendChild(box);
    document.body.classList.add('no-scroll');
    requestAnimationFrame(() => box.classList.add('is-open'));
    const close = () => { box.classList.remove('is-open'); document.body.classList.remove('no-scroll'); setTimeout(() => box.remove(), 200); };
    box.addEventListener('click', e => { if (e.target === box || e.target.closest('.lightbox__close')) close(); });
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); }
    });
  }

  /* ---------- 滚动入场动画 ---------- */
  let revealIO = null;
  let revealBound = false;
  function revealSweep() {
    qsa('.reveal:not(.is-in)').forEach(n => {
      const r = n.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) n.classList.add('is-in');
    });
  }
  function reveal(selector) {
    const nodes = qsa(selector || '.reveal').filter(n => n.getAttribute('data-rv') !== '1');
    if (!nodes.length) return;
    if (!('IntersectionObserver' in window)) {
      nodes.forEach(n => n.classList.add('is-in'));
      return;
    }
    if (!revealIO) {
      revealIO = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            revealIO.unobserve(en.target);
          }
        });
      }, { threshold: 0.02, rootMargin: '0px 0px -10px 0px' });
    }
    nodes.forEach(n => {
      n.setAttribute('data-rv', '1');
      revealIO.observe(n);
    });
    if (!revealBound) {
      revealBound = true;
      window.addEventListener('scroll', debounce(revealSweep, 120), { passive: true });
    }
    // 兜底：已经在视口内（或刚进入）的元素，稍后强制显示，避免出现整块空白
    setTimeout(revealSweep, 320);
  }

  /* ---------- 空状态 / 骨架 ---------- */
  function emptyState(iconName, title, text, actionHtml) {
    return '<div class="empty">' + icon(iconName || 'gift') +
      '<h3>' + escapeHtml(title) + '</h3>' +
      '<p>' + escapeHtml(text || '') + '</p>' + (actionHtml ? '<div class="empty__actions">' + actionHtml + '</div>' : '') + '</div>';
  }

  function skeleton(n) {
    let out = '';
    for (let i = 0; i < (n || 4); i++) {
      out += '<div class="p-card p-card--skeleton"><div class="sk sk--media"></div><div class="p-card__body"><div class="sk sk--line"></div><div class="sk sk--line sk--short"></div><div class="sk sk--price"></div></div></div>';
    }
    return out;
  }

  /* ---------- 表单校验辅助 ---------- */
  function setFieldError(input, message) {
    const field = input.closest('.field') || input.parentNode;
    field.classList.toggle('is-error', !!message);
    let tip = field.querySelector('.field__error');
    if (!tip) {
      tip = document.createElement('p');
      tip.className = 'field__error';
      field.appendChild(tip);
    }
    tip.textContent = message || '';
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    return !message;
  }

  const validators = {
    phone(v) { return /^1[3-9]\d{9}$/.test(String(v || '').trim()) ? '' : '请输入 11 位有效手机号'; },
    required(v) { return String(v || '').trim() ? '' : '这一项不能为空'; },
    minLen(v, n) { return String(v || '').trim().length >= n ? '' : '至少 ' + n + ' 个字符'; },
    password(v) {
      const s = String(v || '');
      if (s.length < 6) return '密码至少 6 位';
      if (!/[a-zA-Z]/.test(s) || !/\d/.test(s)) return '密码需同时包含字母和数字';
      return '';
    },
    same(v, other) { return v === other ? '' : '两次输入的密码不一致'; }
  };

  window.FY = window.FY || {};
  window.FY.ui = { qs, qsa, money, escapeHtml, highlight, debounce, stars, productCard, toast, openModal, closeModal, lightbox, reveal, emptyState, skeleton, setFieldError, validators };
})();
