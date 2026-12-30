// Opens each case study as a modal dialog at its own address (/#signing-together).
// The browser's Back button closes it, and a direct link opens it.
(() => {
  const cases = [...document.querySelectorAll('dialog.case')];
  if (!cases.length || !cases[0].showModal) {
    document.documentElement.classList.remove('js'); // fall back to :target
    return;
  }

  const pageTitle = document.title;
  let openedHere = false; // true when Back returns to this page without a case

  const current = () => cases.find((el) => el.open);
  const triggerFor = (id) => document.querySelector(`.card a[href="#${id}"]`);

  const sync = () => {
    const open = current();
    const wanted = cases.find((el) => `#${el.id}` === location.hash);
    if (open === wanted) return;

    if (open) open.close();
    if (wanted) {
      wanted.showModal();
      wanted.scrollTop = 0;
      const heading = wanted.querySelector('h2');
      heading.focus({ preventScroll: true });
      document.title = `${heading.textContent}, ${pageTitle}`;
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
    } else if (link.closest('.card')) {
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
