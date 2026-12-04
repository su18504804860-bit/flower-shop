/* ============================================================
 * api.js —— 数据访问层
 * 1) 优先读取后台「发布」写入 localStorage 的覆盖数据（模拟前后台互通）
 * 2) 否则用 fetch 读取 data/*.json（相当于「读取接口」，模拟 HTTP 请求）
 * 3) fetch 失败（如直接双击 file:// 打开触发 CORS）时，降级使用 data/seed.js 内联数据
 * 4) 页面路径在 /pages/ 下时，自动把资源前缀改为 ../
 * ============================================================ */
(function () {
  'use strict';
  const isSub = /\/pages\//.test(location.pathname);
  const ROOT = isSub ? '../' : '';
  const cache = {};
  const SEED = window.SHOP_SEED || {};

  function asset(path) {
    if (!path) return '';
    if (/^(http|https|data:)/.test(path)) return path;
    return ROOT + path.replace(/^\/+/, '');
  }

  function fetchJSON(file) {
    if (!window.fetch) return Promise.reject(new Error('no fetch'));
    const ctrl = window.AbortController ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 2500) : null;
    return fetch(ROOT + 'data/' + file, ctrl ? { signal: ctrl.signal, cache: 'no-cache' } : { cache: 'no-cache' })
      .then(res => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(data => { if (timer) clearTimeout(timer); return data; })
      .catch(err => { if (timer) clearTimeout(timer); throw err; });
  }

  /**
   * 统一的「接口」读取：先看后台覆盖 → 再 fetch → 最后 seed
   * @param {string} name 数据表名
   * @param {string} file 对应 JSON 文件名
   */
  function load(name, file) {
    if (cache[name]) return Promise.resolve(cache[name]);
    const override = window.FY.store.override.get(name);
    if (override) {
      cache[name] = override;
      return Promise.resolve(override);
    }
    return fetchJSON(file)
      .then(data => {
        cache[name] = data;
        return data;
      })
      .catch(err => {
        console.warn('[api] JSON 读取失败，改用内联种子数据：', name, err && err.message);
        const data = SEED[name] || [];
        cache[name] = data;
        return data;
      });
  }

  function init() {
    return Promise.all([
      load('products', 'products.json').then(list => (list || []).map(withHeat)),
      load('categories', 'category.json'),
      load('banners', 'banners.json'),
      load('occasions', 'occasions.json'),
      load('coupons', 'coupons.json'),
      load('comments', 'comments.json')
    ]).then(([products, categories, banners, occasions, coupons, comments]) =>
      ({ products, categories, banners, occasions, coupons, comments })
    );
  }

  /** 热度算法：浏览量 w1=0.2 + 销量 w2=1.5 + 收藏 w3=1.2（权重写入报告） */
  function heat(p) {
    return Math.round((Number(p.views) || 0) * 0.2 + (Number(p.sales) || 0) * 1.5 + (Number(p.collect) || 0) * 1.2);
  }

  function withHeat(p) {
    const h = heat(p);
    return Object.assign({}, p, { heat: h, imgUrl: asset(p.img), galleryUrls: (p.gallery || [p.img]).map(asset) });
  }

  function getProducts() {
    return load('products', 'products.json').then(list => list.map(withHeat));
  }

  function findByCategory(list, categoryId) {
    if (!categoryId || categoryId === 'all') return list.slice();
    return list.filter(p => p.categoryId === categoryId);
  }

  function findByOccasion(list, occasionId) {
    if (!occasionId) return list.slice();
    return list.filter(p => (p.occasions || []).indexOf(occasionId) > -1);
  }

  /**
   * 列表页的筛选 + 排序（纯前端实现，等价于后端查询参数）
   * @param {Array} list 商品
   * @param {Object} q {categoryId, occasion, colors[], min, max, keyword, sort}
   */
  function query(list, q) {
    q = q || {};
    let result = list.slice();
    if (q.categoryId && q.categoryId !== 'all') result = result.filter(p => p.categoryId === q.categoryId);
    if (q.occasion) result = result.filter(p => (p.occasions || []).indexOf(q.occasion) > -1);
    if (q.colors && q.colors.length) result = result.filter(p => (p.colors || []).some(c => q.colors.indexOf(c) > -1));
    if (q.min != null && q.min !== '') result = result.filter(p => p.price >= Number(q.min));
    if (q.max != null && q.max !== '') result = result.filter(p => p.price <= Number(q.max));
    if (q.keyword) {
      const kw = String(q.keyword).trim().toLowerCase();
      if (kw) {
        result = result.filter(p => {
          const arr = v => Array.isArray(v) ? v.join(' ') : (v == null ? '' : String(v));
          const hay = [p.name, p.subtitle, arr(p.tags), arr(p.materials), p.desc, p.flowerLanguage]
            .join(' ').toLowerCase();
          return hay.indexOf(kw) > -1;
        });
      }
    }
    const sort = q.sort || 'default';
    if (sort === 'heat') result.sort((a, b) => heat(b) - heat(a));
    else if (sort === 'priceAsc') result.sort((a, b) => a.price - b.price);
    else if (sort === 'priceDesc') result.sort((a, b) => b.price - a.price);
    else if (sort === 'new') result.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    else if (sort === 'sales') result.sort((a, b) => b.sales - a.sales);
    return result;
  }

  /** 搜索联想：商品名 / 标签 / 分类 */
  function suggest(products, categories, keyword, limit) {
    const kw = String(keyword || '').trim().toLowerCase();
    if (!kw) return [];
    const out = [];
    products.forEach(p => {
      const arr = v => Array.isArray(v) ? v.join(' ') : (v == null ? '' : String(v));
      const hay = [p.name, p.subtitle, arr(p.tags), arr(p.materials), p.desc, p.flowerLanguage]
        .join(' ').toLowerCase();
      if (hay.indexOf(kw) > -1) out.push({ type: 'product', id: p.id, label: p.name, sub: p.subtitle, price: p.price, img: asset(p.img), href: 'pages/detail.html?id=' + p.id });
    });
    categories.forEach(c => {
      if ((c.name + c.en + (c.desc || '')).toLowerCase().indexOf(kw) > -1) out.push({ type: 'category', id: c.id, label: c.name, sub: c.en + ' · ' + c.desc, href: 'pages/list.html?categoryId=' + c.id });
    });
    return out.slice(0, limit || 6);
  }

  /** 后台「发布」：写入 localStorage 覆盖表，并清空内存缓存 */
  function publish(table, data) {
    window.FY.store.override.set(table, data);
    delete cache[table];
    return data;
  }

  function reset(table) {
    window.FY.store.override.clear(table);
    delete cache[table];
  }

  function resetAll() {
    window.FY.store.override.clearAll();
    Object.keys(cache).forEach(k => delete cache[k]);
  }

  window.FY = window.FY || {};
  window.FY.api = {
    ROOT,
    asset,
    init,
    load,
    heat,
    withHeat,
    getProducts,
    query,
    suggest,
    publish,
    reset,
    resetAll,
    SEED
  };
})();
