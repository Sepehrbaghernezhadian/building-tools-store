(function () {
  'use strict';
  var D = window.BT_LATEST;
  function fa(n) { return String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function refresh() { try { document.dispatchEvent(new CustomEvent('bt:refresh')); } catch (e) {} }

  /* ۱) آخرین مطلب را بالای دکمه‌ی «مشاهده وبلاگ» نشان بده */
  function inject() {
    if (!D || document.querySelector('.bt-latest')) return;
    if (document.body.classList.contains('bt-blog-list')) return;
    var cands = document.querySelectorAll('a,button'), btn = null;
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      if (c.textContent.replace(/\s+/g, ' ').trim() !== 'مشاهده وبلاگ') continue;
      if (c.closest('footer,.bt-custom-footer,#wpadminbar,nav')) continue;
      btn = c; break;
    }
    if (!btn) return;
    var host = btn.closest('.elementor-widget') || btn;
    var wrap = el('div', 'bt-latest');
    var a = el('a', 'bt-latest-card'); a.href = D.url;
    var im = el('span', 'bt-latest-img');
    if (D.img) { var img = el('img'); img.src = D.img; img.alt = D.title; img.loading = 'lazy'; im.appendChild(img); }
    a.appendChild(im);
    var b = el('span', 'bt-latest-body');
    b.appendChild(el('span', 'bt-latest-kicker', 'آخرین مطلب وبلاگ'));
    b.appendChild(el('strong', 'bt-latest-title', D.title));
    if (D.excerpt) b.appendChild(el('span', 'bt-latest-exc', D.excerpt));
    var date = '';
    try { date = new Date(D.t * 1000).toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) {}
    b.appendChild(el('span', 'bt-latest-meta', (date ? date + ' · ' : '') + 'مطالعه ' + fa(D.read || 1) + ' دقیقه'));
    b.appendChild(el('span', 'bt-latest-more', 'مشاهده در وبلاگ ←'));
    a.appendChild(b); wrap.appendChild(a);
    host.parentNode.insertBefore(wrap, host);
    refresh();
  }

  /* ۲) در صفحه‌ی لیست وبلاگ، مطلبِ انتخاب‌شده را برجسته کن */
  function norm(u) { try { var x = new URL(u, location.href); return decodeURIComponent(x.pathname).replace(/\/+$/, ''); } catch (e) { return u; } }
  function highlight() {
    if (!document.body.classList.contains('bt-blog-list')) return;
    var m = /[?&]bt_hl=(\d+)/.exec(location.search); if (!m) return;
    var id = parseInt(m[1], 10), posts = (window.BT_BLOG && window.BT_BLOG.posts) || [], post = null;
    for (var i = 0; i < posts.length; i++) if (posts[i].id === id) { post = posts[i]; break; }
    if (!post) return;
    var target = norm(post.url), done = false, tries = 0;
    function cardOf(n) { return n.closest('article,li,[class*="card"],[class*="post"]') || n; }
    function find() {
      var links = document.querySelectorAll('a[href]');
      for (var k = 0; k < links.length; k++) {
        if (links[k].closest('header,footer,nav,#wpadminbar')) continue;
        if (norm(links[k].getAttribute('href')) === target) return cardOf(links[k]);
      }
      var hs = document.querySelectorAll('h1,h2,h3,h4,h5,strong');
      for (var j = 0; j < hs.length; j++) {
        if (hs[j].textContent.replace(/\s+/g, ' ').trim() === post.title) return cardOf(hs[j]);
      }
      return null;
    }
    function apply() {
      if (done) return true;
      var c = find(); if (!c) return false;
      done = true;
      c.classList.add('bt-hl');
      var bd = el('span', 'bt-hl-badge', 'جدیدترین مطلب'); c.appendChild(bd);
      setTimeout(function () { try { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { c.scrollIntoView(); } }, 250);
      refresh();
      return true;
    }
    if (apply()) return;
    var iv = setInterval(function () { tries++; if (apply() || tries > 40) clearInterval(iv); }, 250);
  }

  /* ۳) بنر «وبلاگ و مطالب آموزشی»: بالاترین والدی که فقط همین بنر است (کارت مطالب داخلش نیست) پیدا و علامت‌گذاری می‌شود */
  function heroPattern() {
    if (document.querySelector('.bt-hero-pat')) return;
    var cands = document.querySelectorAll('h1,h2,h3,div,p,span'), title = null;
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      if (c.children.length > 1 && c.tagName === 'DIV') continue;
      if (c.textContent.replace(/\s+/g, ' ').trim() === 'وبلاگ و مطالب آموزشی' && !c.closest('#masthead,.site-header,.bt-custom-footer,#wpadminbar,nav,.bt-bs-wrap')) { title = c; break; }
    }
    if (!title) return;
    var hero = null, p = title.parentElement;
    for (var d = 0; d < 8 && p && p !== document.body; d++, p = p.parentElement) {
      if (p.offsetWidth < 400) continue;
      if (p.querySelector('a[href*="/article/"], .bt-latest') || p.querySelector('input[type=search],input[type=text]')) break;   // از بنر بیرون زده
      var cs = window.getComputedStyle(p);
      var rad = parseFloat(cs.borderTopLeftRadius) || 0;
      if (rad >= 10 || (cs.backgroundColor && !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor)) || (cs.backgroundImage && cs.backgroundImage !== 'none')) hero = p;
    }
    if (!hero) hero = title.parentElement;
    hero.classList.add('bt-hero-pat', 'bt-dk');
    refresh();
  }

  function run() { inject(); highlight(); heroPattern(); }
  // محتوای صفحه‌ی وبلاگ ممکن است با تأخیر ساخته شود؛ تا ۱۵ ثانیه دوباره تلاش می‌کنیم
  (function () { var n = 0, iv = setInterval(function () { n++; heroPattern(); if (document.querySelector('.bt-hero-pat') || n > 37) clearInterval(iv); }, 400); })();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  window.addEventListener('load', function () { setTimeout(run, 300); });
})();
