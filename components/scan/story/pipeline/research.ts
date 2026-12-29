import type { HeroRow, JourneyFixture } from '../../../dev/scan-walkthrough/journey/model';
import { profileLink, profileUrlOf } from '../profileLink';
import { calendarDate } from '../adapter';
import type { StoryEdition } from '../types';

export type Signal = HeroRow & { company?: string; draft?: string };
export type Direction = { title: string; caption: string; signal?: Signal; note?: string };
export type Sample = { label: string; description: string; total: number; matches: number; definition: string };

const text = (x: unknown) => (typeof x === 'string' ? x.trim().replace(/\s+/g, ' ') : '');
const key = (s?: string) =>
  text(s)
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\d]/gu, '');
export const initials = (s: string) =>
  text(s)
    .split(' ')
    .slice(0, 2)
    .map((w) => Array.from(w)[0])
    .join('')
    .toUpperCase();
export function shorten(s: string, max = 138) {
  const t = text(s);
  if (t.length <= max) return t;
  const piece = t.slice(0, max - 1).trimEnd();
  return (piece.replace(/\s+\S*$/, '') || piece).replace(/[,.:;…]+$/, '') + '…';
}
export function dateText(date?: string) {
  const d = calendarDate(date);
  return d
    ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '';
}
export function samplesFor(f: JourneyFixture): Sample[] {
  const a = f.audience,
    result: Sample[] = [];
  if (f.heroRejected) return result;
  const sample = (label: string, description: string, total: unknown, matches: unknown, definition: string) => {
    if (!definition || !Number.isSafeInteger(total) || !Number.isSafeInteger(matches)) return;
    const n = Number(total),
      m = Number(matches);
    if (n > 0 && n <= 5000 && m >= 0 && m <= n)
      result.push({ label, description, total: n, matches: m, definition });
  };
  const definition = text(a?.buyer_definition);
  if (a?.audit_status !== 'blocked' && a?.audit_status !== 'error') {
    sample('Connections', 'sampled connections', a?.network_sample, a?.network_icp_count, definition);
    sample('Your posts', 'people who engaged with you', a?.engagers, a?.engager_icp_count, definition);
  }
  if (f.outsideBuyers && f.hero?.checked) {
    sample(
      'Other posts',
      'people on other LinkedIn posts',
      f.hero.checked.people,
      f.hero.checked.passed,
      definition,
    );
  }
  return result;
}

// Use only the public, reviewed rows from the current scan. Never fill missing names
// from a draft, a different prospect, an imagined conversation or a profile headline.
// A contact's job may fit while the interaction is personal or ceremonial.
// Exclude those examples from this report without changing any outreach queue.
function businessContext(row: Signal) {
  const opening = text(row.postExcerpt).normalize('NFKC');
  return !/\b(?:bereavement|condolences|passed away|passing of|death of|funeral|mourning|rest in peace|we lost a|christmas|happy (?:new year|holidays|birthday)|holiday party|ho ho ho|year[- ]end party|anniversary|celebrating our clients|team dinner|company retreat|we.re hiring|join our team|engagement party|parental leave|wedding)\b/i.test(
    opening,
  );
}

export function openingQuestion(s: Signal | undefined) {
  const q = text(s?.draft).match(/(?:^|[.?!]\s+)([^.?!]{22,155}\?)$/)?.[1];
  return q && !/\b(?:connect|time to chat|interested in|part of your role takes up|free for a call)\b/i.test(q)
    ? q
    : '';
}

export function signalsFor(f: JourneyFixture, eligible?: (s: Signal) => boolean): Signal[] {
  if (f.heroRejected) return [];
  const outside = f.outsideBuyers;
  const existing = new Set([f.founder.name, ...(f.audience?.existing_clients || []).map((c) => c.name)].map(key));
  const input: Signal[] = [];
  for (const p of outside?.people || []) {
    const date = calendarDate(p.commentedAt) || calendarDate(p.postedAt);
    const name = text(p.name);
    const draft = outside?.notes.find((n) => text(n.to) === name && text(n.headline) === text(p.headline))?.note;
    input.push({
      name,
      role: p.headline,
      company: /^(?:n\/?a|none|unknown|undefined|null|no company|-|—)$/i.test(text(p.company))
        ? ''
        : text(p.company),
      headline: p.headline,
      profileUrl: p.profileUrl,
      reason: p.reason,
      how: p.engaged,
      source: p.source || 'competitor',
      date,
      dateKind: calendarDate(p.commentedAt) ? 'comment' : 'post',
      author: p.competitor,
      postUrl: p.postUrl,
      postExcerpt: p.postExcerpt,
      draft,
    });
  }
  for (const h of f.hero?.rows || []) {
    const match = input.find((r) => key(r.name) === key(h.name) && r.postUrl === h.postUrl);
    if (match && h.role) match.role = h.role;
    else input.push(h);
  }
  // The adapter has already checked these names against the current scan.
  if (!f.hero || f.hero.count.own > 0)
    for (const p of f.audience?.named || []) {
      const person = p as typeof p & { profile_url?: string; role?: string; how?: string; date?: string };
      if (!text(person.headline)) continue;
      input.push({
        name: text(p.name),
        headline: text(person.headline),
        role: text(person.role) || text(person.headline),
        profileUrl: profileUrlOf(person.profile_url),
        reason: '',
        source: 'own',
        postExcerpt: '',
        how: person.how === 'commented' || person.how === 'liked' ? person.how : 'engaged',
        date: calendarDate(person.date),
      });
    }
  const when = calendarDate(f.source.capturedOn);
  const valid = input.filter((r) => {
    if (eligible && !eligible(r)) return false;
    if (!key(r.name) || existing.has(key(r.name)) || !text(r.role || r.headline)) return false;
    if (r.company && key(r.company) === key(f.founder.company)) return false;
    if (r.date && when && r.date > when) return false;
    if (r.source === 'own') return businessContext(r);
    return !!(
      businessContext(r) &&
      r.author &&
      r.postExcerpt &&
      r.postUrl &&
      /^https:\/\/(www\.)?linkedin\.com\/(posts|feed)\//.test(r.postUrl)
    );
  });
  // A trade discussion is a starting point. Prefer separate, timely sources and
  // different companies to showing three reactions to the very same post.
  const chosen: Signal[] = [];
  const sourceKey = (s: Signal) => (s.source === 'own' ? 'own' : key(s.author));
  const postKey = (s: Signal) => s.postUrl?.split(/[?#]/)[0].replace(/\/$/, '') || 'own';
  const priority = (s: Signal) => {
    const age = s.date && when ? (Date.parse(when) - Date.parse(s.date)) / 86400000 : undefined;
    return (
      (age !== undefined && age >= 0 && age <= 60 ? 8 : 0) +
      (chosen.some((o) => sourceKey(o) === sourceKey(s)) ? 0 : 6) +
      (chosen.some((o) => postKey(o) === postKey(s)) ? 0 : 5) +
      (openingQuestion(s) ? 4 : 0) +
      (s.source === 'topic' ? 2 : 0) +
      (s.how === 'commented' ? 2 : 0) +
      (s.profileUrl ? 1 : 0)
    );
  };
  while (chosen.length < 3) {
    const row = valid
      .filter(
        (r) =>
          !chosen.some(
            (o) =>
              key(o.name) === key(r.name) ||
              (!!o.profileUrl && profileLink(o.profileUrl)?.id === profileLink(r.profileUrl)?.id) ||
              (!!key(o.company) && key(o.company) === key(r.company)),
          ),
      )
      .sort((a, b) => priority(b) - priority(a) || (b.date || '').localeCompare(a.date || ''))[0];
    if (!row) break;
    chosen.push(row);
  }
  return chosen;
}

export function directions(f: JourneyFixture, e: StoryEdition): Direction[] {
  const list: Direction[] = signalsFor(f).map((signal) => {
    const title = signal.company || signal.name;
    return { title, caption: signal.company ? signal.name : shorten(signal.role || signal.headline, 78), signal };
  });
  if (list.length < 3) {
    for (const s of e.segments) {
      if (!text(s.label) || !text(s.note) || list.some((v) => key(v.title) === key(s.label))) continue;
      list.push({ title: text(s.label), caption: 'Where we’d look', note: text(s.note) });
      if (list.length === 3) break;
    }
  }
  if (!list.length)
    list.push({ title: text(e.buyerRole), caption: 'Who we’d look for', note: text(e.contentWhy) });
  return list;
}

// Each day explores a different question from the approved work. The source post
// and full document stay together. These are proposed topics, not five finished posts.
export function week(e: StoryEdition) {
  const items = [
    e.slides[0],
    ...e.slides.slice(1, -1),
    { title: e.plainPost.split('\n')[0], body: e.plainPost },
    { title: e.subject, body: e.email },
    e.slides.at(-1)!,
  ];
  const titles = new Set<string>();
  return items
    .filter((s) => {
      if (
        !s ||
        !text(s.title) ||
        titles.has(key(s.title)) ||
        /\b(calculator|lead magnet|SKILL\.md)\b/i.test(s.title)
      )
        return false;
      titles.add(key(s.title));
      return true;
    })
    .slice(0, 5);
}
