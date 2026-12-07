/* ==========================================================================
   DHH // ARCHIVE OF SYSTEMS BUILT  -  logic.js
   Progressive enhancement: the site is fully readable without this file.
   GSAP (CDN) is optional; every feature below degrades to a static state.
   ========================================================================== */
(function () {
  'use strict';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* 1. Mobile navigation ---------------------------------------------------- */
  var toggle = $('.nav-toggle'), nav = $('.nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.textContent = open ? 'Close' : 'Menu';
    });
  }

  /* 2. Smooth in-page anchors (kept from the original script) --------------- */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var t = id.length > 1 ? $(id) : null;
      if (!t) return;
      e.preventDefault();
      t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* 3. Scroll reveal (IntersectionObserver, no GSAP needed) ------------------ */
  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* 4. Reading progress bar -------------------------------------------------- */
  var bar = $('.progress');
  /* 5. Stamp rotation tied to scroll ----------------------------------------- */
  var stamps = $$('[data-stamp]');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY || window.pageYOffset;
      if (bar) {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
      }
      if (!reduce) stamps.forEach(function (s) { s.style.transform = 'rotate(' + (-12 + y * 0.04) + 'deg)'; });
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* 6. Staggered text reveal (split into masked words) ------------------------ */
  function splitWords(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var nodes = [], n;
    while ((n = walker.nextNode())) { if (n.nodeValue.trim()) nodes.push(n); }
    nodes.forEach(function (node) {
      var frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        var w = document.createElement('span'); w.className = 'w';
        var i = document.createElement('span'); i.className = 'wi'; i.textContent = part;
        w.appendChild(i); frag.appendChild(w);
      });
      node.parentNode.replaceChild(frag, node);
    });
    return $$('.wi', el);
  }

  /* 7. Floating hover preview with clip-path reveal -------------------------- */
  var rows = $$('[data-preview]');
  var preview = null, pvMedia, pvNo, finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (rows.length && finePointer) {
    preview = document.createElement('div');
    preview.className = 'preview';
    preview.setAttribute('aria-hidden', 'true');
    preview.innerHTML = '<div class="preview__frame"><div class="preview__media"></div>' +
      '<div class="preview__label"><b></b><span>Inspect artifact &rarr;</span></div></div>';
    document.body.appendChild(preview);
    pvMedia = $('.preview__media', preview);
    pvNo = $('b', preview);

    var mx = 0, my = 0, px = 0, py = 0, running = false;
    var W = 340;
    function place() {
      var h = preview.offsetHeight || 240;
      var tx = Math.min(window.innerWidth - W - 16, mx + 28);
      var ty = Math.max(16, Math.min(window.innerHeight - h - 16, my - h / 2));
      px += (tx - px) * 0.18; py += (ty - py) * 0.18;
      preview.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0)';
      if (running) requestAnimationFrame(place);
    }
    document.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; });

    rows.forEach(function (row) {
      row.addEventListener('mouseenter', function (e) {
        mx = e.clientX; my = e.clientY; px = Math.min(window.innerWidth - W - 16, mx + 28); py = Math.max(16, my - 120);
        var img = row.getAttribute('data-preview');
        if (img) {
          var alt = row.getAttribute('data-alt') || '';
          pvMedia.innerHTML = '';
          var im = new Image(); im.src = img; im.alt = alt; pvMedia.appendChild(im);
        } else {
          pvMedia.innerHTML = '<div class="schematic"><div><b>' + (row.getAttribute('data-no') || '') + '</b>' +
            (row.getAttribute('data-stack') || 'No specimen image') + '</div></div>';
        }
        pvNo.textContent = 'ARTIFACT // ' + (row.getAttribute('data-no') || '');
        preview.classList.add('is-on');
        running = true; requestAnimationFrame(place);
        if (hasGsap && !reduce) {
          gsap.killTweensOf(preview);
          gsap.fromTo(preview, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.55, ease: 'expo.out' });
        } else { preview.style.clipPath = 'inset(0 0 0 0)'; }
      });
      row.addEventListener('mouseleave', function () {
        running = false;
        if (hasGsap && !reduce) {
          gsap.killTweensOf(preview);
          gsap.to(preview, { clipPath: 'inset(0 0 100% 0)', duration: 0.35, ease: 'expo.in', onComplete: function () { preview.classList.remove('is-on'); } });
        } else { preview.style.clipPath = 'inset(0 0 100% 0)'; preview.classList.remove('is-on'); }
      });
    });
  }

  /* 8. Page transition curtain + intro choreography -------------------------- */
  var curtain = $('.curtain');
  if (!curtain) {
    curtain = document.createElement('div');
    curtain.className = 'curtain';
    curtain.innerHTML = '<span>Loading archive</span>';
    document.body.appendChild(curtain);
  }

  function internalLink(a) {
    if (!a || !a.href || a.target === '_blank' || a.hasAttribute('download')) return false;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.protocol === 'mailto:') return false;
    if (u.pathname === location.pathname && u.hash) return false;
    return /\.html?$/.test(u.pathname) || u.pathname.slice(-1) === '/';
  }
  if (hasGsap && !reduce) {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a');
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || !internalLink(a)) return;
      e.preventDefault();
      var href = a.href;
      sessionStorageSafe('dhh-nav', '1');
      var go = function () { location.href = href; };
      gsap.set(curtain, { yPercent: 0, y: '-100%' });
      gsap.timeline({ onComplete: go })
        .to(curtain, { y: '0%', duration: 0.5, ease: 'expo.inOut' })
        .to($('span', curtain), { opacity: 1, duration: 0.15 }, '-=0.15');
      setTimeout(go, 1400); /* safety net */
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) gsap.set(curtain, { y: '-100%' }); });
  }

  function intro() {
    if (!hasGsap || reduce) return;
    var tl = gsap.timeline();
    if (document.documentElement.classList.contains('cover')) {
      /* arrived through a page transition: curtain lifts */
      gsap.set(curtain, { y: '0%' });
      document.documentElement.classList.remove('cover');
      tl.to(curtain, { y: '100%', duration: 0.65, ease: 'expo.inOut' })
        .set(curtain, { y: '-100%' });
    }
    sessionStorageSafe('dhh-nav', '');
    $$('[data-split]').forEach(function (el) {
      var words = splitWords(el);
      el.style.visibility = 'visible';
      tl.from(words, { yPercent: 115, duration: 1, ease: 'expo.out', stagger: 0.045 }, '-=0.25');
    });
    var stagger = $$('[data-stagger] > *');
    if (stagger.length) tl.from(stagger, { opacity: 0, y: 18, duration: 0.7, ease: 'power3.out', stagger: 0.07 }, '-=0.6');
    var st = $$('.stamp');
    if (st.length) tl.from(st, { scale: 1.6, opacity: 0, rotation: -40, duration: 0.7, ease: 'back.out(1.6)' }, '-=0.5');
  }
  function sessionStorageSafe(k, v) {
    try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; }
  }

  /* 9. Counters (ledger numbers) --------------------------------------------- */
  $$('[data-count]').forEach(function (el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (!hasGsap || reduce || isNaN(target)) return;
    var o = { v: 0 };
    gsap.to(o, { v: target, duration: 1.4, delay: 0.8, ease: 'power2.out', onUpdate: function () {
      el.textContent = String(Math.round(o.v)).padStart(2, '0');
    } });
  });

  /* 10. Timeline: mark the entry nearest to viewport centre ------------------ */
  var tlItems = $$('.tl__item');
  if (tlItems.length && 'IntersectionObserver' in window) {
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('is-active', en.isIntersecting && en.target.hasAttribute('data-live')); });
    }, { rootMargin: '-40% 0px -40% 0px' });
    tlItems.forEach(function (i) { io2.observe(i); });
    tlItems.forEach(function (i) { if (i.hasAttribute('data-live')) i.classList.add('is-active'); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', intro); else intro();
})();
