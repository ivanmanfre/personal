import React from 'react';
import {motion, useReducedMotion} from 'framer-motion';
import {ArrowUpRight} from 'lucide-react';
import {asset} from '../../dev/scan-walkthrough/journey/model';

type CaseKey = 'kyle' | 'mattan' | 'davorin' | 'jonathan';

/** Picks the closest verified client result for the prospect's vertical so the lead proof card matches their business model. */
export function pickLeadCase(context?: string): CaseKey {
 const c = (context || '').toLowerCase();
 if (!c.trim()) return 'kyle';
 if (/\b(seo|geo|aio|organic search|search marketing|search engine|link building|content marketing|content agency|inbound|demand gen)\b/.test(c)) return 'jonathan';
 if (/\b(influencer|creator|ugc|talent|tiktok|youtube|brand studio|creative|design studio|video|production|pr |public relations)\b/.test(c)) return 'davorin';
 if (/\b(dtc|d2c|ecommerce|e-commerce|shopify|paid media|meta ads|google ads|ppc|performance|cro|klaviyo|retention|saas|software|dev |ai |revops|lead gen|outbound|b2b marketing|growth agency|digital agency)\b/.test(c)) return 'mattan';
 return 'kyle';
}

const SUPPORT_FOR: Record<CaseKey, [CaseKey, CaseKey]> = {
 kyle: ['mattan', 'davorin'],
 mattan: ['jonathan', 'davorin'],
 davorin: ['mattan', 'jonathan'],
 jonathan: ['mattan', 'davorin'],
};

/** Existing case evidence, with one lead result and quieter supporting results. `niche` adds each client's niche to the role (studio layout). */
export function StudioResults({niche = false, prospectContext}: {niche?: boolean; prospectContext?: string} = {}) {
 const reduced = useReducedMotion();
 const leadKey = pickLeadCase(prospectContext);
 const cases: Record<CaseKey, {
  name: string; role: string; img: string;
  leadMetric: React.ReactNode; supportMetric: React.ReactNode;
  leadContext: string; supportText: string;
  href?: string; linkText?: string; clickId?: string;
 }> = {
  kyle: {
   name: 'Kyle Hunt',
   role: 'Agency ops coach',
   img: asset('/content-system/kyle-portrait.webp'),
   leadMetric: <><span>$30k</span><span className="studio-result-arrow" aria-label="to">→</span><strong>$80k<motion.i aria-hidden="true" initial={reduced ? false : {scaleX:0}} whileInView={{scaleX:1}} viewport={{once:true,amount:.6}} transition={{duration:.9,ease:[.16,1,.3,1]}}/></strong></>,
   supportMetric: <>$30k→$80k<span>/mo</span></>,
   leadContext: 'a month, across the 90 days we ran his LinkedIn.',
   supportText: 'Across the 90 days we ran his LinkedIn content, lead magnets and outreach.',
   href: 'https://inboundonsteroids.com/case/kyle-hunt/',
   linkText: 'See Kyle’s case study',
   clickId: 'action-case-kyle',
  },
  jonathan: {
   name: 'Jonathan Kiekbusch',
   role: niche ? 'Founder, SwishDM · eCommerce SEO & GEO agency' : 'Founder, SwishDM',
   img: asset('/content-system/jonathan-portrait.jpg'),
   leadMetric: <><strong>~$20k<motion.i aria-hidden="true" initial={reduced ? false : {scaleX:0}} whileInView={{scaleX:1}} viewport={{once:true,amount:.6}} transition={{duration:.9,ease:[.16,1,.3,1]}}/></strong><span>/mo</span></>,
   supportMetric: <>~$20k<span>/mo</span></>,
   leadContext: 'in qualified pipeline from 3 calls booked in month 1. We run his LinkedIn content, AI-search audits and outreach.',
   supportText: 'In qualified pipeline from 3 calls booked in month 1. We run his LinkedIn content, AI-search audits and outreach.',
  },
  mattan: {
   name: 'Mattan Danino',
   role: niche ? 'Founder, RISE DTC · Performance growth agency for DTC brands' : 'Founder, RISE DTC',
   img: 'https://resources.risedtc.com/tools/assets/mattan.jpg',
   leadMetric: <><strong>+$20k<motion.i aria-hidden="true" initial={reduced ? false : {scaleX:0}} whileInView={{scaleX:1}} viewport={{once:true,amount:.6}} transition={{duration:.9,ease:[.16,1,.3,1]}}/></strong><span>/mo</span></>,
   supportMetric: <>+$20k<span>/mo</span></>,
   leadContext: 'in new revenue closed by month 3. We run his content, lead magnets and outreach.',
   supportText: 'In new revenue closed by month 3. We run his content, lead magnets and outreach.',
   href: 'https://resources.risedtc.com/tools/',
   linkText: 'See his lead magnets',
   clickId: 'action-case-mattan',
  },
  davorin: {
   name: 'Davorin Smit',
   role: niche ? 'Founder, ARCH · Influencer marketing agency' : 'Founder, ARCH. Influencer Agency',
   img: asset('/content-system/davorin-portrait.webp'),
   leadMetric: <><strong>2 clients<motion.i aria-hidden="true" initial={reduced ? false : {scaleX:0}} whileInView={{scaleX:1}} viewport={{once:true,amount:.6}} transition={{duration:.9,ease:[.16,1,.3,1]}}/></strong></>,
   supportMetric: <>2 clients</>,
   leadContext: 'closed in month 1. We run his LinkedIn content and outreach.',
   supportText: 'Closed in month 1. We run his LinkedIn content and outreach.',
  },
 };
 const lead = cases[leadKey];
 const supportKeys = SUPPORT_FOR[leadKey];
 return <section className="studio-results" aria-labelledby="studio-results-title">
  <header><span className="sp-eyebrow">Founders we run this for</span><h2 id="studio-results-title">What the first<br/>months looked like.</h2></header>
  <article className="studio-result-lead" data-lead-case={leadKey}>
   <div className="studio-result-person"><img src={lead.img} alt={lead.name} loading="lazy"/><div><b>{lead.name}</b><span>{lead.role}</span></div></div>
   <div className="studio-result-outcome">
    <p className="studio-result-metric">{lead.leadMetric}</p>
    <p className="studio-result-context">{lead.leadContext}</p>
    {lead.href && <a href={lead.href} target="_blank" rel="noreferrer" data-scan-click={lead.clickId}>{lead.linkText} <ArrowUpRight size={17} aria-hidden="true"/></a>}
   </div>
  </article>
  <div className="studio-results-support">
   {supportKeys.map(k => {
    const c = cases[k];
    return <article key={k}>
     <div className="studio-result-person"><img src={c.img} alt={c.name} loading="lazy"/><div><b>{c.name}</b><span>{c.role}</span></div></div>
     <strong className="studio-support-metric">{c.supportMetric}</strong>
     <p>{c.supportText}</p>
     {c.href && <a href={c.href} target="_blank" rel="noreferrer" data-scan-click={c.clickId}>{c.linkText} <ArrowUpRight size={17} aria-hidden="true"/></a>}
    </article>;
   })}
  </div>
 </section>;
}
