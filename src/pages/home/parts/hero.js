/* S3 Hero: the words are the bag. Packs stand behind the letters. */
import { copy } from '../../../data/copy.js';
import { BEST_SELLERS } from '../../../data/products.js';
import { html } from '../../../parts/html.js';
import { picture } from '../../../parts/picture.js';

const words = copy.hero;

/* `sizes` is each pack's largest width on phones, on squarer windows and on wide windows (styles/hero.css).
   Packs that phones do not show are lazy: the browser then never downloads them there. */
const pack = (name, id, sizes, lazy = false) => html`<span class="hero__pack hero__pack--${name}">${picture(`hero-${id}`, { sizes, lazy })}</span>`;
const EMBER = 'slow-ember-chickpeas', emberSizes = '(max-width: 599px) 32vw, (max-aspect-ratio: 29/20) 19vw, 17vw';

export const hero = () => html`<section class="hero" aria-labelledby="hero-title">
<div class="hero__stage">
<h1 class="hero__title" id="hero-title"><span class="hero__line-1">${words.heading.first}</span> <span class="hero__line-2"><b>${words.heading.second[0]}</b> <b>${words.heading.second[1]}</b></span></h1>
<div class="hero__packs" role="img" aria-label="${words.imageAlt}"><div class="hero__slot hero__slot--gym">${pack('ember', EMBER, emberSizes)}${pack('sunday', 'sunday-drive-protein-bars', '(max-width: 599px) 31vw, (max-aspect-ratio: 29/20) 23vw, 15vw')}${pack('blue', 'blue-hour-energy-drink', '(max-width: 599px) 21vw, (max-aspect-ratio: 29/20) 13vw, 9vw')}${pack('tent', 'tent-flap-trail-mix', '16vw', true)}</div><div class="hero__slot hero__slot--bag">${pack('sunset', 'second-sunset-energy-drink', '13vw', true)}${pack('ember', EMBER, emberSizes, true)}</div></div>
</div>
<div class="hero__foot"><p class="hero__sentence">${words.sentence}</p><a class="btn" href="#products" data-filter-link="${BEST_SELLERS}">${words.button}</a><p class="hero__tagline">${copy.tagline.join(' ')}</p></div>
</section>`;
