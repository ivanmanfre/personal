import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({ configFile: false, envDir: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
after(() => vite.close());
const { formatFeedback, quoteLine, readFeedback, mediaPoint, pointOnMedia, videoTime, reviewState, nextInReview } = await vite.ssrLoadModule('/src/data/feedback.ts');
const { parseNote } = await vite.ssrLoadModule('/src/data/model.ts');
const { pinsOf } = await vite.ssrLoadModule('/src/data/review.ts');
const { feedbackFor } = await vite.ssrLoadModule('/src/data/overview.ts');

test('a change request on a repeated paragraph round-trips through the existing comment format', () => {
  const body = 'Opening\n\nKeep this\nKeep this';
  const target = quoteLine(body, 3);
  const saved = parseNote(formatFeedback('Tighten this one.', { request: true, target }));
  assert.equal(saved.occ, 2);
  assert.equal(saved.quote, 'Keep this');
  const pins = pinsOf([{ id: 'one', ...saved }], body, null, () => false);
  assert.equal(pins.get('one').key, 'l3');
  assert.deepEqual(readFeedback(saved.text), { request: true, media: undefined, message: 'Tighten this one.' });
});

test('a normal comment leaves the approval decision open', () => {
  const plain = 'The price looks right.\n\n@Editor thanks!';
  assert.equal(formatFeedback(plain, {}), plain);
  assert.equal(readFeedback(plain).request, false);
  assert.equal(readFeedback('Changes requested last week').request, false);
  assert.equal(readFeedback('On the image we discussed').media, undefined);
});

test('media targets retain a slide, a relative point, or a video time', () => {
  const media = pointOnMedia('On slide 3', .512, .117);
  const parsed = readFeedback(formatFeedback('Move the label.', { request: true, target: { media } }));
  assert.equal(parsed.message, 'Move the label.');
  assert.equal(parsed.request, true);
  assert.deepEqual(mediaPoint(parsed.media), { label: 'On slide 3', x: 51, y: 12 });
  assert.equal(mediaPoint('On slide 1 · 101% across, 10% down'), undefined);
  assert.equal(pointOnMedia('On the image', -1, 1.4), 'On the image · 0% across, 100% down');
  assert.equal(readFeedback(formatFeedback('Trim here.', {target: {media: videoTime(189.4)}})).media, 'Video at 3:09');
});

test('only confirmed open requests count, and replying does not create a second decision', () => {
  const c = { id: 'root', ref: 'p', text: formatFeedback('Fix', {request: true}), mentions: [] };
  const reply = { ...c, id: 'reply', parent: 'root' };
  const info = (root, closed = false) => feedbackFor([root, reply], () => closed).get('p');
  assert.equal(info(c).requested, true);
  assert.equal(info(c).open, 1);
  assert.equal(info(c, true), undefined);
  assert.equal(info({ ...c, id: 'tmp-post' }).requested, undefined);
  assert.equal(info({ ...c, text: 'Plain comment' }).requested, undefined);
});

test('the review reflects actual approvals, a rejected save, a resolved request and missing drafts', () => {
  const p = {status: 'needs_ok'};
  const state = (post, request = false) => reviewState(post, p => p.status, request, false);
  assert.equal(state(p), 'pending');
  assert.equal(state({...p,status:'approved'}, true), 'approved');
  assert.equal(state(p, true), 'requested');
  assert.equal(state(p), 'pending');
  assert.equal(state({...p,status:'scheduled'}), 'unavailable');
  assert.equal(state(undefined), 'unavailable');
});

test('starting in the middle wraps past approved, deferred and requested posts', () => {
  assert.equal(nextInReview(['later','pending','approved','pending','requested'],3),1);
  assert.equal(nextInReview(['pending','unavailable','pending'],0),2);
  assert.equal(nextInReview(['pending','later','approved'],0),-1);
  assert.equal(nextInReview(['pending'],0),-1);
});
