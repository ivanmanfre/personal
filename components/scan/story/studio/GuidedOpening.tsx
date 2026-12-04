import React, {useState} from 'react';
import type {JourneyFixture} from '../../../dev/scan-walkthrough/journey/model';
import {useStory} from '../context';
import {initials, publication, shortHead, when} from './data';

export function GuidedOpening({children}: {children: React.ReactNode}) {
 // The page-wide red thread and the sticky nav live in layer.ts, outside React.
 return <div className="go-opening">{children}</div>;
}

type Row = {key: string; name: string; sub: string; why: string; source: string};
/** "You sell to B2B firms, and this is the founder of a firm serving law firms." reads as "Founder of a firm serving law firms." */
const whyFit = (reason: string) => {
 const t = (reason || '').replace(/^you sell to [^.]*?,\s*and (this|they|he|she) (is|are)\s+(an?|the)?\s*/i, '').trim();
 return t ? t[0].toUpperCase() + t.slice(1) : '';
};

/** Who makes the shortlist: the ICP from the scan on one card, and the shortlist itself as the client reviews it,
 *  filled with the real people the market read found (else the scan's own segments), each one kept or left out. */
export function Target({fixture, buyers = true}: {fixture: JourneyFixture; buyers?: boolean}) {
 const plan = useStory();
 const segments = (plan.segments || []).filter(s => s.label?.trim()).slice(0, 3);
 const buyer = plan.buyerRole?.trim() || fixture.buyer.role;
 const market = fixture.outsideBuyers;
 const seen = new Set<string>();
 const id = (p: {profileUrl?: string; name: string; headline?: string; company?: string}) => p.profileUrl || `${p.name}|${p.headline || p.company || ''}`;
 const people = (market?.uniquePeople?.length ? market.uniquePeople : market?.people || []).filter(p => p.name && !seen.has(id(p)) && seen.add(id(p)));
 const rows: Row[] = people.length
  ? people.slice(0, 5).map((p, i) => ({key: `${i}:${id(p)}`, name: p.name, sub: shortHead(p.headline || p.company || ''), why: whyFit(p.reason), source: `${p.engaged === 'commented' ? 'Commented on' : 'Liked'} a ${publication(p.competitor)} post${when(p.commentedAt || p.postedAt) ? ' · ' + when(p.commentedAt || p.postedAt) : ''}`}))
  : segments.map((s, i) => ({key: `${i}:${s.label}`, name: s.label.trim(), sub: '', why: (s.note || '').trim(), source: ''}));
 const [out, setOut] = useState<Set<string>>(() => new Set());
 const flip = (k: string) => setOut(prev => { const n = new Set(prev); if (n.has(k)) n.delete(k); else n.add(k); return n; });
 const total = rows.length, kept = total - out.size;
 return <section id="target" data-scan-section="target" className="go-target sl">
  <header><small className="rv-eyebrow">Who we’d target</small><h2>Who makes the shortlist?</h2><p>Your ICP (ideal client profile). You review the shortlist before outreach begins.</p></header>
  <div className="sl-grid">
   <aside className="sl-icp">
    <small>Your ICP</small>
    <h3>{buyer}</h3>
    {!!segments.length && <ul className="sl-chips" aria-label="Segments">{segments.map((s, i) => <li key={`${i}:${s.label}`}>{s.label.trim()}</li>)}</ul>}
    {plan.coldTrigger?.trim() && <div className="sl-signal"><small>The signal we watch for</small><p>{plan.coldTrigger.trim()}</p></div>}
   </aside>
   {!!rows.length && <div className="sl-list" data-mockup="shortlist">
    <div className="sl-bar"><b>Shortlist preview</b><span>{people.length ? `${kept} of ${total} kept` : total === 1 ? (kept ? '1 buyer group' : 'Left out') : `${kept} of ${total} buyer groups kept`}</span></div>
    <ol>{rows.map((r, i) => { const off = out.has(r.key); return <li key={r.key} className={off ? 'is-out' : undefined} style={{'--i': i} as React.CSSProperties}>
     <span className="sl-av" aria-hidden="true">{initials(r.name)}</span>
     <div className="sl-who"><b>{r.name}</b>{r.sub && <small>{r.sub}</small>}{r.why && <p>{r.why}</p>}{r.source && <em>{r.source}</em>}</div>
     <button type="button" className="sl-keep" aria-pressed={!off} onClick={() => flip(r.key)} aria-label={`${off ? 'Keep' : 'Leave out'} ${r.name}`}>{off ? 'Left out' : 'Keep'}</button>
    </li>; })}</ol>
    <footer>{people.length > rows.length ? `+ ${people.length - rows.length} more found. ` : ''}You confirm which buyers fit and who to leave out. Choices on this preview reset on reload.</footer>
   </div>}
  </div>
  {buyers && <a href="#buyers">See where we found them ↓</a>}
 </section>;
}
