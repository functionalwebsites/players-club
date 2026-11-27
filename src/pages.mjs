export const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

const e = escape;
const bunnyFavicon = '/assets/players-bunny-logo.png?v=2';
const navigation = [
  ['Home', '/'], ['Work', '/#work'], ['Artists', '/artists/'], ['Piercing', '/piercing/'], ['Merch', '/merch/']
];
const artistUrl = (id) => `/artists/${id}/`;
const galleryUrl = (id) => `/?artist=${encodeURIComponent(id)}#work`;

export function createPages({ shop, artists, gallery, merch, basePath = '', preview = false }) {
  const local = (url) => basePath + url;
  const artistNames = new Map(artists.map(({ id, name }) => [id, name]));
  const categoryNames = new Map(merch.categories.map(({ id, label }) => [id, label]));
  const directions = 'https://www.google.com/maps/search/?api=1&query='
    + encodeURIComponent(`${shop.name}, ${shop.street}, ${shop.locality}`);
  const telephone = `tel:${shop.phone}`;
  const button = (label, url, variant = '') =>
    `<a class="button ${variant}" href="${e(url.startsWith('/') && !url.startsWith('//') ? local(url) : url)}">${e(label)}</a>`;
  const image = (photo, attrs = '') =>
    `<img src="${e(local(photo.src))}" alt="${e(photo.alt)}" ${attrs}>`;
  const paragraphs = (body) => body ? body.trim().split(/\n\s*\n/).map((p) => `<p>${e(p)}</p>`).join('') : '';
  const socialLinks = (links) => links.map(({ label, url }) =>
    `<li><a href="${e(url)}">${e(label)}</a></li>`).join('');
  const address = `<address>${e(shop.street)}<br>${e(shop.locality)}</address>`;
  const frameCorners = `<span class="frame-corners" aria-hidden="true"><span></span><span></span><span></span><span></span></span>`;
  const scrollRule = `<div class="scroll-rule" aria-hidden="true"><span></span></div>`;
  const heroPicture = (src, small, attrs = '') => `<picture class="hero-photo">
    <source media="(max-width: 650px)" srcset="${e(local(small))}">
    ${image({ src, alt: '' }, attrs)}
  </picture>`;

  function orderButtons(product) {
    const text = product ? `?body=${encodeURIComponent(`Hi Players Club! I’m interested in ordering ${product}.`)}` : '';
    return `<div class="actions">
      ${button('DM to order', shop.orderDmUrl)}
      ${shop.textNumber ? button('Text to order', `sms:${shop.textNumber}${text}`, 'outline') : ''}
    </div>`;
  }

  function layout({ title, path, description, banner, main, script = false, noindex = false, active = path }) {
    const pageTitle = path === '/' ? shop.name : `${title} | ${shop.name}`;
    const menuNav = `<nav class="site-nav" id="site-nav" aria-label="Main navigation">
      <ul class="wrap">${navigation.map(([label, href]) => `<li><a href="${local(href)}"${active === href ? ' aria-current="page"' : ''}>${label}</a></li>`).join('')}</ul>
    </nav>`;
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${e(pageTitle)}</title>
  <meta name="description" content="${e(description)}">
  ${noindex || preview ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${e(shop.origin + path)}">`}
  <meta name="theme-color" content="#181716">
  <meta property="og:title" content="${e(pageTitle)}">
  <meta property="og:description" content="${e(description)}">
  <meta property="og:image" content="${e(shop.origin + shop.hero.src)}">
  <meta property="og:image:alt" content="${e(shop.hero.alt)}">
  <link rel="icon" href="${local(bunnyFavicon)}" type="image/png" sizes="1108x1108">
  <link rel="stylesheet" href="${local('/assets/site.css')}">
  <script src="${local('/assets/menu.js')}" defer></script>
  ${path === '/' ? `<script src="${local('/assets/hero.js')}" defer></script>` : ''}
  ${script ? `<script src="${local('/assets/filters.js')}" defer></script>` : ''}
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="site-header${path === '/' ? ' home-header' : ''}">
    <div class="wrap header-controls">
      <a class="menu-home" href="${local('/')}" aria-label="${e(shop.name)} home" hidden>
        <span class="bunny-icon" aria-hidden="true"></span>
      </a>
      <button class="menu-toggle" type="button" aria-label="Menu" aria-haspopup="dialog" aria-controls="menu-drawer" aria-expanded="false" hidden>
        <span class="menu-icon" aria-hidden="true"><span></span><span></span><span></span></span>
      </button>
    </div>
    ${menuNav}
  </header>
  <dialog class="menu-drawer" id="menu-drawer" aria-labelledby="menu-title">
    <div class="menu-panel">
      <div class="menu-drawer-head">
        <h2 id="menu-title">Menu</h2>
        <button class="menu-close" type="button" aria-label="Close menu" autofocus>×</button>
      </div>
      ${scrollRule}
    </div>
  </dialog>
  <main id="main" tabindex="-1">
    ${banner}
    ${main}
  </main>
  <footer class="site-footer">
    <div class="wrap footer-grid">
      <div>
        <h2><a href="${local('/')}">${e(shop.name)}</a></h2>
        <p>Tattooing in ${e(shop.city)} since ${e(shop.established)}.</p>
      </div>
      <div><h2>Visit the shop</h2>${address}<a href="${e(directions)}">Get directions</a></div>
      <div><h2>Get in touch</h2><a href="${e(telephone)}">${e(shop.phoneDisplay)}</a><p>${e(shop.hours)}</p></div>
      <div><h2>Follow the shop</h2><ul class="social-links" role="list">${socialLinks(shop.socials)}</ul></div>
    </div>
    <div class="wrap footer-bottom">${scrollRule}<small>© ${e(shop.name)}</small></div>
  </footer>
</body>
</html>
`;
  }

  const select = (label, key, options) => `<label>${e(label)}
    <select name="${key}">${options.map(([value, text]) => `<option value="${e(value)}">${e(text)}</option>`).join('')}</select>
  </label>`;

  function artistCard(artist) {
    return `<li><a class="artist-card" href="${local(artistUrl(artist.id))}">
      ${artist.photo ? image(artist.photo, 'loading="lazy" decoding="async"') : ''}
      <div><span class="eyebrow">Tattoo artist</span><h2>${e(artist.name)}</h2>
      ${artist.styles.length ? `<p>${e(artist.styles.join(' · '))}</p>` : ''}
      <span class="text-link">View profile</span></div>
    </a></li>`;
  }

  const allStyles = [...new Set(gallery.flatMap(({ styles }) => styles))].sort();
  const galleryCards = gallery.map((piece) => {
    const name = artistNames.get(piece.artist);
    return `<li class="work-card" data-item data-artist="${e(piece.artist)}" data-artist-name="${e(name)}" data-style="${e(JSON.stringify(piece.styles))}">
      <figure>
        <a class="work-image" data-image href="${e(local(piece.image.src))}" aria-label="${e(`View ${piece.title} by ${name}`)}">
          ${image(piece.image, 'loading="lazy" decoding="async"')}
        </a>
        <figcaption>
          <span class="work-title">${e(piece.title)}</span>
          <a href="${local(artistUrl(piece.artist))}">${e(name)}</a>
          ${piece.styles.length ? `<span class="work-style">${e(piece.styles.join(' · '))}</span>` : ''}
        </figcaption>
      </figure>
    </li>`;
  }).join('');

  const home = layout({
    title: shop.name, path: '/', description: shop.intro, script: true,
    banner: `<section class="hero">
      <div class="hero-photos" aria-hidden="true">
        ${heroPicture(shop.hero.src, shop.heroSmall, 'fetchpriority="high"')}
      </div>
      <template id="hero-photos">
        ${shop.heroGallery.map(({ src, small }) => heroPicture(src, small)).join('')}
      </template>
      ${frameCorners}
      <div class="wrap hero-inner">
        <div class="hero-content">
          <p class="eyebrow">${e(shop.city)} <span aria-hidden="true">✦</span> Est. ${e(shop.established)}</p>
          <div class="hero-sign">
            <div class="hero-sign-art">
              <h1>${image(shop.heroSign, 'width="1420" height="1108"')}</h1>
              <button class="hero-bunny" type="button" aria-label="Bunny easter egg" hidden></button>
            </div>
          </div>
          <p class="hero-copy">${e(shop.intro)}</p>
          <div class="actions">${button('Explore our work', '#work')}${button('Visit the shop', '/contact/', 'outline')}</div>
        </div>
      </div>
      <button class="hero-pause" type="button" aria-label="Pause photos" hidden></button>
    </section>`,
    main: `<section class="work-section section" id="work" aria-labelledby="work-title" tabindex="-1" data-filter-set data-page-size="9">
      <div class="wrap">
        <header class="section-title">
          <h2 id="work-title">Tattoo Gallery</h2>
          ${scrollRule}
        </header>
        <div class="filter-bar" data-controls hidden>
          ${select('Artist', 'artist', [['', 'All artists'], ...artists.map(({ id, name }) => [id, name])])}
          ${select('Style', 'style', [['', 'All styles'], ...allStyles.map((style) => [style, style])])}
          ${select('Sort by', 'sort', [['', 'Featured'], ['artist-asc', 'Artist A–Z'], ['artist-desc', 'Artist Z–A']])}
          <button type="button" class="reset" data-reset hidden>Clear filters</button>
        </div>
        <p class="result-count" data-count role="status" aria-live="polite"></p>
        <p class="empty" data-empty${gallery.length ? ' hidden' : ''}>No tattoos match these filters.</p>
        <ul class="work-grid" role="list" data-items>${galleryCards}</ul>
        <div class="more"><button type="button" class="button outline" data-more hidden>Show more tattoos</button></div>
        <dialog class="work-dialog" aria-labelledby="photo-caption" data-dialog>
          <form method="dialog"><button type="submit" class="button">Close photo</button></form>
          <figure><div data-enlarged></div><figcaption id="photo-caption"></figcaption></figure>
        </dialog>
      </div>
    </section>
    <section class="studio-band">
      <div class="wrap studio-grid">
        <div>
          <h2>Inside the shop</h2>
          <p>Meet the artists behind the work on our walls.</p>
          ${button('Meet the artists', '/artists/', 'outline')}
        </div>
        <div class="studio-photos">
          ${image(shop.interior, 'class="studio-interior" loading="lazy" decoding="async"')}
          ${image(shop.paintedSign, 'class="studio-sign" loading="lazy" decoding="async"')}
        </div>
      </div>
    </section>
    <section class="wrap section visit-grid">
      <div>${frameCorners}<p class="eyebrow">Body piercing</p><h2>Piercing with ${e(shop.piercing.name)}</h2><p>${e(shop.piercing.intro)}</p>${button('Explore piercing', '/piercing/', 'outline')}</div>
      <div>${frameCorners}<p class="eyebrow">Shop merch</p><h2>Shirts, hats &amp; prints</h2><p>Browse the catalog and DM or text the shop to order.</p>${button('Browse merch', '/merch/', 'outline')}</div>
    </section>`
  });

  const top = (eyebrow, heading, copy, variant = '', background = '') => `<header class="page-head ${variant}${background ? ' photo-head' : ''}">
    ${background ? image({ src: background, alt: '' }, 'class="page-head-photo" fetchpriority="high"') : ''}
    ${frameCorners}
    <div class="wrap">${eyebrow ? `<p class="eyebrow">${e(eyebrow)}</p>` : ''}<h1 class="gilt">${e(heading)}</h1>
    ${copy ? `<p class="lede">${e(copy)}</p>` : ''}<span class="scroll-crest" aria-hidden="true"></span></div></header>`;

  const pages = [
    ['/', home],
    ['/artists/', layout({
      title: 'Tattoo Artists', path: '/artists/', description: 'Meet the tattoo artists at Players Club Tattoo Parlor.',
      banner: top(shop.city, 'Tattoo Artists', 'Find your artist and explore their work.', 'section-head'),
      main: `<section class="wrap section" aria-label="Artist directory"><ul class="artist-grid" role="list">${artists.map(artistCard).join('')}</ul></section>`
    })],
    ['/piercing/', layout({
      title: 'Body Piercing', path: '/piercing/', description: shop.piercing.intro,
      banner: top(shop.city, 'Body Piercing', 'Piercing with implant-grade jewelry.', 'section-head', shop.piercing.heroImage),
      main: `<section class="wrap section detail-grid${shop.piercing.photo ? '' : ' text-detail'}">
        ${shop.piercing.photo ? image(shop.piercing.photo, 'class="portrait" decoding="async"') : ''}
        <div><h2>Piercing with ${e(shop.piercing.name)}</h2>
          ${paragraphs(shop.piercing.bio)}
          ${shop.piercing.services.length ? `<h3>Services</h3><ul class="tags" role="list">${shop.piercing.services.map((service) => `<li>${e(service)}</li>`).join('')}</ul>` : ''}
          <p>Get in touch for availability, jewelry options, and pricing.</p>
          <div class="actions">${button('Call about piercing', telephone)}${button('DM the shop', shop.orderDmUrl, 'outline')}</div>
          ${shop.piercing.socials.length ? `<ul class="social-links" role="list">${socialLinks(shop.piercing.socials)}</ul>` : ''}
        </div>
        ${shop.piercing.photo ? '' : `<aside class="info-panel"><h2>At the shop</h2>${address}<p>${e(shop.hours)}</p><a href="${e(directions)}">Get directions</a></aside>`}
      </section>`
    })],
    ['/merch/', layout({
      title: 'Shop Merch', path: '/merch/', description: 'Browse Players Club Tattoo Parlor shirts, hats, and prints. DM or text the shop to order.', script: true,
      banner: top(shop.city, 'Shop Merch', 'Apparel and prints from the shop.', 'section-head merch-head', merch.heroImage),
      main: `<section class="wrap section catalog" aria-label="Merch catalog" data-filter-set>
        <div class="catalog-top"><h2>DM or Text to Order</h2>${orderButtons()}</div>
        ${scrollRule}
        <div class="filter-bar" data-controls hidden>
          ${select('Category', 'category', [['', 'All merch'], ...merch.categories.map(({ id, label }) => [id, label])])}
          <button type="button" class="reset" data-reset hidden>Clear filters</button>
        </div>
        <p class="result-count" data-count role="status" aria-live="polite"></p>
        <p class="empty" data-empty${merch.products.length ? ' hidden' : ''} data-empty-all="The online catalog is coming soon. Contact the shop for current availability.">The online catalog is coming soon. Contact the shop for current availability.</p>
        <ul class="product-grid" role="list" data-items>${merch.products.map((product) => `<li class="product-card" data-item data-category="${e(product.category)}">
          ${product.image ? image(product.image, 'loading="lazy" decoding="async"') : ''}
          <div class="product-body">
            <p class="eyebrow">${e(categoryNames.get(product.category))}</p>
            <h3>${e(product.name)}</h3>${product.price ? `<p class="price">${e(product.price)}</p>` : ''}
            ${paragraphs(product.description)}
            ${product.sizes?.length ? `<p>Sizes: ${e(product.sizes.join(', '))}</p>` : ''}
            ${orderButtons(product.name)}
          </div></li>`).join('')}</ul>
      </section>`
    })],
    ['/contact/', layout({
      title: 'Contact', path: '/contact/', description: `Visit Players Club Tattoo Parlor at ${shop.street}, ${shop.locality}.`,
      banner: top(shop.city, 'Visit the Shop', 'Get in touch about tattoos, piercings, merch, or general shop questions.'),
      main: `<section class="wrap section detail-grid text-detail contact-grid">
        <div><h2>Find us</h2>${address}<p>${e(shop.hours)}</p>${button('Get directions', directions)}
          <h2>Contact the shop</h2>
          <ul class="social-links" role="list"><li><a href="${e(telephone)}">${e(shop.phoneDisplay)}</a></li>${socialLinks(shop.socials)}</ul>
        </div>
        <aside class="info-panel"><h2>Planning a tattoo?</h2>
          <p>Walk-ins and appointments are welcome. If you have an artist in mind, let us know when you get in touch.</p>
          ${button('Meet the artists', '/artists/', 'outline')}
          ${image(shop.walkInsSign, 'class="contact-photo" loading="lazy" decoding="async"')}
        </aside>
      </section>`
    })],
    ...artists.map((artist) => {
      const path = artistUrl(artist.id);
      return [path, layout({
        title: artist.name, path, active: '/artists/', description: `${artist.name}, tattoo artist at ${shop.name}.`,
        banner: top('Tattoo artist', artist.name, ''),
        main: `<section class="wrap section detail-grid${artist.photo ? '' : ' text-detail'}">
          ${artist.photo ? image(artist.photo, 'class="portrait" decoding="async"') : ''}
          <div class="profile-copy">
            ${artist.bio ? `<h2>About ${e(artist.name)}</h2>${paragraphs(artist.bio)}` : ''}
            ${artist.styles.length ? `<h2>Tattoo styles</h2><ul class="tags" role="list">${artist.styles.map((style) => `<li>${e(style)}</li>`).join('')}</ul>` : ''}
            ${artist.socials.length ? `<h2>Follow ${e(artist.name)}</h2><ul class="social-links" role="list">${socialLinks(artist.socials)}</ul>` : ''}
            <div class="actions">${button(`View ${artist.name}’s work`, galleryUrl(artist.id))}${button('Contact the shop', '/contact/', 'outline')}</div>
            <p><a href="${local('/artists/')}">All tattoo artists</a></p>
          </div>
        </section>`
      })];
    }),
    ['/404.html', layout({
      title: 'Page not found', path: '/404.html', description: 'Page not found.', noindex: true,
      banner: top('', 'Page not found', 'This page may have moved.'),
      main: `<div class="wrap section">${button('Back to home', '/')}</div>`
    })]
  ];

  return pages;
}
