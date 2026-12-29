# FitFuel homepage, designs A, B and C

> **The local site is private.** The products, prices, nutrition amounts and reviews are invented. Ask the user before it is hosted, shared or shown to anyone (PRD section 8.4). Only the labelled practice demo in `github-demo/` is made for the public, and only the user uploads it: `GITHUB-UPLOAD.md`.

## Open the page

1. Open the folder `04-code`.
2. Double-click **`start.cmd`**. A black window opens, then your browser opens the page.
3. To stop, close the black window.

If the browser does not open, type the address shown in the black window. It is normally `http://127.0.0.1:4173`. Only this computer can open it.

## The three designs

| Design | Address ending | Based on |
|---|---|---|
| A | `/` | `03-design/home-page-v7.html` |
| B, "Blue Hour" | `/design-b/` | `03-design/ai-studio-concept/concept.html` |
| C, "Blue Gym" | `/design-c/` | `03-design/ai-studio-design/` |

Add `design-b/` or `design-c/` to the address of design A, for example `http://127.0.0.1:4173/design-c/`. On a phone, add it to the phone link. No page links to another. All three use the same products, prices, words and cart, so a cart filled in one is there in the others, in the same tab.

## Open the page on your phone

1. Connect the phone to the same Wi-Fi as this computer.
2. Double-click **`start-phone.cmd`**. A black window opens and shows the link.
3. If Windows asks about the firewall, tick **Private networks** only, leave **Public networks** unticked, and choose Allow.
4. Type the link in the phone's browser, all of it, including `http://`. It looks like `http://192.168.0.10:4200/`, with your computer's own numbers.
5. To stop, close the black window. The link then stops working.

**While phone mode is on, anyone on the same Wi-Fi can open the page.** Use it on your home Wi-Fi only, and close the window when you finish. It is not on the internet.

If the phone cannot open the link:

- Check that the black window is still open and the computer is awake.
- Check the link in the window. The numbers can change after the computer or router restarts.
- Check that the phone is on the same Wi-Fi, not on mobile data or a guest network.
- The firewall may be blocking it. In Windows, open "Allow an app through Windows Firewall" and look for Node.js. It needs a tick under Private only.

The browser may say "Not secure". That is expected: the page travels over your own Wi-Fi without encryption, and it sends nothing you type.

`start.cmd` is separate. It still opens the page on this computer only, and both can run at once.

## For developers

**Stack:** plain HTML, CSS and JavaScript. A small Node script writes the finished files into `dist/`. No framework and no packages reach the browser. Node 22 or later.

| Command | What it does |
|---|---|
| `npm ci` | Installs the exact tool versions. Install scripts are blocked in `.npmrc` |
| `npm run build` | Writes `dist/`. Run it after any change in `src/` |
| `npm run build:demo` | Writes `github-demo/`, the public practice demo: design C alone, with notes that say it is a practice project |
| `npm start` | Opens the page |
| `npm run lint` | Checks the code and the finished HTML |
| `npm test` | Tests the cart, email check, words, product data, pictures, finished files, addresses and phone mode |
| `npm run test:browser` | Tests the three designs and the demo in the installed Chrome, with an accessibility scan and page weight. It takes about 50 minutes |
| `npm run compare` | Compares design A with its approved design and saves pictures in `checks/` |
| `npm run compare:b` | Does the same for design B and its concept, in `checks/design-b/` |
| `npm run compare:c` | Does the same for design C, in `checks/design-c/` |
| `npm run images` | Remakes the web pictures from `03-design/`. Only needed when a picture changes |
| `npm run images:scene` | Remakes the large can of design B from the approved pack artwork, with the exact logo blue |

The build and picture scripts overwrite files and never delete any. The build names files in `dist/` that are left over, so that a person can remove them. `npm run build:demo` is the exception: it keeps `github-demo/` to exactly what it writes, and removes anything else there except Git's own files. `.cache/` holds scratch files and can be deleted at any time.

There are no secrets or settings, so there is no `.env` file. `PORT` can change the port of `npm start`. Phone mode (`phone.mjs`) always uses 4200, so that its link stays the same.

### Where things are

| Folder | Contents |
|---|---|
| `src/data/` | **`products.js` is the only source of product data.** `reviews.js`, `copy.js` and `messages.js` hold the other words |
| `src/parts/` | HTML for each section |
| `src/styles/` | Shared styles: values, buttons, Header, cards, drawer |
| `src/client/` | Browser code. `cart.js` has the cart's rules and nothing else |
| `src/pages/home/` | Design A: its order of sections, its own styles, Hero and bands |
| `src/pages/design-b/` | Design B: its order of sections, its own styles, and the scroll scene |
| `src/pages/design-c/` | Design C: its parts, its own styles, and the film |
| `src/demo/` | What only the public demo has: its words, its note, its "Page not found" and its README. Everything else comes from design C |
| `src/assets/gym/` | Design C's film, pictures and typefaces, copied unchanged from the designer's `assets/` folder. The three `-early-` font files are small cuts of them, made by `scripts/early-fonts.py` |
| `dist-round-1/` | The version of 2026-12-28 that was tested. Keep it until the next version has passed, then remove it |
| `dist/` | The finished site, about 47 MB. Design C's film is 29 MB of that, in two shapes; a visitor downloads one shape. Never edit it by hand |

**Change a product:** edit `src/data/products.js`, then `npm run build`. The name, price or availability changes in the cards, reviews and cart. `tests/unit/words.test.mjs` fails until `02-copy/product-range.md` says the same.

**Add a page:** create `src/pages/NAME/page.js`, in the same form as `src/pages/home/page.js`, with its own `file`, such as `design-b/index.html`. It can use the same data, parts, cart and pictures. The build finds it by itself.

### The scroll scene in design B

- `parts/scene.js` writes the words as two ordinary screens. That is what shows without JavaScript, with "reduce motion" on, in windows under 540 px tall, and when large text does not fit in one screen.
- `client/scene.js` turns them into one screen that stays in place for 3.3 screens of ordinary scrolling. The times of each moment are at the top of the file.
- `client/scene-drawing.js` draws the moon, the can and the packs on one canvas. Its times are at the top too. **The tagline must be gone (`TAGLINE_GONE`) before the can's print shows (`REVEAL`).** A test checks it.
- `client/scene-images.js` gets the pictures after the first load. The packs are the same files as in the product cards. Until a picture arrives, or if it fails, the can is drawn as plain shapes.
- `client/moment.js` runs the Blue Hour button, which presses the Blue Hour card's own button.

### The film in design C

- **The film is 289 finished pictures, made in advance. A new pack, a new product name on a pack, or another best seller needs new film pictures from the designer.** The build stops with a message if a film stop is no longer in the products, and a test fails if the stops are not the best sellers. Prices, descriptions and availability are ordinary words and change without new pictures.
- `parts/film.js` writes the opening as ordinary parts, one after the other. That is the still version: without JavaScript, with "reduce motion" on, and wherever a part would not fit on one screen (phones held sideways, very large text).
- `client/first.js` guesses the version before anything is drawn. `client/layout.js` then measures the words and corrects it. There is no list of screen sizes.
- `client/film-times.js` has every time in the film. `client/film.js` plays it. **The tagline must be gone before the camera moves.** A test checks every frame.
- `client/film-pictures.js` downloads one shape after the page has loaded, resting pictures first, and keeps at most 18 pictures unpacked. Unpacked, all of them would need more than 1.5 GB.
- `client/place.js` remembers what the visitor is looking at, so that a reload, a turn of the phone or a new text size does not lose it. It keeps the name of the section and item and one number in the browser's history, and nothing else.
- In the shelves the colorful picture comes first and has the description. The plain packshot is asked for only where there is a mouse.

### Newsletter

The form sends nothing and stores nothing. It checks the format, shows a confirmation and clears the field. The confirmation is therefore not true yet, and must change before anyone else sees the page. The demo already has true words.

### Connecting Shopify later

| Part | Change |
|---|---|
| `src/client/catalog.js` | Request products from the Storefront API and return the same fields |
| `src/data/products.js` | Fill it from Shopify when the site is built |
| `src/client/cart.js`, `cart-storage.js` | Send each change to a Shopify cart, and store its cart ID |
| `src/parts/cart-drawer.js` | Replace the "not available yet" line with a link to Shopify's checkout |
| `server.mjs`, or the future host | Allow Shopify's address in the security policy (`connect-src`, `img-src`) |

## Test states

Add these to the address of any design, for example `http://127.0.0.1:4173/?state=limit,cart-open` or `http://127.0.0.1:4173/design-c/?state=limit,cart-open`. Join several with commas. They are not linked from the page, and an ordinary visit never loads the file that runs them.

| Address ending | Shows | PRD |
|---|---|---|
| `?state=products-loading` | Products loading | 12.1 |
| `?state=products-empty` | Snacks with no products. In design C, Snacks then has no link and no shelf | 12.2, C05.2 |
| `?state=products-error` | Products did not load. "Try again" works | 12.3 |
| `?state=products-error-twice` | Still not loaded after the first "Try again" | 12.3 |
| `?state=sold-out` | Energy Drinks, where Cold Front is sold out | 12.4 |
| `?state=pictures-fail` | Every picture missing | 03.4, 07.5, 08.5, 12.5, 13.5, 14.4, 19.5 |
| `?state=limit` | Ten Slow Ember in the cart. Add one more to see the message | 11.5 |
| `?state=limit,cart-open` | The limit inside the cart | 21.1 |
| `?state=cart-3` or `?state=cart-5` | A cart with three or five items. Add `,cart-open` to open it | 21 |
| `?state=cart-open` | The cart, empty in a new tab | 21.6 |
| `?state=cart-loading` | A saved cart still loading | 23.2 |
| `?state=cart-damaged` | A saved cart with broken parts. Two items remain | 23.4 |
| `?state=storage-blocked` | The browser refuses storage. The cart still works | 23.3 |
| `?state=reviews-loading` | Reviews loading | 16.1 |
| `?state=reviews-none` | No reviews, and no Reviews links | 16.2 |
| `?state=blue-hour-sold-out` | Design B only: Blue Hour sold out, in the scene and on its card | B02.4 |
| `?state=film-missing` | Design C only: no film pictures. Every word and button stands on the plain blue | C04.4 |
| `?state=best-seller-sold-out` | Design C only: Jar Raid sold out, in the film and on its shelf | C03.3 |
| `/anything-else` | Page not found | 25.1 |

- **Real failure of products:** in the browser's developer tools, block `catalog.json` and reload. In design B, the Blue Hour words and button also go.
- **Scene pictures late or missing:** block `/assets/scene/*` or `pack-*`, or slow the network down.
- **Film slow or partly missing:** block `/assets/gym/film/*`, or slow the network down. The nearest picture that arrived is shown.
- **Second picture fails:** block `view-*` (in design C, `pack-*`) and point at a product picture.
- **Newsletter errors:** send an empty field, then `name@`.
- **No JavaScript:** turn JavaScript off in the browser's settings and reload.
- The cart triggers replace the cart saved in that tab. Close the tab to clear it.

## Packages

All are tools for building and testing, from the official npm registry, at fixed versions. None is sent to the browser.

| Package | Version | Licence | Why |
|---|---|---|---|
| sharp | 0.35.6 | Apache-2.0 (includes libvips, LGPL-3.0-or-later) | Makes the web pictures |
| eslint, @eslint/js | 10.17.0, 10.0.1 | MIT | Checks the code |
| html-validate | 11.30.0 | MIT | Checks the finished HTML |
| playwright-core | 1.66.1 | Apache-2.0 | Runs the page in the installed Chrome for tests |
| axe-core | 4.14.1 | MPL-2.0 | Accessibility scan |

**Fonts:** Sora, and for design C Archivo and Martian Mono, all SIL Open Font License 1.1. The licences are in `src/assets/fonts/OFL-LICENSE.txt`, and in `Archivo-OFL.txt` and `MartianMono-OFL.txt` in `src/assets/gym/fonts/`.
**Pictures:** made for this project by the designer, in `03-design/`.
