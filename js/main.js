/* gordontan.io: home page behaviour.
   1. Section tracking: nav dot and the darker band on the left tick strip
   2. Off the clock: photos drift under the pointer
   3. BIB button: copy the BibTeX entry */

(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- 1. Section tracking ---------- */

  const navLinks = Array.from(document.querySelectorAll('.site-nav a[href^="#"]'));
  const sections = Array.from(document.querySelectorAll('section[id]'));
  const strip = document.querySelector('.edge');
  const band = strip ? strip.querySelector('.edge__now') : null;

  // A section counts as "being read" once its top has passed a line 40% down the window.
  const readingLine = () => Math.min(window.innerHeight, 900) * 0.4;

  function markNav(line) {
    let current = null;
    navLinks.forEach((link) => {
      const id = link.getAttribute('href').slice(1);
      const target = id ? document.getElementById(id) : null;
      if (target && target.getBoundingClientRect().top <= line) current = link;
    });
    navLinks.forEach((link) => {
      if (link === current) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  // Clip the darker copy of the tick strip to the vertical extent of the current section.
  function moveBand(line) {
    if (!band || !sections.length) return;
    let here = sections[0];
    sections.forEach((section) => {
      if (section.getBoundingClientRect().top <= line) here = section;
    });
    const stripBox = strip.getBoundingClientRect();
    const box = here.getBoundingClientRect();
    const top = Math.max(0, box.top - stripBox.top);
    const bottom = Math.max(0, stripBox.bottom - box.bottom);
    band.style.clipPath = 'inset(' + top.toFixed(0) + 'px 0 ' + bottom.toFixed(0) + 'px 0)';
  }

  function track() {
    const line = readingLine();
    markNav(line);
    moveBand(line);
  }

  window.addEventListener('scroll', track, { passive: true });
  window.addEventListener('resize', track, { passive: true });
  window.addEventListener('load', track);     // layout shifts once fonts and images arrive
  track();

  /* ---------- 2. Off the clock: photo drift ---------- */

  const ZOOM = 'scale(1.12)';   // matches .grid__image in the stylesheet
  const TRAVEL = 0.1;           // total drift, as a fraction of the frame

  function drift(item, x, y) {
    if (reducedMotion.matches) return;
    const frame = item.querySelector('.grid__imagewrap');
    const image = item.querySelector('.grid__image');
    if (!frame || !image) return;
    const box = frame.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const nx = Math.min(1, Math.max(0, (x - box.left) / box.width)) - 0.5;
    const ny = Math.min(1, Math.max(0, (y - box.top) / box.height)) - 0.5;
    const tx = (nx * frame.offsetWidth * TRAVEL).toFixed(1);
    const ty = (ny * frame.offsetHeight * TRAVEL).toFixed(1);
    image.style.transform = 'translate3d(' + tx + 'px, ' + ty + 'px, 0) ' + ZOOM;
  }

  function settle(item) {
    const image = item.querySelector('.grid__image');
    if (image) image.style.transform = 'translate3d(0, 0, 0) ' + ZOOM;
  }

  document.querySelectorAll('.grid__item').forEach((item) => {
    item.addEventListener('mousemove', (event) => drift(item, event.clientX, event.clientY), { passive: true });
    item.addEventListener('mouseleave', () => settle(item), { passive: true });
  });

  /* ---------- 3. BIB button ---------- */

  const bibButton = document.querySelector('.bib-button');
  const bibSource = document.querySelector('.bib-src');
  let bibTimer = 0;

  // Fallback for browsers or contexts without the async clipboard API.
  function copyBySelection(node) {
    try {
      const selection = window.getSelection();
      selection.selectAllChildren(node);
      const ok = document.execCommand('copy');
      selection.removeAllRanges();
      return ok;
    } catch (error) {
      return false;
    }
  }

  if (bibButton && bibSource) {
    const label = bibButton.querySelector('.bib-label');
    const report = (ok) => {
      label.textContent = ok ? 'COPIED' : 'COPY FAILED';
      clearTimeout(bibTimer);
      bibTimer = setTimeout(() => { label.textContent = 'BIB'; }, 1600);
    };
    bibButton.addEventListener('click', () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(bibSource.textContent).then(
          () => report(true),
          () => report(copyBySelection(bibSource))
        );
      } else {
        report(copyBySelection(bibSource));
      }
    });
  }
})();
