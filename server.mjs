/* A small web server for this computer only. It serves the finished site in dist/ and nothing else.

   - It listens on 127.0.0.1, so other devices on the network cannot reach it.
   - It answers only when the address bar says localhost or 127.0.0.1. Otherwise another website could point its own name
     at this computer and read the pages.
   - Its security policy allows files from this address only: no outside requests, no inline code, no form submissions, no framing. */
import { spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('./dist', import.meta.url));
const HOST = '127.0.0.1';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

const HEADERS = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'X-Robots-Tag': 'noindex',
  'Cache-Control': 'no-cache',
};

/* The file for an address, or null. The result is always inside dist/. A page's address without its last slash, such as
   /design-b, gives { moved } instead: its right address, built from the folder's own name and never from the visitor's text. */
async function findFile(url) {
  try {
    const { pathname, search } = new URL(url, 'http://localhost'), path = decodeURIComponent(pathname);
    let file = resolve(DIST, `.${path}`);
    if (path.includes('\0') || (file !== DIST && !file.startsWith(DIST + sep))) return null;
    if (path.endsWith('/')) file = join(file, 'index.html');
    let info = await stat(file);
    if (info.isDirectory() && file !== DIST) {
      info = await stat(join(file, 'index.html'));
      return info.isFile() ? { moved: `/${relative(DIST, file).split(sep).map(encodeURIComponent).join('/')}/${search}` } : null;
    }
    return info.isFile() && TYPES[extname(file)] ? { file, info } : null;
  } catch {
    return null;
  }
}

/* With no option, the site answers to localhost and 127.0.0.1. Phone mode (phone.mjs) passes `only`, such as
   "192.168.0.10:4200", and the site then answers to exactly that and nothing else. */
export const createSite = ({ only } = {}) => createServer(async (request, response) => {
  const send = (status, headers = {}, body) => { response.writeHead(status, { ...HEADERS, ...headers }); response.end(body); };
  const host = request.headers.host ?? '';
  if (only ? host !== only : !/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)) return send(403);
  if (request.method !== 'GET' && request.method !== 'HEAD') return send(405, { Allow: 'GET, HEAD' });

  const found = await findFile(request.url), served = found ?? await findFile('/404.html');
  if (served?.moved) return send(301, { Location: served.moved });
  if (!served) return send(404, { 'Content-Type': 'text/plain; charset=utf-8' }, 'The site has not been built yet. Run: npm run build');
  const { file, info } = served, tag = `"${info.size.toString(36)}-${Math.trunc(info.mtimeMs).toString(36)}"`;
  if (found && request.headers['if-none-match'] === tag) return send(304, { ETag: tag });
  response.writeHead(found ? 200 : 404, { ...HEADERS, 'Content-Type': TYPES[extname(file)], 'Content-Length': info.size, ...(found && { ETag: tag }) });
  if (request.method === 'HEAD') return response.end();
  createReadStream(file).on('error', () => response.destroy()).pipe(response);
});

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const first = Number(process.env.PORT) || 4173, site = createSite();
  let port = first;
  site.on('error', error => {   /* the port is in use: try the next few */
    if (error.code === 'EADDRINUSE' && port < first + 10) { port += 1; site.listen(port, HOST); } else { console.error(`Could not start: ${error.message}`); process.exitCode = 1; }
  });
  site.on('listening', () => {
    const address = `http://127.0.0.1:${port}/`;
    console.log(`\n  FitFuel is running at ${address}\n  Only this computer can open it. To stop it, close this window or press Ctrl+C.\n`);
    if (process.argv.includes('--open')) spawn('cmd', ['/c', 'start', '', address], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
  });
  site.listen(port, HOST);
}
