// Opens each case study as a modal dialog at its own address (/#signing-together).
// The browser's Back button closes it, and a direct link opens it.
// Opened from a scene, its screens break into pixels that rebuild as the dialog.
(() => {
  const cases = [...document.querySelectorAll('dialog.case')];
  if (!cases.length || !cases[0].showModal) {
    document.documentElement.classList.remove('js'); // fall back to :target
    return;
  }

  const pageTitle = document.title;
  let openedHere = false; // true when Back returns to this page without a case

  const current = () => cases.find((el) => el.open);
  const triggerFor = (id) => document.querySelector(`.scene a[href="#${id}"]`);

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pixels = document.createElement('canvas');
  pixels.className = 'pixels';
  pixels.setAttribute('aria-hidden', 'true');
  pixels.popover = 'manual'; // puts it above the open dialog
  document.body.append(pixels);
  let stop = () => {};

  // The dialog is open and usable from the first frame. Only its picture arrives tile by tile:
  // each tile shows a flat colour once, then the part of the dialog behind it.
  const buildFrom = (media, dialog) => {
    stop();
    if (still.matches || !pixels.showPopover) return;
    const from = media.getBoundingClientRect();
    const to = dialog.getBoundingClientRect();
    const style = getComputedStyle(dialog);
    const tone = style.getPropertyValue('--case').trim();
    const cols = Math.max(8, Math.round(to.width / 64));
    const size = to.width / cols;
    const rows = Math.ceil(to.height / size);
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const ctx = pixels.getContext('2d');
    pixels.showPopover();
    pixels.width = pixels.clientWidth * ratio;
    pixels.height = pixels.clientHeight * ratio;
    ctx.scale(ratio, ratio);

    const reach = Math.hypot(to.width, to.height);
    const tiles = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = to.left + col * size;
        const y = to.top + row * size;
        const dx = Math.max(from.left - x - size, 0, x - from.right);
        const dy = Math.max(from.top - y - size, 0, y - from.bottom);
        const noise = ((col * 61 + row * 97 + col * row * 13) % 103) / 103;
        const start = Math.min(0.45, (Math.hypot(dx, dy) / reach) * 0.7) + noise * 0.3;
        tiles.push({ x, y, start, end: start + 0.25, fill: [tone, tone, tone, '#000', '#fff'][(col * 31 + row * 17 + col * row * 7) % 11 % 5] });
      }
    }

    const clock = pixels.animate([{ opacity: 1 }, { opacity: 1 }], {
      duration: parseFloat(style.getPropertyValue('--open')),
    });
    let frame = 0;
    stop = () => {
      cancelAnimationFrame(frame);
      clock.cancel();
      dialog.style.clipPath = '';
      if (pixels.matches(':popover-open')) pixels.hidePopover();
      stop = () => {};
    };
    const paint = () => {
      const progress = clock.effect.getComputedTiming().progress;
      if (progress === null || !dialog.open) return stop();
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      let shape = 'M0 0';
      for (const { x, y, start, end, fill } of tiles) {
        if (progress >= end) {
          shape += `M${x - to.left} ${y - to.top}h${size + 0.5}v${size + 0.5}h${-size - 0.5}z`;
        } else if (progress >= start) {
          ctx.fillStyle = fill;
          ctx.fillRect(x, y, size + 0.5, Math.min(size + 0.5, to.bottom - y));
        }
      }
      dialog.style.clipPath = `path('${shape}')`;
      frame = requestAnimationFrame(paint);
    };
    paint();
  };

  const sync = () => {
    const open = current();
    const wanted = cases.find((el) => `#${el.id}` === location.hash);
    if (open === wanted) return;

    stop();
    if (open) open.close();
    if (wanted) {
      wanted.showModal();
      wanted.scrollTop = 0;
      const heading = wanted.querySelector('h2');
      heading.focus({ preventScroll: true });
      document.title = `${heading.textContent}, ${pageTitle}`;
      if (!open && openedHere) buildFrom(triggerFor(wanted.id).closest('.scene').querySelector('.media'), wanted);
    } else {
      openedHere = false;
      document.title = pageTitle;
      triggerFor(open.id).focus({ preventScroll: true });
    }
  };

  const close = () => {
    const open = current();
    if (!open) return;
    if (openedHere) {
      history.back();
      return;
    }
    // Arrived by direct link: there is no earlier entry on this page to go back to.
    history.replaceState(null, '', '#projects');
    sync();
    triggerFor(open.id).scrollIntoView({ block: 'center', behavior: 'instant' });
  };

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    if (link.matches('[data-close]')) {
      event.preventDefault();
      close();
    } else if (link.matches('[data-next]')) {
      // Replace, so Back still leaves the case studies in one step.
      event.preventDefault();
      history.replaceState(null, '', link.hash);
      sync();
    } else if (link.closest('.scene')) {
      openedHere = true;
    }
  });

  for (const el of cases) {
    el.addEventListener('cancel', (event) => {
      event.preventDefault();
      close();
    });
    // The dialog itself is only clicked outside its content, on the backdrop.
    el.addEventListener('click', (event) => {
      if (event.target !== el) return;
      const box = el.getBoundingClientRect();
      const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
      if (!inside) close();
    });
  }

  window.addEventListener('hashchange', sync);
  window.addEventListener('popstate', sync);
  sync();
})();
