/* Writes the public practice demo into github-demo/: design C alone, from the same source as the local site.

   A GitHub page can stand in any folder, so every address here is relative. Nothing in it says where it will be published.
   The folder always holds exactly what this build writes. It may also be the user's Git folder, so Git's own files are left alone. */
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Linter } from 'eslint';
import page, { policy, rulesWith } from '../src/demo/page.js';
import { codeChanges } from '../src/demo/words.js';
import { notFoundPage } from '../src/demo/not-found.js';
import { LAST } from '../src/pages/design-c/client/film-times.js';
import { documentPage } from '../src/parts/document.js';
import { catalog, filesIn, modulesOf, SRC, stylesOf } from './site.mjs';

const DEMO = fileURLToPath(new URL('../github-demo/', import.meta.url));

/* ---- What goes in ---- */
const files = new Map();   /* name in github-demo/ -> text or picture */

/* /assets/x becomes assets/x, or ../assets/x in a styles file, which counts from its own folder */
const relative = (text, up = '') => text.replace(/(?<=["'`(\s])\/(?=(?:assets|css|js|data)\/)/g, up);

/* The notes in the code are for people who read this project's source. eslint's own parser finds them, so text that only looks like one is safe. */
function withoutNotes(code) {
  const linter = new Linter(), problem = linter.verify(code, [{}]).find(p => p.fatal);
  if (problem) throw new Error(`${problem.message} (line ${problem.line})`);
  let text = '', at = 0;
  for (const { range: [from, to] } of linter.getSourceCode().ast.comments) { text += code.slice(at, from).replace(/[ \t]+$/, ''); at = to; }
  return `${(text + code.slice(at)).replace(/\n{2,}/g, '\n').trim()}\n`;
}

/* The few words and names that the browser code holds. Each must be there exactly once in all of it. */
const found = codeChanges.map(() => 0);
const inDemoWords = code => codeChanges.reduce((text, [approved, demo], i) => { found[i] += text.split(approved).length - 1; return text.replace(approved, () => demo); }, code);

const modules = [...await modulesOf(page.script)];
for (const file of modules) files.set(`js/${file}`, relative(withoutNotes(inDemoWords(await readFile(join(SRC, file), 'utf8')))));
if (found.some(times => times !== 1)) throw new Error('codeChanges in src/demo/words.js does not match the browser code');

/* Styles without the spaces between their parts: they share the line with the first picture */
const tidy = css => css.replace(/\s*([{};])\s*/g, '$1').replace(/: +/g, ':').replaceAll(';}', '}');
files.set('js/demo/returning.js', withoutNotes(await readFile(join(SRC, 'demo/returning.js'), 'utf8')));
files.set('css/demo.css', relative(tidy(await stylesOf(page)), '../'));
files.set('css/no-script.css', relative(await stylesOf({ styles: ['no-script', ...page.noScriptStyles], leanStyles: true }), '../'));
files.set('data/catalog.json', relative(JSON.stringify(catalog().map(p => ({ ...p, secondImage: undefined })))));   /* only design A's cards use a second picture from here */

/* The script that chooses the layout stands inside the page. With the rules in the page too, Chrome would otherwise wait for it before it asks for the styles: 0.6 s on a slow phone. */
const first = 'pages/design-c/client/first.js', firstTag = `<script src="/js/${first}"></script>`, firstScript = withoutNotes(await readFile(join(SRC, first), 'utf8')).trim();
const index = String(documentPage({ ...page, policy: policy(rulesWith(firstScript)), stylesheet: '/css/demo.css', noScriptStyles: '/css/no-script.css', script: `/js/${page.script}`, modules: modules.slice(1).map(m => `/js/${m}`) }));
if (index.split(firstTag).length !== 2) throw new Error('The page does not load first.js exactly once');
/* What the first screen shows comes first. Otherwise the gym picture waits for all the scripts, 2.5 s on a slow phone, and shares the line with a font that only prices use. */
const scriptsLater = text => text.replaceAll('<link rel="modulepreload"', '<link rel="modulepreload" fetchpriority="low"').replace(/<link rel="preload" href="[^"]*martian-mono[^>]*>\n/, '');
files.set('index.html', scriptsLater(relative(index.replace(firstTag, () => `<script>${firstScript}</script>`))));
files.set('404.html', await notFoundPage(withoutNotes));
files.set('README.md', await readFile(join(SRC, 'demo/README.md'), 'utf8'));
files.set('.nojekyll', '');                 /* GitHub then serves the files as they are */
files.set('.gitattributes', '* -text\n');   /* and Git stores them as they are */

/* Only the pictures and fonts that these files name, with the film and the font licences */
const texts = [...files.values()].join('\n'), film = ['d', 'm'].flatMap(shape => Array.from({ length: LAST + 1 }, (_, i) => `assets/gym/film/${shape}/f${String(i).padStart(3, '0')}.webp`));
const named = [...texts.matchAll(/assets\/[\w./-]+\.\w+/g)].map(([name]) => name);
for (const name of new Set([...named, ...film, 'assets/gym/fonts/Archivo-OFL.txt', 'assets/gym/fonts/MartianMono-OFL.txt'])) files.set(name, await readFile(join(SRC, name)));

/* ---- Writing ---- */
for (const [name, content] of files) { await mkdir(dirname(join(DEMO, name)), { recursive: true }); await writeFile(join(DEMO, name), content); }
for (const name of await filesIn(DEMO)) if (!files.has(name) && !name.startsWith('.git/') && name !== 'CNAME') { await unlink(join(DEMO, name)); console.log(`Removed an old file: ${name}`); }

const sizes = [...files].map(([name, content]) => [Buffer.byteLength(content), name]).sort((a, b) => b[0] - a[0]);
console.log(`github-demo/: ${files.size} files, ${(sizes.reduce((sum, [size]) => sum + size, 0) / 1e6).toFixed(1)} MB. Largest: ${sizes[0][1]}, ${Math.round(sizes[0][0] / 1000)} kB`);
