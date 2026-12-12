/* ════════════════════════════════════════════════
   MOUSE ORB — follows cursor with lerp smoothing
════════════════════════════════════════════════ */
(function initOrb() {
  const orb = document.getElementById('mouse-orb');
  let orbX = window.innerWidth / 2, orbY = window.innerHeight / 2;
  let orbTargetX = orbX, orbTargetY = orbY;

  if (!window.matchMedia('(hover:hover)').matches) return;

  function place() {
    orb.style.left = orbX + 'px';
    orb.style.top  = orbY + 'px';
  }

  place();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let raf = 0;
  function animOrb() {
    orbX += (orbTargetX - orbX) * 0.15;
    orbY += (orbTargetY - orbY) * 0.15;
    place();
    // Keep animating only while the orb is still catching up.
    raf = Math.abs(orbTargetX - orbX) > 0.1 || Math.abs(orbTargetY - orbY) > 0.1
      ? requestAnimationFrame(animOrb)
      : 0;
  }

  document.addEventListener('mousemove', e => {
    orbTargetX = e.clientX;
    orbTargetY = e.clientY;
    if (!raf) raf = requestAnimationFrame(animOrb);
  }, { passive: true });
})();
