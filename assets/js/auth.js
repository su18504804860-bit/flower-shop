/* ============================================================
 * auth.js —— 注册 / 登录
 * 账号库：localStorage 'fy_users'（只存密码哈希，不存明文）
 * 登录态：FY.store.user（profile + token）
 * 哈希：优先 WebCrypto SHA-256；file:// 等非安全上下文中降级为双 FNV-1a
 * ============================================================ */
(function () {
  'use strict';
  const $ = FY.ui.qs;
  const USERS_KEY = 'fy_users';
  const SALT = 'hualala-2026|';

  function users() {
    const l = FY.store.read(USERS_KEY, []);
    return Array.isArray(l) ? l : [];
  }
  function saveUsers(list) { FY.store.write(USERS_KEY, list); }

  async function hashPwd(pwd) {
    const s = SALT + pwd;
    if (window.crypto && crypto.subtle && crypto.subtle.digest && window.TextEncoder) {
      try {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
        return 'sha256:' + Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      } catch (e) { /* 降级 */ }
    }
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      h1 ^= c; h1 = Math.imul(h1, 16777619) >>> 0;
      h2 = (h2 + c * 131) >>> 0;
      h2 = Math.imul(h2 ^ (h2 >>> 7), 2654435761) >>> 0;
    }
    return 'fnv:' + ('00000000' + h1.toString(16)).slice(-8) + ('00000000' + h2.toString(16)).slice(-8);
  }

  function makeToken() {
    const rand = (window.crypto && crypto.getRandomValues) ? Array.from(crypto.getRandomValues(new Uint8Array(8))).map(b => b.toString(16).padStart(2, '0')).join('') : Math.random().toString(36).slice(2);
    return 'tk_' + Date.now().toString(36) + '.' + rand;
  }

  function doLogin(user) {
    FY.store.user.login({ id: user.id, nickname: user.nickname, phone: user.phone, createdAt: user.createdAt }, makeToken());
    const redirect = (new URLSearchParams(location.search)).get('redirect');
    const target = (redirect && /^[a-zA-Z0-9._-]+\.html(\?[^#]*)?$/.test(redirect)) ? redirect : 'user.html';
    FY.ui.toast('欢迎回来，' + user.nickname, 'success');
    setTimeout(() => { location.href = target; }, 500);
  }

  /* ---------- 密码可见 ---------- */
  function bindToggle(btnId, inputId) {
    const btn = $('#' + btnId), input = $('#' + inputId);
    if (!btn || !input) return;
    btn.addEventListener('click', () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.textContent = show ? '隐藏' : '显示';
      btn.setAttribute('aria-label', show ? '隐藏密码' : '显示密码');
    });
  }

  /* ---------- 登录页 ---------- */
  function bootLogin() {
    const form = $('#login-form');
    if (!form) return;
    const phone = $('#phone');
    const remembered = FY.store.read('fy_remember_phone', '');
    if (remembered) {
      phone.value = remembered;
      $('#remember').checked = true;
      const pwd = $('#password');
      if (pwd) pwd.focus();
    } else {
      phone.focus();
    }
    bindToggle('pwd-toggle', 'password');

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const pwd = $('#password');
      const V = FY.ui.validators;
      const err1 = V.required(phone.value) || V.phone(phone.value);
      const err2 = V.required(pwd.value);
      FY.ui.setFieldError(phone, err1);
      FY.ui.setFieldError(pwd, err2);
      if (err1 || err2) { (err1 ? phone : pwd).focus(); return; }

      const btn = $('#login-submit');
      btn.disabled = true; btn.textContent = '登录中…';
      const h = await hashPwd(pwd.value);
      const user = users().find(u => u.phone === phone.value.trim());

      if (!user) {
        FY.ui.setFieldError(phone, '这个手机号还没注册');
        FY.ui.toast('没有找到账号，先花 30 秒注册一个', 'error');
        btn.disabled = false; btn.textContent = '登录';
        return;
      }
      if (user.hash !== h) {
        FY.ui.setFieldError(pwd, '密码不对，再试一次');
        FY.ui.toast('密码不正确', 'error');
        btn.disabled = false; btn.textContent = '登录';
        return;
      }
      if ($('#remember').checked) FY.store.write('fy_remember_phone', user.phone);
      else FY.store.remove('fy_remember_phone');
      doLogin(user);
    });

    const demo = $('#demo-login');
    if (demo) demo.addEventListener('click', async () => {
      const USER = { phone: '13800138000', nickname: '苏萌' };
      let u = users().find(x => x.phone === USER.phone);
      if (!u) {
        u = { id: FY.store.uid('u'), nickname: USER.nickname, phone: USER.phone, hash: await hashPwd('hualala123'), createdAt: new Date().toISOString(), demo: true };
        const list = users(); list.push(u); saveUsers(list);
      }
      doLogin(u);
    });
  }

  /* ---------- 注册页 ---------- */
  function bootRegister() {
    const form = $('#register-form');
    if (!form) return;
    bindToggle('pwd-toggle', 'password');
    bindToggle('pwd-toggle2', 'password2');

    const pwd = $('#password'), bar = $('#strength'), text = $('#strength-text');
    function strength(v) {
      let s = 0;
      if (v.length >= 6) s = 1;
      if (v.length >= 8 && /[0-9]/.test(v) && /[a-zA-Z]/.test(v)) s = 2;
      if (v.length >= 10 && /[^a-zA-Z0-9]/.test(v) && /[0-9]/.test(v) && /[a-zA-Z]/.test(v)) s = 3;
      if (bar) bar.className = 'strength' + (s ? ' is-' + s : '');
      if (text) text.textContent = '密码强度：' + (['待输入', '偏弱', '中等', '较强'][s]);
    }
    pwd.addEventListener('input', () => strength(pwd.value));

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const V = FY.ui.validators;
      const nick = $('#nickname'), phone = $('#phone'), pwd2 = $('#password2'), agree = $('#agree');
      const e1 = V.required(nick.value) || (nick.value.trim().length < 2 ? '昵称至少 2 个字' : '');
      const e2 = V.required(phone.value) || V.phone(phone.value);
      const e3 = V.required(pwd.value) || (pwd.value.length < 6 ? '密码至少 6 位' : '');
      const e4 = V.required(pwd2.value) || (pwd2.value !== pwd.value ? '两次输入的密码不一致' : '');
      let e5 = '';
      FY.ui.setFieldError(nick, e1);
      FY.ui.setFieldError(phone, e2);
      FY.ui.setFieldError(pwd, e3);
      FY.ui.setFieldError(pwd2, e4);
      if (!agree.checked) {
        e5 = '需要先同意服务条款';
        FY.ui.toast(e5, 'error');
      }
      if (e1 || e2 || e3 || e4) {
        (e1 ? nick : e2 ? phone : e3 ? pwd : pwd2).focus();
        return;
      }
      if (e5) return;

      if (users().some(u => u.phone === phone.value.trim())) {
        FY.ui.setFieldError(phone, '这个手机号已经注册过了');
        FY.ui.toast('该手机号已注册，请直接登录', 'error');
        return;
      }

      const btn = $('#register-submit');
      btn.disabled = true; btn.textContent = '创建中…';
      const user = {
        id: FY.store.uid('u'),
        nickname: nick.value.trim(),
        phone: phone.value.trim(),
        hash: await hashPwd(pwd.value),
        createdAt: new Date().toISOString()
      };
      const list = users(); list.push(user); saveUsers(list);
      doLogin(user);
    });
  }

  function boot() {
    if ($('#login-form')) bootLogin();
    if ($('#register-form')) bootRegister();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
