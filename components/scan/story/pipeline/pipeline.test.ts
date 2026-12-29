import { describe, it, expect } from 'vitest';
import type { JourneyFixture } from '../../../dev/scan-walkthrough/journey/model';
import type { StoryEdition } from '../types';
import { PIPELINE_START, servesPipeline } from './release';
import { directions, openingQuestion, samplesFor, signalsFor, week, type Signal } from './research';

const row = (name: string, post = '101', extra: Partial<Signal> = {}): Signal => ({
  name,
  role: 'Founder',
  headline: 'Founder',
  source: 'topic',
  how: 'liked',
  author: 'Studio ' + post,
  postUrl: 'https://www.linkedin.com/posts/topic-' + post,
  postExcerpt: 'How software teams compare onboarding costs',
  reason: 'Runs product',
  date: '2026-12-20',
  dateKind: 'post',
  ...extra,
});
const scan = (rows: Signal[] = [], audience = {}) =>
  ({
    founder: { name: 'Owner Example', company: 'Studio' },
    source: { capturedOn: '2026-12-28' },
    hero: { count: { own: 0 }, rows },
    audience,
  }) as unknown as JourneyFixture;

describe('public report rollout', () => {
  it('uses scan creation time at the inclusive UTC boundary', () => {
    expect(servesPipeline(true, PIPELINE_START, 'main', 'approved')).toBe(true);
    expect(servesPipeline(true, '2026-12-28T23:11:30-03:00', 'main', 'approved')).toBe(true);
    for (const stamp of [undefined, '', 'bad date', '2026-12-29T02:11:29.999Z'])
      expect(servesPipeline(true, stamp, 'main', 'approved')).toBe(false);
  });
  it('leaves team views, unapproved scans and the off switch alone', () => {
    expect(servesPipeline(false, PIPELINE_START, 'main', 'approved')).toBe(false);
    expect(servesPipeline(true, PIPELINE_START, 'team', 'approved')).toBe(false);
    expect(servesPipeline(true, PIPELINE_START, 'main', 'draft')).toBe(false);
  });
});
describe('reviewed pipeline examples', () => {
  it('prefers distinct posts, names and companies and normalizes LinkedIn identity', () => {
    const f = scan([
      row('One', '10', { company: 'West', profileUrl: 'https://www.linkedin.com/in/one/' }),
      row('Same profile', '11', { profileUrl: 'https://de.linkedin.com/in/ONE/' }),
      row('Same employer', '12', { company: 'WEST' }),
      row('Two', '10'),
      row('Three', '14'),
      row('Four', '15'),
    ]);
    expect(signalsFor(f).map((r) => r.name)).toEqual(['One', 'Three', 'Four']);
  });
  it('drops unsupported, personal, future and existing-client examples', () => {
    const f = scan(
      [
        row('Owner Example'),
        row('Client'),
        row('Merry', '3', { postExcerpt: 'Happy holidays!' }),
        row('Lost', '4', { postExcerpt: 'In mourning today' }),
        row('Missing', '5', { postUrl: undefined }),
        row('Future', '6', { date: '2027-01-01' }),
        row('Source', '7', { postUrl: 'https://elsewhere.test/example' }),
        row('Valid'),
      ],
      { existing_clients: [{ name: 'Client' }] },
    );
    expect(signalsFor(f).map((r) => r.name)).toEqual(['Valid']);
  });
  it('never fills a rejected data set with names or audience claims', () => {
    const f = scan([row('A')], { buyer_definition: 'Marketing', engagers: 5, engager_icp_count: 2 });
    f.heroRejected = {} as JourneyFixture['heroRejected'];
    const plan = { segments: [{ label: 'Marketing teams', note: 'A place to look.' }] } as StoryEdition;
    expect(signalsFor(f)).toEqual([]);
    expect(samplesFor(f)).toEqual([]);
    expect(directions(f, plan)).toEqual([
      { title: 'Marketing teams', caption: 'Where we’d look', note: 'A place to look.' },
    ]);
  });
  it('keeps zero matches and rejects impossible counts', () => {
    const f = scan([], {
      buyer_definition: 'Marketing',
      engagers: 7,
      engager_icp_count: 0,
      network_sample: 3,
      network_icp_count: 4,
    });
    expect(samplesFor(f)).toMatchObject([{ total: 7, matches: 0 }]);
  });
  it('uses a real question in context and never invents one from a reaction', () => {
    expect(openingQuestion(row('A'))).toBe('');
    expect(
      openingQuestion(
        row('A', '2', { draft: 'Thanks for the post. Which activation step loses the most users?' }),
      ),
    ).toBe('Which activation step loses the most users?');
    expect(openingQuestion(row('A', '2', { draft: 'Do you have time to chat on Monday?' }))).toBe('');
  });
  it('only lists available distinct topics', () => {
    const plan = {
      slides: [{ title: 'Pricing' }, { title: 'Calculator' }, { title: 'PRICING' }],
      plainPost: 'Which segment renews?',
      subject: 'Sales handoffs',
      email: 'A draft',
    } as StoryEdition;
    expect(week(plan).map((s) => s.title)).toEqual(['Pricing', 'Which segment renews?', 'Sales handoffs']);
  });
});
