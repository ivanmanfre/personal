import { addDays, dayKey, type Comment, type Model, type Post } from './model';

import { readFeedback } from './feedback';

export function formatOf(p: Post) {
  if (p.style === 'video' || p.videoUrl) return 'Video';
  if (p.style === 'carousel' || p.kind === 'carousel') return 'Carousel';
  return p.image ? 'Image' : 'Text';
}

/** Count open threads, including mentions in replies, once per root. */
export function feedbackFor(comments: Comment[], resolved: (c: Comment) => boolean, label?: string) {
  const roots = new Map(comments.filter(c => !c.parent && !resolved(c)).map(c => [c.id, c.ref]));
  const counts = new Map<string, { open: number; mentioned: boolean; requested?: true }>();
  for (const ref of roots.values()) {
    const current = counts.get(ref);
    counts.set(ref, { open: (current?.open || 0) + 1, mentioned: false });
  }
  for (const c of comments) {
    if (roots.has(c.id) && !c.id.startsWith('tmp-') && c.text && readFeedback(c.text).request) counts.get(c.ref)!.requested = true;
  }
  if (label) {
    for (const c of comments) {
      const ref = roots.get(c.parent || c.id);
      if (ref && c.ref === ref && c.mentions.includes(label)) counts.get(ref)!.mentioned = true;
    }
  }
  return counts;
}

/** Only complete weeks. A missing week is a gap, never an invented zero or a connecting line. */
export function replyWeeks(m: Model, now = new Date()) {
  const today = dayKey(now, m.theme.tz);
  const rows = m.weekly.filter(w => w.week && addDays(w.week, 6) < today);
  if (!rows.length) return [];
  const latest = rows.at(-1)!.week;
  const start = addDays(latest, -49);
  const byDay = new Map(rows.map(w => [w.week, w.replied]));
  return Array.from({ length: 8 }, (_, i) => {
    const week = addDays(start, i * 7);
    return { week, value: byDay.get(week) };
  }).filter(d => d.week >= rows[0].week);
}

/** Queue pages never move a pending decision off the current page on an optimistic write. */
export function pageOf<T>(items: T[], index: number, size: number) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(Math.max(0, index), pages - 1);
  const first = page * size;
  const shown = items.slice(first, first + size);
  return { page, pages, shown, start: first + 1, end: first + shown.length, total: items.length };
}

/** Partition by local calendar days. Keep every date in its own fortnight, even across DST. */
export function bufferPeriods(posts: Post[], today: string, tz: string) {
  const groups = new Map<string, Map<string, Post[]>>();
  for (const post of posts) {
    if (!post.scheduledAt) continue;
    const date = dayKey(post.scheduledAt, tz);
    if (date < today) continue;
    const elapsed = (Date.parse(date) - Date.parse(today)) / 86400000;
    const start = addDays(today, Math.floor(elapsed / 14) * 14);
    const days = groups.get(start) || new Map<string, Post[]>();
    days.set(date, [...(days.get(date) || []), post]);
    groups.set(start, days);
  }
  return Array.from(groups, ([start, byDate]) => {
    const days = Array.from({length: 14}, (_, i) => {
      const date = addDays(start, i);
      return { date, posts: byDate.get(date) || [] };
    });
    return { start, days, posts: days.flatMap(d => d.posts) };
  }).sort((a,b) => a.start.localeCompare(b.start));
}
