import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({ configFile: false, envDir: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
after(() => vite.close());
const { buildModel } = await vite.ssrLoadModule('/src/data/model.ts');
const { formatOf, feedbackFor, pageOf, replyWeeks } = await vite.ssrLoadModule('/src/data/overview.ts');
const { needsOk, upcoming } = await vite.ssrLoadModule('/src/data/derive.ts');
const now = new Date('2026-12-28T06:00:00Z'); // Monday in London, Sunday in Los Angeles.

test('only the two selected boards opt in, preserving different approval modes', () => {
  const model = slug => buildModel(slug, { board: { review_mode: slug !== 'risedtc-com', queue: [{ id: 'a' }, { id: 'b' }] },
    slot: { approved: ['a'] } }, now);
  const rise = model('risedtc-com');
  const swish = model('swishdm-live');
  assert.equal(swish.theme.edition, 'swish');
  assert.equal(rise.theme.edition, 'rise');
  assert.deepEqual(needsOk(swish, p => p.status).map(p => p.id), ['b']);
  assert.deepEqual(rise.posts.map(p => p.status), ['buffer', 'buffer']);
  assert.equal(model('arch-agency').theme.edition, undefined);
  assert.equal(model('preview').theme.edition, undefined);
});

test('the first slot uses the schedule override, never an overdue, pulled or unapproved post', () => {
  const m = buildModel('swishdm-live', { board: { review_mode: true, queue: [
    { id: 'a', scheduled_at: '2026-12-28T06:03:00Z' }, { id: 'b', scheduled_at: '2026-12-28T06:01:00Z' },
    { id: 'c', scheduled_at: '2026-12-28T06:02:00Z' }, { id: 'd', scheduled_at: '2026-12-28T04:00:00Z' },
    { id: 'e', scheduled_at: '2026-12-28T06:04:00Z' }, { id: 'f', scheduled_at: '2026-12-29T06:00:00Z' },
  ] }, schedule: { a: '2027-01-15T13:00:00Z' }, slot: { approved: ['a','b','d','e','f'], removed: ['b'] } }, now);
  assert.deepEqual(upcoming(m, p => p.id === 'e' ? 'archived' : p.status, m.asOf).map(p => p.id), ['f','a']);
});

test('an incomplete local week is excluded, a missing week is distinct from zero', () => {
  const board = { outreach_truth: { replied_weekly: [
    { week_monday: '2026-11-30', people: 3 }, { week_monday: '2026-12-14', people: 0 },
    { week_monday: '2026-12-21', people: 4 }, { week_monday: '2026-12-28', people: 1 },
  ] } };
  const counts = slug => replyWeeks(buildModel(slug, { board }, now), now).map(d => d.value);
  assert.deepEqual(counts('risedtc-com'), [3, undefined, 0]);
  assert.deepEqual(counts('swishdm-live'), [3, undefined, 0, 4]);
  assert.deepEqual(replyWeeks(buildModel('risedtc-com', { board: {} }, now), now), []);
});

test('count only unresolved roots and include mentions on visible replies', () => {
  const comments = [
    { ref: 'draft', id: 'root', mentions: [] }, { ref: 'draft', id: 'reply', parent: 'root', mentions: ['Author'] },
    { ref: 'other', id: 'done', mentions: ['Author'] }, { ref: 'other', id: 'orphan', parent: 'hidden', mentions: ['Author'] },
  ];
  const resolved = c => c.id === 'done';
  assert.deepEqual([...feedbackFor(comments, resolved, 'Author')], [['draft', { open: 1, mentioned: true }]]);
  assert.equal(feedbackFor(comments, resolved).get('draft').mentioned, false);
  assert.equal(feedbackFor(comments, () => false, 'Author').get('other').open, 1);
});

test('the final short page and the filter after a refresh stay reachable', () => {
  const list = Array.from({ length: 22 }, (_, i) => i);
  assert.deepEqual(pageOf(list, 5, 4).shown, [20,21]);
  assert.deepEqual(pageOf(list.slice(0,2), 5, 4).shown, [0,1]);
  assert.deepEqual(pageOf([], 1, 4).shown, []);
});

test('post filters classify a portrait with playback as a video, and photos attached to text as images', () => {
  assert.equal(formatOf({ style: 'text' }), 'Text');
  assert.equal(formatOf({ style: 'text', image: 'portrait' }), 'Image');
  assert.equal(formatOf({ style: 'video', image: 'portrait' }), 'Video');
  assert.equal(formatOf({ kind: 'carousel', image: 'cover' }), 'Carousel');
});
