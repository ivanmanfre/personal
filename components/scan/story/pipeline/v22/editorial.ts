import type { StoryEdition } from '../../types';
import { cleanCopy } from '../../RichText';
import { publications, usable, type Publication } from '../v21/data';

type Slide = StoryEdition['slides'][number];
export type Feature = Omit<Publication, 'kind'> & { kind: Publication['kind'] | 'graphic'; slide?: number };
export type Source = NonNullable<StoryEdition['publishingSource']>;

// A source is a reviewed citation to the founder's own work for this particular
// draft. Outside activity and lists of people are never inputs to publishing.
export function reference(ref: Source | undefined, p: StoryEdition, item: Feature | undefined) {
  if (
    !item ||
    !ref ||
    ref.slug !== p.slug ||
    ref.founderName !== p.founderName ||
    p.reviewStatus !== 'approved' ||
    ref.kind !== item.kind ||
    !usable(ref.benefit) ||
    ref.benefit.length > 95 ||
    !usable(ref.question) ||
    ref.question.length > 108 ||
    !usable(ref.topic) ||
    ref.topic.length > 72 ||
    typeof ref.url !== 'string'
  )
    return;
  if (
    !/^https:\/\/(?:www\.)?linkedin\.com\/posts\/[a-z0-9-]+_[a-zA-Z0-9_%.-]+-activity-\d{15,22}-[A-Za-z0-9_-]+\/?$/.test(
      ref.url,
    )
  )
    return;
  // A syntactically valid link to somebody else's discussion is still
  // a bad citation. Leave ambiguous profile handles out of the report.
  const normalize = (s: string) =>
    s
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
  const owner = normalize(
    ref.url
      .split('/posts/')[1]
      .split('_')[0]
      .replace(/-[0-9a-f]{6,}$/i, ''),
  );
  const name = normalize(p.founderName);
  if (!name || owner !== name) return;
  return ref;
}
// The worksheet is an output of a skill, not the file a reader downloads.
// Count only the skills that SkillKit actually packages.
export function delivery(p: StoryEdition) {
  const kit = p.resource.mode === 'skills' && p.resource.options[0]?.skills;
  if (!Array.isArray(kit) || !kit.length) return;
  const label = kit.length + ' Claude skill' + (kit.length === 1 ? '' : 's');
  const worksheet = kit.some(
    (skill) =>
      skill.name === 'page-triage-worksheet' &&
      /worksheet/i.test(skill.title) &&
      /\bURLs?\b/i.test(skill.body),
  );
  return {
    label,
    description: worksheet
      ? 'We send the kit privately. A Claude skill builds the worksheet from the reader’s URLs.'
      : 'We send the kit privately and ask what they’re trying to solve.',
  };
}
export function keyword(s: string) {
  return usable(s) &&
    /^[\p{L}\p{N}_-]{2,20}$/u.test(s) &&
    !/^(?:example|sample|keyword|tbd|test|none|null)$/i.test(s)
    ? s
    : '';
}
export const nameLine = (s: string) =>
  s.replace(/[\p{Regional_Indicator}\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').trim();
export function lines(p: StoryEdition) {
  const parts = p.cover?.lines;
  return Array.isArray(parts) && parts.length === 2 && parts.every((s) => usable(s) && s.length <= 75)
    ? parts.map(cleanCopy)
    : [cleanCopy(p.magnet)];
}
export function splitPoint(point: string) {
  const m = cleanCopy(point).match(/^([^:]{1,21}):\s+(.+)$/u);
  return m ? { key: m[1], value: m[2] } : { key: '', value: cleanCopy(point) };
}
// Only promote labels already present in this resource's approved cover. A
// different carousel topic in the same report cannot supply a list of slogans.
export function coverSteps(p: StoryEdition): string[] {
  const words = new Set(
    lines(p)
      .join(' ')
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) || [],
  );
  for (const slide of p.slides.slice(1, -1)) {
    const rows = slide.points;
    if (!Array.isArray(rows) || rows.length < 3 || rows.length > 4 || !rows.every(usable)) continue;
    const keys = rows.map((point) => splitPoint(point).key);
    if (
      !keys.every((k) => k.length >= 2 && k.length <= 8) ||
      new Set(keys.map((k) => k.toLowerCase())).size !== keys.length
    )
      continue;
    if (keys.filter((k) => words.has(k.toLowerCase())).length >= 2) return keys;
  }
  return [];
}

function shortTitle(text: string) {
  const s = cleanCopy(text).split(/\n/)[0].trim();
  if (s.length >= 12 && s.length <= 74) return s;
  const phrase = s.split(/[.!?](?:\s|$)|,\s|(?:\s[|·]\s)/)[0];
  if (phrase.length <= 74 && phrase.length > 18) return phrase;
  return '';
}
export function features(p: StoryEdition): Feature[] {
  const original = publications(p);
  const out: Feature[] = [];
  for (const post of original) {
    if (post.kind === 'resource') {
      if (keyword(p.keyword)) {
        const [headline, qualifier] = lines(p);
        const title =
          !qualifier || (original.some((x) => x.kind === 'document') && coverSteps(p).length)
            ? headline
            : [headline, qualifier].join(/^\p{Lu}/u.test(qualifier) ? ' · ' : ' ');
        out.push({ ...post, label: 'Resource', title });
      }
    } else if (post.kind === 'text') {
      out.push({
        ...post,
        label: 'Text post',
        title:
          (p.plainPostTitle && usable(p.plainPostTitle) && p.plainPostTitle.length <= 74
            ? p.plainPostTitle
            : '') ||
          shortTitle(post.copy) ||
          shortTitle(post.copy.split(/\n\s*\n/)[1] || '') ||
          nameLine(p.founderName) + ' on LinkedIn',
      });
    } else {
      out.push({ ...post, title: cleanCopy(p.slides[0].title) });
      // A single-image rendition of the most actionable page, never counted as
      // a different draft or given fictional engagement.
      const picks = p.slides
        .map((s, i) => ({ s, i }))
        .filter(({ s, i }) => i > 0 && i < p.slides.length - 1 && canPrint(s))
        .sort((a, b) => b.s.points!.length - a.s.points!.length || a.i - b.i);
      if (picks.length) {
        const { s, i } = picks[0];
        out.push({
          kind: 'graphic',
          label: 'Graphic',
          title: cleanCopy(s.title),
          copy: cleanCopy(s.body),
          slide: i,
        });
      }
    }
  }
  return out;
}
function canPrint(s: Slide) {
  if (
    !Array.isArray(s.points) ||
    s.points.length < 2 ||
    s.points.length > 4 ||
    s.title.length > 83 ||
    s.body.length > 270
  )
    return false;
  return s.points.every((x) => usable(x) && x.length <= 105) && s.points.join('').length <= 275;
}
export function excerpt(copy: string) {
  const first = copy.split(/\n\s*\n/)[0];
  if (first.length <= 170) return first;
  const sentence = first.match(/^.{48,157}?[.!?](?=\s)/u);
  return sentence
    ? sentence[0]
    : first
        .slice(0, 156)
        .replace(/\s+\S*$/u, '')
        .trim();
}
