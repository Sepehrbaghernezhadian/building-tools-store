(function () {
  document.querySelectorAll('.bt-auth').forEach(function (box) {
    var tabs = box.querySelectorAll('[data-tab]');
    var panels = box.querySelectorAll('[data-panel]');
    function show(name) {
      tabs.forEach(function (t) { t.classList.toggle('on', t.getAttribute('data-tab') === name); });
      panels.forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-panel') === name); });
    }
    tabs.forEach(function (t) { t.addEventListener('click', function () { show(t.getAttribute('data-tab')); }); });
    show(box.getAttribute('data-active') || 'login');
  });

  var inp = document.getElementById('bt_profile_photo');
  var prev = document.getElementById('bt-photo-preview');
  if (inp && prev) {
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0];
      if (f && f.type.indexOf('image/') === 0) { prev.src = URL.createObjectURL(f); }
    });
  }

  var a = document.getElementById('bt-hdr-avatar');
  if (a) {
    var host = document.querySelector('.main-header-bar') || document.querySelector('#masthead') || document.querySelector('header');
    if (host) {
      if (getComputedStyle(host).position === 'static') { host.style.position = 'relative'; }
      host.appendChild(a);
    } else {
      a.style.position = 'fixed'; a.style.top = '50px'; a.style.transform = 'none';
    }
    a.classList.add('is-ready');
  }
})();

/* product cards on the shop page: find them automatically and make them lift on hover */
(function () {
  var timer = null;
  function findCard(link) {
    var el = link;
    for (var i = 0; i < 8 && el.parentElement; i++) {
      var p = el.parentElement;
      if (p === document.body) { return null; }
      var cs = getComputedStyle(p);
      var same = Array.prototype.filter.call(p.children, function (c) {
        return c.tagName === el.tagName && c.className === el.className;
      });
      if (el !== link && (same.length >= 2 || cs.display === 'grid')) { return el; }
      el = p;
    }
    return null;
  }
  function run() {
    document.querySelectorAll('a').forEach(function (a) {
      if (a.closest('.bt-hc') || a.closest('.bt-lift')) { return; }
      if ((a.textContent || '').trim().indexOf('مشاهده محصول') === -1) { return; }
      var card = findCard(a);
      if (card) { card.classList.add('bt-lift'); }
    });
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(run, 120); }
  document.addEventListener('DOMContentLoaded', schedule);
  window.addEventListener('load', schedule);
  if (window.MutationObserver) {
    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  }
})();

/* links named like a page (placeholder / home / empty href) -> go to that page */
(function () {
  function norm(t) { return (t || '').replace(/[\u200c\s]+/g, ' ').trim(); }
  function placeholder(h) {
    if (!h) { return true; }
    h = h.trim();
    if (h === '' || h === '/' || h.charAt(0) === '#' || h.indexOf('javascript') === 0) { return true; }
    return h === location.origin || h === location.origin + '/';
  }
  function run() {
    var map = window.BT_PAGES;
    if (!map) { return; }
    var lookup = {};
    Object.keys(map).forEach(function (k) { lookup[norm(k)] = map[k]; });
    document.querySelectorAll('a').forEach(function (a) {
      if (a.closest('.site-header') || a.closest('#wpadminbar')) { return; }
      var url = lookup[norm(a.textContent)];
      if (!url) { return; }
      var h = a.getAttribute('href');
      // placeholder links, or links whose text is exactly a page title but point somewhere else
      if (placeholder(h) || h.replace(/\/+$/, '') !== url.replace(/\/+$/, '')) {
        a.setAttribute('href', url); a.removeAttribute('target');
      }
    });
    // footer items that are not real links (plain list items / spans)
    document.querySelectorAll('footer li, footer span, footer p, footer div, [class*="footer"] li, [class*="footer"] span').forEach(function (el) {
      if (el.children.length || el.closest('a') || el.closest('.bt-linked')) { return; }
      var url = lookup[norm(el.textContent)];
      if (!url) { return; }
      el.classList.add('bt-linked');
      el.style.cursor = 'pointer';
      el.addEventListener('click', function () { window.location.href = url; });
    });
  }
  document.addEventListener('DOMContentLoaded', run);
  window.addEventListener('load', run);
})();


/* Persian WooCommerce password strength labels - account registration only */
(function () {
  function localizeStrength() {
    var meter = document.querySelector('.bt-auth .woocommerce-password-strength');
    if (!meter) return;
    var cls = meter.classList;
    var label = 'خیلی ضعیف';
    if (cls.contains('short') || cls.contains('weak')) label = 'خیلی ضعیف';
    else if (cls.contains('bad')) label = 'معمولی';
    else if (cls.contains('good')) label = 'خوب';
    else if (cls.contains('strong')) label = 'عالی';
    var nextText = 'قدرت رمز عبور: ' + label;
    // Avoid rewriting identical text: the strength meter observer watches DOM changes.
    if (meter.textContent !== nextText) meter.textContent = nextText;
    if (meter.getAttribute('dir') !== 'rtl') meter.setAttribute('dir', 'rtl');
  }
  function start() {
    var root = document.querySelector('.bt-auth');
    if (!root) return;
    var observer = new MutationObserver(localizeStrength);
    // Watch for WooCommerce creating the meter or changing its strength class.
    // Do not observe characterData: changing the Persian label must not retrigger forever.
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    root.addEventListener('input', function (e) {
      if (e.target && (e.target.id === 'reg_password' || e.target.name === 'password')) setTimeout(localizeStrength, 80);
    });
    localizeStrength();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
