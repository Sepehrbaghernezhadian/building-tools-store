(function () {
  'use strict';
  var CFG = window.BT_CART_CFG || {};
  var KEY = 'bt_cart_v1';
  var PR = CFG.products || {};
  var CUR = CFG.currency || 'تومان';

  /* ---------- helpers ---------- */
  function fa(n) { try { return Number(n).toLocaleString('fa-IR'); } catch (e) { return String(n); } }
  function toFa(s) { return String(s).replace(/[0-9]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.charAt(d); }); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function latin(s) { return String(s || '').replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); }).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); }

  /* ---------- storage ---------- */
  function load() {
    try {
      var r = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (r && Array.isArray(r.items)) {
        return r.items.filter(function (i) { return i && Number(i.id) > 0 && Number(i.qty) > 0; })
          .map(function (i) { return { id: Number(i.id), qty: Math.min(99, Math.floor(Number(i.qty))) }; });
      }
    } catch (e) {}
    return [];
  }
  function save(items) {
    try { localStorage.setItem(KEY, JSON.stringify({ items: items, t: Date.now() })); } catch (e) {}
    refreshBadge();
  }
  function count(items) { return items.reduce(function (a, i) { return a + i.qty; }, 0); }
  function known(items) { return items.filter(function (i) { return PR[String(i.id)]; }); }

  /* ---------- header cart button ---------- */
  var CART_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 3.5h2.3l2.4 11.2a1 1 0 0 0 1 .8h8.7a1 1 0 0 0 1-.76L20 8H6"/><circle cx="9.5" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/></svg>';

  var TRASH_SVG = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6"/><path d="M10 11v6M14 11v6"/></svg>';

  function ensureHeaderBtn() {
    if (document.getElementById('bt-hdr-cart')) return;
    var a = document.createElement('a');
    a.id = 'bt-hdr-cart';
    a.className = 'bt-hdr-cart';
    a.href = CFG.cartUrl || '/';
    a.setAttribute('aria-label', 'سبد خرید');
    a.innerHTML = CART_SVG + '<span class="bt-hdr-badge" hidden></span><span class="bt-hdr-tip" role="tooltip">خرید شما تکمیل نشده است</span>';
    var host = document.querySelector('#masthead, .site-header, .elementor-location-header, header[role="banner"], header');
    if (host) {
      if (window.getComputedStyle(host).position === 'static') host.style.position = 'relative';
      host.appendChild(a);
    } else {
      a.className += ' bt-hdr-cart--fixed';
      document.body.appendChild(a);
    }
  }

  function refreshBadge() {
    var a = document.getElementById('bt-hdr-cart');
    if (!a) return;
    var n = count(load());
    var b = a.querySelector('.bt-hdr-badge');
    if (n > 0) {
      b.hidden = false; b.textContent = fa(n);
      a.classList.add('has-items');
      a.setAttribute('aria-label', 'سبد خرید — خرید شما تکمیل نشده است');
    } else {
      b.hidden = true; b.textContent = '';
      a.classList.remove('has-items');
      a.setAttribute('aria-label', 'سبد خرید');
    }
  }

  /* ---------- copy ---------- */
  function copyText(text, btn) {
    var old = btn.textContent;
    function done() { btn.textContent = 'کپی شد ✓'; btn.classList.add('ok'); setTimeout(function () { btn.textContent = old; btn.classList.remove('ok'); }, 1600); }
    function fallback() {
      var t = document.createElement('textarea');
      t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(t);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  }

  /* ---------- cart page ---------- */
  function consumeAddParam() {
    var m = /[?&]bt_add=(\d+)/.exec(location.search);
    if (!m) return;
    var id = Number(m[1]);
    var items = load();
    if (PR[String(id)] && !items.some(function (i) { return i.id === id; })) {
      items.push({ id: id, qty: 1 });
      save(items);
    }
    try {
      var q = location.search.replace(/([?&])bt_add=\d+&?/, '$1').replace(/[?&]$/, '');
      history.replaceState(null, '', location.pathname + q + location.hash);
    } catch (e) {}
  }

  function totals(items) {
    var total = 0, saved = 0;
    items.forEach(function (it) {
      var p = PR[String(it.id)];
      total += p.price * it.qty;
      if (p.old > p.price) saved += (p.old - p.price) * it.qty;
    });
    return { total: total, saved: saved };
  }

  function money(n) { return '<b>' + fa(n) + '</b> <small>' + esc(CUR) + '</small>'; }

  function renderCart(root) {
    var all = load(), items = known(all);
    if (items.length !== all.length) save(items);
    if (!items.length) {
      root.innerHTML = '<div class="bt-ca-empty"><div class="bt-ca-empty-ic">' + CART_SVG + '</div><h2>سبد خرید شما خالی است</h2><p>کالای مورد نظرتان را از فروشگاه انتخاب کنید.</p><a class="bt-ca-btn" href="' + esc(CFG.shopUrl || '/') + '">رفتن به فروشگاه</a></div>';
      return;
    }
    var t = totals(items), rows = '';
    items.forEach(function (it) {
      var p = PR[String(it.id)];
      rows += '<div class="bt-ca-row" data-id="' + it.id + '">' +
        '<a class="bt-ca-img" href="' + esc(p.url) + '">' + (p.img ? '<img src="' + esc(p.img) + '" alt="">' : '') + '</a>' +
        '<div class="bt-ca-info"><a class="bt-ca-name" href="' + esc(p.url) + '">' + esc(p.title) + '</a>' +
        '<div class="bt-ca-unit">' + (p.old > p.price ? '<s>' + fa(p.old) + '</s> ' : '') + fa(p.price) + ' ' + esc(CUR) + '</div></div>' +
        '<div class="bt-ca-qty"><button type="button" data-act="inc" aria-label="افزایش">+</button><span>' + fa(it.qty) + '</span><button type="button" data-act="dec" aria-label="کاهش">−</button></div>' +
        '<div class="bt-ca-line">' + money(p.price * it.qty) + '</div>' +
        '<button type="button" class="bt-ca-rm" data-act="rm" aria-label="حذف از سبد" title="حذف از سبد">' + TRASH_SVG + '</button></div>';
    });
    root.innerHTML = '<h1 class="bt-ca-h">سبد خرید</h1><p class="bt-ca-sub">خرید شما هنوز تکمیل نشده است؛ برای ثبت سفارش به مرحله‌ی پرداخت بروید.</p>' +
      '<div class="bt-ca-grid"><div class="bt-ca-list">' + rows + '</div>' +
      '<aside class="bt-ca-sum"><h3>خلاصه سفارش</h3>' +
      '<div class="bt-ca-srow"><span>تعداد کالا</span><span>' + fa(count(items)) + '</span></div>' +
      (t.saved ? '<div class="bt-ca-srow save"><span>سود شما از تخفیف</span><span>' + fa(t.saved) + ' ' + esc(CUR) + '</span></div>' : '') +
      '<div class="bt-ca-srow total"><span>مبلغ قابل پرداخت</span><span>' + money(t.total) + '</span></div>' +
      '<a class="bt-ca-btn full" href="' + esc(CFG.checkoutUrl || '#') + '">ادامه و تکمیل پرداخت</a>' +
      '<a class="bt-ca-link" href="' + esc(CFG.shopUrl || '/') + '">ادامه خرید</a></aside></div>';
  }

  function bindCart(root) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!b) return;
      var row = b.closest('.bt-ca-row');
      if (!row) return;
      var id = Number(row.getAttribute('data-id')), act = b.getAttribute('data-act');
      var items = load();
      items = items.map(function (i) {
        if (i.id !== id) return i;
        if (act === 'inc') return { id: i.id, qty: Math.min(99, i.qty + 1) };
        if (act === 'dec') return { id: i.id, qty: i.qty - 1 };
        return { id: i.id, qty: 0 };
      }).filter(function (i) { return i.qty > 0; });
      save(items);
      renderCart(root);
    });
  }

  /* ---------- checkout page ---------- */
  function cardHtml(c) {
    var num = c.number ? toFa(c.number).replace(/(.{4})(?=.)/g, '$1 ') : '•••• •••• •••• ••••';
    return '<div class="bt-bank3d-wrap"><div class="bt-bank3d" title="بکشید و بچرخانید">' +
      '<div class="bt-bank bt-bank-front" aria-label="کارت بانکی">' +
      '<div class="bt-bank-top"><span class="bt-bank-logo">blu</span>' +
      '<svg class="bt-bank-nfc" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><path d="M7 8.5a5 5 0 0 1 0 7"/><path d="M10.5 6a8.5 8.5 0 0 1 0 12"/><path d="M14 3.5a12 12 0 0 1 0 17"/></svg></div>' +
      '<div class="bt-bank-chip"><i></i><i></i><i></i></div>' +
      '<div class="bt-bank-num" dir="ltr">' + esc(num) + '</div>' +
      '<div class="bt-bank-bot"><div><small>به نام</small><strong>' + esc(c.owner) + '</strong></div><div class="bt-bank-name">' + esc(c.bank) + '</div></div></div>' +
      '<div class="bt-bank bt-bank-back" aria-hidden="true">' +
      '<div class="bt-bank-top"><span class="bt-bank-logo">blu</span><span class="bt-bank-bname">' + esc(c.bank) + '</span></div>' +
      '<div class="bt-bank-owner"><small>صاحب کارت</small><strong>' + esc(c.owner) + '</strong></div>' +
      '<div class="bt-bank-backfoot"><span>blu</span></div></div>' +
      '</div><p class="bt-bank-hint">کارت را بکشید و بچرخانید؛ با رها کردن، به حالت اول برمی‌گردد</p></div>';
  }

  /* کارت را با موس/انگشت می‌شود چرخاند؛ با رها کردن به حالت اول برمی‌گردد */
  function initCard(root) {
    var el = root.querySelector('.bt-bank3d');
    if (!el) return;
    var drag = false, sx = 0, sy = 0;
    el.addEventListener('pointerdown', function (e) {
      drag = true; sx = e.clientX; sy = e.clientY;
      el.classList.add('drag');
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
    });
    el.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var ry = (e.clientX - sx) * 0.7;
      var rx = Math.max(-40, Math.min(40, -(e.clientY - sy) * 0.5));
      el.style.transform = 'rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)';
    });
    function end() {
      if (!drag) return;
      drag = false;
      el.classList.remove('drag');
      el.style.transform = '';
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
  }

  function renderCheckout(root) {
    var all = load(), items = known(all);
    if (items.length !== all.length) save(items);
    if (!items.length) {
      root.innerHTML = '<div class="bt-ca-empty"><div class="bt-ca-empty-ic">' + CART_SVG + '</div><h2>سبد خرید شما خالی است</h2><p>برای ادامه، ابتدا کالایی به سبد اضافه کنید.</p><a class="bt-ca-btn" href="' + esc(CFG.shopUrl || '/') + '">رفتن به فروشگاه</a></div>';
      return;
    }
    var t = totals(items), c = CFG.card || {}, sum = '';
    items.forEach(function (it) {
      var p = PR[String(it.id)];
      sum += '<div class="bt-ca-mini"><span>' + esc(p.title) + ' <em>× ' + fa(it.qty) + '</em></span><span>' + fa(p.price * it.qty) + '</span></div>';
    });
    var hasCard = c.number && c.number.length >= 12;
    root.innerHTML = '<h1 class="bt-ca-h">تکمیل پرداخت</h1><p class="bt-ca-sub">مبلغ را کارت‌به‌کارت واریز کنید و اطلاعات پرداخت را ثبت کنید.</p>' +
      '<form class="bt-ca-grid bt-co" novalidate>' +
      '<div class="bt-co-main">' +
        '<section class="bt-ca-card"><h3><i>۱</i> مشخصات شما</h3>' +
          '<label>نام و نام خانوادگی<input name="name" type="text" autocomplete="name" required></label>' +
          '<label>شماره موبایل<input name="phone" type="tel" inputmode="numeric" dir="ltr" placeholder="09123456789" autocomplete="tel" required></label>' +
          '<label>آدرس کامل<textarea name="address" rows="3" required></textarea></label></section>' +
        '<section class="bt-ca-card"><h3><i>۲</i> پرداخت کارت‌به‌کارت</h3>' +
          '<div class="bt-pay-frame">' +
            (hasCard ? cardHtml(c) : '<div class="bt-pay-warn">شماره کارت هنوز در پنل مدیریت ثبت نشده است.</div>') +
            '<div class="bt-pay-rows">' +
              (hasCard ? '<div class="bt-pay-row"><span>شماره کارت</span><b dir="ltr">' + esc(toFa(c.number).replace(/(.{4})(?=.)/g, '$1 ')) + '</b><button type="button" class="bt-copy" data-copy="' + esc(c.number) + '">کپی</button></div>' : '') +
              '<div class="bt-pay-row"><span>به نام</span><b>' + esc(c.owner || '') + '</b></div>' +
              '<div class="bt-pay-row amount"><span>مبلغ قابل پرداخت</span><b>' + fa(t.total) + ' ' + esc(CUR) + '</b><button type="button" class="bt-copy" data-copy="' + t.total + '">کپی</button></div>' +
            '</div>' +
            (c.note ? '<p class="bt-pay-note">' + esc(c.note) + '</p>' : '') +
          '</div></section>' +
        '<section class="bt-ca-card"><h3><i>۳</i> ثبت اطلاعات پرداخت</h3>' +
          '<label>شماره پیگیری یا ۴ رقم آخر کارت پرداخت‌کننده<input name="ref" type="text" inputmode="numeric" dir="ltr" required></label>' +
          '<label>عکس رسید (اختیاری)<input name="receipt" type="file" accept="image/jpeg,image/png,image/webp"></label>' +
          '<input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:0;top:0;opacity:0;width:1px;height:1px;pointer-events:none">' +
          '<div class="bt-co-msg" role="status" hidden></div>' +
          '<button type="submit" class="bt-ca-btn full">ثبت سفارش و تأیید پرداخت</button></section>' +
      '</div>' +
      '<aside class="bt-ca-sum"><h3>سفارش شما</h3>' + sum +
        (t.saved ? '<div class="bt-ca-srow save"><span>سود شما</span><span>' + fa(t.saved) + '</span></div>' : '') +
        '<div class="bt-ca-srow total"><span>مبلغ قابل پرداخت</span><span>' + money(t.total) + '</span></div>' +
        '<a class="bt-ca-link" href="' + esc(CFG.cartUrl || '#') + '">ویرایش سبد خرید</a></aside></form>';
    bindCheckout(root);
    initCard(root);
  }

  function bindCheckout(root) {
    var form = root.querySelector('form');
    root.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.bt-copy') : null;
      if (b) copyText(b.getAttribute('data-copy'), b);
    });
    var msg = form.querySelector('.bt-co-msg');
    function show(ok, t) { msg.hidden = false; msg.className = 'bt-co-msg ' + (ok ? 'ok' : 'err'); msg.textContent = t; }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.name.value.trim(), phone = latin(form.phone.value).replace(/\D/g, ''), addr = form.address.value.trim(), ref = form.ref.value.trim();
      if (name.length < 3) return show(false, 'نام و نام خانوادگی را وارد کنید.');
      if (!/^09\d{9}$/.test(phone)) return show(false, 'شماره موبایل باید مثل ۰۹۱۲۳۴۵۶۷۸۹ باشد.');
      if (addr.length < 8) return show(false, 'آدرس را کامل‌تر وارد کنید.');
      if (ref.length < 3) return show(false, 'شماره پیگیری یا ۴ رقم آخر کارت را وارد کنید.');
      var f = form.receipt.files && form.receipt.files[0];
      if (f && f.size > 4 * 1024 * 1024) return show(false, 'حجم عکس رسید باید کمتر از ۴ مگابایت باشد.');
      var fd = new FormData(form);
      fd.set('phone', phone);
      fd.append('items', JSON.stringify(known(load())));
      var btn = form.querySelector('button[type=submit]'), old = btn.textContent;
      btn.disabled = true; btn.textContent = 'در حال ثبت سفارش...';
      fetch(CFG.rest, { method: 'POST', body: fd })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (x) {
          if (x.ok && x.j && x.j.ok) { save([]); success(root, x.j.order, phone); }
          else { show(false, (x.j && x.j.message) || 'ثبت سفارش انجام نشد. دوباره تلاش کنید.'); btn.disabled = false; btn.textContent = old; }
        })
        .catch(function () { show(false, 'اتصال برقرار نشد. دوباره تلاش کنید.'); btn.disabled = false; btn.textContent = old; });
    });
  }

  function success(root, order, phone) {
    try { localStorage.setItem('bt_last_order', JSON.stringify({ code: order, phone: phone || '' })); } catch (e) {}
    root.innerHTML = '<div class="bt-ca-done"><div class="bt-ca-done-ic">✓</div><h2>سفارش شما ثبت شد</h2>' +
      '<p>کد سفارش: <b dir="ltr">' + esc(toFa(order || '')) + '</b></p>' +
      '<p>پس از بررسی پرداخت، سفارش شما تأیید و آماده‌ی ارسال می‌شود. وضعیتش را همیشه می‌توانید پیگیری کنید.</p>' +
      '<a class="bt-ca-btn" href="' + esc(CFG.trackUrl || '#') + '">پیگیری سفارش</a> ' +
      '<a class="bt-ca-link" href="' + esc(CFG.shopUrl || '/') + '">بازگشت به فروشگاه</a></div>';
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
  }

  /* ---------- order tracking ---------- */
  var STEPS = ['ثبت سفارش', 'تأیید پرداخت', 'آماده‌سازی', 'ارسال', 'تحویل'];
  var NOTES = {
    pending: 'سفارش شما ثبت شد و رسید پرداخت در حال بررسی است.',
    confirmed: 'پرداخت شما تأیید شد. سفارش به‌زودی آماده‌سازی می‌شود.',
    preparing: 'سفارش شما در حال آماده‌سازی و بسته‌بندی است.',
    shipped: 'سفارش شما ارسال شد و در راه است.',
    delivered: 'سفارش شما تحویل داده شد. از خرید شما سپاسگزاریم.',
    canceled: 'این سفارش لغو شده است. برای اطلاعات بیشتر با ما تماس بگیرید.'
  };

  function renderTrack(root) {
    var last = {};
    try { last = JSON.parse(localStorage.getItem('bt_last_order') || '{}') || {}; } catch (e) {}
    var m = /[?&]code=([^&]+)/.exec(location.search);
    var code = m ? decodeURIComponent(m[1]) : (last.code || '');
    root.innerHTML = '<h1 class="bt-ca-h">پیگیری سفارش</h1><p class="bt-ca-sub">کد سفارش و شماره موبایلی که هنگام خرید وارد کرده‌اید را بنویسید.</p>' +
      '<form class="bt-tr-form" novalidate>' +
      '<label>کد سفارش<input name="code" type="text" dir="ltr" placeholder="BT-12" value="' + esc(code) + '" required></label>' +
      '<label>شماره موبایل<input name="phone" type="tel" inputmode="numeric" dir="ltr" placeholder="09123456789" value="' + esc(last.phone || '') + '" required></label>' +
      '<button type="submit" class="bt-ca-btn">پیگیری</button></form>' +
      '<div class="bt-tr-msg" role="status" hidden></div><div class="bt-tr-out"></div>';
    var form = root.querySelector('form'), msg = root.querySelector('.bt-tr-msg'), out = root.querySelector('.bt-tr-out');
    function err(t) { msg.hidden = false; msg.textContent = t; out.innerHTML = ''; }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var c = form.code.value.trim(), ph = latin(form.phone.value).replace(/\D/g, '');
      if (!c) return err('کد سفارش را وارد کنید.');
      if (!/^09\d{9}$/.test(ph)) return err('شماره موبایل باید مثل ۰۹۱۲۳۴۵۶۷۸۹ باشد.');
      msg.hidden = true;
      var btn = form.querySelector('button'), old = btn.textContent;
      btn.disabled = true; btn.textContent = 'در حال بررسی...';
      var fd = new FormData(); fd.append('code', c); fd.append('phone', ph);
      fetch(CFG.trackRest, { method: 'POST', body: fd })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (x) {
          btn.disabled = false; btn.textContent = old;
          if (x.ok && x.j && x.j.ok) { msg.hidden = true; out.innerHTML = trackHtml(x.j); }
          else err((x.j && x.j.message) || 'سفارش پیدا نشد.');
        })
        .catch(function () { btn.disabled = false; btn.textContent = old; err('اتصال برقرار نشد. دوباره تلاش کنید.'); });
    });
  }

  function trackHtml(o) {
    var date = '';
    try { date = new Date(o.date * 1000).toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) {}
    var body = '';
    if (o.canceled) {
      body = '<div class="bt-tr-cancel">' + esc(NOTES.canceled) + '</div>';
    } else {
      var tl = '';
      STEPS.forEach(function (name, i) {
        var done = i <= o.index, cur = !done && i === o.index + 1;
        tl += '<li class="' + (done ? 'done' : '') + (cur ? ' cur' : '') + (i < o.index ? ' on' : '') + '" data-n="' + (done ? '✓' : fa(i + 1)) + '"><span>' + esc(name) + '</span></li>';
      });
      body = '<ol class="bt-tl">' + tl + '</ol><p class="bt-tr-note">' + esc(NOTES[o.status] || '') + '</p>' +
        (o.ship && (o.status === 'shipped' || o.status === 'delivered') ? '<div class="bt-tr-ship"><span>کد رهگیری مرسوله</span><b dir="ltr">' + esc(toFa(o.ship)) + '</b></div>' : '');
    }
    var rows = '';
    (o.items || []).forEach(function (l) { rows += '<div class="bt-ca-mini"><span>' + esc(l.title) + ' <em>× ' + fa(l.qty) + '</em></span><span>' + fa(l.price * l.qty) + '</span></div>'; });
    return '<div class="bt-ca-card bt-tr-card"><div class="bt-tr-head"><div><small>کد سفارش</small><strong dir="ltr">' + esc(toFa(o.order)) + '</strong></div>' +
      '<div><small>تاریخ ثبت</small><strong>' + esc(date) + '</strong></div><span class="bt-tr-chip st-' + esc(o.status) + '">' + esc(o.label) + '</span></div>' +
      body + '<div class="bt-tr-items">' + rows + '<div class="bt-ca-srow total"><span>مبلغ سفارش</span><span>' + money(o.total) + '</span></div></div></div>';
  }

  /* ---------- init ---------- */
  function init() {
    ensureHeaderBtn();
    var cart = document.getElementById('bt-cart-app');
    var co = document.getElementById('bt-checkout-app');
    if (cart) { consumeAddParam(); renderCart(cart); bindCart(cart); }
    if (co) renderCheckout(co);
    var tr = document.getElementById('bt-track-app');
    if (tr) renderTrack(tr);
    refreshBadge();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.addEventListener('storage', function (e) { if (e.key === KEY) refreshBadge(); });
})();
