const photos = document.querySelector('.hero-photos');
const toggle = document.querySelector('.hero-pause');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let current = photos.firstElementChild;
const slides = [current, ...document.querySelector('#hero-photos').content.querySelectorAll('picture')];
let index = 0;
let timer;
let fade;
let advancing = false;
let paused = false;

function isPlaying() {
  return !paused && !document.hidden && !reducedMotion.matches;
}

function schedule() {
  clearTimeout(timer);
  if (!advancing && isPlaying()) timer = setTimeout(advance, 6500);
}

async function advance() {
  advancing = true;
  const nextIndex = (index + 1) % slides.length;
  const next = slides[nextIndex].cloneNode(true);
  const image = next.querySelector('img');
  image.removeAttribute('fetchpriority');
  next.classList.add('hero-photo-next');
  photos.append(next);

  try {
    await image.decode();
    if (!isPlaying()) return;

    fade = next.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 1100, easing: 'ease-in-out', fill: 'forwards'
    });
    await fade.finished;

    next.classList.remove('hero-photo-next');
    current.remove();
    current = next;
    index = nextIndex;
  } catch {
    // Keep the current photo visible if the next one fails to load.
    index = nextIndex;
  } finally {
    fade?.cancel();
    fade = undefined;
    if (next !== current) next.remove();
    advancing = false;
    schedule();
  }
}

function syncMotion() {
  toggle.hidden = reducedMotion.matches;
  if (reducedMotion.matches) fade?.finish();
  schedule();
}

toggle.addEventListener('click', () => {
  paused = !paused;
  toggle.setAttribute('aria-label', paused ? 'Play photos' : 'Pause photos');
  toggle.toggleAttribute('data-paused', paused);
  if (paused) fade?.finish();
  schedule();
});
reducedMotion.addEventListener('change', syncMotion);
document.addEventListener('visibilitychange', schedule);
syncMotion();

const explore = document.querySelector('.hero a[href="#work"]');
const gallery = document.querySelector('#work');
explore.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || reducedMotion.matches) return;

  event.preventDefault();
  if (location.hash !== explore.hash) history.pushState(history.state, '', explore.hash);
  gallery.focus({ preventScroll: true });
  gallery.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

const bunny = document.querySelector('.hero-bunny');
let smoke;

function clearSmoke() {
  smoke?.remove();
  smoke = undefined;
}

bunny.addEventListener('click', () => {
  clearSmoke();
  const origin = bunny.getBoundingClientRect();
  smoke = document.createElement('div');
  smoke.className = 'hero-smoke';
  smoke.setAttribute('aria-hidden', 'true');
  smoke.style.setProperty('--smoke-x', `${origin.left + origin.width / 2}px`);
  smoke.style.setProperty('--smoke-y', `${origin.top + origin.height / 2}px`);
  for (let index = 0; index < 5; index++) smoke.append(document.createElement('span'));

  smoke.addEventListener('animationend', (event) => {
    if (event.target === smoke?.lastElementChild) clearSmoke();
  });
  document.body.append(smoke);
});

function syncSmoke() {
  bunny.hidden = reducedMotion.matches;
  if (reducedMotion.matches) clearSmoke();
}

reducedMotion.addEventListener('change', syncSmoke);
syncSmoke();
