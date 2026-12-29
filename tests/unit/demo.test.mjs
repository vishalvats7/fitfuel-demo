/* The public practice demo in github-demo/: what is in it, and that it works in any folder. Run `npm run build:demo` first. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, posix, relative, sep } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { LAST } from '../../src/pages/design-c/client/film-times.js';

const DEMO = fileURLToPath(new URL('../../github-demo/', import.meta.url));
const names = readdirSync(DEMO, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => relative(DEMO, `${f.parentPath}/${f.name}`).split(sep).join('/')).filter(n => !n.startsWith('.git/') && n !== 'CNAME');
const read = name => readFileSync(DEMO + name, 'utf8').replace(/;base64,[\w+/=]+/g, '');   /* without the letters of an embedded font or picture */
const texts = names.filter(n => /\.(html|css|js|json|md)$/.test(n)), page = read('index.html'), all = texts.map(read).join('\n');
const visible = page.replace(/<script[\s\S]*?<\/script>|<[^>]+>/g, ' ').replaceAll('&#39;', "'").replace(/\s+/g, ' ');
const demoCopy = readFileSync(new URL('../../../02-copy/github-demo.md', import.meta.url), 'utf8').replaceAll('**', '').replaceAll('\\|', '|');

describe('the public demo', () => {
  it('has only relative addresses, and each names a file that is there, letter for letter', () => {
    const there = new Set(names), film = n => n.replace(/film\/([dm])$/, 'film/$1/f000.webp');
    for (const name of texts.filter(n => n !== '404.html' && n !== 'README.md')) {
      const text = read(name);
      assert.doesNotMatch(text, /(^|["'`(\s,=])\/(?!\/|\*)[a-z][\w-]*\//im, `${name} has an address that starts at the top of the site`);
      for (const [, up, path] of text.replace(/^import .*$/gm, '').matchAll(/(\.\.\/)?((?:assets|css|js|data)\/[\w./-]+\.\w+)/g)) {
        assert.equal(Boolean(up), name.startsWith('css/'), `${name}: ${path}`); assert.ok(there.has(film(path)), `${name} asks for ${path}`);
      }
      for (const [, path] of text.matchAll(/(?:from|import\()\s*['"](\.[^'"]+)['"]/g)) assert.ok(there.has(posix.join(dirname(name), path)), `${name} imports ${path}`);
    }
    assert.match(read('js/pages/design-c/client/film.js'), /'assets\/gym\/film'/); assert.match(read('js/client/catalog.js'), /fetch\('data\/catalog\.json'\)/);
  });
  it('holds nothing else: no other design, test trigger, project document or note about this computer', () => {
    const named = new Set([...all.matchAll(/assets\/[\w./-]+\.\w+/g)].map(([n]) => n));
    const expected = n => named.has(n) || texts.includes(n) || /^assets\/gym\/film\/[dm]\/f\d{3}\.webp$|-OFL\.txt$|^\.(nojekyll|gitattributes)$/.test(n);
    assert.deepEqual(names.filter(n => !expected(n)), []);
    assert.deepEqual(names.filter(n => /test|design-b|home|scene|\.map$|robots|package/i.test(n)), []);
    assert.doesNotMatch(all, /design[- ][ab]\b|blue hour concept|test-states|testState|this computer|private and local|localhost|127\.0\.0|PRD|CLAUDE|STATUS\.md|F:\\|C:\\|Users[\\/]|scrolltide|ai[- ]studio/i);
    assert.doesNotMatch(all, /[\w.]+@(?!example\.com)[\w-]+\.[a-z]{2,}/i, 'an email address');
    for (const shape of ['d', 'm']) assert.equal(names.filter(n => n.startsWith(`assets/gym/film/${shape}/`)).length, LAST + 1);
    for (const font of ['Archivo', 'MartianMono']) assert.match(read(`assets/gym/fonts/${font}-OFL.txt`), /SIL OPEN FONT LICENSE/i);
  });
  it('says what it is, in the agreed words', () => {
    for (const text of ['Practice project. Products, prices, nutrition and reviews are invented.', 'This is a practice project. The products, prices, nutrition amounts and reviews are invented, and nothing here is for sale.',
      "This page uses no cookies or trackers. Your cart stays in this browser tab. GitHub hosts the page and logs visitors' IP addresses for security.", "This form is a demo. It doesn't send or save your email address, and you won't be signed up.", 'Test the form', 'Turn on JavaScript to test the form.',
      "This is a practice project, so there's no checkout.", 'These reviews are invented for this practice project.', 'Try the newsletter form.', 'Prices and nutrition amounts are invented.',
      'This practice homepage shows snacks, protein bars and energy drinks for gym-goers, fitness enthusiasts and people who care about what they eat.']) {
      assert.ok(visible.includes(text) || visible.replaceAll(/ ([.,])/g, '$1').includes(text), `not on the page: ${text}`); assert.ok(demoCopy.includes(text), `not in 02-copy: ${text}`);
    }
    assert.ok(visible.includes('Not connected with any real company or brand that uses a similar name.'));
    assert.ok(visible.trimStart().startsWith('FitFuel Homepage | Practice Project'));
    const done = "The form works. Your address wasn't sent or saved, and you're not signed up."; assert.ok(demoCopy.includes(done) && read('js/data/messages.js').includes(done));
    assert.doesNotMatch(all, /You're in\.|We sell|isn't available yet|join the FitFuel newsletter|Get FitFuel in your/);
  });
  it('is hidden from search engines, allows only its own files, and sends no address of the page on', () => {
    for (const name of ['index.html', '404.html']) { assert.match(read(name), /<meta name="robots" content="noindex">/); assert.match(read(name), /<meta name="referrer" content="no-referrer">/); }
    const rules = text => text.match(/Security-Policy" content="([^"]+)"/)[1].replaceAll('&#39;', "'");
    const inside = [...readFileSync(`${DEMO}index.html`, 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code]) => code); assert.equal(inside.length, 1, 'only the script that chooses the layout stands in the page');
    assert.equal(rules(page), `default-src 'none'; script-src 'self' 'sha256-${createHash('sha256').update(inside[0]).digest('base64')}'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'`);
    assert.doesNotMatch(page, /<script src=/, 'nothing holds up the search for the styles: with rules in the page, Chrome looks no further than the first script it must wait for');
    assert.doesNotMatch(rules(read('404.html')), /unsafe|https?:|\*/);
    assert.ok(page.indexOf('Security-Policy') < page.indexOf('<link'), 'the rules come before anything is fetched');
    assert.deepEqual([...new Set([...all.matchAll(/https?:\/\/[^\s"'<>)]+/g)].map(([u]) => u))].filter(u => u !== 'http://www.w3.org/2000/svg'), ['https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages']);
  });
  it('fetches what the first screen shows before the scripts (D08.1)', () => {
    const links = [...page.matchAll(/<link rel="modulepreload"[^>]*>/g)].map(([tag]) => tag); assert.ok(links.length > 15 && links.every(tag => tag.includes('fetchpriority="low"')));
    assert.match(page, /film\/d\/f000\.webp"[^>]*fetchpriority="high"/); assert.deepEqual([...page.matchAll(/rel="preload" href="[^"]*\/([\w-]+)\.woff2"/g)].map(([, name]) => name), ['archivo-early-normal', 'archivo-early-italic']);
  });
  it('keeps the cart under its own name', () => { assert.ok(all.includes("'fitfuel-demo-cart'")); assert.doesNotMatch(all, /'fitfuel-cart'/); });
  it('is well inside what GitHub allows: every file under 1 MB, all of it under 100 MB', () => {
    const sizes = names.map(n => statSync(DEMO + n).size); assert.ok(Math.max(...sizes) < 1e6 && sizes.reduce((a, b) => a + b, 0) < 100e6);
  });
});
