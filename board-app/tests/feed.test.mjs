import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({ configFile: false, envDir: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
after(() => vite.close());
const { feedOpening, moreLabel } = await vite.ssrLoadModule('/src/data/feed.ts');

test('a short post does not get a more button', () => {
  const body = 'The first line.\n\nThe last line.';
  assert.equal(feedOpening(body, () => true), body);
  assert.equal(feedOpening('', () => false), '');
});

test('the preview fits the link beside the last visible words and respects blank lines', () => {
  const body = 'First line.\n\nThis is the next paragraph.\n\nLast.';
  const fit = text => text.split('\n').reduce((rows, line) => rows + Math.max(1, Math.ceil(line.length / 19)), 0) <= 3;
  const intro = feedOpening(body, fit);
  assert.equal(intro, 'First line.\n\nThis is the');
  assert.ok(fit(intro + ' ' + moreLabel));
  assert.equal(feedOpening(body, text => text.split('\n').length <= 2), 'First line.');
});

test('long unbroken strings and emoji do not leave a broken partial character', () => {
  const family = '👨‍👩‍👧‍👦';
  const intro = feedOpening(family.repeat(12), text => text.length <= family.length * 2 + 8);
  assert.equal(intro, family.repeat(2));
  assert.equal(feedOpening('a'.repeat(80), text => text.length <= 18), 'a'.repeat(12));
});
