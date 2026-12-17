/* ════════════════════════════════════════════════
   UI — navbar, theme, language, mobile menu,
         scroll progress, reveal, card tilt
════════════════════════════════════════════════ */

/* ── Scroll progress bar ── */
const prog = document.getElementById('prog');
window.addEventListener('scroll', () => {
  const st = document.documentElement.scrollTop;
  const sh = document.documentElement.scrollHeight - window.innerHeight;
  prog.style.width = (sh > 0 ? st / sh * 100 : 0) + '%';
}, { passive: true });

/* ── Navbar hide/show on scroll ── */
const nav = document.getElementById('nav');
let lastY = 0;
window.addEventListener('scroll', () => {
  const y = window.scrollY;
  nav.classList.toggle('scrolled', y > 30);
  nav.classList.toggle('hide', y > lastY && y > 100);
  lastY = y;
}, { passive: true });

/* ── Theme toggle ──
   Keeps the color-scheme and theme-color metas in step with the class,
   so browser UI (scrollbars, form controls, mobile chrome) follows. */
const themeBtn = document.getElementById('themeBtn');

function syncThemeMeta(isLight) {
  const scheme = document.querySelector('meta[name="color-scheme"]');
  if (scheme) scheme.content = isLight ? 'light' : 'dark';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = isLight ? '#F8F8FB' : '#07070A';
  if (themeBtn) themeBtn.setAttribute('aria-pressed', String(isLight));
}

function syncThemeIcon(isLight) {
  if (!themeBtn) return;
  themeBtn.innerHTML = isLight
    ? '<i class="fa-solid fa-moon"></i>'
    : '<i class="fa-solid fa-sun"></i>';
}

const initialLight = document.documentElement.classList.contains('light-mode');
syncThemeMeta(initialLight);
syncThemeIcon(initialLight);

if (themeBtn) {
  themeBtn.addEventListener('click', () => {
    document.documentElement.classList.toggle('light-mode');
    const isLight = document.documentElement.classList.contains('light-mode');
    syncThemeIcon(isLight);
    syncThemeMeta(isLight);
    try {
      localStorage.setItem('mn:theme', isLight ? 'light' : 'dark');
    } catch (e) { /* storage unavailable: the choice applies to this visit only */ }
  });
}

/* ── Language toggle ── */
let currentLang = 'it';
document.getElementById('langBtn').addEventListener('click', () => {
  currentLang = currentLang === 'it' ? 'en' : 'it';
  document.getElementById('langBtn').textContent = currentLang.toUpperCase();
  
  // Cambia il testo normale
  document.querySelectorAll('[data-it]').forEach(el => {
    el.innerHTML = el.getAttribute('data-' + currentLang);
  });
  
  // Cambia i placeholder degli input nel form
  document.querySelectorAll('[data-ph-it]').forEach(el => {
    el.placeholder = el.getAttribute('data-ph-' + currentLang);
  });
});

/* ── Mobile menu ── */
document.getElementById('mbtn').addEventListener('click', () => {
  document.getElementById('mmenu').classList.toggle('hidden');
});
document.querySelectorAll('#mmenu .nav-a').forEach(a =>
  a.addEventListener('click', () => document.getElementById('mmenu').classList.add('hidden'))
);

/* ── Reveal on scroll ── */
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reducedMotion || !('IntersectionObserver' in window)) {
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('vis'));
} else {
  const revObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('vis'); revObs.unobserve(e.target); }
    });
  }, { threshold: 0.08 });
  document.querySelectorAll('.reveal').forEach(el => revObs.observe(el));
  document.querySelectorAll('#hero .reveal').forEach(el => el.classList.add('vis'));
}

/* ── Copy Email to Clipboard ── */
const copyBtn = document.getElementById('copy-email-btn');
const copyToast = document.getElementById('copy-toast');

if (copyBtn) {
  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText('mirconegri06@gmail.com').then(() => {
      // Testo bilingue in base allo stato attuale
      copyToast.textContent = currentLang === 'it' ? 'Copiato!' : 'Copied!';
      copyToast.classList.add('success');
      
      // Dopo 2 secondi, resetta tutto
      setTimeout(() => {
        copyToast.classList.remove('success');
        copyToast.textContent = currentLang === 'it' ? 'Copia' : 'Copy';
      }, 2000);
    }).catch(() => {
      // Clipboard unavailable: show the address so it can be copied by hand.
      copyToast.textContent = 'mirconegri06@gmail.com';
    });
  });
}

/* ── Card 3D tilt ── */
if (window.matchMedia('(hover:hover)').matches && !reducedMotion) {
  document.querySelectorAll('.pcard:not(.pcard-ghost), .vcard, .cert-item').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width  - 0.5;
      const y = (e.clientY - r.top)  / r.height - 0.5;
      card.style.transform = `perspective(600px) rotateY(${x*4}deg) rotateX(${-y*4}deg) translateZ(2px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
      card.style.transition = 'transform .5s cubic-bezier(.16,1,.3,1), background .25s';
    });
    card.addEventListener('mouseenter', () => {
      card.style.transition = 'transform .1s, background .25s';
    });
  });
}
