import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPages, escape } from './pages.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const publicDir = join(root, 'public');
const dist = join(root, 'dist');
const assetLimit = 25 * 1024 * 1024;
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function ensure(condition, message) {
  if (!condition) throw new Error(message);
}

function uniqueIds(items, label) {
  ensure(Array.isArray(items), `${label} must be an array.`);
  const ids = new Set();
  for (const { id } of items) {
    ensure(typeof id === 'string' && slug.test(id), `Invalid ${label} ID: ${id}`);
    ensure(!ids.has(id), `Duplicate ${label} ID: ${id}`);
    ids.add(id);
  }
  return ids;
}

function https(url, label) {
  ensure(typeof url === 'string' && /^https:\/\//.test(url) && URL.canParse(url), `${label} needs an HTTPS URL.`);
}

function words(value, label) {
  ensure(typeof value === 'string' && value.trim(), `${label} needs text.`);
}

function links(entries, label) {
  ensure(Array.isArray(entries), `${label} socials must be an array.`);
  for (const entry of entries) {
    words(entry.label, `${label} social label`);
    https(entry.url, `${label} social link`);
  }
}

function labels(entries, label) {
  ensure(Array.isArray(entries), `${label} must be an array.`);
  for (const entry of entries) words(entry, label);
}

async function asset(path, label) {
  ensure(typeof path === 'string' && /^\/assets\/(?:[\w-]+\/)*[\w-]+\.[\w]+$/.test(path), `${label} needs a local /assets/ URL.`);
  const info = await lstat(join(publicDir, path.slice(1))).catch(() => null);
  ensure(info?.isFile(), `${label} file is missing: ${path}`);
}

async function photo(entry, label) {
  ensure(entry && typeof entry === 'object', `${label} needs an image object.`);
  await asset(entry.src, label);
  words(entry.alt, `${label} alt text`);
}

async function checkOutput(directory, prefix = '') {
  let largest = { path: '', bytes: 0 };
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = prefix + entry.name;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      const candidate = await checkOutput(path, `${relative}/`);
      if (candidate.bytes > largest.bytes) largest = candidate;
    } else {
      ensure(entry.isFile(), `Unexpected deploy entry: ${relative}`);
      const { size } = await lstat(path);
      ensure(size <= assetLimit, `${relative} exceeds the Cloudflare Pages 25 MiB per-file limit.`);
      if (size > largest.bytes) largest = { path: relative, bytes: size };
    }
  }
  return largest;
}

async function readContent(name) {
  try {
    return JSON.parse(await readFile(join(root, 'content', `${name}.json`), 'utf8'));
  } catch (error) {
    throw new Error(`content/${name}.json: ${error.message}`, { cause: error });
  }
}

async function embedHeadingFont(staging) {
  // The license permits web embedding. Fetch the font from its distributor for each build.
  const response = await fetch('https://www.1001fonts.com/download/mom.zip', {
    signal: AbortSignal.timeout(30_000)
  });
  ensure(response.ok, `Could not download Mom Halfblack (HTTP ${response.status}).`);
  const archive = join(staging, 'mom.zip');
  await writeFile(archive, Buffer.from(await response.arrayBuffer()));
  const font = execFileSync('unzip', ['-p', archive, 'Mom Halfblack.ttf']);
  const checksum = createHash('sha256').update(font).digest('hex');
  ensure(checksum === '8004982cd7ea1c7f358db5c82e6eef054ef81cb20cf914ea3107e3256587958b',
    'The downloaded Mom Halfblack font did not match the expected version.');
  await writeFile(join(staging, 'assets', 'fonts', 'mom-halfblack.ttf'), font);
  await rm(archive);
}

async function build() {
  const basePath = process.env.SITE_BASE_PATH ?? '';
  ensure(/^(?:\/[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*)*$/.test(basePath),
    'SITE_BASE_PATH must be empty or start with a slash and have no trailing slash.');
  const preview = process.env.SITE_PREVIEW === '1';
  const [shop, artists, gallery, merch] = await Promise.all(
    ['shop', 'artists', 'gallery', 'merch'].map(readContent)
  );
  const artistIds = uniqueIds(artists, 'artist');
  const categoryIds = uniqueIds(merch.categories, 'category');
  uniqueIds(gallery, 'gallery');
  uniqueIds(merch.products, 'product');

  https(shop.origin, 'Shop origin');
  ensure(new URL(shop.origin).origin === shop.origin, 'Shop origin must exclude paths and trailing slashes.');
  https(shop.orderDmUrl, 'Merch DM');
  ensure(/^\+\d{7,15}$/.test(shop.phone), 'Shop phone must include a country code.');
  ensure(!shop.textNumber || /^\+\d{7,15}$/.test(shop.textNumber), 'Shop text number must include a country code.');
  links(shop.socials, 'Shop');
  links(shop.piercing.socials, 'Piercing');
  labels(shop.piercing.services, 'Piercing services');
  await photo(shop.hero, 'Hero photo');
  await asset(shop.heroSmall, 'Mobile hero photo');
  for (const slide of shop.heroGallery) {
    await asset(slide.src, 'Hero gallery photo');
    await asset(slide.small, 'Mobile hero gallery photo');
  }
  await photo(shop.heroSign, 'Hero sign');
  await photo(shop.interior, 'Shop interior');
  await photo(shop.paintedSign, 'Painted shop sign');
  await photo(shop.walkInsSign, 'Walk-ins welcome sign');
  await asset(shop.piercing.heroImage, 'Body Piercing hero photo');
  await asset(merch.heroImage, 'Merch hero photo');
  if (shop.piercing.photo) await photo(shop.piercing.photo, 'Piercer photo');

  const redirects = new Map();
  for (const artist of artists) {
    words(artist.name, 'Artist name');
    labels(artist.styles, `${artist.name} styles`);
    links(artist.socials, artist.name);
    if (artist.photo) await photo(artist.photo, artist.name);
    for (const legacy of artist.legacy ?? []) {
      ensure(/^\/[a-z0-9-]+$/.test(legacy), `Invalid legacy route: ${legacy}`);
      ensure(!redirects.has(legacy), `Duplicate legacy route: ${legacy}`);
      redirects.set(legacy, `/artists/${artist.id}/`);
    }
  }
  for (const piece of gallery) {
    ensure(artistIds.has(piece.artist), `Unknown artist ID for gallery item ${piece.id}: ${piece.artist}`);
    words(piece.title, `${piece.id} title`);
    labels(piece.styles, `${piece.id} styles`);
    await photo(piece.image, piece.id);
  }
  for (const category of merch.categories) words(category.label, `${category.id} category label`);
  for (const product of merch.products) {
    words(product.name, `${product.id} product name`);
    ensure(categoryIds.has(product.category), `Unknown category for ${product.id}: ${product.category}`);
    if (product.image) await photo(product.image, product.name);
    if (product.sizes) labels(product.sizes, `${product.name} sizes`);
  }

  const pages = createPages({ shop, artists, gallery, merch, basePath, preview });
  const pagePaths = new Set(pages.map(([path]) => path));
  const staging = await mkdtemp(join(root, '.build-'));
  try {
    await cp(publicDir, staging, { recursive: true, filter: (path) => !path.endsWith('/.DS_Store') });
    await embedHeadingFont(staging);
    for (const [path, html] of pages) {
      const file = join(staging, path.slice(1), path.endsWith('/') ? 'index.html' : '');
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, html);
    }
    const redirectRules = [...redirects].flatMap(([from, to]) => {
      ensure(!pagePaths.has(`${from}/`), `Legacy route conflicts with a current page: ${from}`);
      return [`${from} ${to} 301`, `${from}/ ${to} 301`];
    });
    await writeFile(join(staging, '_redirects'), redirectRules.join('\n') + '\n');
    await writeFile(join(staging, '_headers'), `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'
`);
    const sitemap = [...pagePaths].filter((path) => path.endsWith('/'))
      .map((path) => `  <url><loc>${escape(shop.origin + path)}</loc></url>`).join('\n');
    await writeFile(join(staging, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n'
      + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + sitemap + '\n</urlset>\n');
    await writeFile(join(staging, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${shop.origin}/sitemap.xml\n`);

    const largest = await checkOutput(staging);
    await rm(dist, { recursive: true, force: true });
    await rename(staging, dist);
    console.log(`Built ${pages.length} pages in dist/. Largest file: ${largest.path} (${(largest.bytes / 1024).toFixed(1)} KiB).`);
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

build().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
