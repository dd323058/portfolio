// Changes the hero tiles between three layouts as the page scrolls.
// Without JavaScript, or with reduced motion, the first layout stays still.
(() => {
  const portrait = document.querySelector('[data-tiles]');
  if (!portrait) return;

  const MIN_GAP = 400; // ms between changes of one tile: under 3 flashes a second
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  const tiles = [...portrait.querySelectorAll('use')].map((el, i) => {
    const delay = ((i * 37) % 53) / 53; // spreads the changes, same order every time
    return {
      el,
      steps: el.dataset.steps,
      at: [0.02 + delay * 0.2, 0.28 + delay * 0.22],
      shown: 0,
      changedAt: -MIN_GAP,
    };
  });

  let queued = false;
  let timer = 0;

  const show = (tile, step) => {
    const type = tile.steps[step];
    if (type !== '.') tile.el.setAttribute('href', `#tile-${type}`);
    tile.el.setAttribute('opacity', type === '.' ? '0' : '1');
    tile.shown = step;
  };

  // 0 at the top of the page, 1 when the tiles have scrolled out of view.
  const progress = () => {
    const box = portrait.getBoundingClientRect();
    const end = box.top + window.scrollY + box.height * 0.78;
    return Math.min(1, Math.max(0, window.scrollY / end));
  };

  const update = () => {
    queued = false;
    clearTimeout(timer);
    const p = reduced.matches ? 0 : progress();
    const now = performance.now();
    let waiting = false;

    for (const tile of tiles) {
      const step = tile.at.filter((point) => p >= point).length;
      if (step === tile.shown) continue;
      if (now - tile.changedAt < MIN_GAP) {
        waiting = true;
        continue;
      }
      show(tile, step);
      tile.changedAt = now;
    }
    if (waiting) timer = setTimeout(request, MIN_GAP);
  };

  const request = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  reduced.addEventListener('change', request);
  request();
})();
