(() => {
  const bar = document.querySelector('.bar');
  const marker = bar.querySelector('.marker');
  const wide = window.matchMedia('(min-width: 40rem)');
  const items = [...bar.querySelectorAll('nav a')].map((link) => ({
    link,
    section: document.querySelector(link.hash),
  }));
  let active;

  const place = () => {
    if (!active) return;
    const frame = bar.getBoundingClientRect();
    const link = active.link.getBoundingClientRect();
    const size = marker.offsetWidth;
    const x = wide.matches ? link.left - size * 2.5 : link.left + (link.width - size) / 2;
    const y = wide.matches ? link.top + (link.height - size) / 2 : link.bottom - size * 1.25;
    marker.style.transform = `translate(${Math.round(x - frame.left)}px, ${Math.round(y - frame.top)}px)`;
  };

  const update = () => {
    const root = document.documentElement;
    const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
    const passed = items.filter(({ section }) => section.getBoundingClientRect().top <= window.innerHeight / 2);
    const next = atEnd ? items[items.length - 1] : passed[passed.length - 1];
    if (next === active) return;
    active?.link.removeAttribute('aria-current');
    active = next;
    active?.link.setAttribute('aria-current', 'location');
    marker.toggleAttribute('data-on', Boolean(active));
    place();
  };

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', () => {
    update();
    place();
  });
  document.fonts?.ready.then(place);
  update();
})();
