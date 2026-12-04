/* ============================================================
 * admin.js —— 模拟后台：商品 / 分类 / 轮播 的增删改
 * 流程：编辑 → 草稿（localStorage 'fy_admin_draft'）→ 发布 → 前台 api 优先读取覆盖表
 * 数据源：data/*.json（fetch）或 seed.js 内联降级
 * ============================================================ */
(function () {
  'use strict';
  const $ = FY.ui.qs, $$ = FY.ui.qsa;
  const esc = FY.ui.escapeHtml, money = FY.ui.money;
  const DRAFT_KEY = 'fy_admin_draft';
  const FILES = { products: 'products.json', categories: 'category.json', banners: 'banners.json' };
  const NAMES = { products: '商品', categories: '分类', banners: '轮播' };

  let base = { products: [], categories: [], banners: [] };
  let draft = { products: [], categories: [], banners: [] };
  let table = 'products';
  let kw = '';
  let dirty = false;

  /* ---------- 读取原始 JSON（绕过 override） ---------- */
  function loadBase(t) {
    const url = FY.api.ROOT + 'data/' + FILES[t];
    if (window.fetch) {
      return fetch(url, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
        .catch(() => (FY.api.SEED[t] || []).slice());
    }
    return Promise.resolve((FY.api.SEED[t] || []).slice());
  }

  function loadAll() {
    return Promise.all(Object.keys(FILES).map(loadBase)).then(([p, c, b]) => {
      base = { products: p || [], categories: c || [], banners: b || [] };
      draft = JSON.parse(JSON.stringify(base));
    });
  }

  /* ---------- 状态 ---------- */
  function status() {
    const hasOverride = ['products', 'categories', 'banners'].some(t => !!FY.store.override.get(t));
    const dot = $('#pub-dot'), text = $('#pub-text');
    if (!dot || !text) return;
    if (dirty) {
      dot.className = 'dot is-override';
      text.textContent = '草稿有改动，还没发布 —— 点左侧「发布到前台」后，前台刷新即可看到。';
    } else if (hasOverride) {
      dot.className = 'dot is-override';
      text.textContent = '已发布：前台当前读取的是后台覆盖数据（localStorage fy_data_*）。';
    } else {
      dot.className = 'dot';
      text.textContent = '当前显示：data/*.json 原始数据，未发布过任何改动。';
    }
  }

  function saveDraft() {
    FY.store.write(DRAFT_KEY, draft);
    dirty = true;
    status();
  }

  /* ---------- 表格 ---------- */
  function catName(id) {
    return (draft.categories.find(c => c.id === id) || {}).name || id || '未分类';
  }

  function filterRows(list) {
    const q = kw.trim().toLowerCase();
    if (!q) return list;
    return list.filter(x => ((x.name || '') + (x.title || '') + (x.id || '')).toLowerCase().indexOf(q) > -1);
  }

  function renderTable() {
    const wrap = $('#admin-table-wrap');
    if (!wrap) return;
    const rows = filterRows(draft[table]);
    const count = $('#table-count');
    if (count) count.textContent = rows.length + ' / ' + draft[table].length + ' 条';

    if (!rows.length) {
      wrap.innerHTML = '<div class="admin-empty">没有匹配的记录。换个关键词，或点右上角新增一条。</div>';
    } else if (table === 'products') {
      wrap.innerHTML = '<table class="admin-table"><thead><tr><th>图</th><th>商品</th><th>分类</th><th>价格</th><th>库存</th><th>销量</th><th>操作</th></tr></thead><tbody>' +
        rows.map(p => '<tr><td><img class="thumb" src="' + FY.api.asset(p.img) + '" alt="' + esc(p.name) + '" width="42" height="52" loading="lazy"></td>' +
          '<td><span class="name">' + esc(p.name) + '</span><br><span class="muted">' + esc(p.id) + ' · ' + esc(p.subtitle || '') + '</span></td>' +
          '<td>' + esc(catName(p.categoryId)) + '</td><td>' + money(p.price) + '</td><td>' + (p.stock || 0) + '</td><td>' + (p.sales || 0) + '</td>' +
          '<td class="row-actions"><button type="button" data-edit="' + esc(p.id) + '">编辑</button><button type="button" class="danger" data-del="' + esc(p.id) + '">删除</button></td></tr>').join('') +
        '</tbody></table>';
    } else if (table === 'categories') {
      wrap.innerHTML = '<table class="admin-table"><thead><tr><th>分类</th><th>英文</th><th>图标</th><th>商品数</th><th>排序</th><th>操作</th></tr></thead><tbody>' +
        rows.map(c => '<tr><td><span class="name">' + esc(c.name) + '</span><br><span class="muted">' + esc(c.id) + '</span></td>' +
          '<td>' + esc(c.en || '') + '</td><td>' + esc(c.icon || '') + '</td>' +
          '<td>' + draft.products.filter(p => p.categoryId === c.id).length + '</td><td>' + (c.order || 0) + '</td>' +
          '<td class="row-actions"><button type="button" data-edit="' + esc(c.id) + '">编辑</button><button type="button" class="danger" data-del="' + esc(c.id) + '">删除</button></td></tr>').join('') +
        '</tbody></table>';
    } else {
      wrap.innerHTML = '<table class="admin-table"><thead><tr><th>预览</th><th>标题</th><th>副标题</th><th>跳转</th><th>操作</th></tr></thead><tbody>' +
        rows.map(b => '<tr><td><img class="thumb" style="width:84px;height:48px" src="' + FY.api.asset(b.img) + '" alt="' + esc(b.title || '') + '" loading="lazy"></td>' +
          '<td><span class="name">' + esc(b.title || '') + '</span><br><span class="muted">' + esc(b.id || '') + '</span></td>' +
          '<td>' + esc(b.subtitle || '') + '</td><td class="muted">' + esc(b.href || b.link || '') + '</td>' +
          '<td class="row-actions"><button type="button" data-edit="' + esc(b.id) + '">编辑</button><button type="button" class="danger" data-del="' + esc(b.id) + '">删除</button></td></tr>').join('') +
        '</tbody></table>';
    }

    const tip = $('#admin-tip');
    if (tip) {
      tip.textContent = table === 'products'
        ? '提示：商品字段与 data/products.json 完全一致（含 specs 三档规格）。新增商品会自动补上默认规格与评分。'
        : (table === 'categories' ? '提示：分类 id 用于 list.html?categoryId=xxx 的筛选参数，改动 id 会让旧链接失效。'
          : '提示：轮播第一条是首页默认展示图，建议使用 16:9 横图，文件名放在 assets/img/banner/ 下。');
    }
  }

  /* ---------- 表单字段 ---------- */
  function field(label, id, value, type, extra) {
    return '<div class="field"><label for="f-' + id + '">' + label + '</label>' +
      (type === 'textarea'
        ? '<textarea class="textarea" id="f-' + id + '" rows="3">' + esc(value || '') + '</textarea>'
        : '<input class="input" id="f-' + id + '" type="' + (type || 'text') + '" value="' + esc(value == null ? '' : value) + '"' + (extra || '') + '>') +
      '</div>';
  }

  function selectField(label, id, options, value) {
    return '<div class="field"><label for="f-' + id + '">' + label + '</label><select class="select" id="f-' + id + '">' +
      options.map(o => '<option value="' + esc(o.value) + '"' + (String(o.value) === String(value) ? ' selected' : '') + '>' + esc(o.label) + '</option>').join('') +
      '</select></div>';
  }

  function imgOptions(current) {
    const list = [];
    base.products.forEach(p => { if (p.img && list.indexOf(p.img) < 0) list.push(p.img); });
    ['assets/img/products/rose-red.jpg', 'assets/img/products/rose-champagne.jpg', 'assets/img/products/rose-pink.jpg', 'assets/img/products/rose-white.jpg',
      'assets/img/products/tulip.jpg', 'assets/img/products/sunflower.jpg', 'assets/img/products/lisianthus.jpg', 'assets/img/products/preserved-rose.jpg',
      'assets/img/products/flower-box.jpg', 'assets/img/products/orchid.jpg', 'assets/img/products/opening-basket.jpg', 'assets/img/products/dried-flower.jpg'].forEach(i => {
      if (list.indexOf(i) < 0) list.push(i);
    });
    if (current && list.indexOf(current) < 0) list.push(current);
    return list.map(i => ({ value: i, label: i.replace('assets/img/products/', '') }));
  }

  function openEditor(id) {
    const list = draft[table];
    const item = id ? list.find(x => x.id === id) : null;
    const isNew = !item;
    let content = '', onSave;

    if (table === 'products') {
      const p = item || { name: '', subtitle: '', price: 199, originalPrice: 0, categoryId: 'mixed', img: 'assets/img/products/rose-red.jpg', stock: 20, sales: 0, tags: [], occasions: [], desc: '' };
      content = '<div class="admin-form-grid">' +
        field('名称', 'name', p.name, 'text', ' maxlength="24"') +
        field('副标题', 'subtitle', p.subtitle, 'text', ' maxlength="30"') +
        field('价格（元）', 'price', p.price, 'number', ' min="0" step="1"') +
        field('原价（元，0 表示不显示划线价）', 'originalPrice', p.originalPrice, 'number', ' min="0" step="1"') +
        selectField('分类', 'categoryId', draft.categories.map(c => ({ value: c.id, label: c.name })), p.categoryId) +
        selectField('主图', 'img', imgOptions(p.img), p.img) +
        field('库存', 'stock', p.stock, 'number', ' min="0" step="1"') +
        field('销量（前台展示与热度算法会用到）', 'sales', p.sales, 'number', ' min="0" step="1"') +
        field('标签（逗号分隔，取第一个显示在卡片上）', 'tags', (p.tags || []).join(','), 'text') +
        field('适用场合（逗号分隔：love,mom,friend,self,anniversary,biz）', 'occasions', (p.occasions || []).join(','), 'text') +
        '<div class="field" style="grid-column:1/-1"><label for="f-desc">详情文案</label><textarea class="textarea" id="f-desc" rows="4">' + esc(p.desc || '') + '</textarea></div>' +
        '</div>';
      onSave = () => {
        const name = $('#f-name').value.trim();
        if (name.length < 2) { FY.ui.setFieldError($('#f-name'), '名称至少 2 个字'); $('#f-name').focus(); return false; }
        const price = Number($('#f-price').value);
        if (!(price > 0)) { FY.ui.setFieldError($('#f-price'), '价格必须大于 0'); $('#f-price').focus(); return false; }
        const img = $('#f-img').value;
        const rec = Object.assign({}, p, {
          name: name,
          subtitle: $('#f-subtitle').value.trim(),
          price: price,
          originalPrice: Number($('#f-originalPrice').value) || 0,
          categoryId: $('#f-categoryId').value,
          img: img,
          stock: Number($('#f-stock').value) || 0,
          sales: Number($('#f-sales').value) || 0,
          tags: $('#f-tags').value.split(',').map(s => s.trim()).filter(Boolean),
          occasions: $('#f-occasions').value.split(',').map(s => s.trim()).filter(Boolean),
          desc: $('#f-desc').value.trim()
        });
        if (isNew) {
          const nums = draft.products.map(x => Number(String(x.id).replace(/[^0-9]/g, '')) || 0);
          rec.id = 'p' + String(Math.max(12, Math.max.apply(null, nums.concat([0]))) + 1).padStart(2, '0');
          rec.views = 0; rec.collect = 0; rec.rating = 5;
          rec.gallery = [img, img, img];
          rec.specs = [{ label: '标准束', delta: 0 }, { label: '加大束', delta: Math.round(price * 0.45) }, { label: '礼盒装', delta: Math.round(price * 0.25) }];
          rec.materials = Array.isArray(rec.materials) ? rec.materials : ['主花 33 枝', '配叶少许'];
          rec.care = rec.care || '斜剪根部 2cm，每天换水，可放 5–7 天';
          rec.flowerLanguage = rec.flowerLanguage || '愿今天比昨天更轻一点';
          rec.createdAt = new Date().toISOString().slice(0, 10);
          draft.products.push(rec);
        } else {
          const idx = draft.products.findIndex(x => x.id === p.id);
          draft.products[idx] = rec;
        }
        return true;
      };
    } else if (table === 'categories') {
      const c = item || { name: '', en: '', icon: 'mixed', order: draft.categories.length + 1 };
      content = '<div class="admin-form-grid">' +
        field('中文名', 'name', c.name, 'text', ' maxlength="10"') +
        field('英文名（卡片小字）', 'en', c.en, 'text', ' maxlength="20"') +
        selectField('图标', 'icon', ['rose', 'tulip', 'sunflower', 'mixed', 'preserved', 'box', 'basket', 'gift', 'sparkle'].map(i => ({ value: i, label: i })), c.icon) +
        field('排序（小的在前）', 'order', c.order, 'number', ' min="0" step="1"') +
        '</div>';
      onSave = () => {
        const name = $('#f-name').value.trim();
        if (!name) { FY.ui.setFieldError($('#f-name'), '中文名不能为空'); $('#f-name').focus(); return false; }
        const rec = Object.assign({}, c, {
          name: name, en: $('#f-en').value.trim(), icon: $('#f-icon').value, order: Number($('#f-order').value) || 0
        });
        if (isNew) {
          rec.id = 'cat' + String(Date.now()).slice(-4);
          draft.categories.push(rec);
        } else {
          draft.categories[draft.categories.findIndex(x => x.id === c.id)] = rec;
        }
        return true;
      };
    } else {
      const b = item || { title: '', subtitle: '', img: 'assets/img/banner/hero-1.jpg', href: 'pages/list.html', cta: '去逛逛' };
      const bannerImgs = ['assets/img/banner/hero-1.jpg', 'assets/img/banner/hero-2.jpg', 'assets/img/banner/hero-3.jpg']
        .concat(base.banners.map(x => x.img).filter(Boolean))
        .filter((v, i, a) => a.indexOf(v) === i);
      if (b.img && bannerImgs.indexOf(b.img) < 0) bannerImgs.push(b.img);
      content = '<div class="admin-form-grid">' +
        field('标题', 'title', b.title, 'text', ' maxlength="16"') +
        field('副标题', 'subtitle', b.subtitle, 'text', ' maxlength="40"') +
        selectField('图片', 'img', bannerImgs.map(i => ({ value: i, label: i.replace('assets/img/banner/', '') })), b.img) +
        field('跳转链接', 'href', b.href || b.link || '', 'text', ' placeholder="pages/list.html"') +
        field('按钮文案', 'cta', b.cta || '去逛逛', 'text', ' maxlength="8"') +
        '</div>';
      onSave = () => {
        const title = $('#f-title').value.trim();
        if (!title) { FY.ui.setFieldError($('#f-title'), '标题不能为空'); $('#f-title').focus(); return false; }
        const rec = Object.assign({}, b, {
          title: title, subtitle: $('#f-subtitle').value.trim(), img: $('#f-img').value,
          href: $('#f-href').value.trim(), cta: $('#f-cta').value.trim()
        });
        if (isNew) {
          rec.id = 'b' + String(Date.now()).slice(-4);
          rec.order = draft.banners.length + 1;
          draft.banners.push(rec);
        } else {
          draft.banners[draft.banners.findIndex(x => x.id === b.id)] = rec;
        }
        return true;
      };
    }

    const m = FY.ui.openModal({
      wide: true,
      title: (isNew ? '新增' : '编辑') + NAMES[table] + (item && item.id ? ' · ' + item.id : ''),
      content: content,
      footer: '<button class="btn btn--ghost btn--sm" type="button" data-modal-close>取消</button>' +
        '<button class="btn btn--primary btn--sm" type="button" id="admin-save">保存到草稿</button>'
    });
    const save = $('#admin-save', m) || $('#admin-save');
    if (save) save.addEventListener('click', () => {
      if (!onSave()) return;
      saveDraft();
      FY.ui.closeModal();
      renderTable();
      FY.ui.toast('已保存到草稿，记得发布到前台', 'success');
    });
  }

  /* ---------- 删除 ---------- */
  function del(id) {
    const item = draft[table].find(x => x.id === id);
    if (!item) return;
    const m = FY.ui.openModal({
      title: '删除这条' + NAMES[table] + '？',
      content: '<p style="font-size:.875rem;color:var(--ink-2)">「' + esc(item.name || item.title || id) + '」会从草稿中移除。点「发布到前台」之前，前台不受影响；发布之后可以点「恢复默认数据」找回。</p>',
      footer: '<button class="btn btn--ghost btn--sm" type="button" data-modal-close>取消</button><button class="btn btn--primary btn--sm" type="button" id="do-del">确认删除</button>'
    });
    const btn = $('#do-del', m) || $('#do-del');
    if (btn) btn.addEventListener('click', () => {
      draft[table] = draft[table].filter(x => x.id !== id);
      saveDraft();
      FY.ui.closeModal();
      renderTable();
      FY.ui.toast('已从草稿删除', 'info');
    });
  }

  /* ---------- 发布 / 导出 / 恢复 ---------- */
  function publishAll() {
    ['products', 'categories', 'banners'].forEach(t => FY.api.publish(t, draft[t]));
    dirty = false;
    status();
    FY.ui.toast('已发布到前台，刷新首页即可看到', 'success');
  }

  function exportJSON() {
    const data = JSON.stringify(draft[table], null, 2);
    const blob = new Blob([data], { type: 'application/json;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = FILES[table];
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
    FY.ui.toast('已导出 ' + FILES[table] + '（替换 data/ 下同名文件即可固化）', 'success');
  }

  function resetAll() {
    const m = FY.ui.openModal({
      title: '恢复默认数据？',
      content: '<p style="font-size:.875rem;color:var(--ink-2)">会清除所有后台覆盖（fy_data_products / categories / banners）与草稿，前台回到 data/*.json 的原始内容。</p>',
      footer: '<button class="btn btn--ghost btn--sm" type="button" data-modal-close>取消</button><button class="btn btn--primary btn--sm" type="button" id="do-reset">恢复默认</button>'
    });
    const btn = $('#do-reset', m) || $('#do-reset');
    if (btn) btn.addEventListener('click', () => {
      FY.api.resetAll();
      FY.store.remove(DRAFT_KEY);
      FY.ui.closeModal();
      loadAll().then(() => {
        dirty = false;
        status();
        renderTable();
        FY.ui.toast('已恢复为原始 JSON 数据', 'info');
      });
    });
  }

  /* ---------- 导航 ---------- */
  function bindNav() {
    const nav = $('#admin-nav');
    if (!nav) return;
    nav.addEventListener('click', e => {
      const t = e.target.closest('[data-table]');
      if (t) {
        table = t.getAttribute('data-table');
        $$('[data-table]', nav).forEach(b => b.classList.toggle('is-active', b === t));
        $('#btn-new').textContent = '+ 新增' + NAMES[table];
        renderTable();
        return;
      }
      const act = e.target.closest('[data-act]');
      if (!act) return;
      switch (act.getAttribute('data-act')) {
        case 'publish': publishAll(); break;
        case 'export': exportJSON(); break;
        case 'reset': resetAll(); break;
        default: break;
      }
    });
  }

  function bindToolbar() {
    const search = $('#admin-search');
    if (search) search.addEventListener('input', FY.ui.debounce(() => { kw = search.value; renderTable(); }, 220));
    const btnNew = $('#btn-new');
    if (btnNew) btnNew.addEventListener('click', () => openEditor(null));
    const wrap = $('#admin-table-wrap');
    if (wrap) wrap.addEventListener('click', e => {
      const ed = e.target.closest('[data-edit]');
      const de = e.target.closest('[data-del]');
      if (ed) openEditor(ed.getAttribute('data-edit'));
      else if (de) del(de.getAttribute('data-del'));
    });
  }

  /* ---------- 启动 ---------- */
  function boot() {
    loadAll().then(() => {
      const saved = FY.store.read(DRAFT_KEY, null);
      if (saved && saved.products && saved.categories && saved.banners) {
        draft = saved;
        dirty = JSON.stringify(draft) !== JSON.stringify(base);
      }
      renderTable();
      status();
      bindNav();
      bindToolbar();
      const btnNew = $('#btn-new');
      if (btnNew) btnNew.textContent = '+ 新增' + NAMES[table];
    }).catch(err => {
      console.error('[admin]', err);
      FY.ui.toast('数据加载失败，请刷新', 'error');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
