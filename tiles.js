// The portrait stays on screen while the page scrolls. Its tiles change one by one,
// always covering the eyes, and clear the face when the About section arrives.
// With reduced motion there is a single change: covered, then clear at About.
(() => {
  const portrait = document.querySelector('[data-tiles]');
  const about = document.getElementById('about');
  if (!portrait || !about) return;

  const MIN_GAP = 400; // ms between changes of one tile: under 3 flashes a second
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  const tiles = [...portrait.querySelectorAll('use')].map((el, i) => ({
    el,
    steps: el.dataset.steps,
    delay: ((i * 37) % 101) / 101, // spreads the changes, same order every time
    shown: 0,
    changedAt: -MIN_GAP,
  }));
  const last = tiles[0].steps.length - 1;
  const covered = last - 1; // number of layouts that cover the face

  let queued = false;
  let timer = 0;

  const show = (tile, step) => {
    const type = tile.steps[step];
    if (type !== '.') tile.el.setAttribute('href', `#tile-${type}`);
    tile.el.setAttribute('opacity', type === '.' ? '0' : '1');
    tile.shown = step;
  };

  const update = () => {
    queued = false;
    clearTimeout(timer);
    const y = window.scrollY;
    const view = window.innerHeight;
    const aboutTop = about.getBoundingClientRect().top + y;
    const clearFrom = Math.max(1, aboutTop - view * 0.7); // the face starts to clear
    const clearTo = aboutTop - view * 0.2; // the face is fully clear
    const now = performance.now();
    let waiting = false;

    for (const tile of tiles) {
      let step;
      if (reduced.matches) {
        step = y >= (clearFrom + clearTo) / 2 ? last : 0;
      } else if (y < clearFrom) {
        step = Math.floor((y / clearFrom) * (covered - 1) + tile.delay * 0.98);
      } else {
        const p = ((y - clearFrom) / (clearTo - clearFrom)) * 2;
        step = Math.min(last, covered - 1 + Math.floor(p + tile.delay * 0.98));
      }
      if (step === tile.shown) continue;
      if (now - tile.changedAt < MIN_GAP) {
        waiting = true;
        continue;
      }
      show(tile, step);
      tile.changedAt = now;
    }
    if (waiting) timer = setTimeout(request, MIN_GAP / 4);
  };

  const request = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  window.addEventListener('load', request);
  reduced.addEventListener('change', request);
  request();
})();
