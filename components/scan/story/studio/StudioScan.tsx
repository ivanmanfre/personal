import React, {useEffect, useLayoutEffect, useMemo} from 'react';
import {ArrowUpRight} from 'lucide-react';
import {asset, type JourneyFixture} from '../../../dev/scan-walkthrough/journey/model';
import type {StoryKind} from '../../../dev/scan-walkthrough/journey/connectedModel';
import {StoryContext, useStory} from '../context';
import {DiagnosisArtifacts} from '../DiagnosisArtifacts';
import {GmailNewsletter} from '../GmailNewsletter';
import {StudioResults} from '../StudioResults';
import {OfferBlock} from '../v2/OfferBlock';
import {PeopleStory} from '../v2/PeopleStory';
import {bookUrl, pageShape} from '../v2/hero';
import {CLOSE} from '../v2/copy';
import {storageImage} from '../v2/storageImage';
import {brandFont, brandPalette} from '../BrandSlide';
import {contrastInk} from '../brandColors';
import {Hero, OpenChapter, BuyerReport} from './Review';
import {GuidedOpening, Target} from './GuidedOpening';
import {Content} from './Content';
import {LeadMagnet} from './LeadMagnet';
import {ProfilePreview} from './ProfilePreview';
import {Outreach} from './Outreach';
import {BookingExample} from './BookingExample';
import {brandName, companyOf, firstOf, hasBuyerReport, resourceNoun, withArticle} from './data';
import {startStudioLayer} from './layer.js';
import '../../../dev/scan-walkthrough/journey/connected.css';
import '../../../dev/scan-walkthrough/journey/bold.css';
import '../../../dev/scan-walkthrough/journey/studio.css';
import '../story-brand.css';
import '../story-plan.css';
import '../story-motion.css';
import '../competitor-engagers.css';
import '../v2/scan-v2.css';
import './studio-scan.css';
import './studio-port.css';

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c] as string));
const isPrerender = () => typeof window !== 'undefined' && !!(window as unknown as {__RISE_PRERENDER__?: boolean}).__RISE_PRERENDER__;
const TEAM_FACES = [
 {name: 'Iván', src: '/scan-studio/team-ivan.webp'},
 {name: 'Anna', src: '/scan-studio/cut-anna.webp'},
 {name: 'Leah', src: '/scan-studio/cut-leah.webp'},
];
/** CLOSE.body without its last sentence: the approved page ends on the calendar line. */
const closeBody = CLOSE.body.replace(/\s*Let’s map the process around your business\.$/, '');

/** The approved studio scan page (the approved studio build), filled with this scan's own data. The shared parts (newsletter,
 *  slides, lead magnet page) read the brand name from the edition, so this layout hands them a name, never stored colours. */
export function StudioScan({fixture, kind}: {fixture: JourneyFixture; kind: StoryKind}) {
 const raw = useStory();
 const plan = useMemo(() => {
  const name = brandName(raw.brand) || (raw.companyName || fixture.founder.company || fixture.founder.name || '').trim();
  // an optional cover that is not a URL string is treated as absent, so the page draws its own cover instead
  const coverImage = typeof raw.coverImage === 'string' && raw.coverImage ? raw.coverImage : undefined;
  return name === raw.brand && coverImage === raw.coverImage ? raw : {...raw, brand: name, coverImage};
 }, [raw, fixture]);
 return <StoryContext.Provider value={plan}><StudioPage fixture={fixture} kind={kind}/></StoryContext.Provider>;
}

function StudioPage({fixture, kind}: {fixture: JourneyFixture; kind: StoryKind}) {
 const plan = useStory(), company = companyOf(plan, fixture), first = firstOf(fixture), noun = resourceNoun(plan);
 const hasBuyers = hasBuyerReport(fixture);
 // The room's colours and type are scoped to html.st, so they exist only while this layout is mounted.
 useLayoutEffect(() => {
  const html = document.documentElement; html.classList.add('st');
  return () => html.classList.remove('st');
 }, []);
 // Motion is a client enhancement: the prerender bakes the still page and the layer starts in the browser.
 useEffect(() => {
  if (isPrerender()) return;
  const local = typeof fixture.lm_cover_local === 'string' ? fixture.lm_cover_local : '', cover = plan.coverImage || local, hook = (plan.plainPost || '').split('\n')[0];
  const tiles = [
   cover ? `<img src="${esc(storageImage(cover, 480))}" alt="" width="400" height="412">` : '',
   plan.slides?.[0]?.title ? `<div class="sx-tile"><b>${esc(plan.slides[0].title)}</b></div>` : '',
   hook ? `<div class="sx-tile sx-tile-light"><b>${esc(hook)}</b></div>` : '',
  ].filter(Boolean);
  while (tiles.length < 3) tiles.push(`<div class="sx-tile"><b>${esc(company || fixture.founder.name)}</b></div>`);
  return startStudioLayer({
   book: bookUrl(fixture.slug, 'nav'),
   navLabel: esc(`${company || fixture.founder.name} plan`),
   kitLabel: esc(noun === 'kit' ? 'The kit' : 'Lead magnet'),
   noun: esc(noun),
   aNoun: esc(withArticle(noun)),
   company: esc(company || fixture.founder.name),
   first: esc(first),
   sceneLabel: esc(`A shop front labelled ${company || fixture.founder.name}. A buyer gets ${first}’s message, walks to the window, finds nothing for them and leaves. The window then fills with ${first}’s posts and ${noun}. The next buyer stops, reads, walks in and replies.`),
   dm: (n: string) => esc(`Hey ${n}, I put together a free ${noun} for teams like yours. Want a copy?`),
   reply: esc('Yes please, send it over.'),
   tiles: tiles.slice(0, 3),
  });
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [fixture.slug]);
 const b = plan.resource?.brand, p = b ? brandPalette(b) : null;
 const vars = {'--sx-brand-font': brandFont(b?.font), ...(p ? {'--sx-dark': p.dark, '--sx-light': p.light, '--sx-accent': p.accent, '--sx-accent-ink': p.accentInk, '--sx-accent-on-dark': p.accentOnDark, '--sx-accent-on-dark-ink': contrastInk(p.accentOnDark), '--sx-accent-on-light': p.accentOnLight, '--sx-accent-on-light-ink': contrastInk(p.accentOnLight)} : {})} as React.CSSProperties;
 const shape = pageShape(fixture.firm);
 return <div className="connected-journey sample-story revenue-story story-plan story-plan-v2 story-plan-studio" style={vars}>
  <Hero fixture={fixture} kind={kind}/>
  <GuidedOpening>
   {/* Ivan 12-04: the samples (posts, lead magnet, warm outreach) come first, then where they are today. */}
   <OpenChapter id="content" title="How it would look on your feed"><Content fixture={fixture} kind={kind}/></OpenChapter>
   <OpenChapter id="resource" eyebrow="Your lead magnet" title={`The free ${noun} your buyers will ask for`} intro={`A free ${noun} ${first} gives away on LinkedIn. Every download gives ${company || 'you'} a named lead to follow up with.`}><LeadMagnet fixture={fixture} kind={kind}/></OpenChapter>
   <OpenChapter id="conversations" title="How the conversation starts"><Outreach fixture={fixture}/></OpenChapter>
   <div id="diagnosis" data-scan-section="diagnosis"><DiagnosisArtifacts fixture={fixture} resultLabel="90-day goals"/></div>
   {fixture.profileAudit && <div className="sp-profile" data-scan-section="profile"><ProfilePreview fixture={fixture} kind={kind}/></div>}
   <Target fixture={fixture} buyers={hasBuyers}/>
   <BuyerReport fixture={fixture}/>
   <OpenChapter id="nurture" title="The email after they download"><div className="ob"><div className="ob-col ob-news"><GmailNewsletter fixture={fixture}/></div></div></OpenChapter>
   <OpenChapter id="calls" title="From first reply to booked call"><BookingExample fixture={fixture}/></OpenChapter>
  </GuidedOpening>
  {fixture.partnerStory && <PeopleStory story={fixture.partnerStory}/>}
  <div id="stories" data-scan-section="stories" style={{scrollMarginTop: 90}}><StudioResults niche/></div>
  <OfferBlock slug={fixture.slug} shape={shape} studio/>
  <section className="sp-close" data-scan-section="close">
   <div><h2>{CLOSE.title}</h2>
    {/* Ivan 12-07: the close shows the team that ran the conversation, side by side, no single name in charge. */}
    <div className="sp-team">{TEAM_FACES.map(t => <figure key={t.name}><img src={asset(t.src)} alt={t.name} loading="lazy" decoding="async"/><figcaption>{t.name}</figcaption></figure>)}</div>
    <p>{closeBody}</p>
    <a className="studio-primary sp-close-cta" href={bookUrl(fixture.slug, 'close')} target="_blank" rel="noreferrer" data-scan-click="book-close">{CLOSE.cta} <ArrowUpRight size={18} aria-hidden="true"/></a>
   </div>
  </section>
  <footer className="journey-footer"><a href="#top">Back to the start ↑</a></footer>
 </div>;
}
export default StudioScan;
