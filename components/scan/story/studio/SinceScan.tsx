import React, {useEffect, useLayoutEffect} from 'react';
import {ArrowUpRight} from 'lucide-react';
import {asset as publicAsset} from '../../../dev/scan-walkthrough/journey/model';
import type {CompetitorEngager} from '../../../dev/scan-walkthrough/journey/model';
import {bookUrl} from '../v2/hero';
import {OpenChapter, PostMock} from './Review';
import {publication, shortHead, when} from './data';
import '../../../dev/scan-walkthrough/story-exhibits.css';
import '../../../dev/scan-walkthrough/journey/journey.css';
import '../scan-studio.css';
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

/** `second_resource_v1`: the second page's data, written by the resource builder (contract: asset-contract.md). */
export type SecondPerson = {
 id: string; name: string; headline: string; company: string; profile_url: string; engaged: 'commented' | 'liked';
 post_url: string; post_author: string; post_excerpt: string; posted_at: string; engaged_at: string; reason: string;
};
export type SecondResource = {
 version: string; slug: string; status: string; status_reason: string;
 prospect: {prospect_id: string; name: string; first_name: string; company: string; headline: string; profile_url: string; avatar_url: string};
 scan: {built_at: string; sent_at: string; buyer_definition: string; competitors: {name: string; page: string}[]};
 window: {from: string; to: string; days: number};
 read: {read_at: string; own_posts_found: number; own_posts_read: number; market_posts_read: number; engagers_read: number; partial: boolean; cost_usd: number};
 own: {posts: {url: string; at: string; excerpt: string}[]; people: SecondPerson[]};
 market: {accounts: {name: string; page: string}[]; people: SecondPerson[]};
 counts: {own_new: number; market_new: number; total_new: number};
 lead: {where: 'own' | 'market'; index: number} | null;
};

/** A LinkedIn display name can carry emoji and symbols. The page prints the plain name. */
export const plainName = (name: string) => (name || '').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}]/gu, '').replace(/\s+/g, ' ').trim() || (name || '').trim();
/** A stored excerpt is cut at a fixed length. A cut one ends on a whole word and three dots. */
export const tidyExcerpt = (text: string) => {
 const t = (text || '').trim();
 if (t.length < 138 || /[.!?"')\]]$/.test(t)) return t;
 const cut = t.slice(0, t.lastIndexOf(' ') > 80 ? t.lastIndexOf(' ') : t.length).replace(/[,;:\s]+$/, '');
 return cut + '...';
};
const tidyPerson = (p: SecondPerson): SecondPerson => ({...p, name: plainName(p.name), post_author: plainName(p.post_author), post_excerpt: tidyExcerpt(p.post_excerpt)});
/** Display copy of the asset: plain names and whole-word excerpts. Counts and facts are untouched. */
export const tidyAsset = (a: SecondResource): SecondResource => ({
 ...a, prospect: {...a.prospect, name: plainName(a.prospect.name)},
 own: {...a.own, people: a.own.people.map(tidyPerson)}, market: {...a.market, people: a.market.people.map(tidyPerson)},
});
const plural = (n: number, one: string, many: string) => (n === 1 ? `${n} ${one}` : `${n} ${many}`);
const SINCE_CLOSE = 'If you want to go through who to message first, pick a time.';
/** The elements the studio reveals on scroll (same list as the studio hero's observer). */
const REVEAL = '.rv-chapter>header,.rv-funnel,.rv-li-post,.lm-benefits,.go-target,.rv-market,.rv-own,.rv-note,.bp-workbench,.studio-result-lead,.sp-close,.dart-head';

/** The studio's PostMock wants the scan page's person shape: the post author goes where a market account name goes. */
const asEngager = (p: SecondPerson): CompetitorEngager => ({
 name: p.name, headline: p.headline, company: p.company, profileUrl: p.profile_url, reason: p.reason, engaged: p.engaged,
 competitor: p.post_author, postUrl: p.post_url, postExcerpt: p.post_excerpt, postedAt: p.posted_at, commentedAt: p.engaged === 'commented' ? p.engaged_at : undefined,
} as CompetitorEngager);

function Source({url, children}: {url?: string; children: React.ReactNode}) {
 return url ? <a href={url} target="_blank" rel="noreferrer">{children}</a> : <span>{children}</span>;
}

function People({people, own, posts}: {people: SecondPerson[]; own: boolean; posts: number}) {
 return <>
  <PostMock people={people.map(asEngager)} total={people.length} posts={posts} likedLabel="Reacted"/>
  <details className="rv-all" open>
   <summary>{plural(people.length, 'person', 'people')} and the posts they engaged with</summary>
   <ul>{people.map(p => <li key={(p.profile_url || p.name) + p.post_url}>
    <Source url={p.profile_url}>{p.name}</Source>
    {p.headline && <small>{shortHead(p.headline)}</small>}
    <small>{p.engaged === 'liked' ? 'Reacted to' : 'Commented on'} {own ? 'your post' : `a ${publication(p.post_author)} post`}{when(p.engaged_at) ? ` · ${when(p.engaged_at)}` : ''}</small>
    {p.reason && <small>{p.reason}</small>}
    <Source url={p.post_url}>See the post</Source>
   </li>)}</ul>
  </details>
 </>;
}

function SinceBody({asset}: {asset: SecondResource}) {
 // The room's colours and type are scoped to html.st, so they exist only while this page is mounted.
 useLayoutEffect(() => {
  const html = document.documentElement; html.classList.add('st');
  return () => html.classList.remove('st');
 }, []);
 // Same reveal-on-scroll as the studio page: elements enter once they are in view.
 useEffect(() => {
  if (typeof IntersectionObserver === 'undefined') return;
  const observer = new IntersectionObserver(entries => {
   for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('rv-entered'); observer.unobserve(entry.target); }
  }, {rootMargin: '0px 0px -5% 0px'});
  document.querySelectorAll('.story-plan ' + REVEAL.split(',').join(',.story-plan ')).forEach(el => observer.observe(el));
  return () => observer.disconnect();
 }, []);
 const {prospect, scan, read, own, market, counts, slug} = tidyAsset(asset);
 const total = counts.total_new, builtOn = when(scan.built_at), readOn = when(read.read_at);
 const accounts = (market.accounts?.length || scan.competitors?.length || 0);
 const readNote = read.own_posts_found > read.own_posts_read
  ? `We read your ${read.own_posts_read} newest posts with reactions.`
  : read.partial ? 'Some of the read did not finish, so this list may be short.' : '';
 const places = accounts === 0 ? 'your posts' : accounts === 1 ? 'your posts and the same account in your market' : `your posts and the same ${accounts} accounts in your market`;
 return <main className="scan-journey scan-studio" id="top">
  <div className="journey-topbar"><a href="#top" className="journey-wordmark" aria-label="InboundOnSteroids">inbound<b>on</b>steroids</a><a className="studio-topbar-cta" href={bookUrl(slug, 'since')} target="_blank" rel="noreferrer" data-scan-click="book-since-header">Book a call</a></div>
  <div className="connected-journey sample-story revenue-story story-plan story-plan-v2 story-plan-studio">
   <section data-scan-section="hero" className="sv2-hero rv-hero">
    <div className="rv-intro"><div className="rv-hero-copy">
     <div className="rv-byline">{prospect.avatar_url && <img src={prospect.avatar_url} alt=""/>}<span>Prepared for {prospect.name}{prospect.company ? ` · ${prospect.company}` : ''}</span></div>
     <small className="rv-eyebrow">Since your scan</small>
     <h1>{total === 1 ? '1 new person who fits your buyers' : `${total} new people who fit your buyers`} since <span className="swipe">{builtOn}.</span></h1>
     <p>We built your scan on {builtOn}. Since then we kept reading the same places: {places}. These are the new people who fit your buyers.</p>
     {scan.buyer_definition && <small className="rv-li-more">{scan.buyer_definition}</small>}
    </div></div>
   </section>
   {own.people.length > 0 && <OpenChapter id="own" title="On your posts"><People people={own.people} own posts={read.own_posts_read}/></OpenChapter>}
   {market.people.length > 0 && <OpenChapter id="market" title="On posts in your market"><People people={market.people} own={false} posts={read.market_posts_read}/></OpenChapter>}
   <section className="rv-buyers" data-scan-section="read"><p className="rv-li-more">Read on {readOn}: {plural(read.own_posts_read + read.market_posts_read, 'post', 'posts')}, {plural(read.engagers_read, 'reaction or comment', 'reactions and comments')}.{readNote ? ` ${readNote}` : ''}</p></section>
   <section className="sp-close" data-scan-section="close">
    <img src={publicAsset('/ivan-portrait-800.webp')} alt="Iván Manfredi" loading="lazy" decoding="async"/>
    <div><p>{SINCE_CLOSE}</p>
     <a className="studio-primary sp-close-cta" href={bookUrl(slug, 'since')} target="_blank" rel="noreferrer" data-scan-click="book-since-close">Book a call with us <ArrowUpRight size={18} aria-hidden="true"/></a>
    </div>
   </section>
  </div>
 </main>;
}

/** "What changed since your scan": the people who fit the scan's buyers and engaged after the scan was built.
 *  Only a ready asset has a page; any other status renders nothing. */
export function SinceScan({asset}: {asset: SecondResource}) {
 if (!asset || asset.status !== 'ready') return null;
 return <SinceBody asset={asset}/>;
}
export default SinceScan;
