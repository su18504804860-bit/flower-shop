/* ============================================================
 * sw.js —— Service Worker：静态资源离线可用（PWA 加分项）
 * 策略：
 *   1. 页面导航：network-first，断网回退缓存的首页
 *   2. 静态资源（css/js/img/字体）：stale-while-revalidate
 *   3. data/*.json：network-first（保证后台发布后前端拿到新数据）
 * 注意：只在 http(s) / localhost 下生效，file:// 直接打开时自动跳过
 * ============================================================ */
const VERSION = 'hualala-v1.0.5';
const CORE_CACHE = 'flora-core-' + VERSION;
const RUNTIME_CACHE = 'flora-runtime-' + VERSION;

const CORE = [
  './',
  './index.html',
  './pages/list.html',
  './pages/detail.html',
  './pages/cart.html',
  './pages/checkout.html',
  './pages/success.html',
  './pages/occasion.html',
  './pages/login.html',
  './pages/register.html',
  './pages/user.html',
  './pages/about.html',
  './pages/help.html',
  './pages/contact.html',
  './assets/css/base.css',
  './assets/css/layout.css',
  './assets/css/components.css',
  './assets/css/pages.css',
  './assets/css/shop.css',
  './assets/css/static.css',
  './assets/js/icons.js',
  './assets/js/store.js',
  './assets/js/api.js',
  './assets/js/ui.js',
  './assets/js/app.js',
  './assets/js/search.js',
  './assets/js/home.js',
  './assets/js/list.js',
  './assets/js/detail.js',
  './assets/js/cart.js',
  './assets/js/checkout.js',
  './assets/js/success.js',
  './assets/js/auth.js',
  './assets/js/user.js',
  './assets/js/occasion.js',
  './assets/js/about.js',
  './assets/js/help.js',
  './assets/js/contact.js',
  './assets/js/admin.js',
  './data/seed.js',
  './assets/img/icons/icon-192.png',
  './assets/img/icons/icon-512.png',
  './assets/img/banner/hero-1.jpg',
  './assets/img/banner/hero-2.jpg',
  './assets/img/banner/hero-3.jpg',
  './manifest.webmanifest'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CORE_CACHE)
      .then(cache => cache.addAll(CORE).catch(err => console.warn('[sw] 部分核心资源缓存失败', err)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CORE_CACHE && k !== RUNTIME_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isJSON(url) { return /\/data\/[^/]+\.json$/.test(new URL(url).pathname); }
function isAsset(url) { return /\.(css|js|png|jpg|jpeg|webp|svg|woff2?|mp3|mp4)$/.test(new URL(url).pathname); }

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // 统一策略：网络优先（保证开发/发布后立刻看到新内容），断网时回退缓存
  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(RUNTIME_CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then(hit => {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./index.html');
        return new Response('离线且未缓存该资源', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }))
  );
});
