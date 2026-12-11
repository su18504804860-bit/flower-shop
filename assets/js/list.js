/* ============================================================
 * list.js —— 列表 / 分类页：筛选、排序、加载更多、搜索高亮
 * 所有筛选逻辑走 FY.api.query()，等价于后端接收查询参数
 * ============================================================ */
(function () {
  'use strict';
  const $ = FY.ui.qs, $$ = FY.ui.qsa;
  const params = new URLSearchParams(location.search);

  const state = {
    categoryId: params.get('categoryId') || 'all',
    occasion: params.get('occasion') || '',
    keyword: params.get('q') || '',
    sort: params.get('sort') || 'default',
    colors: params.get('colors') ? params.get('colors').split(',') : [],
    min: params.get('min') || '',
    max: params.get('max') || '',
    page: 1,
    pageSize: 8
  };

  let DATA = null;
  let RESULT = [];
  let CATS = [];
  let OCCS = [];

  const PRICE_BANDS = [
    { label: '¥199 以下', min: 0, max: 199 },
    { label: '¥200 – 299', min: 200, max: 299 },
    { label: '¥300 – 499', min: 300, max: 499 },
    { label: '¥500 以上', min: 500, max: '' }
  ];

  /* ---------- 顶部标题 ---------- */
  function headText() {
    const cat = CATS.find(c => c.id === state.categoryId);
    const occ = OCCS.find(o => o.id === state.occasion);
    let title = '全部花束';
    let desc = '当日鲜切，花艺师手绑。不确定选什么，就按颜色挑——顺眼的那束通常不会错。';
    if (state.keyword) {
      title = '搜索「' + state.keyword + '」';
      desc = '在花名、标签、花材说明中匹配关键词。没找到合适的？换个词，或直接按场合挑。';
    } else if (cat) {
      title = cat.name + '花束';
      desc = cat.desc + '。' + cat.en + ' 系列共 ' + DATA.products.filter(p => p.categoryId === cat.id).length + ' 款。';
    } else if (occ) {
      title = occ.name + ' · 场景推荐';
      desc = occ.desc;
    }
    const t = $('#list-title'), d = $('#list-desc'), crumb = $('#crumb-current');
    if (t) t.textContent = title;
    if (d) d.textContent = desc;
    if (crumb) crumb.textContent = title;
    document.title = title + ' · 花啦啦 HUALALA';
  }

  /* ---------- 筛选面板 ---------- */
  function renderFilters() {
    const catHost = $('#filter-category');
    const occHost = $('#filter-occasion');
    const colorHost = $('#filter-color');
    const priceHost = $('#filter-price');

    if (catHost) {
      catHost.innerHTML = [
        '<label class="check"><span>全部分类</span><span><input type="radio" name="category" value="all"' + (state.categoryId === 'all' ? ' checked' : '') + '></span></label>'
      ].concat(CATS.map(c => {
        const n = DATA.products.filter(p => p.categoryId === c.id).length;
        return '<label class="check"><span>' + FY.ui.escapeHtml(c.name) + '</span><span style="display:flex;align-items:center;gap:6px"><em>' + n + '</em><input type="radio" name="category" value="' + c.id + '"' + (state.categoryId === c.id ? ' checked' : '') + '></span></label>';
      })).join('');
    }

    if (occHost) {
      occHost.innerHTML = [
        '<label class="check"><span>不限场合</span><span><input type="radio" name="occasion" value=""' + (!state.occasion ? ' checked' : '') + '></span></label>'
      ].concat(OCCS.map(o => (
        '<label class="check"><span>' + FY.ui.escapeHtml(o.name) + '</span><span><input type="radio" name="occasion" value="' + o.id + '"' + (state.occasion === o.id ? ' checked' : '') + '></span></label>'
      ))).join('');
    }

    if (priceHost) {
      priceHost.innerHTML = PRICE_BANDS.map(b => {
        const active = String(state.min) === String(b.min) && String(state.max) === String(b.max);
        return '<button class="chip' + (active ? ' is-active' : '') + '" type="button" data-min="' + b.min + '" data-max="' + b.max + '">' + b.label + '</button>';
      }).join('');
      const minInput = $('#price-min'), maxInput = $('#price-max');
      if (minInput) minInput.value = state.min;
      if (maxInput) maxInput.value = state.max;
    }

    if (colorHost) {
      const colors = [];
      DATA.products.forEach(p => (p.colors || []).forEach(c => { if (colors.indexOf(c) === -1) colors.push(c); }));
      colorHost.innerHTML = colors.map(c => (
        '<button class="chip' + (state.colors.indexOf(c) > -1 ? ' is-active' : '') + '" type="button" data-color="' + c + '">' + c + '</button>'
      )).join('');
    }
  }

  /* ---------- 已选条件 ---------- */
  function renderActive() {
    const host = $('#active-filters');
    if (!host) return;
    const chips = [];
    if (state.categoryId !== 'all') {
      const c = CATS.find(x => x.id === state.categoryId);
      if (c) chips.push({ label: c.name, key: 'categoryId' });
    }
    if (state.occasion) {
      const o = OCCS.find(x => x.id === state.occasion);
      if (o) chips.push({ label: o.name, key: 'occasion' });
    }
    state.colors.forEach(c => chips.push({ label: c + '色', key: 'color', value: c }));
    if (state.min !== '' || state.max !== '') chips.push({ label: '¥' + (state.min || 0) + ' – ' + (state.max || '不限'), key: 'price' });
    if (state.keyword) chips.push({ label: '“' + state.keyword + '”', key: 'q' });

    host.innerHTML = chips.length ? '<span class="sr-only">已选条件：</span>' + chips.map(c => (
      '<button class="chip" type="button" data-remove="' + c.key + '" data-value="' + (c.value || '') + '" aria-label="移除筛选条件 ' + FY.ui.escapeHtml(c.label) + '">' + FY.ui.escapeHtml(c.label) + ' <span aria-hidden="true">×</span></button>'
    )).join('') : '';
  }

  /* ---------- 应用查询 ---------- */
  function apply(updateUrl) {
    RESULT = FY.api.query(DATA.products, {
      categoryId: state.categoryId,
      occasion: state.occasion,
      colors: state.colors,
      min: state.min,
      max: state.max,
      keyword: state.keyword,
      sort: state.sort
    });

    headText();
    renderActive();

    const grid = $('#list-grid');
    const countEl = $('#result-count');
    const shown = Math.min(RESULT.length, state.page * state.pageSize);

    if (countEl) countEl.textContent = RESULT.length;

    if (grid) {
      if (!RESULT.length) {
        grid.innerHTML = FY.ui.emptyState('search', '没有找到合适的花', '换个关键词，或者把筛选条件放宽一点。也可以直接告诉我们送谁、预算多少。',
          '<a class="btn btn--primary btn--sm" href="occasion.html">按场合挑花</a>');
      } else {
        grid.innerHTML = RESULT.slice(0, shown).map(p => FY.ui.productCard(p, { keyword: state.keyword })).join('');
      }
    }

    const more = $('#load-more');
    if (more) {
      if (shown < RESULT.length) {
        more.innerHTML = '<button class="btn btn--ghost" type="button" id="load-more-btn">再看 ' + (RESULT.length - shown) + ' 款<span aria-hidden="true">↓</span></button>';
      } else if (RESULT.length) {
        more.innerHTML = '<p style="font-size:.75rem;color:var(--ink-3);padding:14px">已经到底了 · 共 ' + RESULT.length + ' 款</p>';
      } else {
        more.innerHTML = '';
      }
    }

    if (updateUrl) syncUrl();
  }

  function syncUrl() {
    const q = new URLSearchParams();
    if (state.categoryId !== 'all') q.set('categoryId', state.categoryId);
    if (state.occasion) q.set('occasion', state.occasion);
    if (state.keyword) q.set('q', state.keyword);
    if (state.sort !== 'default') q.set('sort', state.sort);
    if (state.colors.length) q.set('colors', state.colors.join(','));
    if (state.min !== '' || state.max !== '') { q.set('min', state.min); q.set('max', state.max); }
    const url = location.pathname + (q.toString() ? '?' + q.toString() : '');
    history.replaceState(null, '', url);
  }

  /* ---------- 事件 ---------- */
  function bind() {
    const panel = $('#filter-panel');

    if (panel) {
      panel.addEventListener('change', e => {
        const t = e.target;
        if (t.name === 'category') { state.categoryId = t.value; state.page = 1; apply(true); }
        if (t.name === 'occasion') { state.occasion = t.value; state.page = 1; apply(true); }
      });

      panel.addEventListener('click', e => {
        const price = e.target.closest('[data-min]');
        if (price) {
          const min = price.getAttribute('data-min');
          const max = price.getAttribute('data-max');
          const isSame = String(state.min) === min && String(state.max) === max;
          state.min = isSame ? '' : min;
          state.max = isSame ? '' : max;
          state.page = 1;
          renderFilters();
          apply(true);
          return;
        }
        const color = e.target.closest('[data-color]');
        if (color) {
          const c = color.getAttribute('data-color');
          const idx = state.colors.indexOf(c);
          if (idx > -1) state.colors.splice(idx, 1); else state.colors.push(c);
          state.page = 1;
          renderFilters();
          apply(true);
        }
      });
    }

    const sort = $('#sort-select');
    if (sort) {
      sort.value = state.sort;
      sort.addEventListener('change', () => { state.sort = sort.value; state.page = 1; apply(true); });
    }

    const toggle = $('#filters-toggle');
    if (toggle) {
      toggle.addEventListener('click', () => {
        const open = panel.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    const applyBtn = $('#filter-apply');
    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        const minInput = $('#price-min'), maxInput = $('#price-max');
        state.min = minInput && minInput.value !== '' ? Number(minInput.value) : '';
        state.max = maxInput && maxInput.value !== '' ? Number(maxInput.value) : '';
        state.page = 1;
        apply(true);
        panel.classList.remove('is-open');
        toggle && toggle.setAttribute('aria-expanded', 'false');
      });
    }

    const reset = $('#filter-reset');
    if (reset) {
      reset.addEventListener('click', () => {
        state.categoryId = 'all';
        state.occasion = '';
        state.colors = [];
        state.min = '';
        state.max = '';
        state.keyword = params.get('q') || '';
        state.page = 1;
        renderFilters();
        apply(true);
        FY.ui.toast('筛选条件已重置', 'info');
      });
    }

    const activeHost = $('#active-filters');
    if (activeHost) {
      activeHost.addEventListener('click', e => {
        const chip = e.target.closest('[data-remove]');
        if (!chip) return;
        const key = chip.getAttribute('data-remove');
        if (key === 'categoryId') state.categoryId = 'all';
        if (key === 'occasion') state.occasion = '';
        if (key === 'q') { state.keyword = ''; state.page = 1; }
        if (key === 'price') { state.min = ''; state.max = ''; }
        if (key === 'color') {
          const v = chip.getAttribute('data-value');
          state.colors = state.colors.filter(c => c !== v);
        }
        state.page = 1;
        renderFilters();
        apply(true);
      });
    }

    const more = $('#load-more');
    if (more) {
      more.addEventListener('click', e => {
        if (e.target.closest('#load-more-btn')) {
          state.page += 1;
          apply(false);
        }
      });
    }
  }

  function boot() {
    FY.api.init().then(d => {
      DATA = d;
      CATS = d.categories;
      OCCS = d.occasions;
      renderFilters();
      bind();
      apply(false);
      FY.ui.reveal();
    }).catch(err => {
      console.error('[list]', err);
      const grid = $('#list-grid');
      if (grid) grid.innerHTML = FY.ui.emptyState('gift', '数据加载失败', '请用本地服务器打开页面，或确认 data/products.json 存在');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
