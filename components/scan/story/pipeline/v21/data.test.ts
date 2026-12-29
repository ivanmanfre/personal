import { describe, expect, it } from 'vitest';
import type { JourneyFixture } from '../../../../dev/scan-walkthrough/journey/model';
import type { StoryEdition } from '../../types';
import { SEPARATE_CHANNELS_START, usesSeparateChannels, servesPipeline } from '../release';
import { type Signal } from '../research';
import { outsideSignals, outsideSample, publications, scannedImage, hasLetter, usable } from './data';

const e = {
  brand: 'North',
  buyerRole: 'Owners of plumbing companies',
  contentHeading: 'Reach plumbing businesses planning their next branch.',
  contentWhy: 'Help plumbing contractors choose a location.',
  magnet: 'Branch cost worksheet',
  keyword: 'BRANCH',
  magnetPost: 'Compare the cost of running a new branch in two different locations.',
  resource: { title: 'Branch cost worksheet', options: [{ title: 'Cost per location' }] },
  post: 'How much of the day do your vans spend moving between jobs?',
  plainPost: 'Our crews lose time at pickup. Here is the change we made at the depot.',
  slides: [
    { title: 'A depot near the next job', body: 'Map the distance.' },
    { title: 'Travel time', body: 'Check all locations.' },
  ],
  segments: [{ label: 'Plumbing contractors', note: 'Owners planning their fleet.' }],
  subject: 'Busy branches',
  email: 'Read the branch report.',
} as unknown as StoryEdition;
const signal: Signal = {
  name: 'Reader',
  source: 'competitor',
  role: 'Founder',
  headline: 'Plumbing contractor',
  author: 'Trade Journal',
  company: 'South',
  reason: 'Owns a plumbing company',
  date: '2026-12-23',
  dateKind: 'post',
  how: 'liked',
  postExcerpt: 'How plumbing contractors plan the next depot location.',
  postUrl: 'https://www.linkedin.com/posts/trades_locations-activity-7530922271683526656-abc?trk=feed',
};
const fixture = (rows: Signal[] = [signal]) =>
  ({
    founder: { name: 'Publisher', company: 'North' },
    source: { capturedOn: '2026-12-28' },
    hero: { count: { own: 1, outside: rows.length }, rows, checked: { people: 9, passed: 1 } },
    audience: { existing_clients: [{ name: 'Current Client' }] },
  }) as unknown as JourneyFixture;
describe('production selection', () => {
  it('keeps legacy, team, disabled and unapproved scans separate at the UTC cutover', () => {
    const time = Date.parse(SEPARATE_CHANNELS_START);
    expect(usesSeparateChannels(new Date(time - 1).toISOString())).toBe(false);
    expect(usesSeparateChannels(SEPARATE_CHANNELS_START)).toBe(true);
    expect(usesSeparateChannels(undefined)).toBe(false);
    expect(usesSeparateChannels('invalid')).toBe(false);
    expect(servesPipeline(true, SEPARATE_CHANNELS_START, 'main', 'approved')).toBe(true);
    expect(servesPipeline(true, SEPARATE_CHANNELS_START, 'team', 'approved')).toBe(false);
    expect(servesPipeline(false, SEPARATE_CHANNELS_START, 'main', 'approved')).toBe(false);
    expect(servesPipeline(true, SEPARATE_CHANNELS_START, 'main', 'draft')).toBe(false);
  });
});
describe('outside activity', () => {
  it('keeps dated topical activity and drops source tracking', () => {
    const result = outsideSignals(fixture(), e);
    expect(result).toHaveLength(1);
    expect(result[0].postUrl).toEqual(signal.postUrl?.split('?')[0]);
    expect(result[0].how).toBe('liked');
  });
  it.each<Partial<Signal>>([
    { source: 'own' },
    { how: 'engaged' },
    { author: 'North' },
    { author: 'Publisher' },
    { author: 'Reader' },
    { name: 'Current Client' },
    { date: '2025-12-01' },
    { date: undefined },
    { date: '2026-12-29' },
    { dateKind: 'comment' },
    { company: 'North' },
    { postUrl: 'https://www.linkedin.com/feed/' },
    { postUrl: 'https://www.linkedin.com.example.com/posts/aaa' },
    { postUrl: 'https://www.linkedin.com/posts/../../anything' },
    { postUrl: undefined },
    { reason: '' },
    { postExcerpt: 'We are very proud to host a holiday party for plumbing contractors.' },
    { postExcerpt: 'The country’s fastest marathon this week was covered in that article.' },
    { headline: 'Fitness supplier', reason: 'Founder of a fitness brand' },
    { postExcerpt: 'Christmas at the plumbing depot' },
  ])('discards an unsupported match %s', (patch) => {
    expect(outsideSignals(fixture([{ ...signal, ...patch }]), e)).toEqual([]);
  });
  it('does not treat a conflicting first-party link or missing capture date as a signal', () => {
    const f = fixture([signal, { ...signal, source: 'own', name: 'Other' }]);
    expect(outsideSignals(f, e)).toEqual([]);
    expect(outsideSignals({ ...fixture(), source: { ...f.source, capturedOn: '' } }, e)).toEqual([]);
    expect(outsideSignals({ ...fixture(), heroRejected: {} }, e)).toEqual([]);
  });
  it('does not combine the outside sample with the founder audience', () => {
    const f = fixture();
    expect(outsideSample(f)).toBeUndefined();
    const read = {
      people: [{ competitor: signal.author, postUrl: signal.postUrl }],
      engagersRead: 9,
      postsRead: 4,
    } as JourneyFixture['outsideBuyers'];
    expect(outsideSample({ ...f, outsideBuyers: read })).toEqual({
      people: 9,
      posts: 4,
      sources: ['Trade Journal'],
    });
    expect(outsideSample({ ...f, outsideBuyers: { ...read!, engagersRead: 8 } })).toBeUndefined();
    expect(outsideSample({ ...f, outsideBuyers: { ...read!, postsRead: -1 } })).toBeUndefined();
  });
});
describe('founder publishing', () => {
  it('uses complete distinct posts and never turns the slides or an email into a calendar', () => {
    expect(publications(e).map((p) => p.copy)).toEqual([e.magnetPost, e.post, e.plainPost]);
    expect(publications({ ...e, plainPost: e.post })).toHaveLength(2);
    expect(publications({ ...e, magnet: 'Churn calculator', plainPost: 'Example' }).map((p) => p.kind)).toEqual([
      'document',
    ]);
    expect(
      publications({ ...e, magnetPost: '[first name]', post: 'Example LinkedIn post', plainPost: 'Sample' }),
    ).toEqual([]);
    expect(publications({ ...e, slides: [{ title: 'Example', body: 'One' }] }).map((p) => p.kind)).toEqual([
      'resource',
      'text',
    ]);
    expect(hasLetter({ ...e, email: 'TBD' })).toBe(false);
    expect(usable('A worked example of a coverage audit')).toBe(true);
  });
  it('does not change the editorial drafts with unrelated activity', () => {
    const before = publications(e);
    const enriched = { ...e, contacts: [signal], message: 'Hello', coldTrigger: signal.postExcerpt };
    expect(publications(enriched)).toEqual(before);
  });
  it('binds images to the approved slug and the scan storage origin', () => {
    const base =
      (import.meta.env.VITE_SUPABASE_URL || 'https://bjbvqvzbzczjbatgmccb.supabase.co') +
      '/storage/v1/object/public/lm-og/';
    const image = base + 'brand-asset-home-22-story-lm_cover.png?v=2';
    expect(scannedImage(image, 'home-22', 'cover')).toBe(image);
    for (const url of [
      'https://invalid.test/abc',
      image.replace('home-22', 'home-23'),
      image.replace('.png', '/../unrelated.png'),
      null,
      17,
    ])
      expect(scannedImage(url, 'home-22', 'cover')).toBeUndefined();
    expect(
      scannedImage(base + 'profile-photo-home-22-1a2b3c4d5e6f7ada1111.jpg', 'home-22', 'avatar'),
    ).toBeTruthy();
    expect(scannedImage(base + 'story-logo-home-22-b2-857ea523.jpg', 'home-22', 'logo')).toBeTruthy();
    expect(scannedImage(base + 'story-logo-home-22.svg', 'home-22', 'logo')).toBeTruthy();
  });
});
