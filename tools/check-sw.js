/* 用 CDP 验收 Service Worker：注册 → 缓存 → 断网后仍可渲染
 * 前置：chrome/edge --headless --remote-debugging-port=9223，本地服务 8099
 * 用法：node tools/check-sw.js
 */
const PORT = Number(process.env.CDP_PORT) || 9223;
const TARGET = process.env.TARGET_URL || 'http://localhost:8099/index.html';

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  const targets = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json();
  const page = targets.find(t => t.type === 'page');
  if (!page) throw new Error('没有可用的页面 target');

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  const pending = new Map();
  let seq = 0;
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  ws.addEventListener('message', ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result);
    }
  });
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  const evaluate = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    return r.result && r.result.value;
  };

  await send('Page.enable');
  await send('Network.enable');

  // 第一次访问：注册 SW 并预热缓存
  await send('Page.navigate', { url: TARGET });
  await sleep(6000);
  const online = await evaluate(`(async () => {
    const regs = await navigator.serviceWorker.getRegistrations();
    const keys = await caches.keys();
    return { sw: regs.length, state: regs[0] ? (regs[0].active ? 'active' : 'installing') : 'none', caches: keys, cards: document.querySelectorAll('.p-card').length, title: document.title };
  })()`);

  // 断网后重新加载
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await send('Page.navigate', { url: TARGET });
  await sleep(6000);
  const offline = await evaluate(`(async () => {
    const keys = await caches.keys();
    return { cards: document.querySelectorAll('.p-card').length, title: document.title, h1: document.querySelector('h1') ? document.querySelector('h1').textContent.trim() : null, caches: keys };
  })()`);

  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  console.log(JSON.stringify({ online, offline }, null, 2));
  ws.close();
}

main().catch(e => { console.error('FAIL', e.message); process.exit(1); });
