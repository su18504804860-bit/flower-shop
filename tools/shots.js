/* 用 CDP 批量截图（报告与 PPT 用）
 * 前置：本地服务 8099 + chrome/edge --headless --remote-debugging-port=9223
 * 用法：node tools/shots.js
 */
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.CDP_PORT) || 9223;
const BASE = 'http://localhost:8099/';
const OUT = path.resolve(__dirname, '..', 'deliverables', 'assets');

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const targets = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json();
  const page = targets.find(t => t.type === 'page');
  if (!page) throw new Error('no page target');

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

  await send('Page.enable');
  await send('Runtime.enable');

  const setViewport = (width, height) => send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: width < 600
  });
  const goto = async (route, wait = 2200) => {
    await send('Page.navigate', { url: BASE + route });
    await sleep(wait);
  };
  const evaluate = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    return r.result && r.result.value;
  };
  const shot = async name => {
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(r.data, 'base64'));
    console.log('shot', name);
  };

  // 桌面 1440 × 900：先访问首页并在同源写入演示数据
  await setViewport(1440, 900);
  await goto('index.html', 2500);
  await evaluate(`(function(){
    try {
      localStorage.clear();
      FY.store.cart.add('p01', '标准束 · 33 枝', 0, 1);
      FY.store.cart.add('p03', '标准束 · 11 枝', 0, 1);
      FY.store.theme.set('light');
    } catch (e) { return String(e); }
    return 'ok';
  })()`);
  await goto('index.html', 2500);
  await shot('01-home');
  await goto('pages/list.html', 2200);
  await shot('02-list');
  await goto('pages/detail.html?p=p01', 2400);
  await shot('03-detail');
  await goto('pages/cart.html', 2200);
  await shot('04-cart');
  await goto('pages/checkout.html', 2200);
  await shot('05-checkout');
  await goto('pages/admin.html', 2200);
  await shot('06-admin');
  await goto('pages/user.html', 2200);
  await shot('07-user');

  // 深色首页
  await evaluate(`FY.store.theme.set('dark')`);
  await goto('index.html', 2500);
  await shot('08-home-dark');
  await evaluate(`FY.store.theme.set('light')`);

  // 移动端 375
  await setViewport(375, 812);
  await goto('index.html', 2500);
  await shot('09-home-375');
  await goto('pages/list.html', 2200);
  await shot('10-list-375');

  // 后台发布演示（商品改动后前台可见）：仅记录，不改动数据
  await setViewport(1440, 900);
  await goto('pages/about.html', 2000);
  await shot('11-about');
  await goto('pages/help.html', 2200);
  await shot('12-help');

  ws.close();
  console.log('done →', OUT);
}

main().catch(e => { console.error('FAIL', e.message); process.exit(1); });
