import { describe, it, expect } from 'vitest';
import type { StoryEdition } from '../../types';
import { delivery, coverSteps, excerpt, features, keyword, lines, reference, type Source } from './editorial';
import { usesIllustratedPosts, SEPARATE_CHANNELS_START } from '../release';
import { scannedImage } from '../v21/data';
const p = {
  slug: 'publisher-aa',
  founderName: 'Jo Shore',
  reviewStatus: 'approved',
  magnet: 'Policy review',
  keyword: 'COVERAGE',
  magnetPost: 'Check the cover for your business before renewal.',
  resource: { title: 'Coverage review', options: [{ title: 'Policy conditions' }] },
  post: 'Here are three ways a broker checks the fine print.',
  plainPost: 'Have you checked your policy this year?',
  slides: [
    { title: 'The terms to compare', body: 'Before renewal.' },
    {
      title: 'The dates',
      body: 'Find the gaps.',
      points: ['Renew: at expiry', 'Change: new premium', 'Cancel: switched provider'],
    },
    { title: 'Close', body: 'Save it.' },
  ],
  cover: { lines: ['Policy audit', 'Renew or change'] },
} as unknown as StoryEdition;
const ref: Source = {
  kind: 'resource',
  slug: p.slug,
  founderName: p.founderName,
  url: 'https://www.linkedin.com/posts/jo-shore_business-policy-activity-7541131884253179906-xRy',
  topic: 'your post on policies',
  benefit: 'a way to compare coverage.',
  question: 'Which policies are worth renewing?',
};
describe('individual publications', () => {
  it('retains the actions, the original draft and an explicit alternate graphic', () => {
    expect(coverSteps(p)).toEqual(['Renew', 'Change', 'Cancel']);
    const [cover, doc, single, plain] = features(p);
    expect([cover.kind, doc.kind, single.kind, plain.kind]).toEqual([
      'resource',
      'document',
      'graphic',
      'text',
    ]);
    expect(cover.title).toBe('Policy audit');
    expect(single.slide).toBe(1);
    expect(single.copy).toBe(p.slides[1].body);
    expect(plain.copy).toBe(p.plainPost);
    expect(coverSteps({ ...p, cover: { ...p.cover, lines: ['Renew coverage', 'Before expiry'] } })).toEqual(
      [],
    );
  });
  it.each([
    ['Find lost Buy Box sales', 'before you add ad spend'],
    ['Find the searches you miss', 'in English and Arabic'],
  ])('typesets %s from the approved strings', (first, last) => {
    const data = {
      ...p,
      cover: { ...p.cover, lines: [first, last] as [string, string] },
      coverImage: 'unverified.png',
    };
    expect(lines(data)).toEqual([first, last]);
    expect(features(data)[0].title).toBe(first + ' ' + last);
  });
  it('keeps the checked title when the headline or keyword fails review', () => {
    expect(lines({ ...p, cover: { ...p.cover, lines: ['example', '[insert here]'] } })).toEqual([p.magnet]);
    expect(keyword('JÄMFÖR')).toBe('JÄMFÖR');
    for (const k of ['keyword', 'Sample', 'TBD', 'null', 'A B'])
      expect(features({ ...p, keyword: k }).map((x) => x.kind)).not.toContain('resource');
    const data = {
      ...p,
      magnet: 'ROAS calculator',
      slides: [{ ...p.slides[0], title: 'Calculateur' }, ...p.slides.slice(1)],
    };
    expect(features(data).map((x) => x.kind)).toEqual(['text']);
  });
  it('shows only data worth illustrating', () => {
    const invalid = {
      ...p,
      slides: [p.slides[0], { ...p.slides[1], points: ['a', '[your brand]'] }, p.slides[2]],
    };
    expect(features(invalid).map((x) => x.kind)).toEqual(['resource', 'text']);
    expect(coverSteps(invalid)).toEqual([]);
    expect(features({ ...p, slides: [p.slides[0], p.slides[2]] }).map((x) => x.kind)).not.toContain(
      'graphic',
    );
    expect(excerpt('First point.\n\nSecond point.')).toBe('First point.');
  });
  it('describes only the files in the attached kit', () => {
    expect(delivery(p)).toBeUndefined();
    const triage = {
      name: 'page-triage-worksheet',
      title: 'Page-triage worksheet',
      body: 'Checks URLs',
      when: 'Before publishing',
      tryIt: 'Try the sheet',
    };
    const withSkills = (skills: (typeof triage)[]): StoryEdition => ({
      ...p,
      resource: { ...p.resource, mode: 'skills', options: [{ ...p.resource.options[0], skills }] },
    });
    expect(delivery(withSkills([]))).toBeUndefined();
    expect(delivery(withSkills([triage]))?.label).toBe('1 Claude skill');
    const other = { ...triage, name: 'categorize-reviews' };
    expect(delivery(withSkills([other]))?.description).not.toContain('worksheet');
    const kit = delivery(withSkills([triage, other]));
    expect(kit?.label).toBe('2 Claude skills');
    expect(kit?.description).toContain('URLs');
  });
  it('does not reuse a photo from a different scan', () => {
    const src =
      'https://bjbvqvzbzczjbatgmccb.supabase.co/storage/v1/object/public/lm-og/profile-photo-publisher-aa.jpg';
    expect(scannedImage(src, p.slug, 'avatar')).toBe(src);
    expect(scannedImage(src, 'publisher-bb', 'avatar')).toBeUndefined();
  });
  it('requires a matching reviewed source and excludes external discussions', () => {
    const [item, doc] = features(p);
    expect(reference(ref, p, item)).toEqual(ref);
    expect(reference(ref, p, doc)).toBeUndefined();
    expect(reference(ref, p, undefined)).toBeUndefined();
    expect(reference(ref, { ...p, reviewStatus: 'draft' }, item)).toBeUndefined();
    for (const bad of [
      { slug: 'another-account' },
      { founderName: 'Else' },
      { topic: 'Example' },
      { url: ref.url.replace('jo-shore', 'another') },
      { url: 'https://linkedin.com.invalid/posts/sample' },
    ]) {
      expect(reference({ ...ref, ...bad }, p, item)).toBeUndefined();
    }
  });
  it('leaves earlier links unchanged unless a new cutover is specified', () => {
    const from = '2026-12-31T16:00:00Z';
    for (const invalid of ['', 'bad', '2026-12-31', '2026-12-27T00:00:00Z'])
      expect(usesIllustratedPosts(from, invalid)).toBe(false);
    expect(usesIllustratedPosts(SEPARATE_CHANNELS_START, from)).toBe(false);
    expect(usesIllustratedPosts(from, from)).toBe(true);
    expect(usesIllustratedPosts(undefined, from)).toBe(false);
  });
});
