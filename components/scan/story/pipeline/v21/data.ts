import type { JourneyFixture } from '../../../../dev/scan-walkthrough/journey/model';
import type { StoryEdition } from '../../types';
import { calendarDate } from '../../adapter';
import { cleanCopy } from '../../RichText';
import { shorten, signalsFor, type Signal } from '../research';

const normalize = (s: string) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
const placeholder =
  /(?:\b(?:example|sample|mock|dummy)\s+(?:lead|linkedin post|placeholder|name|post|company)\b|\b(?:lorem ipsum|insert (?:your|name))\b|\{\{[^}]+\}\}|\[(?:your |insert |first |company|prospect|name|link)[^\]]*\]|^\s*(?:draft|sample|example|placeholder|lorem ipsum|tbd|undefined|null)(?:\s+(?:lead|post|title|copy|text|company|name))?(?:\s*\d+)?\s*(?:$|[:|·])|@\w*example\b|\b(?:lead magnet|SKILL\.md)\b)/im;
const calculator = /\b(?:calculators?|calculateur|calculatrice|calcolatore|calculadora|rechner)\b/i;
export const usable = (value: string) =>
  typeof value === 'string' && !!value.trim() && !placeholder.test(value) && !calculator.test(value);

const storage =
  ((import.meta.env.VITE_SUPABASE_URL as string) || 'https://bjbvqvzbzczjbatgmccb.supabase.co').replace(
    /\/$/,
    '',
  ) + '/storage/v1/object/public/lm-og/';
/** Cover art belongs to the resource, never to an unrelated post. */
export function scannedImage(url: unknown, slug: string, kind: 'cover' | 'avatar' | 'logo') {
  if (typeof url !== 'string' || !url.startsWith(storage) || !/^[a-z0-9-]{1,90}$/.test(slug)) return;
  const file = url.slice(storage.length).split('?')[0];
  if (
    kind === 'cover' &&
    file.startsWith('brand-asset-' + slug + '-story-lm_cover.') &&
    /^(png|jpe?g|webp)$/i.test(file.slice(('brand-asset-' + slug + '-story-lm_cover.').length))
  )
    return url;
  if (
    kind === 'logo' &&
    file.startsWith('story-logo-' + slug) &&
    /^(?:-b\d+-[a-f0-9]{8})?\.(?:svg|png|jpe?g|webp)$/i.test(file.slice(('story-logo-' + slug).length))
  )
    return url;
  if (
    kind === 'avatar' &&
    ['profile-photo-', 'avatar-'].some(
      (p) =>
        file.startsWith(p + slug) &&
        /^(?:-[a-f0-9]{20})?\.(?:jpe?g|png|webp)$/i.test(file.slice((p + slug).length)),
    )
  )
    return url;
}

export type Publication = { kind: 'resource' | 'document' | 'text'; title: string; copy: string; label: string };
export function publications(p: StoryEdition) {
  const posts: Publication[] = [];
  const seen = new Set<string>();
  function add(kind: Publication['kind'], title: string, body: string, label: string) {
    if (!usable(title) || !usable(body)) return;
    const copy = cleanCopy(body),
      id = normalize(copy).slice(0, 90);
    if (id.length < 22 || seen.has(id)) return;
    seen.add(id);
    posts.push({ kind, title: shorten(cleanCopy(title), 104), copy, label });
  }
  if (
    usable(p.resource.title) &&
    usable(p.keyword) &&
    usable(p.magnet) &&
    !calculator.test(p.resource.options.map((o) => o.title).join(' '))
  )
    add('resource', p.magnet, p.magnetPost, 'Reader resource');
  if (
    p.slides.every(
      (s) =>
        usable(s.title) &&
        usable(s.body) &&
        (!s.points || (Array.isArray(s.points) && s.points.every((t) => typeof t === 'string' && usable(t)))) &&
        (!s.note || usable(s.note)),
    )
  )
    add('document', p.slides[0].title, p.post, 'Carousel');
  add('text', p.plainPost.trim().split(/\n|(?<=[.!?])\s/)[0], p.plainPost, 'Text post');
  return posts;
}
export function hasLetter(p: StoryEdition) {
  return usable(p.subject) && usable(p.email);
}
export function buyerLine(p: StoryEdition) {
  const heading = p.contentHeading.trim();
  return /^Reach [^\n]{12,127}[.!]?$/i.test(heading) && usable(heading)
    ? heading.replace(/^Reach /i, '').replace(/[.!]+$/, '')
    : '';
}
export function audiences(p: StoryEdition) {
  const seen = new Set<string>();
  return p.segments
    .filter((s) => {
      const k = normalize(s.label);
      if (!k || seen.has(k) || !usable(s.label) || !usable(s.note)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 3);
}
// This is a display check on the reviewed public scan. It has no effect on targeting.
// Require evidence about the subject in the post itself. A person's job or the
// model's description of their fit cannot turn an unrelated post into evidence.
// Generic job titles and publishing vocabulary cannot establish a vertical.
const common = new Set(
  'italian french german british america united american english canadian australian country europe german their audience yesterday today discussion market question challenge about above across after again agencies agency already also always another around article audience back based because been before being best better between both brand build building business businesses buyer buying calls change check chief choose choosing client come companies company contact content could current customer days decision digital director doing down each enough entrepreneur even every find finding firm first follow founder from getting give good great growth have head help here high hiring important industry interest into just know last latest launch lead leader like local look looking make making manager many market marketing media meeting month more most name need needed next officer online only other over owner page people person plan planning point post problem product professional profile project provider public question reach read really recent right role sales same searchers senior service should show small social some someone start started still take team than that their them then these they thing this those three through time today topic trying using want week well what when where which while will with work working would year your'.split(
    ' ',
  ),
);
export function terms(s: string) {
  return new Set(
    (
      s
        .normalize('NFKC')
        .toLowerCase()
        .match(/[\p{L}]{4,}|\b(?:seo|geo|ppc|saas|b2b|dtc|crm|cpg|rfm|sem|b2c)\b/gu) || []
    )
      .filter((w) => !common.has(w))
      .map((w) => (w.length > 4 && !w.endsWith('ss') ? w.replace(/s$/, '') : w))
      .filter((w) => !common.has(w)),
  );
}
function sourceUrl(raw?: string) {
  if (!raw) return;
  try {
    const u = new URL(raw);
    if (
      u.protocol !== 'https:' ||
      !/^(www\.)?linkedin\.com$/.test(u.hostname) ||
      u.password ||
      u.username ||
      u.port ||
      !/^\/(?:posts\/[^/]*?(?:activity-|ugcPost-|share-)\d{15,21}(?:-[\w-]+)?|feed\/update\/urn:li:(?:activity|ugcPost|share):\d{15,21})\/?$/i.test(
        decodeURIComponent(u.pathname),
      )
    )
      return;
    return u.origin + u.pathname;
  } catch {
    return;
  }
}
export function outsideSignals(f: JourneyFixture, p: StoryEdition) {
  const date = calendarDate(f.source.capturedOn) || calendarDate(f.outsideBuyers?.readOn);
  if (!date || f.heroRejected) return [];
  const subject = terms(
    [
      p.buyerRole,
      p.contentHeading,
      p.contentWhy,
      p.magnet,
      ...p.slides.map((s) => s.title),
      ...p.segments.flatMap((s) => [s.label, s.note]),
    ].join(' '),
  );
  const audience = terms([p.contentHeading, p.buyerRole, ...p.segments.map((s) => s.label)].join(' '));
  const excluded = [
    f.founder.name,
    f.founder.company,
    p.brand,
    ...(f.audience?.existing_clients || []).map((o) => o.name),
  ]
    .filter(Boolean)
    .map(normalize);
  const own = new Set(
    (f.hero?.rows || [])
      .filter((r) => r.source === 'own' && r.postUrl)
      .map((r) => sourceUrl(r.postUrl))
      .filter(Boolean),
  );
  const matches = (s: Signal) => {
    if (
      !['competitor', 'topic'].includes(s.source) ||
      !['commented', 'liked'].includes(s.how) ||
      !s.author ||
      !s.reason?.trim() ||
      !s.date ||
      !s.dateKind ||
      !calendarDate(s.date) ||
      s.date > date ||
      Date.parse(date) - Date.parse(s.date) > 90 * 86400000
    )
      return false;
    if (s.dateKind === 'comment' && s.how !== 'commented') return false;
    const url = sourceUrl(s.postUrl);
    if (
      !url ||
      own.has(url) ||
      excluded.includes(normalize(s.author)) ||
      normalize(s.author) === normalize(s.name) ||
      (s.company && excluded.includes(normalize(s.company)))
    )
      return false;
    if (
      !usable(s.name) ||
      !usable(s.author) ||
      !usable(s.role || s.headline) ||
      s.postExcerpt.trim().length < 32 ||
      !usable(s.postExcerpt)
    )
      return false;
    const opening = s.postExcerpt.normalize('NFKC');
    if (
      /\b(?:years? (?:ago|of (?:my|our))|my journey|announcing my|celebrat(?:e|ing)|humbled|proud to|i was broke|happy (?:to|for)|congratulations|our birthday|our team|lost my|rest in peace|passed away|my family)\b/i.test(
        opening,
      )
    )
      return false;
    if (
      /\b(?:year (?:of|in review)|year.{0,4}wrap|huge year|new office|look(?:ing)? back|(?:last|down to (?:our|my)) \$|anniversar\w+|célébr\w+|last [0-9]+ months)\b/iu.test(
        opening,
      )
    )
      return false;
    const overlap = Array.from(terms(opening)).filter((w) => subject.has(w));
    // Short matches from a single common foreign-language connective, or a
    // passing reference to a sector in a recruiting post, are too weak.
    if (
      /\b(?:getting into the|career in|into our office|behind the scenes|turned (?:ten|one|two)|party|welcome[d]? to the team)\b/i.test(
        opening,
      )
    )
      return false;
    if (
      overlap.length === 1 &&
      !/^(?:seo|ppc|saas|rfm|cro|crm|b2b|dtc|geo|cpg|sem)$/i.test(overlap[0]) &&
      overlap[0].length < 5
    )
      return false;
    if (!overlap.length) return false;
    const profile = terms([s.role, s.headline, s.company, s.reason].join(' '));
    return Array.from(profile).some((w) => audience.has(w));
  };
  return signalsFor(f, matches).map((s) => ({ ...s, postUrl: sourceUrl(s.postUrl)! }));
}

// Summarize the external read independently of the people we would show.
// No implied buyer count. Never combine this with connection or own-post data.
export function outsideSample(f: JourneyFixture) {
  const read = f.outsideBuyers,
    checked = f.hero?.checked;
  if (
    !read ||
    f.heroRejected ||
    !checked ||
    checked.people !== read.engagersRead ||
    !Number.isSafeInteger(read.postsRead) ||
    read.postsRead < 1 ||
    read.postsRead > 500 ||
    !Number.isSafeInteger(checked.people) ||
    checked.people < 1 ||
    checked.people > 50000 ||
    checked.passed > checked.people ||
    checked.passed < 0 ||
    read.people.length > checked.people
  )
    return;
  const byName = new Map<string, string>();
  const own = [f.founder.company, f.founder.name].filter(Boolean).map(normalize);
  for (const s of read.people) {
    const name = s.competitor?.trim();
    if (s.source === 'topic' || !name || !usable(name) || !sourceUrl(s.postUrl) || own.includes(normalize(name)))
      continue;
    byName.set(normalize(name), name);
  }
  const sources = Array.from(byName.values());
  if (!sources.length || sources.length > read.postsRead) return;
  return { sources: sources.slice(0, 3), posts: read.postsRead, people: checked.people };
}
