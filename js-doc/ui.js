/* Document pages (privacy): navbar, theme, language, mobile menu,
   scroll progress and reveal. Mirrors the main site's theme and
   language storage keys so choices carry across pages. */
(function () {
  'use strict';

  var root = document.documentElement;
  var THEME_KEY = 'mn:theme';
  var LANG_KEY = 'mn:lang';

  function stored(key) {
    try { return localStorage.getItem(key); } catch (error) { return null; }
  }
  function store(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch (error) { /* preferences are optional */ }
  }
  function systemTheme() {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  /* ── Theme ── */
  var themeBtn = document.getElementById('themeBtn');

  function applyTheme(theme) {
    root.dataset.theme = theme;
    root.classList.toggle('light-mode', theme === 'light');
    var scheme = document.querySelector('meta[name="color-scheme"]');
    if (scheme) scheme.content = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#08090b' : '#f3f1ec';
    if (themeBtn) {
      themeBtn.innerHTML = theme === 'light'
        ? '<i class="fa-solid fa-moon"></i>'
        : '<i class="fa-solid fa-sun"></i>';
      themeBtn.setAttribute('aria-label', theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    }
  }

  applyTheme(root.dataset.theme === 'light' || root.dataset.theme === 'dark'
    ? root.dataset.theme
    : (stored(THEME_KEY) === 'light' || stored(THEME_KEY) === 'dark' ? stored(THEME_KEY) : systemTheme()));

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.dataset.theme === 'light' ? 'dark' : 'light';
      // Store the override only while it differs from the system scheme.
      store(THEME_KEY, next === systemTheme() ? null : next);
      applyTheme(next);
    });
  }

  window.addEventListener('storage', function (event) {
    if (event.key === THEME_KEY) {
      applyTheme(event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : systemTheme());
    }
    if (event.key === LANG_KEY && (event.newValue === 'it' || event.newValue === 'en')) {
      applyLang(event.newValue);
    }
  });

  /* ── Language ── */
  var langBtn = document.getElementById('langBtn');
  var currentLang = root.lang === 'it' ? 'it' : 'en';

  function applyLang(lang) {
    currentLang = lang;
    root.lang = lang;
    if (langBtn) langBtn.textContent = lang.toUpperCase();
    document.querySelectorAll('[data-it]').forEach(function (el) {
      var markup = el.getAttribute('data-' + lang);
      if (markup !== null) el.innerHTML = markup;
    });
    document.querySelectorAll('[data-ph-it]').forEach(function (el) {
      var placeholder = el.getAttribute('data-ph-' + lang);
      if (placeholder !== null) el.placeholder = placeholder;
    });
  }

  applyLang(stored(LANG_KEY) === 'it' || stored(LANG_KEY) === 'en'
    ? stored(LANG_KEY)
    : ((navigator.language || 'en').toLowerCase().indexOf('it') === 0 ? 'it' : 'en'));

  if (langBtn) {
    langBtn.addEventListener('click', function () {
      var next = currentLang === 'it' ? 'en' : 'it';
      store(LANG_KEY, next);
      applyLang(next);
    });
  }

  /* ── Scroll progress and navbar ── */
  var prog = document.getElementById('prog');
  var nav = document.getElementById('nav');
  var lastY = 0;
  var ticking = false;

  function onScroll() {
    var y = window.scrollY;
    if (prog) {
      var sh = document.documentElement.scrollHeight - window.innerHeight;
      prog.style.width = (sh > 0 ? y / sh * 100 : 0) + '%';
    }
    if (nav) {
      nav.classList.toggle('scrolled', y > 30);
      nav.classList.toggle('hide', y > lastY && y > 100);
    }
    lastY = y;
    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });

  /* ── Mobile menu ── */
  var mbtn = document.getElementById('mbtn');
  var mmenu = document.getElementById('mmenu');
  if (mbtn && mmenu) {
    mbtn.addEventListener('click', function () {
      mmenu.classList.toggle('hidden');
    });
    mmenu.querySelectorAll('.nav-a').forEach(function (a) {
      a.addEventListener('click', function () { mmenu.classList.add('hidden'); });
    });
  }

  /* ── Reveal on scroll ── */
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var revealEls = document.querySelectorAll('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('vis'); });
  } else {
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('vis'); revObs.unobserve(e.target); }
      });
    }, { threshold: 0.08 });
    revealEls.forEach(function (el) { revObs.observe(el); });
  }
})();
