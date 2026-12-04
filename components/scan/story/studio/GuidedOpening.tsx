import React from 'react';
import type {JourneyFixture} from '../../../dev/scan-walkthrough/journey/model';
import {useStory} from '../context';

export function GuidedOpening({children}: {children: React.ReactNode}) {
 // The page-wide red thread and the sticky nav live in layer.ts, outside React.
 return <div className="go-opening">{children}</div>;
}

/** Who makes the shortlist: the buyer, the segments and the signal from the scan, then what the client confirms. */
export function Target({fixture, buyers = true}: {fixture: JourneyFixture; buyers?: boolean}) {
 const plan = useStory();
 const segments = (plan.segments || []).map(s => s.label?.trim()).filter(Boolean).slice(0, 3);
 const buyer = plan.buyerRole?.trim() || fixture.buyer.role;
 const rows = ([
  ['Buyer', buyer],
  ['Segments', segments.join(' · ')],
  ['Project signal', plan.coldTrigger?.trim()],
  ['You confirm', 'Which buyers fit and who to leave out'],
 ] as [string, string | undefined][]).filter((r): r is [string, string] => !!r[1]);
 return <section id="target" data-scan-section="target" className="go-target">
  <header><small className="rv-eyebrow">Who we’d target</small><h2>Who makes the shortlist?</h2><p>Your ICP (ideal client profile). You review the shortlist before outreach begins.</p></header>
  <dl>{rows.map(([label, value]) => <div key={label} className={value.length > 70 ? 'sx-long' : undefined}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  {buyers && <a href="#buyers">See where we found potential buyers ↓</a>}
 </section>;
}
