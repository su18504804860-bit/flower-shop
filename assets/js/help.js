/* ============================================================
 * help.js —— 帮助中心：FAQ 数据渲染 / 手风琴 / 关键词过滤 / 提问表单
 * ============================================================ */
(function () {
  'use strict';
  const $ = FY.ui.qs, $$ = FY.ui.qsa;
  const esc = FY.ui.escapeHtml;

  const GROUPS = [
    {
      id: 'delivery', title: '配送与时效', en: 'Delivery', icon: 'truck',
      items: [
        { q: '几点前下单能当天送到？', a: '18:00 前下单，呼和浩特市区当天 3 小时内送达；18:00 之后下单，最早可选次日 09:00–12:00。节日（情人节、母亲节、520）建议提前 2–3 天下单，当天订单会排满。' },
        { q: '配送范围有多大？运费怎么算？', a: '呼和浩特市区（赛罕区、新城区、回民区、玉泉区）专人配送，满 199 元免运费，未满收 29 元。包头、鄂尔多斯次日达，运费 39 元起。' },
        { q: '可以指定具体送达时间吗？', a: '结算页可以选择 4 个时间段：09:00–12:00、12:00–15:00、15:00–18:00、18:00–21:00。花艺师会在时间段内送达，无法精确到某一分钟——因为要现场绑花。' },
        { q: '送花时会打电话给对方吗？', a: '默认会联系收货人确认。如果不想惊动对方（比如惊喜、道歉），在订单备注写「不要打电话，到了放前台/门口」，配送员会按备注执行并给你回一条消息。' },
        { q: '超时或没送到怎么办？', a: '超过你选的时间段 30 分钟未送达，可在订单页联系客服，核实后免单或补送。配送员电话占线时，客服会直接重新派单。' }
      ]
    },
    {
      id: 'refund', title: '退换与售后', en: 'Returns', icon: 'shield',
      items: [
        { q: '收到的花蔫了、断了，能退吗？', a: '签收后 24 小时内拍摄整束花与问题花材的照片，联系客服，核实后按情况重做或退款。花材是鲜活商品，超过 24 小时不再受理品质问题。' },
        { q: '不喜欢这个颜色，可以换吗？', a: '未开始备花前（下单 1 小时内）可免费换款或取消；已备花则不支持因个人喜好退换，但可以按差价换成同价位的其他花材，需补配送费。' },
        { q: '节日订单可以退吗？', a: '情人节、520、母亲节等高峰期的订单，一旦进入备花（通常提前 24 小时）不可取消，因为花材是按单采购的。下单前页面会标注「节日订单不可退」。' },
        { q: '可以开发票吗？', a: '结算页勾选「需要发票」并填写抬头与税号即可。电子普通发票会在 48 小时内发到你预留的手机号（本演示站仅记录字段，不真实开票）。' }
      ]
    },
    {
      id: 'care', title: '花材养护', en: 'Care', icon: 'leaf',
      items: [
        { q: '收到花第一件事做什么？', a: '拆掉包装纸，斜剪根部 2cm（45 度角，增大吸水面积），放进深水桶里醒花 4 小时。天热或花材软塌时，整束连头一起泡水 20 分钟再捞出。' },
        { q: '几天换一次水？能放多久？', a: '每天换一次清水，每次换水都重新斜剪 1cm。玫瑰、洋桔梗约 5–7 天，郁金香约 5 天，向日葵约 7 天，洋牡丹 3–5 天。水里加一小勺糖或保鲜剂能多撑 1–2 天。' },
        { q: '干花和永生花怎么打理？', a: '干花、永生花都不要喷水、不要晒太阳，放在干燥避光处即可。干花约 1–2 年，永生花约 3 年。落灰用吹风机冷风远距离吹一下。' },
        { q: '能放在空调房或水果旁边吗？', a: '可以放空调房，但别让风口直吹，否则花瓣会快速脱水。不要和苹果、香蕉等水果放在一起——水果释放的乙烯会让花提前枯萎。' }
      ]
    },
    {
      id: 'account', title: '账号与支付', en: 'Account', icon: 'lock',
      items: [
        { id: 'faq-password', q: '忘记密码了怎么办？', a: '这是纯前端教学演示站，没有短信服务：密码只以哈希形式存在本机，无法找回明文。可以在用户中心「账号设置 → 清空本机数据」后重新注册。正式版会接入短信验证码找回。' },
        { q: '我的密码存在哪里？安全吗？', a: '密码不会以明文保存。注册时先加固定盐，再做 SHA-256 哈希（在 file:// 等不支持 WebCrypto 的环境下降级为双 FNV-1a），只把哈希字符串写入 localStorage。' },
        { q: '优惠券怎么用？会自动选吗？', a: '结算页会自动挑选当前最省的一张（满减或折扣都参与比较），也可以点「优惠券」手动换或不用。新客 9 折券上限减 30 元。' },
        { q: '换一台电脑还能看到订单吗？', a: '不能。订单、购物车、收藏、地址都存在你这台设备的浏览器里，换设备或清缓存后就看不到了。这是「模拟后端」的边界，也是这个作业的技术设定。' },
        { id: 'faq-service', q: '服务条款与隐私说明', a: '本站为内蒙古师范大学《Web 前端技术开发》课程大作业，纯静态实现，不涉及真实交易、真实支付与真实配送。所有填写的姓名、手机号、地址只写入本机 localStorage，不会上传到任何服务器，也不用于任何商业用途。' }
      ]
    }
  ];

  let keyword = '';

  function render() {
    const wrap = $('#faq-wrap');
    if (!wrap) return;
    const kw = keyword.trim();
    wrap.innerHTML = GROUPS.map(g => {
      const items = g.items.filter(it => !kw || (it.q + it.a).toLowerCase().indexOf(kw.toLowerCase()) > -1);
      if (kw && !items.length) return '';
      return '<section class="faq-group" data-cat="' + g.id + '" id="faq-' + g.id + '" style="margin-top:28px">' +
        '<div class="panel__head"><h2 class="section-title">' + esc(g.title) + '</h2><span class="eyebrow">' + g.en + ' · ' + items.length + '</span></div>' +
        '<div class="faq-list">' + items.map((it, i) => {
          const aid = 'ans-' + g.id + '-' + i;
          return '<div class="faq-item"' + (it.id ? ' id="' + it.id + '"' : '') + '>' +
            '<button class="faq-item__q" type="button" aria-expanded="false" aria-controls="' + aid + '">' +
              FY.ui.highlight(it.q, kw) + FY.icon('chevron-down') + '</button>' +
            '<div class="faq-item__a" id="' + aid + '"><p>' + FY.ui.highlight(it.a, kw) + '</p></div></div>';
        }).join('') + '</div></section>';
    }).join('') || '';

    const empty = $('#faq-empty');
    if (empty) empty.hidden = !kw || !!wrap.querySelector('.faq-item');

    // 锚点直达（login/register 的「忘记密码」链接）
    if (location.hash) {
      const el = document.querySelector(location.hash);
      if (el && el.classList.contains('faq-item')) openItem(el, true);
    }
  }

  function openItem(item, scroll) {
    const btn = item.querySelector('.faq-item__q');
    const ans = item.querySelector('.faq-item__a');
    const on = item.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', on ? 'true' : 'false');
    ans.style.maxHeight = on ? '400px' : '';
    if (on && scroll) setTimeout(() => item.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
  }

  function bind() {
    const wrap = $('#faq-wrap');
    if (!wrap) return;
    wrap.addEventListener('click', e => {
      const btn = e.target.closest('.faq-item__q');
      if (!btn) return;
      const item = btn.parentElement;
      const ans = item.querySelector('.faq-item__a');
      // 手风琴：一次只开一个
      $$('.faq-item.is-open', wrap).forEach(other => {
        if (other !== item) {
          other.classList.remove('is-open');
          other.querySelector('.faq-item__q').setAttribute('aria-expanded', 'false');
          other.querySelector('.faq-item__a').style.maxHeight = '';
        }
      });
      const on = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (ans) ans.style.maxHeight = on ? '400px' : '';
    });

    const form = $('#faq-search-form');
    if (form) {
      const input = $('#faq-search');
      const doSearch = () => { keyword = input.value; render(); };
      form.addEventListener('submit', e => { e.preventDefault(); doSearch(); });
      input.addEventListener('input', FY.ui.debounce(doSearch, 260));
      input.addEventListener('search', doSearch);
    }

    const cats = $('#help-cats');
    if (cats) cats.addEventListener('click', e => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      keyword = '';
      const input = $('#faq-search');
      if (input) input.value = '';
      render();
      $$('[data-cat]', cats).forEach(x => x.classList.toggle('is-active', x === b));
      const target = document.getElementById('faq-' + b.getAttribute('data-cat'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const first = target.querySelector('.faq-item__q');
        if (first) setTimeout(() => first.focus({ preventScroll: true }), 420);
      }
    });
  }

  function bindAsk() {
    const form = $('#ask-form');
    if (!form) return;
    const ta = $('#ask-text'), cnt = $('#ask-count');
    ta.addEventListener('input', () => { cnt.textContent = ta.value.length; });

    form.addEventListener('submit', e => {
      e.preventDefault();
      const phone = $('#ask-phone');
      const V = FY.ui.validators;
      const e1 = V.required(phone.value) || V.phone(phone.value);
      const e2 = V.required(ta.value) || (ta.value.trim().length < 8 ? '再写两句，方便客服判断' : '');
      FY.ui.setFieldError(phone, e1);
      FY.ui.setFieldError(ta, e2);
      if (e1 || e2) { (e1 ? phone : ta).focus(); return; }
      const list = FY.store.read('fy_tickets', []);
      list.unshift({ id: FY.store.uid('t'), type: $('#ask-type').value, phone: phone.value.trim(), text: ta.value.trim(), createdAt: new Date().toISOString(), status: '已收到' });
      FY.store.write('fy_tickets', list);
      form.reset();
      cnt.textContent = '0';
      FY.ui.toast('已收到，客服会在工作日 2 小时内联系你', 'success');
    });
  }

  function boot() {
    render();
    bind();
    bindAsk();
    FY.ui.reveal();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
