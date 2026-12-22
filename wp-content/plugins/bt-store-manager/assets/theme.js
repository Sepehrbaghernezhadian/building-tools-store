(function () {
  'use strict';
  var KEY = 'bt_theme';
  var root = document.documentElement;
  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6"/></svg>';

  try { if (localStorage.getItem(KEY) === 'dark') root.setAttribute('data-bt-theme', 'dark'); } catch (e) {}

  function isDark() { return root.getAttribute('data-bt-theme') === 'dark'; }

  // روشنایی و پرجلوه بودنِ رنگ پس‌زمینه (برای رنگ‌های نیمه‌شفاف null برمی‌گردد)
  function bgInfo(c) {
    var m = /rgba?\(([^)]+)\)/.exec(c || '');
    if (!m) return null;
    var p = m[1].split(',').map(function (x) { return parseFloat(x); });
    var a = p.length > 3 ? p[3] : 1;
    if (!(a > 0.6)) return null;
    return { l: (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]) / 255, vivid: (Math.max(p[0], p[1], p[2]) - Math.min(p[0], p[1], p[2])) > 110 };
  }

  // آیا رنگ متن پرجلوه است (نارنجی، قرمز، آبی، ...)؟ چون hue-rotate حذف شده، این متن‌ها باید به رنگ اصلی برگردند
  function inkVivid(c) {
    var m = /rgba?\(([^)]+)\)/.exec(c || '');
    if (!m) return false;
    var p = m[1].split(',').map(function (x) { return parseFloat(x); });
    var a = p.length > 3 ? p[3] : 1;
    return a > 0.6 && (Math.max(p[0], p[1], p[2]) - Math.min(p[0], p[1], p[2])) > 90;
  }
  function hasOwnText(el) {
    for (var n = el.firstChild; n; n = n.nextSibling) { if (n.nodeType === 3 && /\S/.test(n.nodeValue)) return true; }
    return false;
  }

  // ۱) عکس‌هایی که با CSS (background-image) گذاشته شده‌اند وارونه نشوند
  // ۲) بخش‌هایی که در حالت روز تیره‌اند (فوتر، دکمه‌های سرمه‌ای، ...) در حالت شب هم تیره بمانند و متنشان روشن باشد
  function keepBackgrounds() {
    if (!isDark() || !document.body) return;
    var vh = window.innerHeight || 800, vw = window.innerWidth || 1200;
    var all = document.body.querySelectorAll('*');
    var root = null;
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (root && root.contains(el)) continue;
      root = null;
      var t = el.tagName;
      if (t === 'IMG' || t === 'SCRIPT' || t === 'STYLE' || t === 'SVG' || t === 'PATH') continue;
      if (el.classList.contains('bt-keep') || el.classList.contains('bt-dk')) { root = el; continue; }
      var cs = window.getComputedStyle(el);
      if (cs.backgroundImage && cs.backgroundImage.indexOf('url(') > -1 && el.offsetHeight < vh * 3) {
        el.classList.add('bt-keep'); root = el; continue;
      }
      // عکسِ پس‌زمینه‌ای که روی ::before / ::after گذاشته شده (مثل هیروی Elementor با overlay)
      if (el.offsetHeight < vh * 3 && el.offsetHeight > 0) {
        var pbg = false;
        try {
          var b1 = window.getComputedStyle(el, '::before').backgroundImage, b2 = window.getComputedStyle(el, '::after').backgroundImage;
          pbg = (b1 && b1.indexOf('url(') > -1) || (b2 && b2.indexOf('url(') > -1);
        } catch (e) {}
        if (pbg) { el.classList.add('bt-keep'); root = el; continue; }
      }
      // گرادیانت‌های رنگی (مثلاً نارنجی) هم رنگ اصلی‌شان را نگه دارند
      if (cs.backgroundImage && cs.backgroundImage.indexOf('gradient(') > -1 && el.offsetHeight < vh * 1.5) {
        var gm = cs.backgroundImage.match(/rgba?\([^)]+\)/g) || [];
        var gv = false;
        for (var g = 0; g < gm.length; g++) { if (inkVivid(gm[g])) { gv = true; break; } }
        if (gv) { el.classList.add('bt-keep'); root = el; continue; }
      }
      var info = bgInfo(cs.backgroundColor);
      if (!info && hasOwnText(el) && inkVivid(cs.color)) { el.classList.add('bt-ink'); root = el; continue; }
      if (info && !info.vivid && info.l >= 0.93 && el.offsetHeight > 0) { surface(el, cs, info, vw); }
      if (info && el.offsetHeight > 0 && el.id !== 'masthead') {
        if (info.l < 0.3) {
          el.classList.add('bt-dk');
          if (el.offsetWidth >= vw * 0.9 && el.offsetHeight > 40) el.classList.add('bt-dk-lg');
          root = el;
        } else if (info.vivid && el.offsetWidth < vw * 0.9) {
          // دکمه‌ها و نشان‌های رنگی (مثل نارنجی) در حالت شب هم رنگ اصلی‌شان را نگه دارند
          el.classList.add('bt-dk');
          root = el;
        }
      }
      if (root === el) continue;
      fixBorders(el, cs);
      fixPseudo(el);
    }
  }

  // لایه‌بندی حالت شب: صفحه (تیره‌ترین) ← بخش‌ها ← کارت‌ها ← عناصر داخل کارت. هرچه بالاتر، روشن‌تر.
  function borderLight(cs) {
    for (var i = 0; i < 4; i++) {
      var S = SIDES[i];
      if (parseFloat(cs['border' + S + 'Width']) > 0 && cs['border' + S + 'Style'] !== 'none') {
        var bi = bgInfo(cs['border' + S + 'Color']);
        if (bi && !bi.vivid && bi.l > 0.8) return true;
      }
    }
    return false;
  }
  function surface(el, cs, info, vw) {
    var t = el.tagName, big = el.offsetWidth >= vw * 0.9;
    if (el.classList.contains('bt-s0') || el.classList.contains('bt-s1') || el.classList.contains('bt-s2') || el.classList.contains('bt-s3') || el.classList.contains('bt-si')) return;
    if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') { el.classList.add('bt-si'); return; }
    if (big) { el.classList.add(info.l >= 0.985 ? 'bt-s0' : 'bt-s1'); return; }
    var radius = parseFloat(cs.borderTopLeftRadius) || 0;
    var cardish = el.offsetHeight > 44 && (radius >= 6 || borderLight(cs));
    if (info.l >= 0.985) { if (cardish) el.classList.add('bt-s2'); else if (el.offsetHeight > 120 && el.offsetWidth > 200) el.classList.add('bt-s2'); }
    else { el.classList.add(cardish ? 'bt-s2' : 'bt-s3'); }
    if (borderLight(cs)) el.classList.add('bt-bd');
  }

  function invRgb(c) {
    var m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return c;
    var p = m[1].split(',').map(function (x) { return parseFloat(x); });
    return 'rgba(' + (255 - p[0]) + ',' + (255 - p[1]) + ',' + (255 - p[2]) + ',' + (p.length > 3 ? p[3] : 1) + ')';
  }
  var SIDES = ['Top', 'Right', 'Bottom', 'Left'];
  // رنگ‌پریده نشدنِ حاشیه‌های رنگی (مثل خط نارنجی کنار عنوان): رنگ از قبل معکوس می‌شود تا بعد از فیلتر، اصلی دیده شود
  function fixBorders(el, cs) {
    if (el.hasAttribute('data-bt-b')) return;
    var saved = [];
    for (var i = 0; i < 4; i++) {
      var s = SIDES[i];
      if (parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none' && inkVivid(cs['border' + s + 'Color'])) {
        el.style.setProperty('border-' + s.toLowerCase() + '-color', invRgb(cs['border' + s + 'Color']), 'important');
        saved.push(s.toLowerCase());
      }
    }
    if (saved.length) el.setAttribute('data-bt-b', saved.join(','));
  }
  function restoreBorders() {
    var list = document.querySelectorAll('[data-bt-b]');
    for (var i = 0; i < list.length; i++) {
      list[i].getAttribute('data-bt-b').split(',').forEach(function (s) { list[i].style.removeProperty('border-' + s + '-color'); });
      list[i].removeAttribute('data-bt-b');
    }
  }
  // ::before / ::after رنگی (مثل خط آبی/نارنجی زیر تیتر)
  function fixPseudo(el) {
    var ps = ['::before', '::after'], cls = ['bt-pb', 'bt-pa'];
    for (var i = 0; i < 2; i++) {
      if (el.classList.contains(cls[i])) continue;
      var pc = window.getComputedStyle(el, ps[i]);
      if (!pc || pc.content === 'none' || pc.content === 'normal') continue;
      if (inkVivid(pc.backgroundColor) || (inkVivid(pc.color) && pc.content !== '""' && pc.content !== "''")) el.classList.add(cls[i]);
    }
  }

  function paint(btn) {
    var d = isDark();
    btn.innerHTML = d ? SUN : MOON;
    btn.setAttribute('aria-label', d ? 'حالت روز' : 'حالت شب');
    btn.setAttribute('title', d ? 'حالت روز' : 'حالت شب');
    btn.setAttribute('aria-pressed', d ? 'true' : 'false');
  }

  function init() {
    if (document.getElementById('bt-theme-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'bt-theme-btn';
    btn.className = 'bt-theme-btn';
    paint(btn);
    var host = document.querySelector('#masthead, .site-header, .elementor-location-header, header[role="banner"], header');
    if (host) {
      if (window.getComputedStyle(host).position === 'static') host.style.position = 'relative';
      host.appendChild(btn);
    } else {
      btn.className += ' bt-theme-btn--fixed';
      document.body.appendChild(btn);
    }
    btn.addEventListener('click', function () {
      root.classList.add('bt-theme-anim');
      if (isDark()) { root.removeAttribute('data-bt-theme'); restoreBorders(); try { localStorage.setItem(KEY, 'light'); } catch (e) {} }
      else { root.setAttribute('data-bt-theme', 'dark'); try { localStorage.setItem(KEY, 'dark'); } catch (e) {} keepBackgrounds(); }
      paint(btn);
      setTimeout(function () { root.classList.remove('bt-theme-anim'); }, 450);
    });
    keepBackgrounds();
    window.addEventListener('load', function () { setTimeout(keepBackgrounds, 400); setTimeout(keepBackgrounds, 1600); });
    document.addEventListener('bt:refresh', function () { setTimeout(keepBackgrounds, 60); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.addEventListener('storage', function (e) {
    if (e.key !== KEY) return;
    if (e.newValue === 'dark') root.setAttribute('data-bt-theme', 'dark'); else { root.removeAttribute('data-bt-theme'); restoreBorders(); }
    var b = document.getElementById('bt-theme-btn'); if (b) paint(b);
    keepBackgrounds();
  });
})();
