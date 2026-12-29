import assert from 'node:assert/strict';
import { it } from 'node:test';
import { looksLikeEmail } from '../../src/client/email.js';

it('accepts ordinary addresses', () => {
  for (const good of ['name@example.com', 'first.last+gym@mail.example.co.uk', "o'neil@example.org", 'n@ex.io', 'josé@example.com']) assert.ok(looksLikeEmail(good), good);
});

it('refuses text that is not in email format (17.3)', () => {
  for (const bad of ['', 'name', 'name@', '@example.com', 'name@example', 'name@example.', 'name@.com', 'name@example..com', 'name@example.c', 'na me@example.com', 'a@b@example.com']) assert.ok(!looksLikeEmail(bad), bad);
});

it('refuses script tags (N15.4)', () => {
  for (const bad of ['<script>alert(1)</script>', '<script>alert(1)</script>@example.com', '"><img src=x onerror=alert(1)>@example.com']) assert.ok(!looksLikeEmail(bad), bad);
});

it('is quick with very long hostile text', () => {
  const start = performance.now();
  for (const bad of ['a@' + 'a.'.repeat(200_000), 'a@' + '.'.repeat(400_000), 'a'.repeat(400_000)]) assert.ok(!looksLikeEmail(bad));
  assert.ok(performance.now() - start < 50);
});
