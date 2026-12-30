// The pixels. One screen stays pinned while the page scrolls, and a wall of square tiles over it
// goes through a list of states: letters over the face, then the flat colour of a project, then
// letters again, and at About nothing in front and the full pattern behind the portrait.
// Every state is a pure function of the scroll position, so it works in both directions.
(() => {
  const pin = document.querySelector('.pin');
  const wall = pin.querySelector('.wall');
  const back = pin.querySelector('.backdrop');
  const box = pin.querySelector('.portrait-box');
  const stage = pin.parentElement;
  const hero = stage.querySelector('.hero');
  const intro = hero.querySelector('.intro');
  const scenes = [...stage.querySelectorAll('.scene')];
  const front = wall.getContext('2d');
  const behind = back.getContext('2d');

  const MIN_GAP = 400; // ms between changes of one tile: under 3 flashes a second
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const colour = { o: '#ff7236', y: '#ffe455', t: '#01aca4', b: '#94c4f4', w: '#fff', k: '#000' };
  const tones = scenes.map((el) => getComputedStyle(el).getPropertyValue('--case').trim());

  // A steady pseudo-random number from 0 to 1 for each tile.
  const noise = (c, r, seed = 0) => {
    const n = Math.sin(c * 127.1 + r * 311.7 + seed * 74.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const pick = (list, n) => list[Math.floor(n * list.length)];

  // A tile is a two-part string: pattern or colour, then an optional letter.
  const paint = (ctx, cell, tile) => {
    const { x, y, w, h } = cell;
    ctx.clearRect(x, y, w, h);
    if (!tile) return;
    const [type, letter] = tile.split('|');
    ctx.fillStyle = colour[type] || (type[0] === '#' ? type : '#fff');
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = type === 'k' ? '#fff' : '#000';
    if (letter) {
      ctx.font = `800 ${h * 0.98}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(letter, x + w / 2, y + h * 0.86);
      return;
    }
    if (type === 'h') ctx.fillRect(x, y + Math.round(h / 2), w, h - Math.round(h / 2));
    if (type === 'v') ctx.fillRect(x + Math.round(w / 2), y, w - Math.round(w / 2), h);
    const n = { c: 2, d: 4 }[type];
    if (!n) return;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if ((i + j) % 2 === 0) continue;
        const left = Math.round((w * i) / n);
        const top = Math.round((h * j) / n);
        ctx.fillRect(x + left, y + top, Math.round((w * (i + 1)) / n) - left, Math.round((h * (j + 1)) / n) - top);
      }
    }
  };

  const size = (canvas, width, height, ratio) => {
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  };

  let view = 1;
  let cells = [];
  let pattern = [];
  let steps = []; // scroll range of each change: from state i to state i + 1
  const born = performance.now();

  // Letters over the face. The eyes are always under a letter or a pattern tile.
  const spell = (words, face, cols, unit, limit, palette, seed) => {
    const eyeTop = Math.floor(face.eyes.top / unit);
    const eyeBottom = Math.floor((face.eyes.bottom - 1) / unit);
    const first = Math.max(1, Math.min(eyeTop - (words.length > 2 ? 1 : 0), limit - words.length));
    const middle = (face.left + face.right) / 2 / unit;
    const letters = new Map();
    words.forEach((word, i) => {
      const shift = [0, 1, -1, 0][i % 4];
      const start = Math.max(0, Math.min(cols - word.length, Math.round(middle - word.length / 2) + shift));
      [...word].forEach((letter, j) => letters.set(`${start + j},${first + i}`, letter));
    });
    return (c, r) => {
      const n = noise(c, r, seed);
      const letter = letters.get(`${c},${r}`);
      if (letter) return `${pick(palette, n)}|${letter}`;
      const x = c * unit;
      const y = r * unit;
      const over = (a) => x + unit > a.left && x < a.right && y + unit > a.top && y < a.bottom;
      if (r >= eyeTop && r <= eyeBottom && over(face.eyes)) return pick(['c', 'h', 'v', 'k', 'd'], n);
      if (over(face)) return n < 0.3 ? pick(['c', 'd', 'h', 'v', 'k'], n / 0.3) : '';
      return '';
    };
  };

  const layout = () => {
    const width = pin.clientWidth;
    const height = pin.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    view = window.innerHeight;
    const frame = pin.getBoundingClientRect();
    const photo = box.getBoundingClientRect();
    const left = photo.left - frame.left;
    const top = photo.top - frame.top;
    const at = (x0, x1, y0, y1) => ({
      left: left + photo.width * x0,
      right: left + photo.width * x1,
      top: top + photo.height * y0,
      bottom: top + photo.height * y1,
    });
    const face = { ...at(0.32, 0.72, 0.12, 0.73), eyes: at(0.35, 0.69, 0.335, 0.465) };

    // One tile size for the whole screen: 9 across on a phone, about 7 down on a desktop.
    const cols = Math.max(9, Math.round((width / height) * 7));
    const unit = width / cols;
    const rows = Math.ceil(height / unit);
    const panel = hero.offsetHeight - intro.offsetHeight;
    const limit = Math.floor(panel / unit);

    const states = [];
    const say = (el, palette, seed, max) => spell(el.dataset.words.split(' '), face, cols, unit, max, palette, seed);
    states.push(say(hero, ['w', 'k', 'y', 'o', 'w', 't', 'k', 'b'], 1, limit));
    scenes.forEach((el, i) => {
      states.push(say(el, [tones[i], 'w', tones[i], 'k'], i + 2, rows));
      states.push(() => tones[i]);
    });
    states.push(() => '');

    // Where each change starts and ends, in pixels of scroll.
    const y0 = stage.getBoundingClientRect().top + window.scrollY;
    const topOf = (el) => el.getBoundingClientRect().top + window.scrollY - y0;
    steps = [];
    scenes.forEach((el, i) => {
      const before = i ? scenes[i - 1] : hero;
      const end = topOf(before) + before.offsetHeight;
      steps.push(i ? [end - view * 0.18, end + view * 0.1] : [end - view * 0.85, end - view * 0.4]);
      steps.push([topOf(el) - view * 1.4, topOf(el) - view * 1]);
    });
    const end = topOf(scenes[scenes.length - 1]) + scenes[scenes.length - 1].offsetHeight;
    steps.push([end - view * 0.18, end + view * 0.25]);

    const edge = (i) => Math.round(i * unit * ratio);
    size(wall, width, height, ratio);
    cells = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        cells.push({
          x: edge(c),
          y: edge(r),
          w: edge(c + 1) - edge(c),
          h: edge(r + 1) - edge(r),
          states: states.map((state) => state(c, r)),
          between: pick(['k', 'w', 'c', 'h', 'v', 'd'], noise(c, r, 9)),
          delay: noise(c, r, 5),
          tile: '',
          changedAt: -MIN_GAP,
        });
      }
    }

    // The About pattern from the Figma file, on the grid of the photo, to every edge.
    const lines = pin.dataset.rows.split(' ');
    const base = lines.map((line) => (line[0] === '.' ? 'c' : line[0]));
    const dot = photo.width / 18;
    size(back, width, height, ratio);
    const spot = (from, i) => Math.round((from + i * dot) * ratio);
    // The checks are one full tile each: finer ones compete with the face.
    const calm = (type, c, r) => (type === 'c' || type === 'd' ? ((c + r) % 2 ? 'k' : 'w') : type);
    pattern = [];
    for (let r = -Math.ceil(top / dot); r < 15; r++) {
      for (let c = -Math.ceil(left / dot); left + c * dot < width; c++) {
        const inside = r >= 0 ? lines[r][c] : '';
        pattern.push({
          x: spot(left, c),
          y: spot(top, r),
          w: spot(left, c + 1) - spot(left, c),
          h: spot(top, r + 1) - spot(top, r),
          type: calm(inside && inside !== '.' ? inside : base[Math.abs(r) % base.length], c, r),
          delay: noise(c, r, 3),
          tile: '',
          changedAt: -MIN_GAP,
        });
      }
    }
    request();
  };

  let queued = false;
  let timer = 0;
  let pointer = null;

  const update = () => {
    queued = false;
    clearTimeout(timer);
    const y = window.scrollY;
    const now = performance.now();
    let waiting = false;

    // Which change is happening, and how far along it is.
    let state = 0;
    let part = 0;
    steps.forEach(([from, to], i) => {
      const p = (y - from) / (to - from);
      if (p >= 1) state = i + 1;
      else if (p > 0) [state, part] = [i, reduced.matches ? Math.round(p) : p];
    });

    const set = (ctx, cell, tile) => {
      if (tile === cell.tile) return;
      if (now - cell.changedAt < MIN_GAP) {
        waiting = true;
        return;
      }
      paint(ctx, cell, tile);
      // The first picture does not count as a change.
      if (cell.changedAt > 0 || cell.tile) cell.changedAt = now;
      else cell.changedAt = 1;
      cell.tile = tile;
    };

    const age = reduced.matches ? Infinity : now - born;
    for (const cell of cells) {
      const from = cell.states[state];
      let tile = from;
      if (part > 0) {
        const to = cell.states[state + 1];
        const mine = (part - cell.delay * 0.8) / 0.2;
        if (mine >= 1 || part >= 1) tile = to;
        else if (mine > 0 && !reduced.matches) tile = to || from ? cell.between : '';
      }
      // On arrival the letters start as patterns and turn over one by one.
      if (tile.includes('|') && age < 500 + cell.delay * 900) {
        tile = cell.between;
        waiting = true;
      }
      // The tile under the pointer turns over. It still covers what is behind it.
      if (cell === pointer && tile.includes('|')) tile = cell.between;
      set(front, cell, tile);
    }

    const lastStep = steps.length - 1;
    const fill = state > lastStep ? 1 : state === lastStep ? part * 1.6 : 0;
    for (const cell of pattern) set(behind, cell, fill > cell.delay ? cell.type : '');

    if (waiting) timer = setTimeout(request, MIN_GAP / 5);
  };

  const request = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || reduced.matches) return;
    const ratio = wall.width / pin.clientWidth;
    const x = event.clientX * ratio;
    const y = event.clientY * ratio;
    const free = !event.target.closest('a, .intro, .bar, dialog');
    const next = free ? cells.find((cell) => x >= cell.x && x < cell.x + cell.w && y >= cell.y && y < cell.y + cell.h) : null;
    if (next === pointer) return;
    pointer = next;
    request();
  }, { passive: true });
  reduced.addEventListener('change', request);
  // Images and fonts change where the sections are, so measure again when the stage changes size.
  new ResizeObserver(layout).observe(stage);
  window.addEventListener('resize', layout);
  document.fonts?.load('800 40px "JetBrains Mono"').then(layout);
  layout();
})();
