/* ============================================================
 * about.js —— 数字滚动动效（IntersectionObserver 触发）
 * ============================================================ */
(function () {
  'use strict';
  const $$ = FY.ui.qsa;

  function countUp(el) {
    const target = Number(el.getAttribute('data-count')) || 0;
    const dur = 1200;
    const t0 = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString('zh-CN');
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function boot() {
    const nums = $$('[data-count]');
    if (!nums.length) return;
    if (!('IntersectionObserver' in window)) {
      nums.forEach(n => { n.textContent = Number(n.getAttribute('data-count')).toLocaleString('zh-CN'); });
      return;
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          countUp(en.target);
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.4 });
    nums.forEach(n => io.observe(n));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
