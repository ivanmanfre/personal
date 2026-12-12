import React, {useEffect, useRef} from 'react';
import {ArrowDown, ArrowUpRight} from 'lucide-react';
import type {JourneyFixture} from '../../../dev/scan-walkthrough/journey/model';
import type {StoryKind} from '../../../dev/scan-walkthrough/journey/connectedModel';
import {useStory} from '../context';
import {BrandSlide} from '../BrandSlide';
import {MagnetCover} from '../../../dev/scan-walkthrough/journey/MagnetCover';
import {storageImage, withOriginal} from '../v2/storageImage';
import {bookUrl} from '../v2/hero';
import {companyOf, firstOf, hasBuyerReport, initials, noteTarget, publication, resourceNoun, shortHead, when, year} from './data';

/** The lead magnet's cover: the stored cover image in the lead's brand, else the drawn cover. */
export function LmCover({fixture, kind}: {fixture: JourneyFixture; kind: StoryKind}) {
 const plan = useStory(), cover = plan.coverImage || fixture.lm_cover_local;
 return cover
  ? <img className="sx-cover" src={storageImage(cover, 720)} onError={withOriginal(cover)} alt={plan.resource?.title || ''} loading="lazy" decoding="async"/>
  : <div className="sx-cover sx-cover-drawn"><MagnetCover kind={kind}/></div>;
}
/** The first carousel slide, drawn in the lead's brand. */
export const FirstSlide = () => { const plan = useStory(); return plan.slides?.length ? <div className="sx-slide"><BrandSlide index={0}/></div> : null; };

export function Hero({fixture, kind}: {fixture: JourneyFixture; kind: StoryKind}) {
 const plan = useStory(), root = useRef<HTMLElement>(null);
 const company = companyOf(plan, fixture), noun = resourceNoun(plan), avatar = fixture.founder.avatarUrl || fixture.profileAudit?.avatarUrl;
 const marketCount = fixture.outsideBuyers?.people?.length || 0;
 const ownCount = typeof fixture.audience?.engager_icp_count === 'number' ? fixture.audience.engager_icp_count : 0;
 const buyerTotal = marketCount + ownCount;
 const showBuyers = hasBuyerReport(fixture);
 useEffect(() => {
  const page = root.current?.closest('.story-plan');
  if (!page) return;
  const observer = new IntersectionObserver(entries => {
   for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('rv-entered'); observer.unobserve(entry.target); }
  }, {rootMargin: '0px 0px -5% 0px'});
  page.querySelectorAll('.rv-chapter>header,.rv-funnel,.rv-li-post,.lm-benefits,.go-target,.rv-market,.rv-own,.rv-note,.bp-workbench,.studio-result-lead,.sp-close,.dart-head').forEach(el => observer.observe(el));
  return () => observer.disconnect();
 }, []);
 return <section data-scan-section="hero" className="sv2-hero rv-hero" ref={root}>
  <div className="rv-intro"><div className="rv-hero-copy">
   <div className="rv-byline">{avatar && <img src={avatar} alt=""/>}<span>Prepared for {fixture.founder.name}{company ? ` · ${company}` : ''}</span></div>
   {buyerTotal > 0 && <div className="rv-hero-badge">{buyerTotal === 1 ? '1 matching buyer' : `${buyerTotal} matching buyers`} found active on LinkedIn</div>}
   <h1>{buyerTotal >= 3 ? <>{buyerTotal} active buyers.<br/>Let’s <span className="swipe">book them.</span></> : <>Make LinkedIn<br/>your <span className="swipe">revenue line.</span></>}</h1>
   <p>We write and publish your LinkedIn posts, send the {noun} to buyers who ask for it, and follow up until they book a call{company ? ` with ${company}` : ' with you'}.</p>
   <div className="rv-hero-actions">
    <a className="studio-primary" href="#content" data-scan-click="action-hero-plan">See the plan <ArrowDown size={16}/></a>
    {showBuyers && <a className="rv-hero-secondary" href="#buyers" data-scan-click="action-hero-buyers">See {buyerTotal === 1 ? 'the buyer' : `${buyerTotal} buyers`} <ArrowDown size={15}/></a>}
    <a className="rv-hero-book" href={bookUrl(fixture.slug, 'hero')} target="_blank" rel="noreferrer" data-scan-click="book-hero">Book a call <ArrowUpRight size={15}/></a>
   </div></div>
   <div className="rv-editions bp-section" aria-label={`${company || 'Your'} sample covers`}>
    <svg className="rv-ribbon" viewBox="0 0 600 420" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M-18 368 C86 367 78 280 166 281 S434 451 510 316 S550 133 624 121"/></svg>
    <a className="rv-edition rv-edition-kit" href="#resource" aria-label={`Open the ${noun}`}><LmCover fixture={fixture} kind={kind}/></a>
    {!!plan.slides?.length && <a className="rv-edition rv-edition-post" href="#bp-post-0" aria-label={`Open the ${plan.slides.length}-page LinkedIn carousel`}><FirstSlide/></a>}
   </div></div>
 </section>;
}

export function OpenChapter({id, title, intro, eyebrow, children}: {id: string; title: string; intro?: React.ReactNode; eyebrow?: string; children: React.ReactNode}) {
 return <section id={id} data-scan-section={id} className="rv-chapter">
  <header>{eyebrow && <small className="rv-eyebrow">{eyebrow}</small>}<h2>{title}</h2>{intro && <p>{intro}</p>}</header>
  <div>{children}</div>
 </section>;
}

function SourceLink({url, children}: {url?: string; children: React.ReactNode}) {
 return url ? <a href={url} target="_blank" rel="noreferrer">{children} <ArrowUpRight size={13}/></a> : <span>{children}</span>;
}

type Person = NonNullable<JourneyFixture['outsideBuyers']>['people'][number];
/** One of the posts we read, the way LinkedIn shows it: the post, its reactions, and the people under it who fit. */
export function PostMock({people, total, posts, likedLabel = 'Liked'}: {people: Person[]; total: number; posts: number; likedLabel?: string}) {
 const counts = people.reduce((m: Record<string, number>, p) => { m[p.postUrl] = (m[p.postUrl] || 0) + 1; return m; }, {});
 const url = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
 const hits = people.filter(p => p.postUrl === url), first = hits[0], shown = hits.slice(0, 4);
 const author = publication(first.competitor);
 return <article className="rv-li-post" aria-label={'LinkedIn post by ' + author}>
  <small className="rv-li-kicker">One of the posts we read</small>
  <header><span className="rv-li-logo">{author[0]}</span><div><b>{author}</b><small>{[first.competitor.split(' - ')[1], when(first.postedAt)].filter(Boolean).join(' · ')}</small></div><i aria-hidden="true">in</i></header>
  {first.postExcerpt && <p>{first.postExcerpt}</p>}
  <div className="rv-li-reacts"><span className="rv-li-stack" aria-hidden="true">{shown.slice(0, 3).map(p => <i key={p.name}>{initials(p.name)}</i>)}</span>{shown.length > 1 ? `${shown[0].name.split(' ')[0]}, ${shown[1].name.split(' ')[0]} and others` : `${shown[0].name.split(' ')[0]} and others`}</div>
  <div className="rv-li-fit"><b>{hits.length === 1 ? '1 person under this post fits your buyers' : `${hits.length} people under this post fit your buyers`}</b>
   <ul>{shown.map((p, i) => <li key={p.profileUrl || p.name} style={{'--i': i} as React.CSSProperties}><span className="rv-av">{initials(p.name)}</span><div><b>{p.name}</b><small>{shortHead(p.headline)}</small></div><em>{p.engaged === 'commented' ? 'Commented' : likedLabel}</em></li>)}</ul>
   {hits.length > shown.length && <small className="rv-li-more">+ {hits.length - shown.length} more on this post, {total} across all {posts} posts</small>}
  </div>
 </article>;
}

export function BuyerReport({fixture}: {fixture: JourneyFixture}) {
 const plan = useStory(), market = fixture.outsideBuyers, own = fixture.audience;
 const people = market?.people || [], first = firstOf(fixture);
 const ownCount = typeof own?.engager_icp_count === 'number' ? own.engager_icp_count : null, engagers = typeof own?.engagers === 'number' ? own.engagers : 0;
 const person = own?.named?.[0] as (undefined | {name: string; headline?: string; profile_url?: string; date?: string; how?: string});
 const showOwn = !!own && engagers > 0 && ownCount !== null;
 const target = noteTarget(fixture);
 if (!hasBuyerReport(fixture)) return null;
 const readOn = when(market?.readOn), y = year(market?.readOn), sources = market?.competitors.length || 0;
 const how = person?.how === 'commented' ? 'Commented on' : person?.how === 'liked' ? 'Liked' : 'Engaged with';
 return <section id="buyers" data-scan-section="buyers" className="rv-buyers">
  <header className="rv-heading"><h2>Where your buyers are reading</h2>{people.length ? <p>We read the latest posts from {sources === 1 ? '1 account' : sources ? `${sources} accounts` : 'accounts'} in your market and checked the people who liked or commented.{readOn ? ` Scan from ${readOn}${y ? ' ' + y : ''}.` : ''}</p> : <p>We read the people who engaged with your own recent posts.</p>}</header>
  {!!people.length && market && <ol className="rv-funnel" aria-label="How we found them">
   <li><b>{market.postsRead}</b><span>posts read</span></li>
   <li><b>{market.engagersRead}</b><span>people who liked or commented</span></li>
   <li className="is-match"><b>{people.length}</b><span>match your ICP</span></li>
  </ol>}
  <div className={people.length && showOwn ? 'rv-panels' : 'rv-panels sx-one'}>
   {!!people.length && market && <PostMock people={people} total={people.length} posts={market.postsRead}/>}
   {showOwn && own && <article className="rv-own"><h3>On your own posts</h3><div className="rv-stat">{ownCount}<small> of {engagers} people</small></div><p>Of the {engagers} people who engaged with {own.posts ? `your last ${own.posts} posts` : 'your recent posts'}, {ownCount === 0 ? 'none fit' : `${ownCount} fit`} the same buyers.</p>
    {engagers <= 40 && <div className="rv-dots" aria-hidden="true">{Array.from({length: engagers}, (_, i) => <i key={i} className={i < (ownCount || 0) ? 'matched' : ''}/>)}</div>}
    {person && <><div className="rv-person"><span className="rv-initials">{initials(person.name)}</span><div><SourceLink url={person.profile_url}>{person.name}</SourceLink>{person.headline && <small>{shortHead(person.headline)}</small>}</div></div><p className="rv-action">{how} your post{person.date ? ` on ${when(person.date)}` : ''}.</p></>}
   </article>}
  </div>
  {!!people.length && <details className="rv-all"><summary data-scan-click="action-buyers-all">See all {people.length} people and the posts they engaged with</summary><ul id="buyer-list" style={{scrollMarginTop: 90}}>{people.map(p => <li key={(p.profileUrl || p.name) + p.postUrl}><SourceLink url={p.profileUrl}>{p.name}</SourceLink><small>{p.company}</small><SourceLink url={p.postUrl}>{p.engaged === 'liked' ? 'Liked' : 'Commented on'} a {publication(p.competitor)} post</SourceLink></li>)}</ul></details>}
  {target && <FirstMessage fixture={fixture} person={target.person} note={target.note}/>}
  {!!people.length && <a className="rv-book" href={bookUrl(fixture.slug, 'buyers')} target="_blank" rel="noreferrer" data-scan-click="book-buyers">Talk through {people.length === 1 ? 'this buyer' : `these ${people.length} buyers`} with us <ArrowUpRight size={15}/></a>}
 </section>;
}

/** The first message to one real person from the read: the public post and their comment on the left, the drafted
 *  LinkedIn message on the right, as it would sit in the founder's inbox before it is sent. */
function FirstMessage({fixture, person, note}: {fixture: JourneyFixture; person: Person; note: string}) {
 const to = person.name.split(' ')[0], author = publication(person.competitor), date = when(person.commentedAt || person.postedAt);
 const avatar = fixture.founder.avatarUrl || fixture.profileAudit?.avatarUrl, head = person.headline ? shortHead(person.headline) : person.company;
 const lines = note.split(/\n+/).map(t => t.trim()).filter(Boolean);
 return <article className="rv-note fm" aria-label={`A first message to ${to}`}>
  <div className="fm-context">
   <small className="fm-kicker">{person.engaged === 'commented' ? 'Public comment' : 'Public like'}{date ? ` · ${date}` : ''}</small>
   <h3>A first message to {to}</h3>
   <div className="fm-post" data-mockup="linkedin">
    <header><span className="rv-li-logo">{author[0]}</span><div><b>{author}</b><small>Post{person.postedAt ? ` · ${when(person.postedAt)}` : ''}</small></div></header>
    {person.postExcerpt && <p>{person.postExcerpt}</p>}
    <div className="fm-engaged"><span className="sl-av" aria-hidden="true">{initials(person.name)}</span><div><b>{person.name}</b>{head && <small>{head}</small>}</div><em>{person.engaged === 'commented' ? 'Commented' : 'Liked'}</em></div>
   </div>
   <SourceLink url={person.postUrl}>See the post</SourceLink>
  </div>
  <div className="fm-dm sp-dm" data-mockup="linkedin">
   <header className="fm-dm-head"><span className="sl-av" aria-hidden="true">{initials(person.name)}</span><div><b>{person.name}</b>{head && <small>{head}</small>}</div><span className="ob-in" aria-hidden="true">in</span></header>
   <div className="fm-thread">
    <div className="fm-day">Draft · not sent yet</div>
    <div className="fm-from">{avatar ? <img src={avatar} alt=""/> : <span className="sl-av" aria-hidden="true">{initials(fixture.founder.name)}</span>}<b>{fixture.founder.name}</b></div>
    {lines.map((t, i) => <p key={i}>{t}</p>)}
   </div>
   <div className="fm-compose" aria-hidden="true"><span>Write a message…</span><i>Send</i></div>
  </div>
 </article>;
}

