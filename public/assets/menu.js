const drawer = document.querySelector('#menu-drawer');

if (typeof drawer.showModal === 'function') {
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const homeLink = document.querySelector('.menu-home');
  const nav = document.querySelector('#site-nav');
  const close = drawer.querySelector('.menu-close');
  let returnFocus = toggle;

  drawer.querySelector('.menu-panel').append(nav);
  header.classList.add('menu-ready');
  homeLink.hidden = false;
  toggle.hidden = false;

  toggle.addEventListener('click', () => {
    drawer.showModal();
    toggle.setAttribute('aria-expanded', 'true');
  });

  close.addEventListener('click', () => drawer.close());

  drawer.addEventListener('click', (event) => {
    if (event.target !== drawer) return;
    const bounds = drawer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX >= bounds.right ||
        event.clientY < bounds.top || event.clientY >= bounds.bottom) {
      drawer.close();
    }
  });

  nav.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    if (link.pathname === location.pathname && link.search === location.search && link.hash) {
      returnFocus = document.getElementById(link.hash.slice(1)) ?? toggle;
    }
    drawer.close();
  });

  drawer.addEventListener('close', () => {
    toggle.setAttribute('aria-expanded', 'false');
    returnFocus.focus({ preventScroll: true });
    returnFocus = toggle;
  });
}
