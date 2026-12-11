# 花啦啦 HUALALA · 网上花店（纯静态网站）

> 把今天的心情，包成一束花。

《Web 前端技术开发》课程大作业。原生 HTML5 + CSS3 + JavaScript，无任何框架、无构建步骤、无后端，双击即开。

**在线访问：<https://su18504804860-bit.github.io/flower-shop/>**

---

## 一、5 分钟跑起来

### 方式 A：双击（最省事）

直接双击根目录 `index.html`。数据通过 `data/seed.js`（把 JSON 内联成 `window.SHOP_SEED`）兜底，`file://` 协议下也能完整浏览、搜索、加购、下单。

> 双击模式下浏览器会禁止部分能力（Service Worker、跨文件 fetch 的严格模式），PWA 离线请用方式 B。

### 方式 B：本地 HTTP（推荐，答辩演示用）

```bash
# Windows：用任意静态服务器，或直接用项目自带的工具
python tools/devserver.py 8099      # 需 Python 3
# 打开 http://127.0.0.1:8099/index.html
```

`tools/devserver.py` 会输出 `Cache-Control: no-store`，改代码后刷新即可看到，不会被缓存误导。

### 演示账号

- 手机号 `13800138000`，密码 `hualala123`（也可在登录页点「用演示账号直接进入」）
- 未登录也能看订单、收藏、地址、浏览记录——这些是**本机数据**，登录后昵称与地址随之同步保存

---

## 二、目录结构

```
flower-shop/
├─ index.html                  首页
├─ pages/                      13 个内页
│  ├─ list.html                列表 / 分类页（筛选、排序、加载更多、关键词高亮）
│  ├─ detail.html              商品详情（图库、规格、评价、Q&A、相关推荐）
│  ├─ cart.html                购物车
│  ├─ checkout.html            填写订单（地址、配送时间、贺卡、发票、支付、优惠券）
│  ├─ success.html             下单成功（订单号、配送时间线）
│  ├─ user.html                个人中心（概览 / 订单 / 收藏 / 地址 / 浏览记录 / 设置）
│  ├─ login.html register.html 登录 / 注册（密码哈希 + token）
│  ├─ occasion.html            按场合挑花
│  ├─ about.html               关于花啦啦
│  ├─ help.html                帮助中心（18 条 FAQ + 搜索）
│  ├─ contact.html             联系我们（门店信息 + 手绘示意地图）
│  └─ admin.html               模拟后台（商品 / 分类 / 轮播 CRUD + 发布 + 导出）
├─ data/                       数据层（JSON 为唯一数据源）
│  ├─ products.json            12 款商品
│  ├─ category.json            8 个分类
│  ├─ banners.json occasions.json comments.json coupons.json
│  └─ seed.js                  由 tools/gen-seed.js 生成的 JSON 内联降级包
├─ assets/
│  ├─ css/                     base / layout / components / pages / shop / static
│  ├─ js/                      14 个模块（见下）
│  ├─ img/                     商品图、轮播图、场合图、图标
│  └─ media/                   atelier.mp4（店内短片）、flower-radio.mp3（环境声）
├─ manifest.webmanifest        PWA 清单（含 shortcuts）
├─ sw.js                       Service Worker（网络优先 + 断网回退）
└─ tools/                      gen-seed.js、optimize_images.py、gen_audio.py、devserver.py
```

### JS 模块分工

| 文件 | 职责 |
| --- | --- |
| `icons.js` | 内联 SVG 图标库（`FY.icon(name)`，40+ 图标，无外部字体依赖） |
| `store.js` | localStorage 数据层：购物车、收藏、浏览历史、用户、订单、地址、主题、后台覆盖表 |
| `api.js` | 数据读取与查询：三级降级、热度算法、筛选排序、搜索联想、发布 / 重置 |
| `ui.js` | UI 原子能力：商品卡、金额格式化、关键词高亮、Toast、Modal、灯箱、滚动进场、空态、表单校验 |
| `app.js` | 页头页脚渲染、主题切换、移动抽屉、搜索开关、购物车徽标、SW 注册、公告条 |
| `search.js` | 全站搜索联想（关键词高亮、↑↓ 键盘选择、Esc 关闭） |
| 页面脚本 | `home / list / detail / cart / checkout / success / auth / user / occasion / about / help / contact / admin` |

**加载顺序固定**：`icons → seed → store → api → ui → app → search → 页面脚本`。

---

## 三、技术实现要点

### 1. 数据不走硬编码：三级降级

```
localStorage 后台覆盖（fy_data_*）
      ↓ 没有
fetch data/*.json
      ↓ 失败（file:// 或断网）
data/seed.js 内联数据（window.SHOP_SEED）
```

任何页面都不写死商品；后台「发布」写 `fy_data_products`，前台刷新立刻读到新数据——**改后台 → 发布 → 前台可见**，这条链路可现场演示。

### 2. 热度算法（二级排序，可解释）

```js
heat = 浏览量 × 0.2 + 销量 × 1.5 + 收藏量 × 1.2
```

首页「本周热榜」取 `heat` 降序前 4，列表页「按热度」同源。以 `p01 午夜胭脂` 为例：`9640×0.2 + 1286×1.5 + 742×1.2 = 4747`。

### 3. localStorage Schema

| 键 | 内容 |
| --- | --- |
| `fy_cart` | 购物车项（商品 id、规格、数量、勾选） |
| `fy_wish` | 收藏 id 数组 |
| `fy_history` | 浏览记录（最近 30 条，id + 时间） |
| `fy_user` / `fy_users` / `fy_token` | 当前用户、注册表（**密码仅存哈希**）、登录令牌 |
| `fy_orders` | 订单（订单号、金额、收货信息、时间线状态） |
| `fy_address` | 收货地址簿（含默认地址） |
| `fy_coupon` | 已选优惠券 |
| `fy_theme` / `fy_theme_auto` | 主题（light / dark / 跟随系统） |
| `fy_data_{products,categories,banners,occasions,coupons}` | 后台发布后的覆盖数据 |
| `fy_admin_draft` | 后台草稿（未发布前不污染前台） |
| `fy_tickets` / `fy_messages` | 帮助页提问、联系页留言 |

### 4. 登录态：密码哈希 + token

注册时用同步哈希（`hash = SHA-256(手机号 + ':' + 密码 + 盐)` 的轻量实现）存 `fy_users`，登录成功写入随机 token 与用户信息到 `fy_user`/`fy_token`，退出清 token。纯前端只能做到这层，报告里如实写明「教学演示级，不是真实鉴权」。

### 5. PWA 与离线

- `manifest.webmanifest`：名称、主题色 `#1F6B54`、`standalone`、192/512/maskable 图标、两个 shortcuts
- `sw.js`：**网络优先 → 断网回退缓存 → 导航回退 index.html**，预缓存 14 个页面 + 全部 CSS/JS + 首屏图
- 仅在 `https` 或 `localhost` 注册（`app.js` 的 `registerSW`），双击模式自动跳过

### 6. 无障碍

- 每页唯一 `<h1>`、语义化 `header/nav/main/footer`
- 全站 `skip-link` 跳主内容（登录/注册独立布局除外）
- 所有图片有 `alt`，装饰图标 `aria-hidden`
- 可交互控件带 `aria-label` / `aria-pressed` / `aria-expanded` / `aria-current`
- 文本对比度实测：正文 8.68、副标题 5.75、价格 4.98、按钮文字 4.98 —— 全部 ≥ WCAG AA 的 4.5

### 7. 性能

- 图片全部压缩：商品图 800×800（43–123KB，平均 80KB），轮播 1400×787（约 120KB），全部图片 4.8MB / 57 张
- `loading="lazy"` + `decoding="async"`，首屏只加载首张轮播
- 全部 CSS 108KB / 全部 JS 224KB（未压缩），无第三方库、无字体文件
- 列表页每页渲染 8 条，滚动/加载更多增量插入

---

## 四、需求覆盖自查

### 必做页面（11+，实做 14）

| # | 页面 | 状态 |
| --- | --- | --- |
| 1 | 首页 | ✅ 轮播、卖点、品类、热榜、新品、场合、评价、订阅、视频 |
| 2 | 商品列表/分类 | ✅ 分类 + 场合 + 价格 + 花色筛选、6 种排序、加载更多、搜索高亮 |
| 3 | 商品详情 | ✅ 图库切换、规格加价、数量步进、收藏、加购、评价、图文详情、音视频、相关推荐 |
| 4 | 购物车 | ✅ 全选、步进、删除、清空、优惠券试算、免运费进度 |
| 5 | 结算 | ✅ 地址预填、3 天日期 + 自定义、4 时段（当日过期禁用）、贺卡计数、发票、3 种支付、最优券自动试算、完整校验 |
| 6 | 下单成功 | ✅ 订单号、复制、配送时间线、继续挑花 |
| 7 | 个人中心 | ✅ 6 个 tab、订单取消/确认收货/再来一单、地址增删改默认、昵称修改、清空本机数据 |
| 8 | 登录 | ✅ 密码可见切换、记住手机号、哈希校验、演示账号 |
| 9 | 注册 | ✅ 密码强度条、二次确认、协议勾选、手机号查重 |
| 10 | 按场合挑花 | ✅ 6 个场合、键盘 ←→ 切换、场合内 4 束推荐、预算引导 |
| 11 | 关于 | ✅ 品牌故事、数字滚动、四条坚持 |
| 12 | 帮助中心 | ✅ 18 条 FAQ、搜索过滤 + 高亮、手风琴、锚点、提问表单 |
| 13 | 联系我们 | ✅ 门店信息、SVG 示意地图、交通指引、留言表单 |
| 14 | 模拟后台 | ✅ 三表 CRUD、草稿、发布、导出 JSON、恢复默认 |

### 加分项（6/6 全部实现）

| 加分项 | 实现位置 | 验收方法 |
| --- | --- | --- |
| **深色模式** | `base.css` `[data-theme="dark"]` + `app.js` 主题切换（含「跟随系统」） | 点页头月亮图标；个人中心「设置」可切三种模式 |
| **搜索 + 关键词高亮 + 联想** | `search.js` + `api.suggest` + `ui.highlight` | 首页搜索框输入「玫瑰」看联想；回车进列表页看 `<mark>` 高亮 |
| **无障碍 aria + 对比度** | 全站 aria 属性、skip-link、焦点环 | 键盘 Tab 走一遍；对比度实测 ≥4.5 |
| **PWA / Service Worker 离线** | `manifest.webmanifest` + `sw.js` | 本地服务打开 → DevTools 勾 Offline → 刷新仍可用 |
| **响应式 1920 / 768 / 375** | 4 档断点 | 三档宽度均无横向滚动（实测 `scrollWidth` 均 ≤ 视口） |
| **模拟后台增删改 + 导出 JSON** | `admin.html` + `api.publish/reset` | 后台改价格 → 发布 → 前台刷新即变；「导出当前 JSON」下载可直接替换 `data/*.json` |

### 其他硬性要求

- ✅ 纯静态：无框架、无 npm 依赖、无接口
- ✅ 商品 12 条、分类 8 条（均在 8–15 区间）
- ✅ 原生 `fetch` 读 JSON 渲染，无硬编码商品
- ✅ `localStorage` 模拟登录态、购物车、收藏、订单、浏览历史
- ✅ HTML5 `video` + `audio` 可播放，自定义播放/暂停控制与进度

---

## 五、在线地址与部署

**在线访问：<https://su18504804860-bit.github.io/flower-shop/>**

托管在 GitHub Pages（`main` 分支根目录，无需构建）。仓库：<https://github.com/su18504804860-bit/flower-shop>

> 路径全部用相对路径（`pages/` 下自动加 `../`），子目录部署无需改代码。PWA 与 Service Worker 在 HTTPS 下正常工作——线上访问时断网刷新仍可浏览已缓存页面。

### 自己重新部署

```bash
git clone https://github.com/su18504804860-bit/flower-shop.git
cd flower-shop
python tools/devserver.py 8099     # 本地预览 http://127.0.0.1:8099
```

推到自己的仓库后，Settings → Pages → Source 选 `Deploy from a branch` → `main` / `/ (root)`，约 1 分钟生效，地址为 `https://<用户名>.github.io/flower-shop/`。

### Netlify（备选）

把整个 `flower-shop` 目录拖进 Netlify Drop，构建命令留空、发布目录填 `/`，无需配置文件。

---

## 六、AIGC 素材说明

| 素材 | 生成方式 | 说明 |
| --- | --- | --- |
| 12 张商品主图 + 36 张细节图 | AI 生图（Seedream），统一奶油背景棚拍风格 | 后期用 Pillow 压缩到 800×800，并从主图裁切细节图、场合图 |
| 3 张轮播图（16:9） | AI 生图（无文字） | 1400 宽压缩 |
| 6 张场合图 | 由商品图裁切 900×600 | — |
| `atelier.mp4` | 3 张轮播图 + ffmpeg 交叉淡入（8.4s，1280×720） | 页面已标注「AIGC 演示素材」 |
| `flower-radio.mp3` | numpy 数学生成 32s 环境声（96kbps） | 页面已标注「AIGC 演示素材」 |
| 文案、代码 | 人工撰写 + AI 辅助 | 全部经人工调整 |

> 站内所有商品、门店、评价均为教学虚构，不涉及真实交易。

---

## 七、自测记录（本地实测）

| 项 | 结果 |
| --- | --- |
| 14 个页面 console 报错 | 0（修复过 SW 缓存、图标名、热度取值、筛选关键字类型等问题） |
| 加购 → 结算 → 下单 → 成功 → 订单列表 → 再来一单 | 通过，订单号 `FY202611275507`、实付 ¥369（自动匹配新客 9 折券） |
| 后台新增商品 → 发布 → 前台搜索可见 | 通过 |
| 搜索「玫瑰」 | 列表 8 条结果、5 处 `<mark>` 高亮；联想 6 条 |
| 断网（CDP Offline）刷新列表页 | 仍渲染 8 张卡片、12 款计数 |
| 视口 1920 / 1280 / 768 / 375 | 均无横向滚动（`scrollWidth` ≤ 视口宽） |
| 深色模式 | 首页、列表、详情、帮助、后台、个人中心均正常 |
| 音视频 | `video.readyState = 4`（9.2s）、`audio.readyState = 4` |

---

## 八、作者

- 姓名：苏萌
- 学号：20242103085
- 班级：网络工程
- 指导教师：米增
- 完成时间：2026-11
