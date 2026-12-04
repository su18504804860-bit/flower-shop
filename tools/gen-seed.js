/**
 * gen-seed.js —— 把 data/*.json 打包成 data/seed.js
 * 作用：当页面以 file:// 直接打开（fetch 被浏览器 CORS 拦截）时，
 * 数据层自动降级读取内联种子数据，保证离线双击也能完整演示。
 * 运行： node tools/gen-seed.js
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const dataDir = path.join(root, 'data');
const files = {
  products: 'products.json',
  categories: 'category.json',
  banners: 'banners.json',
  occasions: 'occasions.json',
  coupons: 'coupons.json',
  comments: 'comments.json'
};

const payload = {};
for (const key of Object.keys(files)) {
  payload[key] = JSON.parse(fs.readFileSync(path.join(dataDir, files[key]), 'utf8'));
}

const out = '/* 自动生成，请勿手改：node tools/gen-seed.js */\n' +
  'window.SHOP_SEED = ' + JSON.stringify(payload, null, 2) + ';\n';

fs.writeFileSync(path.join(dataDir, 'seed.js'), out, 'utf8');
console.log('seed.js written:', (out.length / 1024).toFixed(1) + ' KB');
