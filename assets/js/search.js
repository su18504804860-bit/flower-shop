/* ============================================================
 * search.js —— 全站搜索联想（输入即查、键盘上下选择、关键词高亮跳转）
 * ============================================================ */
(function () {
  'use strict';
  function init() {
  const $ = FY.ui.qs, $$ = FY.ui.qsa, icon = FY.icon;
  const input = $('#search-input');
  const panel = $('#search-suggest');
  if (!input || !panel) return;

  let data = null;
  let items = [];
  let active = -1;

  function ensureData() {
    if (data) return Promise.resolve(data);
    return FY.api.init().then(d => { data = d; return d; });
  }

  function render(list, keyword) {
    items = list;
    active = -1;
    if (!list.length) {
      panel.innerHTML = '<div class="suggest__empty">没找到「' + FY.ui.escapeHtml(keyword) + '」<br><span>试试「玫瑰」「送妈妈」「开业」</span></div>';
    } else {
      panel.innerHTML = list.map((it, i) => {
        if (it.type === 'product') {
          return '<a class="suggest__item" role="option" id="suggest-' + i + '" href="' + FY.api.ROOT + it.href + '">' +
            '<img src="' + it.img + '" alt="" width="48" height="60" loading="lazy">' +
            '<span class="suggest__text"><b>' + FY.ui.highlight(it.label, keyword) + '</b><i>' + FY.ui.escapeHtml(it.sub) + '</i></span>' +
            '<span class="suggest__price">' + FY.ui.money(it.price) + '</span></a>';
        }
        return '<a class="suggest__item suggest__item--tag" role="option" id="suggest-' + i + '" href="' + FY.api.ROOT + it.href + '">' +
          '<span class="suggest__chip">' + icon('search') + '</span>' +
          '<span class="suggest__text"><b>' + FY.ui.highlight(it.label, keyword) + '</b><i>' + FY.ui.escapeHtml(it.sub) + '</i></span></a>';
      }).join('');
    }
    panel.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  function hide() {
    panel.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    active = -1;
    $$('.suggest__item', panel).forEach(el => el.classList.remove('is-active'));
  }

  input.addEventListener('input', FY.ui.debounce(function () {
    const kw = input.value.trim();
    if (!kw) { hide(); return; }
    ensureData().then(d => {
      render(FY.api.suggest(d.products, d.categories, kw, 6), kw);
    });
  }, 180));

  input.addEventListener('focus', function () {
    if (input.value.trim()) input.dispatchEvent(new Event('input'));
  });

  input.addEventListener('keydown', function (e) {
    const nodes = $$('.suggest__item', panel);
    if (!nodes.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      active = e.key === 'ArrowDown'
        ? (active + 1) % nodes.length
        : (active - 1 + nodes.length) % nodes.length;
      nodes.forEach((n, i) => n.classList.toggle('is-active', i === active));
      input.setAttribute('aria-activedescendant', 'suggest-' + active);
      nodes[active].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && active > -1) {
      e.preventDefault();
      if (nodes[active]) location.href = nodes[active].getAttribute('href');
    } else if (e.key === 'Escape') {
      hide();
    }
  });

  panel.addEventListener('click', e => {
    if (e.target.closest('.suggest__item')) hide();
  });

  document.addEventListener('click', e => {
    if (!e.target.closest('#search-wrap')) hide();
  });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
