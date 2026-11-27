# Players Club Tattoo Parlor

A static site that Node builds from JSON. GitHub Pages hosts the preview. The same source builds for production on Cloudflare Pages.

## Preview locally

From this directory, with Node 20 or newer, `unzip`, and Python 3:

```sh
npm run build
npm run preview
```

Open [the local preview](http://127.0.0.1:4173/). Rerun the build and refresh after editing content. The build fetches and verifies the heading font from its distributor. It has no npm dependencies.

## Preview on GitHub Pages

Pushes to `main` update the [GitHub Pages preview](https://functionalwebsites.github.io/players-club/). The workflow builds for the repository's URL path and adds a `noindex` directive to the preview pages.

## Edit the content

The decorative frames and rules use rasterized artwork from the [Vectorian Free Vector Pack](https://www.vectorian.net/free-vintage-vectors.html). The website assets are in `public/assets/ornaments/`.

The headings use [Mom Halfblack by Rafa Miguel](https://www.behance.net/gallery/29554743/MOM-Free-Font-Family) under the [1001Fonts Free for Commercial Use license](https://www.1001fonts.com/licenses/ffc.html). The Bevan and Poppins license notices are stored beside their font assets.

| File | What to edit |
| --- | --- |
| [content/shop.json](content/shop.json) | Shop address, phone, hours, social links, merch order channels, studio and window sign photos, and Kayla’s piercing details |
| [content/artists.json](content/artists.json) | Artist names, bios, portrait photos, styles, personal social links, and old URL redirects |
| [content/gallery.json](content/gallery.json) | Tattoo photos, artist IDs, titles, and style tags. File order sets the featured order. |
| [content/merch.json](content/merch.json) | Merch categories and products |

- Store images in `public/assets/`. Use paths such as `/assets/artists/dom.jpg` in JSON. Use lowercase filenames with hyphens and include concise alt text that describes the image.
- Keep artist IDs stable. The build uses each ID in the profile URL and gallery links. For example, `/?artist=dom-elefante#work` opens the portfolio filtered to Dom. To remove an artist, remove or reassign their gallery entries and check in on their old profile URL.
- Use a blank line between bio paragraphs by entering `\n\n` inside the JSON string. A missing portrait is `null`. A missing bio is `""`. Styles and social links can be empty arrays. Social links use `{"label":"Instagram","url":"https://www.instagram.com/your-handle/"}`.
- Gallery style tags are free-form. Reuse the same capitalization and spelling for work that belongs to the same filter. Profile specialties are edited independently so a tag on one photo does not become a claim about an artist.
- The starter gallery contains 24 selected tattoo photos from the old artist pages. Confirm captions, style tags, and artist spelling with the shop. The roster uses the supplied spelling **Chris Bectkel**. The archived site used **Chris “Joker” Becktel**.

### Add a merch item

Insert an object like this in the `products` array in `content/merch.json`. Use real inventory details and add the referenced image before building.

```json
{
  "id": "shop-tee",
  "name": "Shop Tee",
  "category": "shirts",
  "price": "$30",
  "description": "Black cotton shirt with the shop logo printed on the front.",
  "sizes": ["S", "M", "L", "XL"],
  "image": {
    "src": "/assets/merch/shop-tee.jpg",
    "alt": "Black shirt with the Players Club logo on the chest"
  }
}
```

Every product needs a unique `id`, a display `name`, and a `category` from the categories list. Price, description, sizes, and image are optional. The merch page uses the shop’s order links from `shop.json`. **Confirm that `textNumber` receives SMS before launch.** It currently uses the shop’s published voice number. Use an empty string to hide the text button if a separate number will be supplied later.

## Deploy on Cloudflare Pages

Connect this repository to Cloudflare Pages and choose the None framework preset. Use the repository root and leave `SITE_BASE_PATH` and `SITE_PREVIEW` unset for the production build.

| Cloudflare Pages setting | Value |
| --- | --- |
| Production branch | `main` |
| Build command | `npm run build` |
| Build output directory | `dist` |

For direct upload, run the build locally and upload the contents of `dist/`. Include the generated `_headers` and `_redirects` files. The build checks every output file against Cloudflare Pages’ [25 MiB per-file limit](https://developers.cloudflare.com/pages/platform/limits/#file-size) and reports the largest file. JPG or WebP images sized for the web keep uploads and page loads small.

The canonical URL and sitemap use `origin` in `content/shop.json`. Set it to the production domain if that domain changes. The former artist URLs redirect to the new profiles through Cloudflare Pages.
