// Use the rendered width of the feed, including paragraph breaks. A fixed
// character limit cuts in different places on phones and desktop.
export const moreLabel = '…more';

export function feedOpening(body: string, fits: (text: string) => boolean) {
  if (!body.trim() || fits(body)) return body;
  const points = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter().segment(body), item => item.segment)
    : Array.from(body);
  let lo = 0, hi = points.length;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (fits(points.slice(0, mid).join('') + '\u00a0' + moreLabel)) lo = mid;
    else hi = mid;
  }
  const prefix = points.slice(0, lo).join('');
  const partial = /\S$/.test(prefix) && /\S/.test(points[lo]);
  const words = partial ? prefix.replace(/\s+\S+$/, '').trimEnd() : prefix.trimEnd();
  return words || prefix.trimEnd();
}
