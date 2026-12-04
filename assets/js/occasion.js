/* ============================================================
 * occasion.js —— 按场合选购：场合切换 + 该场合推荐商品
 * ============================================================ */
(function () {
  'use strict';
  const $ = FY.ui.qs, $$ = FY.ui.qsa, esc = FY.ui.escapeHtml;
  let DATA = null;
  let current = '';

  function productsOf(id) {
    return (DATA.products || [])
      .filter(p => (p.occasions || []).indexOf(id) > -1)
      .sort((a, b) => (b.heat || 0) - (a.heat || 0));
  }

  function renderTiles() {
    const host = $('#occasion-grid');
    if (!host) return;
    const list = (DATA.occasions || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
    host.innerHTML = list.map(o => {
      const n = productsOf(o.id).length;
      return '<button class="occasion-tile' + (o.id === current ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (o.id === current) + '" data-id="' + o.id + '">' +
        '<img src="' + FY.api.asset(o.img) + '" alt="' + esc(o.name) + '场合配花" width="900" height="600" loading="lazy">' +
        '<span class="occasion-tile__text"><span>' + esc(o.en) + '</span><b>' + esc(o.name) + '</b><p>' + esc(o.subtitle) + ' · ' + n + ' 束</p></span>' +
        '</button>';
    }).join('');
  }

  function renderDetail() {
    const occ = (DATA.occasions || []).find(o => o.id === current);
    if (!occ) return;
    $('#od-en').textContent = occ.en;
    $('#od-title').textContent = occ.name;
    $('#od-desc').textContent = occ.desc;
    const all = $('#od-all');
    all.href = 'list.html?occasion=' + encodeURIComponent(occ.id);

    const list = productsOf(occ.id).slice(0, 4);
    const grid = $('#od-grid');
    grid.innerHTML = list.length
      ? list.map(p => FY.ui.productCard(p)).join('')
      : FY.ui.emptyState('rose', '这一场合还没有上架花束', '可以先看看别的场合，或者去全部花束里按价格挑。',
        '<a class="btn btn--primary btn--sm" href="list.html">全部花束</a>');

    const detail = $('#occasion-detail');
    if (detail) {
      detail.style.animation = 'none';
      void detail.offsetWidth;
      detail.style.animation = 'fadeUp .5s var(--ease) both';
    }
    FY.ui.reveal();
  }

  function select(id) {
    if (!id || id === current) return;
    current = id;
    $$('[data-id]', $('#occasion-grid')).forEach(b => {
      const on = b.getAttribute('data-id') === id;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const url = new URL(location.href);
    url.searchParams.set('occasion', id);
    history.replaceState(null, '', url.toString());
    renderDetail();
  }

  function boot() {
    const q = (new URLSearchParams(location.search)).get('occasion');
    FY.api.init().then(d => {
      DATA = {
        occasions: d.occasions || [],
        products: (d.products || []).map(p => Object.assign({}, p, { imgUrl: FY.api.asset(p.img), heat: FY.api.heat(p) })),
        categories: d.categories || []
      };
      const first = (DATA.occasions.find(o => o.id === q) || DATA.occasions.slice().sort((a, b) => (a.order || 0) - (b.order || 0))[0] || {}).id;
      if (!first) {
        $('#occasion-grid').innerHTML = FY.ui.emptyState('rose', '场合数据没加载出来', '请刷新页面重试。', '');
        return;
      }
      current = first;
      renderTiles();
      renderDetail();

      $('#occasion-grid').addEventListener('click', e => {
        const b = e.target.closest('[data-id]');
        if (b) select(b.getAttribute('data-id'));
      });
      // 键盘左右切换（tablist 无障碍）
      $('#occasion-grid').addEventListener('keydown', e => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const arr = $$('[data-id]', $('#occasion-grid'));
        const idx = arr.findIndex(b => b.getAttribute('data-id') === current);
        const next = arr[(idx + (e.key === 'ArrowRight' ? 1 : arr.length - 1)) % arr.length];
        if (next) { next.focus(); select(next.getAttribute('data-id')); }
      });
    }).catch(err => {
      console.error('[occasion]', err);
      FY.ui.toast('场合数据加载失败', 'error');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
