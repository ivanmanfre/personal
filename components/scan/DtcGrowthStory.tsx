import { EvidenceDeck } from './DtcEvidenceDeck';
import './DtcEvidenceDeck.css';
import React, { useEffect, useRef, useState } from 'react';
import type { DtcCommercialEvidence } from '../../lib/scanTypes';
import { Evidence, RiseCallClose, displayBrandName, useRiseStoryMotion } from './DtcStoryShared';
import { ResearchIdea, type Idea } from './ResearchIdea';
import { adPoolLine, metaDomainCountVerified, metaZeroConsistent, metaZeroVerified } from './adPool';

type Mark = { x: number; y: number; w: number; h: number };
type Capture = { url: string; source_url: string; captured_at: string; kind?: 'ad' | 'page'; quote?: string; mark?: Mark };
type Section = { test_index: number; headline: string; body: string; action: string; lane: 'paid' | 'store'; proposal_type?: 'paid_creative'; capture?: Capture; captures?: Capture[]; ad?: { url: string; quote: string; destinations: string[]; observed_at?: string } };
export type CompetitorAdRow = {
  name: string;
  domain: string;
  active_ad_count: number;
  fresh_30d_pct?: number | null;
  sampled_ads?: number | null;
  source_url: string;
  fetched_at: string;
};
export type CompetitorBenchmarkData = {
  version: 'rise-rivals-2026-12-10';
  store_count?: number | null;
  store_fresh_30d_pct?: number | null;
  rivals: CompetitorAdRow[];
};
export type ProposedAdMockup = {
  title: string;
  image_url: string;
  source_url: string;
  product_name?: string;
  review_quote?: string;
  proposed_untested: true;
  created_at?: string;
};
export interface DtcStandardPresentation {
  version: 'rise-standard-2026-10-14'; domain: string; requested_domain?: string; headline: string; intro: string;
  review: { approved: boolean; checked_at?: string };
  hero_capture?: Capture | null; sections: Section[];
  competitor_benchmark?: CompetitorBenchmarkData | null;
  research_idea?: Idea;
  ad_mockups?: ProposedAdMockup[] | null;
}
const safe = (url?: string) => { try { const u = new URL(url!); return /^https?:$/.test(u.protocol) && !u.username && !u.password; } catch { return false; } };
const dated = (date?: string) => !!date && Number.isFinite(Date.parse(date));
const date = (value?: string) => dated(value) ? new Date(value!).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '';
const host = (url: string) => new URL(url).hostname.replace(/^www\./, '');
const samePage = (a: string, b: string) => { const x = new URL(a), y = new URL(b); return host(a) === host(b) && x.pathname.replace(/\/$/, '') === y.pathname.replace(/\/$/, '') && x.search === y.search; };

export function canShowStandardStory(data: DtcCommercialEvidence) {
  const s = data.presentation as DtcStandardPresentation;
  if (data.status !== 'present' || s?.version !== 'rise-standard-2026-10-14' || s.review?.approved !== true || !dated(s.review.checked_at) || typeof s.domain !== 'string' || !s.domain || (s.requested_domain != null && typeof s.requested_domain !== 'string') || typeof s.headline !== 'string' || !s.headline || typeof s.intro !== 'string' || !s.intro || !Array.isArray(s.sections) || !s.sections.length || !s.sections.every(x => x && Number.isInteger(x.test_index) && x.test_index >= 0)) return false;
  const markValid = (m?: Mark) => !!m && [m.x, m.y, m.w, m.h].every(n => typeof n === 'number' && n >= 0 && n <= 1) && m.w > 0 && m.h > 0 && m.x + m.w <= 1.001 && m.y + m.h <= 1.001;
  const captureValid = (c: Capture) => safe(c.url) && safe(c.source_url) && dated(c.captured_at) && host(c.source_url) === s.domain.replace(/^www\./, '');
  if (s.hero_capture && !captureValid(s.hero_capture)) return false;
  if (s.sections.length !== data.tests?.length || new Set(s.sections.map(x => x.test_index)).size !== s.sections.length) return false;
  return s.sections.every(x => {
    const t = data.tests[x.test_index];
    if (!t || !['title', 'observation', 'test', 'measure'].every(k => typeof t[k as keyof typeof t] === 'string' && t[k as keyof typeof t]) || x.headline !== t.title || x.body !== t.observation || x.action !== t.test || !Array.isArray(t.evidence) || !t.evidence.length || !t.evidence.every(e => e && typeof e.quote === 'string' && e.quote && safe(e.source_url)) || !t.evidence.some(e => e.kind === 'store' && host(e.source_url) === s.domain.replace(/^www\./, ''))) return false;
    const paid = t.evidence.some(e => e.kind === 'ad');
    if (x.lane !== (paid ? 'paid' : 'store')) return false;
    if (x.proposal_type !== t.proposal_type || (x.proposal_type && (paid || x.proposal_type !== 'paid_creative'))) return false;
    if (x.ad && (!Array.isArray(x.ad.destinations) || !x.ad.destinations.every(safe))) return false;
    if (x.captures != null && (!Array.isArray(x.captures) || !x.captures.every(c => c && safe(c.url) && dated(c.captured_at) && (c.kind === 'ad'
      ? t.evidence.some(e => e.kind === 'ad' && e.source_url === c.source_url && (c.quote == null || e.quote === c.quote)) && safe(c.source_url)
      : c.kind === 'page' && captureValid(c) && typeof c.quote === 'string' && t.evidence.some(e => e.kind === 'store' && e.quote === c.quote && samePage(e.source_url, c.source_url)) && markValid(c.mark))))) return false;
    if (x.capture && (!captureValid(x.capture) || !(t.evidence.some(e => samePage(e.source_url, x.capture!.source_url)) || x.ad?.destinations?.some(u => safe(u) && samePage(u, x.capture!.source_url))))) return false;
    if (x.ad && (!safe(x.ad.url) || !t.evidence.some(e => e.kind === 'ad' && e.source_url === x.ad!.url && e.quote === x.ad!.quote) || !data.journeys?.some(j => j.ad_url === x.ad!.url && JSON.stringify(j.destinations) === JSON.stringify(x.ad!.destinations)))) return false;
    return true;
  }) && !s.sections.some((x, i) => x.lane === 'paid' && s.sections.slice(0, i).some(y => y.lane === 'store'));
}

// 2026-11-23: no Facebook page of the store could be read, and Meta's Ad Library has no active ad linking to the
// store's domain (exact-phrase search). A verified statement about ads that show the domain, never "the page runs no ads".
const META_LINK_ZERO_VERIFIED = 'store-link-search-nomatch-2026-11-23';
const linkZero = (key: string, block: any) => key === 'meta' && block?.status === 'empty' && block.zero_verified === META_LINK_ZERO_VERIFIED && block.page_confirmed !== true && metaZeroConsistent(block, true);
// 2026-11-23: a store page that also runs ads to other sites, so its total cannot be confirmed. The same exact-domain
// search counts the active ads whose destination is the store's domain ("At least" when the search was a sample).
// Never the page's total: it only prints where the total is unknown, and the pool line stays closed to it.
const domainCount = (key: string, block: any): any => key === 'meta' && metaDomainCountVerified(block) ? block.domain_count : null;

function CompetitorBenchmark({ benchmark, brandName, storeCount }: { benchmark?: CompetitorBenchmarkData | null; brandName: string; storeCount: number | null }) {
  if (!benchmark || benchmark.version !== 'rise-rivals-2026-12-10' || !Array.isArray(benchmark.rivals)) return null;
  const rivals = benchmark.rivals.filter(r =>
    r && typeof r.name === 'string' && r.name.trim() && typeof r.domain === 'string' && r.domain.trim()
    && Number.isInteger(r.active_ad_count) && r.active_ad_count >= 0
    && safe(r.source_url) && dated(r.fetched_at),
  ).slice(0, 3);
  if (!rivals.length) return null;
  const ownCount = Number.isInteger(storeCount) ? storeCount : (Number.isInteger(benchmark.store_count) ? benchmark.store_count! : null);
  const maxCount = Math.max(1, ownCount ?? 0, ...rivals.map(r => r.active_ad_count));
  return <div className="ris-rivals" data-rivals-benchmark="1" data-reveal>
    <div className="ris-rivals-head">
      <p className="ris-label">Category Meta Ad Library benchmark</p>
      <p>Verified domain-matched stores checked alongside yours. Counts show active creative volume only, not spend or sales.</p>
    </div>
    <div className="ris-rivals-bars">
      {ownCount !== null ? <div className="ris-rival-row ris-rival-own">
        <div className="ris-rival-name"><strong>{brandName || 'Your store'}</strong><span>You</span></div>
        <div className="ris-rival-track"><span style={{ width: `${Math.max(4, Math.round((ownCount / maxCount) * 100))}%` }} /></div>
        <div className="ris-rival-meta"><b>{ownCount}</b>{typeof benchmark.store_fresh_30d_pct === 'number' ? <small>{Math.round(benchmark.store_fresh_30d_pct)}% fresh 30d</small> : null}</div>
      </div> : null}
      {rivals.map(r => <div className="ris-rival-row" key={r.domain}>
        <div className="ris-rival-name"><strong>{r.name}</strong><a href={r.source_url} target="_blank" rel="noopener noreferrer">Ad Library ↗</a></div>
        <div className="ris-rival-track"><span style={{ width: `${Math.max(4, Math.round((r.active_ad_count / maxCount) * 100))}%` }} /></div>
        <div className="ris-rival-meta"><b>{r.active_ad_count}</b>{typeof r.fresh_30d_pct === 'number' ? <small>{Math.round(r.fresh_30d_pct)}% fresh 30d</small> : <small>Checked {date(r.fetched_at)}</small>}</div>
      </div>)}
    </div>
  </div>;
}

function ProposedAdMockups({ mockups }: { mockups?: ProposedAdMockup[] | null }) {
  if (!Array.isArray(mockups)) return null;
  const valid = mockups.filter(m =>
    m && m.proposed_untested === true && typeof m.title === 'string' && m.title.trim()
    && safe(m.image_url) && safe(m.source_url),
  ).slice(0, 2);
  if (!valid.length) return null;
  return <section id="ad-concepts" className="ris-mockups" data-ad-mockups="1">
    <div className="ris-shell ris-section">
      <p className="ris-label">Proposed Meta ad concepts · Untested</p>
      <div className="ris-mockups-intro" data-reveal>
        <h2>What a first creative test could look like</h2>
        <p className="ris-body">Built from your live product photos and customer language. These are untested concepts prepared for review, not live ads.</p>
      </div>
      <div className="ris-mockups-grid">
        {valid.map((m, i) => <figure className="ris-mockup-card" key={`${m.image_url}-${i}`} data-reveal>
          <span className="ris-mockup-badge">Proposed concept · Untested</span>
          <img src={m.image_url} alt={`Proposed Meta ad concept: ${m.title}`} loading="lazy" />
          <figcaption>
            <strong dir="auto">{m.title}</strong>
            {m.product_name ? <span>{m.product_name}</span> : null}
            <a href={m.source_url} target="_blank" rel="noopener noreferrer">Built from your live page ↗</a>
          </figcaption>
        </figure>)}
      </div>
    </div>
  </section>;
}

function AdEvidence({ ads, adPool, benchmark, brandName }: { ads: any; adPool?: any; benchmark?: CompetitorBenchmarkData | null; brandName: string }) {
  const shown = (key: string, count: string): number | null => {
    const block = ads?.[key], value = block?.data?.[count];
    const confirmed = ((block?.status === 'present' && value > 0) || ((block?.status === 'empty' || block?.status === 'present') && value === 0 && (key === 'google' || metaZeroVerified(block) || linkZero(key, block))));
    return confirmed && Number.isInteger(value) && value >= 0 && dated(block.fetched_at) && safe(block.source_url) ? value : null;
  };
  const metaShown = shown('meta', 'active_ad_count');
  const poolLine = adPoolLine(adPool, ads?.meta, metaShown);
  return <section id="public-ads" className="ris-shell ris-public-ads"><p className="ris-label">Public ad records</p><div className="ris-ad-stats">{[['meta', 'Active Meta ads', 'active_ad_count'], ['google', 'Google creatives in the public records', 'ads_found']].map(([key, label, count]) => {
    const block = ads?.[key], value = shown(key, count), dc = value === null ? domainCount(key, block) : null;
    if (dc) return <div key={key}><strong>{dc.at_least ? <small>At least </small> : null}{dc.count}</strong><span>Active Meta ads showing your domain</span><small>Checked {date(dc.fetched_at)} · <a href={dc.source_url} target="_blank" rel="noopener noreferrer">Source ↗</a></small></div>;
    return <div key={key}>{value !== null ? <><strong>{block.data.capped ? <small>At least </small> : null}{value}</strong><span>{linkZero(key, block) ? 'Active Meta ads showing your domain' : key === 'meta' && value === 0 ? 'Active Meta ads on the identified Facebook page' : label}</span><small>Checked {date(block.fetched_at)} · <a href={block.source_url} target="_blank" rel="noopener noreferrer">Source ↗</a></small></> : <><span>{key === 'meta' ? 'Meta' : 'Google'}</span><small>No confirmed count for this review.</small></>}</div>;
  })}<p>Public ad records do not show spend or sales.</p></div>{poolLine ? <p className="ris-ad-pool" data-ad-pool="1">{poolLine}</p> : null}<CompetitorBenchmark benchmark={benchmark} brandName={brandName} storeCount={metaShown} /></section>;
}

function CaptureImage({ capture, alt, hero = false }: { capture: Capture; alt: string; hero?: boolean }) {
  const [failed, setFailed] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (image.current?.complete && !image.current.naturalWidth) setFailed(true);
  }, [capture.url]);
  return failed ? <span className="ris-capture-fallback">The screenshot is unavailable. Open the reviewed source page ↗</span> : <img ref={image} src={capture.url} alt={alt} loading={hero ? 'eager' : 'lazy'} fetchPriority={hero ? 'high' : 'auto'} onError={() => setFailed(true)} />;
}

const MarkBox = ({ mark }: { mark?: Mark }) => mark ? <span className="ris-mark" aria-hidden="true" style={{ left: `${mark.x * 100}%`, top: `${mark.y * 100}%`, width: `${mark.w * 100}%`, height: `${mark.h * 100}%` }} /> : null;

// Full-size view: zoom steps, drag or scroll to pan, Escape or the close button to leave.
function ZoomView({ capture, alt, onClose }: { capture: Capture; alt: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), pane = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1), [ratio, setRatio] = useState(4 / 3);
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const focus = useRef<{ fx: number; fy: number } | null>(null);
  useEffect(() => { const d = dialog.current; if (d && !d.open) d.showModal?.(); }, []);
  useEffect(() => { const p = pane.current, f = focus.current; if (!p || !f) return; p.scrollLeft = f.fx * p.scrollWidth - p.clientWidth / 2; p.scrollTop = f.fy * p.scrollHeight - p.clientHeight / 2; focus.current = null; }, [scale]);
  const m = capture.mark, zoomTo = (next: number, fx = m ? m.x + m.w / 2 : .5, fy = m ? m.y + m.h / 2 : .5) => { focus.current = { fx, fy }; setScale(Math.min(4, Math.max(1, next))); };
  return <dialog ref={dialog} className="ris-zoom" aria-label={`Zoomed view: ${alt}`} onClose={onClose}>
    <div className="ris-zoom-bar"><span>{capture.quote ? <>Marked: “{capture.quote}”</> : capture.kind === 'ad' ? 'Your public ad' : 'Reviewed page'}</span><div>
      <button type="button" onClick={() => zoomTo(scale - 1)} disabled={scale <= 1} aria-label="Zoom out">−</button><output aria-live="polite">{scale * 100}%</output>
      <button type="button" onClick={() => zoomTo(scale + 1)} disabled={scale >= 4} aria-label="Zoom in">+</button>
      <a href={capture.source_url} target="_blank" rel="noopener noreferrer">{capture.kind === 'ad' ? 'View the ad ↗' : 'Open page ↗'}</a>
      <button type="button" className="ris-zoom-close" onClick={() => { dialog.current?.close?.(); onClose(); }} aria-label="Close zoomed view">×</button></div></div>
    <div ref={pane} className="ris-zoom-pane" data-scale={scale}
      onPointerDown={e => { const p = pane.current!; drag.current = { x: e.clientX, y: e.clientY, left: p.scrollLeft, top: p.scrollTop, moved: false }; }}
      onPointerMove={e => { const d = drag.current, p = pane.current; if (!d || !p || !(e.buttons & 1)) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true; p.scrollLeft = d.left - dx; p.scrollTop = d.top - dy; }}
      onPointerUp={() => { setTimeout(() => { drag.current = null; }, 0); }}>
      <div className="ris-zoom-frame" style={{ width: `calc(min(100%, (100dvh - 140px) * ${ratio}) * ${scale})` }} onClick={e => { if (drag.current?.moved) return; const r = e.currentTarget.getBoundingClientRect(); zoomTo(scale >= 4 ? 1 : scale + 1, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }}>
        <img src={capture.url} alt={alt} draggable={false} onLoad={e => { const i = e.currentTarget; if (i.naturalWidth && i.naturalHeight) setRatio(i.naturalWidth / i.naturalHeight); }} /><MarkBox mark={capture.mark} />
      </div>
    </div>
  </dialog>;
}

function EvidenceShot({ capture, alt, hero = false }: { capture: Capture; alt: string; hero?: boolean }) {
  const [open, setOpen] = useState(false);
  const ad = capture.kind === 'ad';
  return <figure className={`ris-standard-capture ${capture.mark || ad ? 'ris-evidence-shot' : ''} ${ad ? 'ris-ad-shot' : ''}`} data-reveal>
    <button type="button" className="ris-zoom-open" onClick={() => setOpen(true)} aria-label={`Enlarge: ${alt}`}><CaptureImage capture={capture} alt={alt} hero={hero} /><MarkBox mark={capture.mark} /><span className="ris-zoom-hint" aria-hidden="true">Zoom ⤢</span></button>
    <figcaption>{ad ? <>{capture.quote ? <>Ad text: “{capture.quote}” · </> : 'Your public ad · '}Seen {date(capture.captured_at)} · <a href={capture.source_url} target="_blank" rel="noopener noreferrer">View&nbsp;the&nbsp;ad&nbsp;↗</a></> : <>{capture.quote ? <>Marked: “{capture.quote}” · </> : null}Page captured {date(capture.captured_at)} · <a href={capture.source_url} target="_blank" rel="noopener noreferrer">Open page ↗</a></>}</figcaption>
    {open ? <ZoomView capture={capture} alt={alt} onClose={() => setOpen(false)} /> : null}
  </figure>;
}

export function ComparedPages<T extends Capture>({ pages, group, renderShot }: { pages: T[]; group: string; renderShot: (c: T) => React.ReactNode }) {
  // Native radios keep both cited pages usable in static reports, including before hydration.
  return <fieldset className="ris-compare-pages"><legend>Compare the two store pages</legend>
    {pages.map((page, i) => <React.Fragment key={page.url}>
      <input type="radio" id={`${group}-${i}`} name={group} defaultChecked={i === 0} />
      <label htmlFor={`${group}-${i}`}>{i === 0 ? 'First' : 'Second'} page</label>
      <div className="ris-compared-page">{renderShot(page)}</div>
    </React.Fragment>)}
  </fieldset>;
}

export function RecordedDestinations({ ad }: { ad: Section['ad'] }) {
  return ad?.destinations.length ? <details className="ris-evidence ris-ad-destinations">
          <summary>Where this ad links <span aria-hidden="true">+</span></summary>
          <div><a href={ad.url} target="_blank" rel="noopener noreferrer">See the recorded ad ↗</a>
            <ul>{Array.from(new Set(ad.destinations)).map(url => <li key={url}>
              <a href={url} target="_blank" rel="noopener noreferrer">{url}</a>
            </li>)}</ul>
          </div>
        </details> : null;
}

// Quote the approved finding's own sources. Do not infer a mismatch from the number of pages.
function StoreExcerpts({ test, domain }: { test: DtcCommercialEvidence['tests'][number]; domain: string }) {
  const groups = new Map<string, Set<string>>();
  for (const item of test.evidence) {
    if (item.kind !== 'store' || host(item.source_url) !== domain.replace(/^www\./, '') || !item.quote.trim()) continue;
    const key = [...groups.keys()].find(url => samePage(url, item.source_url)) || item.source_url;
    const quotes = groups.get(key) || new Set<string>();
    quotes.add(item.quote);
    groups.set(key, quotes);
  }
  if (groups.size < 2 || groups.size > 4) return null;
  return <div className="ris-excerpts" aria-label="Quoted from the reviewed store pages">
    {[...groups].map(([url, quotes]) => {
      const path = new URL(url).pathname;
      const label = path === '/' ? 'Homepage' : path.includes('/products/') ? 'Product page'
        : path.endsWith('/refund-policy') ? 'Refund policy' : path.replace(/^\//, '').replace(/-/g, ' ');
      return <div key={url}><a href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a>
        {[...quotes].map(quote => <blockquote key={quote} dir="auto">“{quote}”</blockquote>)}</div>;
    })}
  </div>;
}

export function DtcGrowthStory({ companyName, domain, data, ads, adPool, bookingUrl, logo, cases = [] }: { companyName: string; domain: string; data: DtcCommercialEvidence; ads: any; adPool?: any; bookingUrl: string; logo: string; cases?: { name: string; url: string; headline?: string; image?: string }[] }) {
  const s = data.presentation as DtcStandardPresentation;
  const { root, wrapper, content, navigate } = useRiseStoryMotion();
  const primary = s.sections.slice(0, 4), secondary = s.sections.slice(4);
  const brandName = displayBrandName(companyName);
  const store = s.hero_capture;
  const shots = primary.flatMap((x, i) => (x.captures?.length ? x.captures : x.capture ? [x.capture] : [])
    .filter(c => store && c.url !== store.url && c.source_url !== store.source_url)
    .map(c => ({ capture: c, number: i + 1 })));
  const selected = shots.find(x => x.number === 1 && x.capture.kind === 'ad' &&
    (!primary[0].ad || primary[0].ad.url === x.capture.source_url)) || shots.find(x => x.capture.kind === 'ad') || shots[0];
  const second = selected?.capture;
  const plate = (c: Capture, label: string, alt: string) => ({
    label, href: c.source_url, date: date(c.captured_at),
    image: <CaptureImage capture={c} alt={alt} hero={c === store} />,
  });
  const finding = (section: Section, i: number) => {
    const captures = section.captures?.length ? section.captures : section.capture ? [section.capture] : [];
    const ads = captures.filter(c => c.kind === 'ad');
    const pages = captures.filter(c => c.kind !== 'ad');
    const primaryEvidence = ads.length ? ads : pages.length === 1 ? pages : [];
    const gallery = ads.length || pages.length > 1 ? pages : [];
    const test = data.tests[section.test_index];
    const policy = test.evidence.some(e => e.kind === 'store' && /\b(?:policies|refund-policy|returns-policy|guarantee)\b/i.test(new URL(e.source_url).pathname))
      && /\b(?:guarantee|eligible|eligibility|covered|refund|returns?)\b/i.test(section.action);
    const action = <div className="ris-takeaway" data-reveal><span>One change</span><p dir="auto">{section.action}</p></div>;
    const shot = (c: Capture) => <EvidenceShot key={c.url} capture={c} alt={c.kind === 'ad' ? `Public ad for ${section.headline}` : c.quote ? `“${c.quote}” on the source page for ${section.headline}` : `Source page for ${section.headline}`} />;
    return <section id={`finding-${section.test_index}`} key={section.test_index} className={`ris-standard-finding ${i % 2 ? 'ris-pair-section' : ''}`}>
      <div className="ris-shell ris-section">
        <p className="ris-label">{String(i + 1).padStart(2, '0')} / {section.proposal_type === 'paid_creative' ? 'Proposed paid test' : section.lane === 'paid' ? 'Paid ads' : 'Your store'}</p>
        <div className="ris-standard-grid">
          <div data-reveal>
            <h2 dir="auto">{section.headline}</h2>
            <div className="ris-observation">{section.body.split(/\n\s*\n/).map((paragraph, index) => <p className="ris-body" dir="auto" key={index}>{paragraph}</p>)}</div>
            {section.lane === 'store' && <StoreExcerpts test={test} domain={s.domain} />}
            {policy && <p className="ris-policy-note"><strong>Confirm the terms first.</strong> Check eligibility and exclusions with the store team before publishing the suggested wording.</p>}
            {!ads.length ? action : null}
          </div>
          {primaryEvidence.length ? <div className="ris-evidence-shots">{primaryEvidence.map(shot)}</div> : null}
        </div>
        {ads.length ? action : null}
        {gallery.length === 2 && gallery[0].source_url !== gallery[1].source_url
          ? <ComparedPages pages={gallery} group={`pages-${section.test_index}`} renderShot={shot} />
          : gallery.length ? <div className="ris-page-gallery"><p className="ris-label">Pages cited in this finding</p><div className="ris-evidence-shots">{gallery.map(shot)}</div></div> : null}
        <Evidence test={data.tests[section.test_index]} verbatim fullPlan />
        <RecordedDestinations ad={section.ad} />
      </div>
    </section>;
  };
  return <div className="ris-story ris-standard ris-edition" ref={root} onClick={navigate} data-rise-story={s.version}>
    <nav className="ris-nav" aria-label="Report navigation"><span className="ris-reading" aria-hidden="true" /><a href="https://risedtc.com" className="ris-logo"><img src={logo} alt="RISE DTC" /></a><div><a href="#public-ads">Paid ads</a>{s.sections.some(x => x.lane === 'store' && !x.proposal_type) ? <a href={`#finding-${s.sections.find(x => x.lane === 'store' && !x.proposal_type)!.test_index}`}>Your store</a> : null}</div><a className="ris-nav-cta" href="#rise-conversation">Let’s talk ↗</a></nav>
    <div ref={wrapper} className="ris-smooth-wrapper"><div ref={content} className="ris-smooth-content"><header id="hero" data-scan-section="hero" className="ris-hero"><div className="ris-shell ris-hero-grid"><div><p className="ris-label" data-reveal>Growth review · {s.sections.length} {s.sections.length === 1 ? 'finding' : 'findings'}</p><h1 dir="auto" data-reveal>{brandName || 'Your growth review'}</h1><p className="ris-lead" dir="auto" data-reveal>{s.intro}</p><a className="ris-explore" href={`#finding-${primary[0].test_index}`} data-reveal>Explore the findings <span>↓</span></a></div>
        {store && <EvidenceDeck
          store={plate(store, 'Your store', (brandName || 'Reviewed store') + ' homepage')}
          other={second ? plate(second, (second.kind === 'ad' ? 'Public ad' : 'Store page') + ' · ' + String(selected.number).padStart(2, '0'),
            (second.kind === 'ad' ? 'Public ad' : 'Reviewed page') + ' for ' + brandName) : undefined}
        />}
      </div><div className={`ris-shell ris-chapters ${primary.length === 1 ? 'ris-one-chapter' : ''}`}>{primary.map((x, i) => <a key={x.test_index} href={`#finding-${x.test_index}`}><b>{String(i + 1).padStart(2, '0')}</b><span><small>{x.proposal_type === 'paid_creative' ? 'Proposed paid test' : x.lane === 'paid' ? 'Paid ads' : 'Your store'}</small><strong dir="auto">{x.headline}</strong></span></a>)}</div></header>
      <main><AdEvidence ads={ads} adPool={adPool} benchmark={s.competitor_benchmark} brandName={brandName} />{primary.map(finding)}<ProposedAdMockups mockups={s.ad_mockups} /><ResearchIdea idea={s.review.approved ? s.research_idea : undefined} domain={domain} /><RiseCallClose companyName={companyName} bookingUrl={bookingUrl} cases={cases} />{secondary.length ? <details id="other-store-ideas" className="ris-secondary"><summary className="ris-shell"><div><strong>Other store ideas</strong><p>{secondary.length} additional {secondary.length === 1 ? 'finding' : 'findings'} from this review.</p></div><span aria-hidden="true">+</span></summary><div>{secondary.map((x, i) => finding(x, i + primary.length))}</div></details> : null}</main>
      <footer className="ris-shell ris-footer"><a href={`https://${domain}`} target="_blank" rel="noopener noreferrer">{brandName ? `Prepared for ${brandName}` : 'Reviewed store'} ↗</a><details><summary>About this review</summary><p>A dated review of store pages and available public ad records. These are proposed changes. Actual sales, acquisition costs and profit need store and ad-account data.</p></details></footer>
    </div></div>
  </div>;
}
