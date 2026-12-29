/* Writes the finished site into dist/. There is nothing to configure: every folder in src/pages that has a page.js is a page. */
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { documentPage } from '../src/parts/document.js';
import { catalog, filesIn, modulesOf, SRC, styleFile, stylesOf } from './site.mjs';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));

const written = new Set();
const prepare = async file => { written.add(file); await mkdir(dirname(join(DIST, file)), { recursive: true }); return join(DIST, file); };
const write = async (file, text) => writeFile(await prepare(file), text);

async function copyFolder(from, to) {
  for (const file of await filesIn(join(SRC, from))) await copyFile(join(SRC, from, file), await prepare(`${to}/${file}`));
}

await copyFolder('assets', 'assets');
await write('data/catalog.json', JSON.stringify(catalog()));
await write('css/no-script.css', await readFile(styleFile('no-script'), 'utf8'));

for (const folder of await readdir(join(SRC, 'pages'))) {
  const { default: page } = await import(new URL(`../src/pages/${folder}/page.js`, import.meta.url));
  await write(`css/${folder}.css`, await stylesOf(page));

  if (page.noScriptStyles) await write(`css/${folder}-no-script.css`, `${await readFile(styleFile('no-script'), 'utf8')}\n${await readFile(styleFile(page.noScriptStyles), 'utf8')}`);

  let modules = [];
  if (page.script) {
    modules = [...await modulesOf(page.script)];
    for (const file of modules) await write(`js/${file}`, await readFile(join(SRC, file), 'utf8'));
    await copyFolder(`pages/${folder}/client`, `js/pages/${folder}/client`);   /* also parts loaded on demand */
  }
  await write(page.file, String(documentPage({ ...page, stylesheet: `/css/${folder}.css`, noScriptStyles: page.noScriptStyles && `/css/${folder}-no-script.css`, script: page.script && `/js/${page.script}`, modules: modules.slice(1).map(m => `/js/${m}`) })));
  console.log(`dist/${page.file}`);
}

/* The build overwrites and never deletes. It names files left over from an earlier build, so that a person can remove them. */
for (const file of await filesIn(DIST)) if (!written.has(file)) console.warn(`Left over from an earlier build: dist/${file}`);
