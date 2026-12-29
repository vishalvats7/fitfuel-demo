import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readdirSync, readFileSync } from 'node:fs';
import { request } from 'node:http';
import { after, before, describe, it } from 'node:test';
import { pickAddress } from '../../phone.mjs';
import { createSite } from '../../server.mjs';

const PHONE = '192.168.0.10:4200';

/* Sends the path exactly as written. fetch would tidy "../" away before it reached the server. */
const ask = (port, path, { method = 'GET', host = PHONE } = {}) => new Promise((done, fail) => {
  request({ port, path, method, host: '127.0.0.1', headers: { host }, setHost: false }, response => {
    let body = '';
    response.setEncoding('latin1').on('data', part => { body += part; }).on('end', () => done({ status: response.statusCode, headers: response.headers, body }));
  }).on('error', fail).end();
});

describe('phone mode: what the server answers', () => {
  let site, port;
  before(async () => { site = createSite({ only: PHONE }).listen(0, '127.0.0.1'); await once(site, 'listening'); ({ port } = site.address()); });
  after(() => { site.close(); site.closeAllConnections(); });

  it('serves the page at the chosen address, with the security headers', async () => {
    const page = await ask(port, '/');
    assert.equal(page.status, 200);
    assert.match(page.body, /<!doctype html>/i);
    assert.match(page.headers['content-security-policy'], /default-src 'none'.*form-action 'none'/);
    assert.equal(page.headers['x-content-type-options'], 'nosniff');
    assert.equal(page.headers['access-control-allow-origin'], undefined);
  });

  it('refuses every other host', async () => {
    for (const host of ['', 'evil.example', '192.168.0.10', '192.168.0.10:80', '192.168.0.11:4200', '192.168.0.10:4200.evil.example', '8.8.8.8:4200', '0.0.0.0:4200', 'localhost:4200', '127.0.0.1:4200']) {
      const answer = await ask(port, '/', { host });
      assert.equal(answer.status, 403, host);
      assert.equal(answer.body, '', host);
    }
  });

  it('refuses everything but GET and HEAD', async () => {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) assert.equal((await ask(port, '/', { method })).status, 405, method);
    const head = await ask(port, '/', { method: 'HEAD' });
    assert.deepEqual([head.status, head.body], [200, '']);
  });

  it('never leaves dist/', async () => {
    for (const path of ['/../server.mjs', '/../package.json', '/..%2fpackage.json', '/..%5cpackage.json', '/%2e%2e/%2e%2e/STATUS.md', '/css/../../README.md', '/C:/Windows/win.ini', '//127.0.0.1/c$/Windows/win.ini', '/index.html%00.txt', '/index.html::$DATA']) {
      const answer = await ask(port, path);
      assert.equal(answer.status, 404, path);
      assert.match(answer.body, /Page not found/, path);
    }
  });

  it('lists no folder', async () => {
    for (const path of ['/assets', '/assets/', '/assets/img/', '/css/', '/js/', '/data/']) assert.equal((await ask(port, path)).status, 404, path);
  });

  it('serves design B in the same way', async () => {
    assert.equal((await ask(port, '/design-b/')).status, 200);
    assert.equal((await ask(port, '/design-b/', { host: 'evil.example' })).status, 403);
    assert.equal((await ask(port, '/design-b', { host: 'evil.example' })).status, 403);
  });
});

describe("a page's address without its last slash", () => {
  for (const [mode, options, host] of [['ordinary mode', {}, 'localhost'], ['phone mode', { only: PHONE }, PHONE]]) {
    it(`goes to the right address in ${mode}, and never to another site`, async t => {
      const site = createSite(options).listen(0, '127.0.0.1');
      t.after(() => { site.close(); site.closeAllConnections(); });
      await once(site, 'listening');
      const { port } = site.address(), get = path => ask(port, path, { host });
      const moved = await get('/design-b');
      assert.deepEqual([moved.status, moved.headers.location, moved.body], [301, '/design-b/', '']);
      assert.match(moved.headers['content-security-policy'], /default-src 'none'/);
      assert.equal((await get('/design-b?state=cart-3,cart-open')).headers.location, '/design-b/?state=cart-3,cart-open');
      for (const path of ['//evil.example/design-b', '/\\evil.example/design-b', '/design-b%0d%0aX-Bad:1', '/design-b/..%2f..%2f04-code', '/%2e%2e/dist/design-b', '/design-b?%0d%0aX-Bad:1', '/design-b%5c', '/assets', '/assets/img', '/js']) {
        const { status, headers } = await get(path);
        assert.ok([200, 301, 404].includes(status), path);
        assert.equal(headers['x-bad'], undefined, path);
        if (status === 301) assert.match(headers.location, /^\/design-b\/(\?.*)?$/i, path);
      }
      assert.equal((await get('/assets')).status, 404);
    });
  }
});

describe('the ordinary mode is unchanged', () => {
  it('still refuses a private address', async t => {
    const site = createSite().listen(0, '127.0.0.1');
    t.after(() => { site.close(); site.closeAllConnections(); });
    await once(site, 'listening');
    const { port } = site.address();
    assert.equal((await ask(port, '/', { host: `127.0.0.1:${port}` })).status, 200);
    assert.equal((await ask(port, '/')).status, 403);
  });
});

describe('phone mode: which address it uses', () => {
  const v4 = (address, mac = '40:ae:30:00:00:01') => [{ family: 'IPv4', address, mac, internal: false }];
  const chosen = adapters => pickAddress(adapters).chosen?.address;

  it('uses private addresses only', () => {
    for (const address of ['10.0.0.5', '172.16.0.5', '172.31.255.5', '192.168.1.5']) assert.equal(chosen({ 'Wi-Fi': v4(address) }), address);
    for (const address of ['8.8.8.8', '172.15.0.5', '172.32.0.5', '192.169.1.5', '100.64.0.5', '169.254.7.7', '127.0.0.1', '0.0.0.0']) assert.equal(chosen({ 'Wi-Fi': v4(address) }), undefined, address);
    assert.equal(chosen({ 'Wi-Fi': [{ family: 'IPv6', address: 'fd00::5', mac: '40:ae:30:00:00:01', internal: false }] }), undefined);
    assert.equal(chosen({}), undefined);
  });

  it('prefers Wi-Fi, then a cable, and never a virtual adapter', () => {
    const wsl = v4('172.20.0.1', '00:15:5d:00:00:01'), box = v4('192.168.56.1', '0a:00:27:00:00:01');
    const all = { 'vEthernet (WSL)': wsl, 'Ethernet 2': box, Tailscale: v4('10.9.0.1'), 'Local Area Connection* 3': v4('192.168.137.1'), Ethernet: v4('192.168.1.6'), 'Wi-Fi': v4('192.168.1.5') };
    const { chosen: best, others } = pickAddress(all);
    assert.equal(best.address, '192.168.1.5');
    assert.deepEqual(others.map(a => a.address), ['172.20.0.1', '192.168.56.1', '10.9.0.1', '192.168.137.1', '192.168.1.6']);
    assert.equal(chosen({ 'Ethernet 2': box, Ethernet: v4('192.168.1.6') }), '192.168.1.6');
    assert.equal(chosen({ 'vEthernet (WSL)': wsl, 'Ethernet 2': box }), undefined);
  });
});

/* Over Wi-Fi the page is plain http, where browsers switch these features off. They would work in every other test. */
describe('the page over plain http', () => {
  const DIST = new URL('../../dist/', import.meta.url);
  it('uses no feature that needs https or localhost', () => {
    for (const file of readdirSync(DIST, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && /\.(html|js|css)$/.test(f.name))) {
      const text = readFileSync(`${file.parentPath}/${file.name}`, 'utf8');
      assert.doesNotMatch(text, /crypto\.(subtle|randomUUID)|navigator\.(clipboard|share|serviceWorker|mediaDevices|geolocation|wakeLock|storage|locks|credentials)|\bcaches\.|new Notification|showOpenFilePicker|audioWorklet|upgrade-insecure-requests|localhost|127\.0\.0\.1/, file.name);
    }
  });
});
