import type { Post, PostStatus } from './model';
import { noteText } from './model';
import { lineKey } from './review';

export type NoteTarget = { quote: string; occ?: number; index: number } | { media: string };
export type Draft = { text: string; target?: NoteTarget; request?: boolean };

export function quoteLine(body: string, index: number): NoteTarget {
  const lines = body.split('\n').map(lineKey);
  const quote = lines[index];
  const occ = lines.filter(l => l === quote).length > 1
    ? lines.slice(0, index + 1).filter(l => l === quote).length : undefined;
  return { quote, occ, index };
}

// Keep comments readable in the original board and in the team's existing notifications.
// Requesting a change is a comment. Only the approval action changes approval status.
const REQUEST = 'Changes requested\n\n';
export function formatFeedback(text: string, draft: Pick<Draft, 'target' | 'request'>) {
  const { target, request } = draft;
  const message = (request ? REQUEST : '') + text.trim();
  if (!target) return message;
  return 'quote' in target ? noteText(target.quote, message, target.occ) : target.media + '\n\n' + message;
}

export function pointOnMedia(media: string, x: number, y: number) {
  const pct = (n: number) => Math.round(Math.max(0, Math.min(1, n)) * 100);
  return media + ' · ' + pct(x) + '% across, ' + pct(y) + '% down';
}

export function mediaPoint(media?: string) {
  const match = media?.match(/^(On the image|On slide \d+) · (\d{1,3})% across, (\d{1,3})% down$/);
  if (match && +match[2] <= 100 && +match[3] <= 100) return { label: match[1], x: +match[2], y: +match[3] };
}

export function readFeedback(text: string) {
  const media = text.match(/^((?:On the image|On slide \d+)(?: · \d{1,3}% across, \d{1,3}% down)?|Video at \d+:\d{2})\n\n(?=\S)/)?.[1];
  const rest = media ? text.slice(media.length + 2) : text;
  const request = rest.startsWith(REQUEST) && rest.length > REQUEST.length;
  return { media, request, message: request ? rest.slice(REQUEST.length) : rest };
}

export function videoTime(seconds: number) {
  const t = Math.max(0, Math.floor(seconds || 0));
  return 'Video at ' + Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
}

export type ReviewState = 'approved' | 'requested' | 'later' | 'pending' | 'unavailable';
export function reviewState(post: Post | undefined, status: (p: Post) => PostStatus, request: boolean, later: boolean): ReviewState {
  if (!post) return 'unavailable';
  const state = status(post);
  if (state === 'approved') return 'approved';
  if (state !== 'needs_ok') return 'unavailable';
  return request ? 'requested' : later ? 'later' : 'pending';
}

// Starting in the middle of a queue must not hide earlier, untouched posts.
export function nextInReview(states: ReviewState[], current: number) {
  for (let n = 1; n < states.length; n++) {
    const i = (current + n) % states.length;
    if (states[i] === 'pending') return i;
  }
  return -1;
}
