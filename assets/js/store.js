/* ============================================================
 * store.js —— 本地状态层（localStorage）
 * 模拟后端：购物车 / 收藏 / 浏览历史 / 登录态 / 订单 / 收货地址 / 优惠券
 * 所有键统一前缀 fy_，全部以 JSON 字符串存取，跨刷新持久化。
 * ============================================================ */
(function () {
  'use strict';
  const PREFIX = 'fy_';
  const KEY = {
    cart: PREFIX + 'cart',
    wish: PREFIX + 'wish',
    history: PREFIX + 'history',
    user: PREFIX + 'user',
    token: PREFIX + 'token',
    orders: PREFIX + 'orders',
    addr: PREFIX + 'address',
    coupon: PREFIX + 'coupon',
    theme: PREFIX + 'theme',
    override: PREFIX + 'data_',
    comment: PREFIX + 'comment_'
  };

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn('[store] 写入失败：', e);
      return false;
    }
  }
  function remove(key) {
    try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
  }
  function uid(prefix) {
    return (prefix || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  /* ---------- 购物车 ---------- */
  const cart = {
    all() {
      const list = read(KEY.cart, []);
      return Array.isArray(list) ? list : [];
    },
    save(list) { return write(KEY.cart, list); },
    add(productId, spec, delta, qty, stock) {
      const list = cart.all();
      const found = list.find(i => i.productId === productId && i.spec === spec);
      const max = Math.max(1, Number(stock) || 99);
      if (found) {
        found.qty = Math.min(max, found.qty + (qty || 1));
      } else {
        list.push({ productId, spec: spec || '默认', delta: Number(delta) || 0, qty: Math.min(max, qty || 1), checked: true });
      }
      cart.save(list);
      return cart.all();
    },
    qty(productId, spec, qty, stock) {
      const list = cart.all();
      const item = list.find(i => i.productId === productId && i.spec === spec);
      if (item) {
        item.qty = Math.max(1, Math.min(Number(stock) || 99, Number(qty) || 1));
        cart.save(list);
      }
      return list;
    },
    remove(productId, spec) {
      const list = cart.all().filter(i => !(i.productId === productId && i.spec === spec));
      cart.save(list);
      return list;
    },
    toggle(productId, spec, checked) {
      const list = cart.all();
      const item = list.find(i => i.productId === productId && i.spec === spec);
      if (item) { item.checked = !!checked; cart.save(list); }
      return list;
    },
    toggleAll(checked) {
      const list = cart.all().map(i => Object.assign({}, i, { checked: !!checked }));
      cart.save(list);
      return list;
    },
    checkedOnly() { return cart.all().filter(i => i.checked); },
    clear() { cart.save([]); return []; },
    count() { return cart.all().reduce((s, i) => s + i.qty, 0); }
  };

  /* ---------- 金额计算（含运费与优惠券） ---------- */
  function calc(items, products, coupon) {
    const map = {};
    (products || []).forEach(p => { map[p.id] = p; });
    const lines = (items || []).map(i => {
      const p = map[i.productId];
      if (!p) return null;
      const unit = Number(p.price) + (Number(i.delta) || 0);
      return {
        productId: i.productId,
        name: p.name,
        img: p.img,
        spec: i.spec,
        delta: i.delta,
        qty: i.qty,
        checked: i.checked,
        unit: unit,
        id: p.id,
        amount: unit * i.qty,
        stock: p.stock
      };
    }).filter(Boolean);
    const checked = lines.filter(l => l.checked);
    const subtotal = checked.reduce((s, l) => s + l.amount, 0);
    const qty = checked.reduce((s, l) => s + l.qty, 0);
    const shipping = subtotal === 0 ? 0 : (subtotal >= 199 ? 0 : 12);
    let discount = 0;
    if (coupon && subtotal > 0) {
      if (coupon.type === 'threshold' && subtotal >= coupon.threshold) discount = coupon.value;
      else if (coupon.type === 'percent') discount = Math.min(coupon.maxDiscount || 999, Math.round(subtotal * coupon.value / 100));
    }
    discount = Math.min(discount, subtotal);
    const total = Math.max(0, subtotal + shipping - discount);
    return { lines, checked, subtotal, qty, shipping, discount, total };
  }

  /* ---------- 收藏 ---------- */
  const wish = {
    all() { const l = read(KEY.wish, []); return Array.isArray(l) ? l : []; },
    has(id) { return wish.all().indexOf(id) > -1; },
    toggle(id) {
      const list = wish.all();
      const idx = list.indexOf(id);
      if (idx > -1) list.splice(idx, 1);
      else list.unshift(id);
      write(KEY.wish, list);
      return idx === -1;
    },
    count() { return wish.all().length; }
  };

  /* ---------- 浏览历史 ---------- */
  const history = {
    all() { const l = read(KEY.history, []); return Array.isArray(l) ? l : []; },
    push(id) {
      const list = history.all().filter(x => x !== id);
      list.unshift(id);
      write(KEY.history, list.slice(0, 30));
    },
    clear() { write(KEY.history, []); }
  };

  /* ---------- 用户 / 登录态 ---------- */
  const user = {
    get() { return read(KEY.user, null); },
    save(profile) { return write(KEY.user, profile); },
    token() { return read(KEY.token, null); },
    login(profile, token) { user.save(profile); write(KEY.token, token); },
    logout() { remove(KEY.token); remove(KEY.user); },
    isLogin() { return !!user.token(); }
  };

  /* ---------- 订单 ---------- */
  const orders = {
    all() { const l = read(KEY.orders, []); return Array.isArray(l) ? l : []; },
    add(order) {
      const list = orders.all();
      list.unshift(order);
      write(KEY.orders, list);
      return order;
    },
    find(orderNo) { return orders.all().find(o => o.orderNo === orderNo); }
  };

  /* ---------- 收货地址 ---------- */
  const address = {
    all() { const l = read(KEY.addr, []); return Array.isArray(l) ? l : []; },
    add(item) {
      const list = address.all();
      const rec = Object.assign({ id: uid('ad') }, item);
      if (list.length === 0) rec.isDefault = true;
      list.push(rec);
      write(KEY.addr, list);
      return rec;
    },
    update(id, patch) {
      const list = address.all().map(a => a.id === id ? Object.assign({}, a, patch) : a);
      write(KEY.addr, list);
      return list;
    },
    remove(id) {
      let list = address.all().filter(a => a.id !== id);
      if (list.length && !list.some(a => a.isDefault)) list[0].isDefault = true;
      write(KEY.addr, list);
      return list;
    },
    setDefault(id) {
      const list = address.all().map(a => Object.assign({}, a, { isDefault: a.id === id }));
      write(KEY.addr, list);
      return list;
    },
    first() {
      const list = address.all();
      return list.find(a => a.isDefault) || list[0] || null;
    }
  };

  /* ---------- 优惠券选择 ---------- */
  const coupon = {
    selected() { return read(KEY.coupon, null); },
    select(c) { return write(KEY.coupon, c || null); }
  };

  /* ---------- 主题 ---------- */
  const theme = {
    get() {
      const saved = read(KEY.theme, null);
      if (saved === 'dark' || saved === 'light') return saved;
      const auto = read(PREFIX + 'theme_auto', null);
      if (auto && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
      return 'light';
    },
    set(mode) { write(KEY.theme, mode); }
  };

  /* ---------- 后台发布的数据覆盖（模拟「后台改 → 前台可见」） ---------- */
  const override = {
    get(table) { return read(KEY.override + table, null); },
    set(table, data) { return write(KEY.override + table, data); },
    clear(table) { remove(KEY.override + table); },
    clearAll() { ['products', 'category', 'banners', 'occasions', 'coupons'].forEach(t => override.clear(t)); }
  };

  /* ---------- 商品评论（用户自己写的，按商品 id 存） ---------- */
  const comment = {
    all(productId) { const l = read(KEY.comment + productId, []); return Array.isArray(l) ? l : []; },
    add(productId, item) {
      const list = comment.all(productId);
      list.unshift(Object.assign({ id: uid('uc'), date: new Date().toISOString().slice(0, 10) }, item));
      write(KEY.comment + productId, list);
      return list;
    }
  };

  window.FY = window.FY || {};
  window.FY.store = { read, write, remove, uid, KEY, cart, calc, wish, history, user, orders, address, coupon, theme, override, comment };
})();
