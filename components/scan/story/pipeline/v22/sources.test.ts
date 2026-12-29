import { describe, expect, it } from 'vitest';
import type { JourneyFixture } from '../../../../dev/scan-walkthrough/journey/model';
import type { StoryEdition } from '../../types';
import { commerceAudience, ownLink, relatedPost } from './sources';
import { ILLUSTRATED_START, usesIllustratedPosts } from '../release';

const id = '7541131884253179906';
const url =
  'https://www.linkedin.com/posts/jose-hernandez-2b2b1133_measuring-refills-activity-' + id + '-xxX';
const f = { slug: 'jose-aa', founder: { name: 'José Hernandez', company: 'Inbox' } } as JourneyFixture;
const post = {
  kind: 'text' as const,
  label: 'Text post',
  title: 'Refill timing',
  copy: 'How many subscribers prepaid for the next refill?',
};
const source = {
  id: 'linkedin-' + id,
  url: url + '?utm_source=shared',
  kind: 'LinkedIn',
  label: 'Prepaid refill dates',
};
const topic = { kind: 'topic', label: 'Prepaid refill dates', sourceIds: [source.id] };
const plan = {
  slug: f.slug,
  founderName: f.founder.name,
  companyName: f.founder.company,
  brand: 'Inbox',
  segments: [],
  reviewStatus: 'approved',
  topicMap: { sources: [source], nodes: [topic] },
  buyerRole: 'Head of growth at a B2B software company',
  contentHeading: 'Reach software companies.',
} as unknown as StoryEdition;

describe('illustrated report release', () => {
  it('leaves prior and undated scans alone and respects the exact UTC instant', () => {
    expect(usesIllustratedPosts(ILLUSTRATED_START)).toBe(true);
    expect(usesIllustratedPosts(new Date(Date.parse(ILLUSTRATED_START) - 1).toISOString())).toBe(false);
    expect(usesIllustratedPosts('2026-12-29T12:30:00+00:00')).toBe(false);
    expect(usesIllustratedPosts('bad')).toBe(false);
    expect(usesIllustratedPosts()).toBe(false);
  });
  it('chooses the case by target customer, not an incidental reference in the notes', () => {
    expect(commerceAudience({ ...plan, researchNote: 'Mattan at RISE DTC works with Shopify brands.' })).toBe(
      false,
    );
    expect(
      commerceAudience({ ...plan, segments: [{ label: 'DTC supplement brands', note: 'Retention' }] }),
    ).toBe(true);
    expect(commerceAudience({ ...plan, buyerRole: 'E-commerce manager at a homeware brand' })).toBe(true);
    expect(commerceAudience({ ...plan, buyerRole: 'A brand marketing officer for a VPN' })).toBe(false);
  });
});

describe('founder posts', () => {
  it('uses a specific topic from a matching reviewed founder and drops query strings', () => {
    expect(relatedPost(f, plan, post)?.url).toBe(url);
    expect(relatedPost(f, plan)).toBeUndefined();
    expect(relatedPost(f, { ...plan, topicMap: undefined }, post)).toBeUndefined();
    expect(relatedPost(f, { ...plan, reviewStatus: 'draft' }, post)).toBeUndefined();
    expect(relatedPost(f, { ...plan, companyName: 'Different' }, post)).toBeUndefined();
    expect(relatedPost(f, { ...plan, slug: 'other-author' }, post)).toBeUndefined();
    expect(relatedPost(f, { ...plan, founderName: 'Different' }, post)).toBeUndefined();
  });
  it('never credits a link observed in outreach or an unrelated topic', () => {
    const outside = { people: [{ postUrl: 'https://www.linkedin.com/feed/update/urn:li:activity:' + id }] };
    expect(relatedPost({ ...f, outsideBuyers: outside } as JourneyFixture, plan, post)).toBeUndefined();
    const hero = { rows: [{ source: 'competitor', postUrl: url }] };
    expect(relatedPost({ ...f, hero } as JourneyFixture, plan, post)).toBeUndefined();
    expect(relatedPost(f, plan, { ...post, title: 'Refill', copy: 'Marketing costs' })).toBeUndefined();
    expect(
      relatedPost(f, plan, { ...post, title: 'Marketing costs', copy: 'Prepaid refill' }),
    ).toBeUndefined();
  });
  it('rejects a mismatched source id, mixed topics, and generic overlap', () => {
    const graph = plan.topicMap!;
    const altered = { ...graph, sources: [{ ...graph.sources[0], id: 'linkedin-7530000000000000000' }] };
    expect(relatedPost(f, { ...plan, topicMap: altered }, post)).toBeUndefined();
    const shared = {
      ...graph,
      sources: [{ ...graph.sources[0], label: 'LinkedIn marketing post checklist' }],
      nodes: [{ ...graph.nodes[0], sourceIds: [source.id, 'other'] }],
    };
    expect(relatedPost(f, { ...plan, topicMap: shared }, post)).toBeUndefined();
    expect(
      relatedPost(
        f,
        { ...plan, topicMap: shared },
        { ...post, title: 'Marketing post', copy: 'LinkedIn marketing checklist' },
      ),
    ).toBeUndefined();
  });
  it('does not link two unrelated posts about the same platform', () => {
    const graph = plan.topicMap!;
    const sameTool = {
      ...graph,
      sources: [{ ...graph.sources[0], label: 'Search Console shows your AI traffic' }],
    };
    const other = { ...post, title: '404 errors in Search Console', copy: 'Fixing broken links' };
    expect(relatedPost(f, { ...plan, topicMap: sameTool }, other)).toBeUndefined();
  });
  it('checks a directly attributed own post, even when a graph is absent', () => {
    const own = {
      ...f,
      hero: { rows: [{ source: 'own', postUrl: url, postExcerpt: source.label, author: f.founder.name }] },
    } as JourneyFixture;
    expect(relatedPost(own, { ...plan, topicMap: undefined }, post)?.url).toBe(url);
  });
  it('rejects other hosts, lookalikes and other authors', () => {
    for (const bad of [
      url.replace('www.linkedin.com', 'www.linkedin.com.bad'),
      url.replace('https:', 'http:'),
      url.replace('jose-hernandez', 'somebody-else'),
      url.replace('posts/', 'in/'),
      url.replace(id, 'invalid'),
    ])
      expect(ownLink(bad, f.founder.name)).toBeUndefined();
  });
});
