/* ============================================================
 * home.js —— 首页：首屏轮播 + 分类 / 热榜 / 新品 / 场合 / 评价渲染
 * ============================================================ */
(function () {
  'use strict';
  const $ = FY.ui.qs, $$ = FY.ui.qsa, icon = FY.icon;

  let timer = null;
  let current = 0;
  let slides = [];
  let banners = [];

  /* 轮播 CTA 兜底：后台可能只写了 "list.html" 这类相对文件，
     首页在站点根目录，直接拼会 404，这里统一补上 pages/ 前缀 */
  function resolveCta(href) {
    const h = (href || '').trim();
    if (!h) return 'pages/list.html';
    if (/^(https?:)?\/\//i.test(h) || h.charAt(0) === '/' || h.indexOf('pages/') === 0 || h.charAt(0) === '#') return h;
    return 'pages/' + h;
  }

  function setSlide(i) {
    if (!slides.length) return;
    current = (i + slides.length) % slides.length;
    slides.forEach((s, idx) => s.classList.toggle('is-active', idx === current));
    const b = banners[current] || {};
    const title = $('#hero-title');
    const eyebrow = $('#hero-eyebrow');
    const text = $('#hero-text');
    const cta = $('#hero-cta');
    if (title) title.innerHTML = FY.ui.escapeHtml(b.title || '').replace(/\n/g, '<br>');
    if (eyebrow) eyebrow.textContent = b.eyebrow || '';
    if (text) text.textContent = b.text || '';
    if (cta && b.cta) {
      cta.setAttribute('href', resolveCta(b.cta.href));
      cta.innerHTML = FY.ui.escapeHtml(b.cta.label) + '<span aria-hidden="true">→</span>';
    }
    $$('.hero__dot').forEach((d, idx) => {
      d.classList.toggle('is-active', idx === current);
      d.setAttribute('aria-current', idx === current ? 'true' : 'false');
    });
  }

  function play() {
    stop();
    timer = setInterval(() => setSlide(current + 1), 6500);
  }
  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  function renderHero(list) {
    if (!list || !list.length) return;
    banners = list;
    const host = $('#hero-slides');
    const dots = $('#hero-dots');
    if (host) {
      const build = (items, offset) => items.map((b, i) => {
        const n = i + offset;
        return '<div class="hero__slide' + (n === 0 ? ' is-active' : '') + '">' +
          '<img src="' + FY.api.asset(b.img) + '" alt="' + FY.ui.escapeHtml(b.eyebrow) + '" width="1400" height="787" ' + (n === 0 ? 'fetchpriority="high"' : 'loading="lazy"') + '>' +
        '</div>';
      }).join('');
      /* 首张图已在 index.html 静态写好：命中就直接复用，避免重建元素把 LCP 推迟一个淡入过渡 */
      const firstImg = host.querySelector('.hero__slide.is-active img');
      const keepFirst = firstImg && list[0] && firstImg.getAttribute('src') === FY.api.asset(list[0].img);
      if (keepFirst) host.insertAdjacentHTML('beforeend', build(list.slice(1), 1));
      else host.innerHTML = build(list, 0);
      slides = $$('.hero__slide', host);
    }
    if (dots) {
      dots.innerHTML = list.map((b, i) => (
        '<button class="hero__dot' + (i === 0 ? ' is-active' : '') + '" type="button" role="tab" aria-label="第 ' + (i + 1) + ' 张：' + FY.ui.escapeHtml(b.title).replace(/\n/g, ' ') + '" aria-current="' + (i === 0) + '" data-index="' + i + '"></button>'
      )).join('');
      dots.addEventListener('click', e => {
        const btn = e.target.closest('.hero__dot');
        if (!btn) return;
        setSlide(Number(btn.getAttribute('data-index')));
        play();
      });
    }
    setSlide(0);
    play();

    const hero = $('.hero');
    if (hero) {
      hero.addEventListener('mouseenter', stop);
      hero.addEventListener('mouseleave', play);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop(); else play();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' && !e.target.closest('input, textarea, select')) { setSlide(current - 1); play(); }
      if (e.key === 'ArrowRight' && !e.target.closest('input, textarea, select')) { setSlide(current + 1); play(); }
    });
  }

  function renderCategories(categories, products) {
    const host = $('#cat-strip');
    if (!host) return;
    host.innerHTML = categories.map(c => {
      const count = products.filter(p => p.categoryId === c.id).length;
      return '<a class="cat-card" href="pages/list.html?categoryId=' + c.id + '">' +
        '<img src="' + FY.api.asset(c.cover) + '" alt="' + FY.ui.escapeHtml(c.name) + '花束" width="600" height="750" loading="lazy">' +
        '<span class="cat-card__count">' + count + ' 款</span>' +
        '<span class="cat-card__text"><b>' + FY.ui.escapeHtml(c.name) + '</b><span>' + FY.ui.escapeHtml(c.en) + '</span></span>' +
        '</a>';
    }).join('');
  }

  function renderRank(products) {
    const host = $('#rank-grid');
    if (!host) return;
    const top = products.slice().sort((a, b) => b.heat - a.heat).slice(0, 4);
    if (!top.length) { host.innerHTML = FY.ui.emptyState('gift', '暂无商品', '后台添加商品后这里会自动出现'); return; }
    host.innerHTML = top.map((p, i) => FY.ui.productCard(p, { rank: '0' + (i + 1) })).join('');
  }

  function renderNew(products) {
    const host = $('#new-grid');
    if (!host) return;
    const list = products.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 4);
    host.innerHTML = list.map(p => FY.ui.productCard(p)).join('');
  }

  function renderScenes(occasions) {
    const host = $('#scene-grid');
    if (!host) return;
    host.innerHTML = occasions.slice(0, 6).map(o => (
      '<a class="scene-card" href="pages/occasion.html#' + o.id + '">' +
        '<img src="' + FY.api.asset(o.img) + '" alt="' + FY.ui.escapeHtml(o.name) + '场景花束" width="900" height="600" loading="lazy">' +
        '<span class="scene-card__arrow" aria-hidden="true">' + icon('arrow-right') + '</span>' +
        '<div class="scene-card__text"><span>' + FY.ui.escapeHtml(o.en) + '</span><b>' + FY.ui.escapeHtml(o.name) + '</b><p>' + FY.ui.escapeHtml(o.desc) + '</p></div>' +
      '</a>'
    )).join('');
  }

  function renderReviews(comments, products) {
    const host = $('#review-grid');
    if (!host) return;
    const map = {};
    products.forEach(p => { map[p.id] = p; });
    const pick = comments.filter(c => c.rating >= 5).slice(0, 3);
    if (!pick.length) return;
    host.innerHTML = pick.map(c => {
      const p = map[c.productId] || {};
      return '<article class="review-card">' +
        '<div class="review-card__head"><span class="review-card__avatar">' + FY.ui.escapeHtml((c.user || '客').slice(0, 1)) + '</span>' +
          '<div><b>' + FY.ui.escapeHtml(c.user) + '</b><span>' + c.date + ' · 购买了「' + FY.ui.escapeHtml(p.name || '花束') + '」</span></div></div>' +
        '<div>' + FY.ui.stars(c.rating) + '</div>' +
        '<p class="review-card__text">“' + FY.ui.escapeHtml(c.content) + '”</p>' +
        '<div class="review-card__meta"><span>' + FY.ui.escapeHtml(c.spec || '') + '</span><span>·</span><span>已验证购买</span></div>' +
      '</article>';
    }).join('');
  }

  function bindNewsletter() {
    const form = $('#newsletter-form');
    if (!form) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const input = $('#newsletter-email');
      const msg = $('#newsletter-msg');
      const value = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
        FY.ui.toast('邮箱格式好像不对，再检查一下', 'error');
        input.focus();
        return;
      }
      FY.store.write('fy_newsletter', value);
      if (msg) msg.innerHTML = icon('check') + '订阅成功，第一封花信周五见';
      input.value = '';
      FY.ui.toast('订阅成功', 'success');
    });
  }

  function bindVideo() {
    const btn = $('#play-atelier');
    if (!btn) return;
    btn.addEventListener('click', () => {
      FY.ui.openModal({
        title: '店内氛围 · 短片',
        wide: true,
        content: '<div class="player"><video controls autoplay playsinline poster="' + FY.api.asset('assets/img/banner/hero-2.jpg') + '">' +
          '<source src="' + FY.api.asset('assets/media/atelier.mp4') + '" type="video/mp4">' +
          '你的浏览器不支持视频播放。</video></div>' +
          '<p style="font-size:.75rem;color:var(--ink-3);margin-top:10px">拍摄于花啦啦工作室 · 晨间备花（AIGC 演示素材，8 秒）</p>'
      });
    });
  }

  function boot() {
    FY.api.init().then(d => {
      renderHero(d.banners);
      renderCategories(d.categories, d.products);
      renderRank(d.products);
      renderNew(d.products);
      renderScenes(d.occasions);
      renderReviews(d.comments, d.products);
      bindNewsletter();
      bindVideo();
      FY.ui.reveal();
    }).catch(err => {
      console.error('[home] 数据加载失败', err);
      const host = $('#rank-grid');
      if (host) host.innerHTML = FY.ui.emptyState('gift', '数据没能加载', '请通过本地服务器打开，或检查 data/products.json 是否存在');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
