// The portrait stays on screen while the page scrolls. Its tiles change one by one,
// always covering the eyes, and clear the face when the About section arrives.
// There, the pattern fills the whole screen behind the portrait, tile by tile.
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

  // The pattern behind the portrait. It continues the grid of the photo to every edge.
  const canvas = portrait.querySelector('.backdrop');
  const box = portrait.querySelector('.portrait-box');
  const ctx = canvas.getContext('2d');
  const rows = canvas.dataset.rows.split(' ');
  const base = rows.map((row) => (row[0] === '.' ? 'c' : row[0])); // each row repeats its first tile sideways
  const fills = { o: '#ff7236', y: '#ffe455', t: '#01aca4', b: '#94c4f4', k: '#000' };
  let cells = [];

  const draw = ({ x, y, w, h, type }, on) => {
    if (!on) return ctx.clearRect(x, y, w, h);
    ctx.fillStyle = fills[type] || '#fff';
    ctx.fillRect(x, y, w, h);
    const n = { c: 2, d: 4 }[type];
    if (!n) return;
    ctx.fillStyle = '#000';
    const at = (size, i) => Math.round((size * i) / n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if ((i + j) % 2) {
          ctx.fillRect(x + at(w, i), y + at(h, j), at(w, i + 1) - at(w, i), at(h, j + 1) - at(h, j));
        }
      }
    }
  };

  const typeAt = (col, row) => {
    const inside = row >= 0 && rows[row][col];
    if (inside && inside !== '.') return inside;
    return base[row < 0 ? -row % base.length : row]; // mirrored above the photo
  };

  const layout = () => {
    const photo = box.getBoundingClientRect();
    const frame = portrait.getBoundingClientRect();
    const size = photo.width / 18;
    const above = parseFloat(getComputedStyle(portrait).top) + photo.top - frame.top;
    const left = Math.ceil(photo.left / size);
    const right = Math.ceil((window.innerWidth - photo.right) / size);
    const top = Math.ceil(above / size);
    const cols = left + 18 + right;
    const lines = top + rows.length;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const px = (i) => Math.round(i * size * ratio);

    const shown = new Map(cells.map((cell) => [cell.key, cell]));
    canvas.width = px(cols);
    canvas.height = px(lines);
    canvas.style.width = `${cols * size}px`;
    canvas.style.height = `${lines * size}px`;
    canvas.style.left = `${photo.left - frame.left - left * size}px`;
    canvas.style.top = `${photo.top - frame.top - top * size}px`;

    cells = [];
    for (let r = 0; r < lines; r++) {
      for (let c = 0; c < cols; c++) {
        const key = `${c - left},${r - top}`;
        const old = shown.get(key);
        const cell = {
          key,
          x: px(c),
          y: px(r),
          w: px(c + 1) - px(c),
          h: px(r + 1) - px(r),
          type: typeAt(c - left, r - top),
          delay: ((c * 61 + r * 97 + c * r * 13) % 103) / 103,
          on: old ? old.on : false,
          changedAt: old ? old.changedAt : -MIN_GAP,
        };
        if (cell.on) draw(cell, true);
        cells.push(cell);
      }
    }
    request();
  };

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

    // Pattern: 0 = hidden, 1 = every tile in place.
    const fill = reduced.matches
      ? Number(y >= (clearFrom + clearTo) / 2)
      : (y - clearFrom) / (clearTo - clearFrom);
    for (const cell of cells) {
      const on = fill > cell.delay;
      if (on === cell.on) continue;
      if (now - cell.changedAt < MIN_GAP) {
        waiting = true;
        continue;
      }
      draw(cell, on);
      cell.on = on;
      cell.changedAt = now;
    }
    if (waiting) timer = setTimeout(request, MIN_GAP / 4);
  };

  const request = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', layout);
  window.addEventListener('load', layout);
  reduced.addEventListener('change', request);
  layout();
})();
