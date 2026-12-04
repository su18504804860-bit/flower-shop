/* ============================================================
 * contact.js —— 联系页留言表单校验与本地保存
 * ============================================================ */
(function () {
  'use strict';
  const $ = FY.ui.qs;

  function boot() {
    const form = $('#contact-form');
    if (!form) return;
    const ta = $('#c-text'), cnt = $('#c-count');
    ta.addEventListener('input', () => { cnt.textContent = ta.value.length; });

    form.addEventListener('submit', e => {
      e.preventDefault();
      const name = $('#c-name'), phone = $('#c-phone');
      const V = FY.ui.validators;
      const e1 = V.required(name.value);
      const e2 = V.required(phone.value) || V.phone(phone.value);
      const e3 = V.required(ta.value) || (ta.value.trim().length < 6 ? '多写几句，方便我们准备' : '');
      FY.ui.setFieldError(name, e1);
      FY.ui.setFieldError(phone, e2);
      FY.ui.setFieldError(ta, e3);
      if (e1 || e2 || e3) { (e1 ? name : e2 ? phone : ta).focus(); return; }

      const list = FY.store.read('fy_messages', []);
      list.unshift({
        id: FY.store.uid('m'),
        name: name.value.trim(),
        phone: phone.value.trim(),
        type: $('#c-type').value,
        date: $('#c-date').value,
        text: ta.value.trim(),
        createdAt: new Date().toISOString()
      });
      FY.store.write('fy_messages', list);

      form.reset();
      cnt.textContent = '0';
      FY.ui.toast('留言已发送，我们会尽快联系你', 'success');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
