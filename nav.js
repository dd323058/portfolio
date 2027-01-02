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

  const card = document.querySelector('.about-card');
  const contact = document.querySelector('.contact');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let last = window.scrollY;
  let down = true;

  const hold = () => {
    card.style.setProperty('--hold', `${window.innerHeight - card.offsetHeight}px`);
  };

  const settle = () => {
    if (still.matches || document.querySelector('dialog[open]')) return;
    const edge = parseFloat(getComputedStyle(contact, '::before').height) || 0;
    const height = window.innerHeight;
    const top = contact.getBoundingClientRect().top;
    if (top <= 1 || top >= height + edge - 1) return;
    const end = document.documentElement.scrollHeight - height;
    const next = window.scrollY + top;
    const goal = end - next < height / 4 ? end : next;
    window.scrollTo({ top: down ? goal : next - height - edge, behavior: 'smooth' });
  };

  window.addEventListener('scroll', () => {
    if (window.scrollY !== last) down = window.scrollY > last;
    last = window.scrollY;
  }, { passive: true });
  window.addEventListener('scrollend', settle);
  window.addEventListener('resize', hold);
  new ResizeObserver(hold).observe(card);
  hold();
  document.fonts?.ready.then(place);
  update();
})();
