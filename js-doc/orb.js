/* Mouse orb for the document pages: follows the cursor with lerp
   smoothing, runs only while it is still moving, and stays still
   for touch devices and reduced-motion visitors. */
(function () {
  'use strict';

  var orb = document.getElementById('mouse-orb');
  if (!orb) return;
  if (!window.matchMedia('(hover: hover)').matches) return;

  var x = window.innerWidth / 2;
  var y = window.innerHeight / 2;
  var targetX = x;
  var targetY = y;
  var raf = 0;

  function place() {
    orb.style.left = x + 'px';
    orb.style.top = y + 'px';
  }

  place();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function frame() {
    x += (targetX - x) * 0.15;
    y += (targetY - y) * 0.15;
    place();
    raf = Math.abs(targetX - x) > 0.1 || Math.abs(targetY - y) > 0.1
      ? requestAnimationFrame(frame)
      : 0;
  }

  document.addEventListener('mousemove', function (e) {
    targetX = e.clientX;
    targetY = e.clientY;
    if (!raf) raf = requestAnimationFrame(frame);
  }, { passive: true });
})();
