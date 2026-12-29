import type { JourneyFixture } from '../../../../dev/scan-walkthrough/journey/model';
import type { StoryEdition } from '../../types';
import { terms, usable } from '../v21/data';
import type { Feature } from './editorial';

// This chooses which documented case opens first, never who gets contacted.
export function commerceAudience(p: StoryEdition) {
  const audience = [p.buyerRole, p.contentHeading, p.segments[0]?.label].join(' ');
  return /\b(e[- ]?commerce|shopify|retail(?:er)?s?|subscription brands?|dtc|d2c|direct[- ]to[- ]consumer|consumer (goods|electronics)|cpg|webshops?|online (stores?|shops?)|(?:skincare|furniture|coffee|cookware|supplement|footwear|beverage|snack|fashion|fragrance|protein bar|pet treats|outdoor) brands?)\b/i.test(
    audience,
  );
}

const normalize = (s: string) =>
  s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

// Only public, author-attributable posts. Do not forward social tracking IDs.
export function ownLink(raw: unknown, founder: string) {
  if (typeof raw !== 'string') return;
  const url = raw.split(/[?#]/, 1)[0];
  const match =
    /^https:\/\/(?:www\.)?linkedin\.com\/posts\/([a-z0-9-]+)_[a-zA-Z0-9_%.-]+-activity-(\d{15,22})-[A-Za-z0-9_-]+\/?$/.exec(
      url,
    );
  const owner = normalize(founder);
  if (!match || !owner) return;
  const handle = match[1];
  if (
    normalize(handle) !== owner &&
    normalize(handle.replace(/-(?=[a-f0-9]*\d)[a-f0-9]{6,}$/i, '')) !== owner
  )
    return;
  return { url, activity: match[2] };
}

function eligible(f: JourneyFixture, p: StoryEdition) {
  return (
    p.reviewStatus === 'approved' &&
    f.slug === p.slug &&
    f.founder.name === p.founderName &&
    f.founder.company === p.companyName
  );
}

export function isExternal(f: JourneyFixture, id: string) {
  return (
    (f.outsideBuyers?.people || []).some((row) => row.postUrl?.includes(id)) ||
    [...(f.hero?.rows || []), f.hero?.lead].some(
      (row) => row && row.source !== 'own' && row.postUrl?.includes(id),
    )
  );
}

const boilerplate = new Set(
  'linkedin resource downloadable guide scorecard worksheet checklist template audit report comment download sample example result website campaign question answer review free before after email keyword strategy process system advice author thanks using were there about without just every should into their video number brand platform agency people avec pour dans vous plus cette votre nous della sono anche come della delle tutti anche quando dalla alla'.split(
    ' ',
  ),
);

// A related post is a citation, never the source of an invented quote or a buyer signal.
// A whole cluster may cover several posts, so never attribute its labels to any one post.
export function relatedPost(f: JourneyFixture, p: StoryEdition, item?: Feature) {
  if (!item || !eligible(f, p)) return;
  const skip = new Set([...boilerplate, ...terms(p.founderName + ' ' + p.companyName + ' ' + p.brand)]);
  // Sharing the name of a tool alone doesn't establish subject matter.
  const tokens = (s: string) =>
    [
      ...terms(
        s.replace(
          /\b(?:google(?: search console| ads| analytics)?|search console|meta ads|facebook|instagram|youtube|shopify|amazon)\b/gi,
          ' ',
        ),
      ),
    ].filter((t) => !skip.has(t));
  const focus = new Set(tokens(item.kind === 'resource' ? item.title + ' ' + p.magnet : item.title));
  const draft = new Set([...focus, ...tokens(item.copy.slice(0, 330))]);
  let top: { label: string; url: string; score: number } | undefined;
  function consider(raw: unknown, label: string, support: string[] = [], id?: string) {
    const link = ownLink(raw, p.founderName);
    if (!link || (id && id !== 'linkedin-' + link.activity) || !usable(label) || isExternal(f, link.activity))
      return;
    for (const text of [label, ...support]) {
      const shared = tokens(text).filter((t) => draft.has(t));
      const primary = shared.filter((t) => focus.has(t)).length;
      if (shared.length < 2 || !primary) continue;
      const score = primary * 3 + shared.length;
      if (!top || score > top.score) top = { label, url: link.url, score };
    }
  }
  for (const src of p.topicMap?.sources || []) {
    if (src.kind !== 'LinkedIn') continue;
    const nodes = p.topicMap!.nodes.filter((n) => n.sourceIds.length === 1 && n.sourceIds[0] === src.id);
    if (!nodes.length) continue;
    consider(
      src.url,
      src.label,
      nodes.filter((n) => n.kind === 'topic' && usable(n.label)).map((n) => n.label),
      src.id,
    );
  }
  for (const row of f.hero?.rows || []) {
    if (row.source === 'own' && row.author && normalize(row.author) === normalize(p.founderName))
      consider(row.postUrl, row.postExcerpt);
  }
  return top;
}
