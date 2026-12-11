/* ============================================================
 * detail.js —— 详情页：画廊 / 规格价格 / 加购 / 自定义视频音频控件 / 评价
 * ============================================================ */
(function () {
  'use strict';
  const $ = FY.ui.qs, $$ = FY.ui.qsa, icon = FY.icon;
  let DATA = null;
  let P = null;
  let specIndex = 0;
  let qty = 1;

  /* ---------- 价格 ---------- */
  function unitPrice() {
    const s = (P.specs || [])[specIndex] || { delta: 0 };
    return Number(P.price) + Number(s.delta || 0);
  }
  function originPrice() {
    const s = (P.specs || [])[specIndex] || { delta: 0 };
    return Number(P.originalPrice || P.price) + Number(s.delta || 0);
  }

  function updatePrice() {
    const unit = unitPrice();
    const old = originPrice();
    const priceEl = $('#price-main'), oldEl = $('#price-old'), saveEl = $('#price-save');
    const tipEl = $('#price-tip'), barEl = $('#bar-price'), barSpec = $('#bar-spec');
    if (priceEl) priceEl.textContent = FY.ui.money(unit);
    if (oldEl) {
      oldEl.textContent = FY.ui.money(old);
      oldEl.style.display = old > unit ? '' : 'none';
    }
    if (saveEl) {
      saveEl.textContent = '省 ' + FY.ui.money(Math.max(0, old - unit));
      saveEl.style.display = old > unit ? '' : 'none';
    }
    if (tipEl) tipEl.textContent = '含包装与手写卡片 · ' + (unit >= 199 ? '本单免运费' : '满 199 免运费');
    if (barEl) barEl.textContent = FY.ui.money(unit);
    if (barSpec) barSpec.textContent = (P.specs[specIndex] || {}).label || '标准束';
  }

  /* ---------- 画廊 ---------- */
  let gIndex = 0;
  function renderGallery(p) {
    const imgs = p.galleryUrls || [p.imgUrl];
    const main = $('#gallery-img'), thumbs = $('#gallery-thumbs'), mainWrap = $('#gallery-main');
    if (!main || !thumbs) return;
    gIndex = 0;
    main.src = imgs[0];
    main.alt = p.name + ' · ' + p.subtitle;
    thumbs.innerHTML = imgs.map((src, i) => (
      '<button class="gallery__thumb' + (i === 0 ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (i === 0) + '" data-index="' + i + '" aria-label="查看第 ' + (i + 1) + ' 张图片">' +
        '<img src="' + src + '" alt="' + FY.ui.escapeHtml(p.name) + ' 视图 ' + (i + 1) + '" width="800" height="800" loading="lazy">' +
      '</button>'
    )).join('');

    thumbs.addEventListener('click', e => {
      const btn = e.target.closest('.gallery__thumb');
      if (!btn) return;
      const i = Number(btn.getAttribute('data-index'));
      gIndex = i;
      main.style.opacity = '0';
      setTimeout(() => { main.src = imgs[i]; main.style.opacity = '1'; }, 160);
      $$('.gallery__thumb', thumbs).forEach((b, idx) => {
        b.classList.toggle('is-active', idx === i);
        b.setAttribute('aria-selected', idx === i ? 'true' : 'false');
      });
    });

    if (mainWrap) {
      mainWrap.addEventListener('click', () => FY.ui.lightbox(imgs[gIndex], p.name));
      mainWrap.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); FY.ui.lightbox(imgs[gIndex], p.name); }
      });
    }
  }

  /* ---------- 规格 ---------- */
  function renderSpecs(p) {
    const host = $('#spec-list');
    if (!host) return;
    host.innerHTML = (p.specs || [{ label: '标准束', delta: 0 }]).map((s, i) => (
      '<button class="spec-option' + (i === 0 ? ' is-active' : '') + '" type="button" data-index="' + i + '" aria-pressed="' + (i === 0) + '">' +
        FY.ui.escapeHtml(s.label) +
        (s.delta ? '<em>' + (s.delta > 0 ? '+' : '') + FY.ui.money(s.delta) + '</em>' : '<em>不加价</em>') +
      '</button>'
    )).join('');
    host.addEventListener('click', e => {
      const btn = e.target.closest('.spec-option');
      if (!btn) return;
      specIndex = Number(btn.getAttribute('data-index'));
      $$('.spec-option', host).forEach((b, i) => {
        b.classList.toggle('is-active', i === specIndex);
        b.setAttribute('aria-pressed', i === specIndex ? 'true' : 'false');
      });
      updatePrice();
    });
  }

  /* ---------- 数量 ---------- */
  function bindQty() {
    const input = $('#qty-input');
    const minus = $('#qty-minus'), plus = $('#qty-plus');
    const stock = Number(P.stock) || 99;
    const set = v => {
      qty = Math.max(1, Math.min(stock, v));
      if (input) input.value = qty;
      if (minus) minus.disabled = qty <= 1;
      if (plus) plus.disabled = qty >= stock;
    };
    if (minus) minus.addEventListener('click', () => set(qty - 1));
    if (plus) plus.addEventListener('click', () => set(qty + 1));
    if (input) input.addEventListener('change', () => set(Number(input.value) || 1));
    set(1);
  }

  /* ---------- 加购 / 立即购买 ---------- */
  function addToCart(goCheckout) {
    const spec = (P.specs || [])[specIndex] || { label: '标准束', delta: 0 };
    FY.store.cart.add(P.id, spec.label, spec.delta, qty, P.stock);
    FY.app.updateCartBadge();
    if (goCheckout) {
      location.href = 'checkout.html';
    } else {
      FY.ui.toast('已加入购物车 · ' + spec.label + ' × ' + qty, 'success');
    }
  }

  /* ---------- 收藏 ---------- */
  function bindWish() {
    const btn = $('#detail-wish');
    if (!btn) return;
    const on = FY.store.wish.has(P.id);
    btn.innerHTML = icon('heart');
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.addEventListener('click', () => {
      const now = FY.store.wish.toggle(P.id);
      btn.classList.toggle('is-on', now);
      btn.setAttribute('aria-pressed', now ? 'true' : 'false');
      FY.app.updateCartBadge();
      FY.ui.toast(now ? '已加入收藏' : '已取消收藏', now ? 'success' : 'info');
    });
  }

  /* ---------- 详情文案 ---------- */
  function renderStory(p) {
    const copy = $('#story-copy');
    if (copy) {
      copy.innerHTML = '<p style="font-size:1.0625rem;color:var(--ink)">' + FY.ui.escapeHtml(p.desc) + '</p>' +
        '<h3 style="font-size:.9375rem;margin:22px 0 8px">花语</h3>' +
        '<p>' + FY.ui.escapeHtml(p.flowerLanguage) + '</p>' +
        '<h3 style="font-size:.9375rem;margin:22px 0 8px">养护提示</h3>' +
        '<p>' + FY.ui.escapeHtml(p.care) + '</p>';
    }
    const img = $('#story-img'), cap = $('#story-caption');
    if (img && p.galleryUrls && p.galleryUrls[1]) img.src = p.galleryUrls[1];
    if (cap) cap.textContent = p.name + ' · 花头与包装细节，花啦啦工作室实拍';

    const table = $('#info-table');
    if (table) {
      const specs = (p.specs || []).map(s => s.label + '（' + FY.ui.money(p.price + s.delta) + '）').join(' / ');
      table.innerHTML =
        '<tr><th>花材清单</th><td>' + FY.ui.escapeHtml((p.materials || []).join('、')) + '</td></tr>' +
        '<tr><th>可选规格</th><td>' + FY.ui.escapeHtml(specs) + '</td></tr>' +
        '<tr><th>配送时效</th><td>呼和浩特市区 3 小时达；18:00 前下单当日送达，可指定时间段</td></tr>' +
        '<tr><th>包装方式</th><td>雾面纸分层包装 + 缎带手绑，附养护卡片与手写贺卡（免费）</td></tr>' +
        '<tr><th>售后说明</th><td>收货 48 小时内如花材明显损伤，拍照联系客服，免费重做或全额退款</td></tr>';
    }
  }

  /* ---------- 评价 ---------- */
  function allComments(p) {
    const seed = (DATA.comments || []).filter(c => c.productId === p.id);
    const mine = FY.store.comment.all(p.id);
    return mine.concat(seed);
  }

  function renderReviews(p) {
    const list = allComments(p);
    const avg = list.length ? (list.reduce((s, c) => s + Number(c.rating || 5), 0) / list.length) : p.rating;
    const scoreEl = $('#score-num'), starsEl = $('#score-stars'), countEl = $('#review-count');
    if (scoreEl) scoreEl.textContent = avg.toFixed(1);
    if (starsEl) starsEl.innerHTML = FY.ui.stars(avg);
    if (countEl) countEl.textContent = list.length;

    const bars = $('#rate-bars');
    if (bars) {
      const total = list.length || 1;
      bars.innerHTML = [5, 4, 3, 2, 1].map(star => {
        const n = list.filter(c => Number(c.rating) === star).length;
        const pct = Math.round(n / total * 100);
        return '<div class="rate-bar"><span>' + star + ' 星</span><div class="rate-bar__track"><div class="rate-bar__fill" style="width:' + pct + '%"></div></div><em>' + n + '</em></div>';
      }).join('');
    }

    const host = $('#review-list');
    if (host) {
      host.innerHTML = list.length ? list.map(c => (
        '<article class="review-item">' +
          '<div class="review-item__head"><span class="avatar">' + FY.ui.escapeHtml((c.user || '客').slice(0, 1)) + '</span>' +
            '<div><b>' + FY.ui.escapeHtml(c.user || '匿名买家') + '</b><span>' + (c.date || '') + ' · ' + FY.ui.escapeHtml(c.spec || '') + '</span></div>' +
            '<span style="margin-left:auto">' + FY.ui.stars(c.rating, 'sm') + '</span></div>' +
          '<p class="review-item__text">' + FY.ui.escapeHtml(c.content) + '</p>' +
          '<span class="review-item__spec">已验证购买</span>' +
        '</article>'
      )).join('') : '<p style="font-size:.8125rem;color:var(--ink-3);padding:16px 0">还没有评价，买过的人会在这里说两句。</p>';
    }
  }

  function bindReviewForm() {
    const btn = $('#write-review');
    if (!btn) return;
    btn.addEventListener('click', () => {
      let rating = 5;
      const modal = FY.ui.openModal({
        title: '写一条评价',
        content: '<div class="field"><label>你的评分</label><div class="chip-group" id="rate-picker">' +
            [5, 4, 3, 2, 1].map(n => '<button type="button" class="chip' + (n === 5 ? ' is-active' : '') + '" data-rate="' + n + '">' + n + ' 星</button>').join('') +
            '</div></div>' +
          '<div class="field"><label for="review-text">说点什么 <span class="req">*</span></label>' +
            '<textarea class="textarea" id="review-text" maxlength="200" placeholder="花新不新鲜、包装好不好看、送达准不准时……"></textarea>' +
            '<span class="field__hint">最多 200 字，至少 5 个字</span></div>',
        footer: '<button class="btn btn--ghost btn--sm" type="button" data-modal-close>取消</button>' +
          '<button class="btn btn--primary btn--sm" type="button" id="review-submit">发布评价</button>'
      });
      const picker = modal.querySelector('#rate-picker');
      picker.addEventListener('click', e => {
        const b = e.target.closest('[data-rate]');
        if (!b) return;
        rating = Number(b.getAttribute('data-rate'));
        Array.prototype.forEach.call(picker.children, c => c.classList.toggle('is-active', c === b));
      });
      modal.querySelector('#review-submit').addEventListener('click', () => {
        const text = modal.querySelector('#review-text').value.trim();
        if (text.length < 5) { FY.ui.toast('再多写几个字吧（至少 5 个字）', 'error'); return; }
        const user = FY.store.user.get();
        FY.store.comment.add(P.id, {
          user: user ? user.nickname : '我',
          rating: rating,
          spec: (P.specs[specIndex] || {}).label || '',
          content: text
        });
        FY.ui.closeModal();
        renderReviews(P);
        FY.ui.toast('评价已发布，谢谢你的反馈', 'success');
      });
    });
  }

  /* ---------- 相关推荐 ---------- */
  function renderRelated(p) {
    const host = $('#related-grid');
    if (!host) return;
    let list = DATA.products.filter(x => x.id !== p.id && x.categoryId === p.categoryId);
    if (list.length < 4) {
      list = list.concat(DATA.products.filter(x => x.id !== p.id && list.indexOf(x) === -1 && (x.occasions || []).some(o => (p.occasions || []).indexOf(o) > -1)));
    }
    list = list.slice(0, 4);
    host.innerHTML = list.length ? list.map(x => FY.ui.productCard(x)).join('') : FY.ui.emptyState('gift', '暂无相关推荐', '去全部花束里逛逛');
  }

  /* ---------- 视频控件 ---------- */
  function bindVideo() {
    const video = $('#craft-video');
    const btn = $('#video-toggle'), bar = $('#video-bar'), prog = $('#video-progress'), time = $('#video-time'), mute = $('#video-mute');
    if (!video || !btn) return;
    const fmt = s => {
      if (!isFinite(s)) s = 0;
      const m = Math.floor(s / 60), sec = Math.floor(s % 60);
      return m + ':' + (sec < 10 ? '0' + sec : sec);
    };
    const sync = () => {
      if (video.duration) {
        const pct = video.currentTime / video.duration * 100;
        prog.style.width = pct + '%';
        bar.setAttribute('aria-valuenow', Math.round(pct));
        time.textContent = fmt(video.currentTime) + ' / ' + fmt(video.duration);
      }
    };
    btn.addEventListener('click', () => {
      if (video.paused) { video.play().catch(() => {}); } else { video.pause(); }
    });
    video.addEventListener('play', () => { btn.innerHTML = icon('pause'); btn.setAttribute('aria-label', '暂停视频'); });
    video.addEventListener('pause', () => { btn.innerHTML = icon('play'); btn.setAttribute('aria-label', '播放视频'); });
    video.addEventListener('timeupdate', sync);
    video.addEventListener('loadedmetadata', sync);
    video.addEventListener('ended', () => { btn.innerHTML = icon('play'); });
    bar.addEventListener('click', e => {
      const rect = bar.getBoundingClientRect();
      if (video.duration) video.currentTime = (e.clientX - rect.left) / rect.width * video.duration;
    });
    mute.addEventListener('click', () => {
      video.muted = !video.muted;
      mute.innerHTML = icon('volume');
      mute.setAttribute('aria-label', video.muted ? '取消静音' : '静音');
      mute.style.opacity = video.muted ? '.5' : '1';
    });
  }

  /* ---------- 音频控件 ---------- */
  function bindAudio() {
    const audio = $('#audio-el');
    const btn = $('#audio-btn'), fill = $('#audio-fill'), track = $('#audio-track'), time = $('#audio-time');
    if (!audio || !btn) return;
    const fmt = s => {
      if (!isFinite(s)) s = 0;
      const m = Math.floor(s / 60), sec = Math.floor(s % 60);
      return m + ':' + (sec < 10 ? '0' + sec : sec);
    };
    const sync = () => {
      if (audio.duration) {
        const pct = audio.currentTime / audio.duration * 100;
        fill.style.width = pct + '%';
        track.setAttribute('aria-valuenow', Math.round(pct));
        time.textContent = fmt(audio.currentTime);
      }
    };
    btn.addEventListener('click', () => {
      if (audio.paused) audio.play().catch(() => {}); else audio.pause();
    });
    audio.addEventListener('play', () => { btn.innerHTML = icon('pause'); btn.setAttribute('aria-label', '暂停音频'); });
    audio.addEventListener('pause', () => { btn.innerHTML = icon('play'); btn.setAttribute('aria-label', '播放音频'); });
    audio.addEventListener('timeupdate', sync);
    audio.addEventListener('loadedmetadata', sync);
    audio.addEventListener('ended', () => { btn.innerHTML = icon('play'); });
    track.addEventListener('click', e => {
      const rect = track.getBoundingClientRect();
      if (audio.duration) audio.currentTime = (e.clientX - rect.left) / rect.width * audio.duration;
    });
  }

  /* ---------- 启动 ---------- */
  function boot() {
    FY.api.init().then(d => {
      DATA = d;
      const id = (new URLSearchParams(location.search)).get('id');
      P = d.products.find(x => x.id === id) || d.products[0];
      if (!P) { location.href = 'list.html'; return; }

      document.title = P.name + ' · ' + P.subtitle + ' · 花啦啦 HUALALA';
      const crumb = $('#crumb-name');
      if (crumb) crumb.textContent = P.name;

      $('#detail-name').textContent = P.name;
      $('#detail-sub').textContent = P.subtitle;

      const badges = $('#detail-badges');
      if (badges) badges.innerHTML = (P.tags || []).map(t => '<span>' + FY.ui.escapeHtml(t) + '</span>').join('');

      const rate = $('#detail-rate');
      if (rate) {
        rate.innerHTML = FY.ui.stars(P.rating) + '<b>' + P.rating + '</b><span>·</span><span>' + P.reviewCount + ' 条评价</span><span>·</span><span>已售 ' + P.sales + '</span><span>·</span><span>热度 ' + P.heat + '</span>';
      }

      renderGallery(P);
      renderSpecs(P);
      bindQty();
      updatePrice();
      bindWish();
      renderStory(P);
      renderReviews(P);
      bindReviewForm();
      renderRelated(P);
      bindVideo();
      bindAudio();

      const stock = $('#stock-tip');
      if (stock) stock.textContent = '现货 ' + P.stock + ' 束 · 今日 18:00 前下单可当天送达';

      $('#add-cart').addEventListener('click', () => addToCart(false));
      $('#buy-now').addEventListener('click', () => addToCart(true));
      const barAdd = $('#bar-add'), barBuy = $('#bar-buy');
      if (barAdd) barAdd.addEventListener('click', () => addToCart(false));
      if (barBuy) barBuy.addEventListener('click', () => addToCart(true));

      FY.store.history.push(P.id);
      FY.ui.reveal();
    }).catch(err => {
      console.error('[detail]', err);
      FY.ui.toast('商品数据加载失败', 'error');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
