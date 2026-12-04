/* ============================================================
 * icons.js —— 全站统一线性图标库（内联 SVG，无外部依赖）
 * 用法：FY.icon('cart', 'icon--sm')
 * ============================================================ */
(function () {
  'use strict';
  const P = { fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const paths = {
    logo: '<path d="M12 3c2.4 0 4 1.6 4 4 0 .8-.2 1.5-.6 2.1 2 .5 3.4 2.2 3.4 4.3 0 2.5-2.2 4.1-4.9 3.4C13.2 19 12 21 12 21s-1.2-2-1.9-4.2C7.4 17.5 5 15.9 5 13.4c0-2.1 1.4-3.8 3.4-4.3-.4-.6-.6-1.3-.6-2.1 0-2.4 1.6-4 4-4Z"/><circle cx="12" cy="12.6" r="1.6" fill="currentColor" stroke="none"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
    cart: '<path d="M3 4h2.2l2.1 11.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L20.5 7H6"/><circle cx="9.5" cy="20" r="1.4"/><circle cx="17.5" cy="20" r="1.4"/>',
    heart: '<path d="M12 20.3s-7.3-4.4-7.3-9.4a4.2 4.2 0 0 1 7.3-2.7 4.2 4.2 0 0 1 7.3 2.7c0 5-7.3 9.4-7.3 9.4Z"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.6 20.4c.7-3.6 3.7-5.6 7.4-5.6s6.7 2 7.4 5.6"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>',
    moon: '<path d="M20 13.4A8.2 8.2 0 0 1 10.6 4a8.4 8.4 0 1 0 9.4 9.4Z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    'chevron-down': '<path d="m7 10 5 5 5-5"/>',
    'chevron-left': '<path d="m14 7-5 5 5 5"/>',
    'chevron-right': '<path d="m10 7 5 5-5 5"/>',
    'arrow-right': '<path d="M4 12h15M13 6l6 6-6 6"/>',
    'arrow-left': '<path d="M20 12H5M11 6l-6 6 6 6"/>',
    truck: '<path d="M2 7h10v9H2zM12 10h4.5L20 13.5V16h-8"/><circle cx="6.5" cy="18" r="1.8"/><circle cx="16.5" cy="18" r="1.8"/>',
    leaf: '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14Z"/><path d="M5 19c3-2 6-5 8-8"/>',
    shield: '<path d="M12 3.5 5 6.2v5c0 4.4 3 7.8 7 9.3 4-1.5 7-4.9 7-9.3v-5L12 3.5Z"/><path d="m8.8 12 2.1 2.1 4-4.2"/>',
    gift: '<path d="M4 10h16v9H4zM4 10V8h16v2M12 10v9"/><path d="M12 8c-1.6 0-3.4-.6-3.4-2.1 0-1.1.9-1.9 2-1.9 1.7 0 2.6 2 2.6 4M12 8c1.6 0 3.4-.6 3.4-2.1 0-1.1-.9-1.9-2-1.9-1.7 0-2.6 2-2.6 4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    star: '<path d="m12 3.6 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8L12 3.6Z"/>',
    play: '<path d="M8 5.5v13l11-6.5-11-6.5Z"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 6.5"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    share: '<circle cx="6" cy="12" r="2.2"/><circle cx="18" cy="6" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="m8 11 8-4M8 13l8 4"/>',
    trash: '<path d="M4 7h16M9 7V5h6v2M6.5 7l.9 12.2h9.2L17.5 7"/>',
    edit: '<path d="M4 20h4L20 8l-4-4L4 16v4Z"/><path d="m14 6 4 4"/>',
    location: '<path d="M12 21s6-5.4 6-10a6 6 0 1 0-12 0c0 4.6 6 10 6 10Z"/><circle cx="12" cy="11" r="2.2"/>',
    phone: '<path d="M5 4h3.2l1.6 4-2 1.4a12 12 0 0 0 6.4 6.4l1.4-2 4 1.6V20a1 1 0 0 1-1.1 1A16 16 0 0 1 4 5.1 1 1 0 0 1 5 4Z"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.5 6.5 9 9M15 15l2.5 2.5M17.5 6.5 15 9M9 15l-2.5 2.5"/>',
    clock: '<circle cx="12" cy="12" r="8.2"/><path d="M12 7.5V12l3 2"/>',
    home: '<path d="m4 11 8-6.5 8 6.5V20h-5v-6h-6v6H4V11Z"/>',
    lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    logout: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
    package: '<path d="m12 3 8 4.2v9.6L12 21l-8-4.2V7.2L12 3Z"/><path d="M4 7.2 12 11.5 20 7.2M12 11.5V21"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6 16.8 7.2M7.2 16.8 5.6 18.4"/>',
    volume: '<path d="M4 9.5h3L12 6v12l-5-3.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7 7 0 0 1 0 11"/>',
    rose: '<path d="M12 21V11"/><path d="M12 11c-1-2-3-3-5-2 .5 2.4 2.4 3.6 5 3"/><path d="M12 13c1-2 3-3 5-2-.5 2.4-2.4 3.6-5 3"/><circle cx="12" cy="8" r="3.4"/><path d="M9.4 7.2c.6-1.6 4.6-1.6 5.2 0"/>',
    tulip: '<path d="M12 21V13"/><path d="M12 13c-3 0-5-2.4-5-6 0-1.4 1-2.4 2.2-2.4 1 0 1.8.7 2 1.8 .3-1.4 1.4-2.3 2.8-2.3s2.5.9 2.8 2.3c.2-1.1 1-1.8 2-1.8C19 5.6 20 6.6 20 8c0 3.6-2 6-5 6h-3Z"/>',
    mixed: '<path d="M12 21v-6"/><circle cx="8" cy="10" r="3"/><circle cx="16" cy="10" r="3"/><circle cx="12" cy="6" r="2.6"/>',
    preserved: '<path d="M8 8h8v12.5H8zM6.5 8h11M8.5 4.5h7l.5 3.5h-8z"/><circle cx="12" cy="14" r="2"/>',
    basket: '<path d="M4 10h16l-1.4 9.5H5.4L4 10Z"/><path d="M8 10c0-4 8-4 8 0M9 14v2M12 14v2M15 14v2"/>',
    box: '<path d="M4 9.5h16v9.5H4zM4 9.5 6 5h12l2 4.5M12 9.5V19"/>',
    wechat: '<path d="M9.5 4C5.9 4 3 6.4 3 9.4c0 1.8 1 3.3 2.6 4.3L5 16l2.6-1.2c.6.1 1.2.2 1.9.2"/><path d="M21 13.4c0-2.6-2.4-4.7-5.5-4.7s-5.5 2.1-5.5 4.7 2.4 4.7 5.5 4.7c.6 0 1.2-.1 1.8-.2L21 19l-.5-2.1c.9-.8 1.5-2 1.5-3.5Z"/>',
    alipay: '<rect x="4" y="5" width="16" height="14" rx="2.4"/><path d="M8 12h8M12 9v6M7.5 16c2-3 6-4 9.5-3"/>',
    weibo: '<circle cx="12" cy="13" r="7"/><path d="M9 12c0-1.6 1.3-2.9 3-2.9M15.5 6c2 0 3.5 1.5 3.5 3.5"/>',
    'arrow-right': '<path d="M4 12h14.5M13 6.4l5.6 5.6-5.6 5.6"/>',
    'chevron-down': '<path d="m6.5 9.2 5.5 5.5 5.5-5.5"/>',
    eye: '<path d="M2.5 12s3.6-6 9.5-6 9.5 6 9.5 6-3.6 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.6"/>'
  };

  function icon(name, cls) {
    const d = paths[name] || paths.sparkle;
    return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false" ' +
      Object.keys(P).map(k => k + '="' + P[k] + '"').join(' ') + '>' + d + '</svg>';
  }

  window.FY = window.FY || {};
  window.FY.icon = icon;
  window.FY.ICONS = paths;
})();
