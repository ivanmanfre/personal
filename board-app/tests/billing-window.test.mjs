// Run with node --test tests/*.test.mjs from board-app. Load the real TS model with Vite.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({ configFile: false, envDir: false, server: { middlewareMode: true, hmr: false, watch: null } });
after(() => vite.close());
const { buildModel } = await vite.ssrLoadModule('/src/data/model.ts');

function model(month, slug = 'risedtc-com', now = '2026-12-22T18:00:00Z') {
  const booked = [
    { name: 'Last cycle', booked_at: '2026-11-24T04:59:59Z' },
    { name: 'First', booked_at: '2026-11-24T05:00:00Z' },
    { name: 'Latest', booked_at: '2026-12-17T19:00:00Z' },
  ];
  const board = { outreach_truth: { booked, month, replied_7d: [
    { name: 'Last cycle', last_reply_at: '2026-12-21T21:00:00Z', reply_intent: 'neutral' },
  ] } };
  return buildModel(slug, { board }, new Date(now));
}

const period = {
  window_start: '2026-11-24', next_report: '2026-12-24', time_zone: 'America/New_York',
  invites: 20, accepted: 8, replies: 4, booked: 2,
  by_week: [
    { start: '2026-11-24', end: '2026-12-01', invites: 10, accepted: 5, replies: 3, booked: 1 },
    { start: '2026-12-01', end: '2026-12-08', invites: 5, accepted: 0, replies: 0, booked: 0 },
    { start: '2026-12-08', end: '2026-12-15', invites: 1, accepted: 0, replies: 0, booked: 0 },
    { start: '2026-12-15', end: null, invites: 4, accepted: 3, replies: 2, booked: 1 },
  ],
};

test('the headline, booking drawer, people and funnel share the billing boundary', () => {
  const m = model(period);
  assert.equal(m.window.short, 'since 24 Nov');
  assert.equal(m.results.bookedCount, 2);
  assert.deepEqual(m.results.booked.map(p => p.name), ['Latest', 'First']);
  assert.equal(m.people.filter(p => p.kind === 'booked').length, 2);
  assert.equal(m.results.positive.length, 2);
  assert.equal(m.inWindow('2026-12-24T05:00:00Z'), false);
});

test('repeat replies count once per period and weekly rows are only a breakdown', () => {
  assert.equal(model(period).results.repliedCount, 4);
  const m = model({ ...period, by_week: period.by_week.slice(-1) });
  assert.deepEqual(m.funnel.steps.map(s => s.value), [20, 8, 4, 2]);
  assert.equal(m.results.bookedCount, 2);
});

test('renewal clears prior names and counts even before the first weekly row', () => {
  const m = model({ ...period, window_start: '2026-12-24', next_report: '2027-01-24',
    invites: 0, accepted: 0, replies: 0, booked: 0, by_week: [] }, 'risedtc-com', '2026-12-24T05:00:00Z');
  assert.equal(m.window.start, '2026-12-24');
  assert.equal(m.results.bookedCount, 0);
  assert.deepEqual(m.results.booked, []);
  assert.deepEqual(m.people, []);
});

test('other boards retain their own month and weekly fallback', () => {
  const m = model({ window_start: '2026-12-18', replies: 3, booked: 0 }, 'arch-agency');
  assert.equal(m.window.kind, 'month');
  assert.equal(m.results.repliedCount, 3);
  assert.equal(m.people.filter(p => p.kind === 'booked').length, 3);
  assert.equal(model(null, 'swishdm-live').window.kind, 'week');
});

test('while a renewal is pending, show the closed range and exclude the next cycle', () => {
  const m = model(period, 'risedtc-com', '2026-12-24T05:01:00Z');
  assert.equal(m.window.label, '24 Nov to 23 Dec');
  assert.equal(m.inWindow('2026-12-24T04:59:59Z'), true);
  assert.equal(m.inWindow('2026-12-24T05:00:00Z'), false);
});
