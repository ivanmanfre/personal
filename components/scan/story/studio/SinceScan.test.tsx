// @vitest-environment jsdom
import React from 'react';
import {describe, it, expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {SinceScan, plainName, tidyExcerpt, type SecondResource} from './SinceScan';
import ready from '../../../dev/scanlab/since-ready.json';
import ownOnly from '../../../dev/scanlab/since-own-only.json';
import marketOnly from '../../../dev/scanlab/since-market-only.json';
import thin from '../../../dev/scanlab/since-thin.json';
// Every fixture here is invented (dev/scanlab/since-*.json). No real prospect appears in this file.

const as = (j: unknown) => j as SecondResource;
const dom = (a: SecondResource) => {
 const host = document.createElement('div');
 host.innerHTML = renderToStaticMarkup(<SinceScan asset={a}/>);
 return host;
};
const text = (host: HTMLElement) => (host.textContent || '').replace(/\s+/g, ' ').trim();
const rows = (host: HTMLElement, id: string) => Array.from(host.querySelectorAll(`#${id} .rv-all li`));

describe('SinceScan, ready asset with own and market people', () => {
 const host = dom(as(ready));
 const t = text(host);

 it('shows the eyebrow, the plural H1 with the scan date, and the intro with the account count', () => {
  expect(t).toContain('Since your scan');
  expect(host.querySelector('h1')?.textContent).toBe('9 new people who fit your buyers since 20 Nov.');
  expect(t).toContain('We built your scan on 20 Nov. Since then we kept reading the same places: your posts and the same 2 accounts in your market. These are the new people who fit your buyers.');
 });
 it('shows the buyer definition from the scan', () => {
  expect(t).toContain('Sales leaders at freight and logistics firms with a sales team of ten or more.');
 });
 it('renders both sections with the right people', () => {
  expect(host.querySelector('#own h2')?.textContent).toBe('On your posts');
  expect(host.querySelector('#market h2')?.textContent).toBe('On posts in your market');
  expect(rows(host, 'own')).toHaveLength(4);
  expect(rows(host, 'market')).toHaveLength(5);
  for (const n of ['Dana Buyer', 'Lee Operator', 'Sam Director', 'Robin Chief']) expect(host.querySelector('#own')!.textContent).toContain(n);
  for (const n of ['Jo Manager', 'Alex Lead', 'Kim Partner', 'Morgan Head', 'Taylor Exec']) expect(host.querySelector('#market')!.textContent).toContain(n);
  expect(host.querySelector('#own')!.textContent).not.toContain('Jo Manager');
 });
 it('shows the LinkedIn post mock for the post with the most people, in each section', () => {
  const own = host.querySelector('#own .rv-li-post')!, market = host.querySelector('#market .rv-li-post')!;
  expect(own.textContent).toContain('3 people under this post fit your buyers');
  expect(own.getAttribute('aria-label')).toBe('LinkedIn post by Pat Prospect');
  expect(market.textContent).toContain('3 people under this post fit your buyers');
  expect(market.getAttribute('aria-label')).toBe('LinkedIn post by Rival One');
 });
 it('every person row has the judge reason, a post link, a name, a headline and Commented or Reacted', () => {
  const all = [...rows(host, 'own'), ...rows(host, 'market')];
  expect(all).toHaveLength(9);
  const people = [...(ready.own.people), ...(ready.market.people)];
  all.forEach((li, i) => {
   const p = people[i];
   expect(li.textContent).toContain(p.reason);
   expect(li.textContent).toContain(p.name);
   expect(li.textContent).toMatch(p.engaged === 'commented' ? /Commented on/ : /Reacted to/);
   const post = Array.from(li.querySelectorAll('a')).find(a => a.getAttribute('href') === p.post_url);
   expect(post, p.name).toBeTruthy();
  });
 });
 it('links the name to the profile when there is one, and leaves it plain when there is not', () => {
  const dana = Array.from(host.querySelectorAll('#own .rv-all li a')).find(a => a.textContent?.startsWith('Dana Buyer'));
  expect(dana?.getAttribute('href')).toBe('https://www.linkedin.com/in/invented-dana-buyer/');
  const noUrl = ready.own.people.find(p => !p.profile_url)!;
  expect(noUrl).toBeTruthy();
  const li = rows(host, 'own').find(l => l.textContent?.includes(noUrl.name))!;
  expect(Array.from(li.querySelectorAll('a')).map(a => a.textContent).some(x => x?.startsWith(noUrl.name))).toBe(false);
 });
 it('shows the market post author and the own-post wording', () => {
  expect(rows(host, 'market')[0].textContent).toContain('Rival One');
  expect(rows(host, 'own')[0].textContent).toContain('your post');
 });
 it('has the read line with the read date, posts and people', () => {
  expect(t).toContain('Read on 12 Dec: 12 posts, 214 reactions and comments.');
  expect(t).not.toContain('newest posts');
  expect(t).not.toContain('did not finish');
 });
 it('closes with one plain line and the booking link tagged since', () => {
  const close = host.querySelector('.sp-close')!;
  expect(close.textContent).toContain('If you want to go through who to message first, pick a time.');
  const a = close.querySelector('a')!;
  expect(a.getAttribute('href')).toContain('utm_content=since');
  expect(a.getAttribute('href')).toContain('utm_campaign=pat-prospect-9z');
  expect(a.getAttribute('href')).toContain('utm_source=scan');
  expect(close.querySelector('h2')).toBeNull();
 });
 it('has the wordmark top bar and a Book a call link', () => {
  expect(host.querySelector('.journey-wordmark')?.getAttribute('aria-label')).toBe('InboundOnSteroids');
  expect(host.querySelector('.studio-topbar-cta')?.textContent).toBe('Book a call');
  expect(host.querySelector('.studio-topbar-cta')?.getAttribute('href')).toContain('utm_content=since');
 });
 it('uses the studio wrapper classes', () => {
  expect(host.querySelector('main.scan-journey.scan-studio')).toBeTruthy();
  expect(host.querySelector('.connected-journey.sample-story.revenue-story.story-plan.story-plan-v2.story-plan-studio')).toBeTruthy();
 });
 it('has no em dash and no exclamation mark, speaks as we, never as I or with Ivan', () => {
  const html = renderToStaticMarkup(<SinceScan asset={as(ready)}/>);
  expect(t).not.toContain('—');
  expect(t).not.toContain('!');
  expect(t).not.toMatch(/\bI\b/);
  expect(t).not.toMatch(/with Ivan/i);
  expect(html).not.toContain('<style');
  expect(t).not.toMatch(/\bnot [^.]{1,40}\bbut\b/i);
 });
});

describe('SinceScan, one section only', () => {
 it('own only hides the market section', () => {
  const host = dom(as(ownOnly));
  expect(host.querySelector('#own')).toBeTruthy();
  expect(host.querySelector('#market')).toBeNull();
  expect(text(host)).not.toContain('On posts in your market');
  expect(host.querySelectorAll('h2')).toHaveLength(1);
  expect(text(host)).toContain('your posts and the same 2 accounts in your market');
  expect(rows(host, 'own')).toHaveLength(4);
  expect(host.querySelector('h1')?.textContent).toBe('4 new people who fit your buyers since 20 Nov.');
 });
 it('market only hides the own section', () => {
  const host = dom(as(marketOnly));
  expect(host.querySelector('#market')).toBeTruthy();
  expect(host.querySelector('#own')).toBeNull();
  expect(text(host)).not.toContain('On your posts');
  expect(host.querySelectorAll('h2')).toHaveLength(1);
  expect(rows(host, 'market')).toHaveLength(3);
  expect(host.querySelector('h1')?.textContent).toBe('3 new people who fit your buyers since 20 Nov.');
 });
});

describe('SinceScan, partial reads', () => {
 it('says how many own posts were read when more were found', () => {
  const t = text(dom(as(ownOnly)));
  expect(t).toContain('Read on 12 Dec: 3 posts, 214 reactions and comments. We read your 3 newest posts with reactions.');
  expect(t).not.toContain('did not finish');
 });
 it('says the read did not finish when it is partial and the post count does not explain it', () => {
  const t = text(dom(as(marketOnly)));
  expect(t).toContain('Some of the read did not finish, so this list may be short.');
  expect(t).not.toContain('newest posts');
 });
 it('adds nothing when the read is complete', () => {
  const a = JSON.parse(JSON.stringify(ready)) as SecondResource;
  expect(text(dom(a))).toMatch(/Read on 12 Dec: 12 posts, 214 reactions and comments\.\s*(If you|$)/);
 });
});

describe('SinceScan, singular wording', () => {
 const one = (): SecondResource => {
  const a = JSON.parse(JSON.stringify(ownOnly)) as SecondResource;
  a.own.people = a.own.people.slice(0, 1);
  a.market.accounts = a.market.accounts.slice(0, 1);
  a.read = {...a.read, own_posts_read: 1, market_posts_read: 0, engagers_read: 1};
  a.counts = {own_new: 1, market_new: 0, total_new: 1};
  return a;
 };
 it('says 1 new person, 1 account, 1 post and 1 person', () => {
  const host = dom(one()), t = text(host);
  expect(host.querySelector('h1')?.textContent).toBe('1 new person who fits your buyers since 20 Nov.');
  expect(t).toContain('the same account in your market');
  expect(t).toContain('Read on 12 Dec: 1 post, 1 reaction or comment.');
  expect(t).toContain('1 person under this post fits your buyers');
 });
});

describe('SinceScan, status', () => {
 it('thin renders nothing', () => {
  expect(renderToStaticMarkup(<SinceScan asset={as(thin)}/>)).toBe('');
 });
 it.each(['no_posts', 'no_buyer_definition', 'error'])('%s renders nothing', status => {
  expect(renderToStaticMarkup(<SinceScan asset={{...as(ready), status} as SecondResource}/>)).toBe('');
 });
});

describe('the since page', () => {
 const page = readFileSync('components/scan/story/studio/SinceScanPage.tsx', 'utf8');
 const hook = readFileSync('hooks/useSecondResource.ts', 'utf8');
 const comp = readFileSync('components/scan/story/studio/SinceScan.tsx', 'utf8');
 it('never touches the open tracker', () => {
  for (const src of [page, hook, comp]) {
   expect(src).not.toMatch(/trackOpenWithEvents|trackScanOpen|scanEvents|scanOpenTracker|scan-open|scan_opens/);
  }
 });
 it('loads the asset through the public RPC and sets noindex', () => {
  expect(hook).toContain("rpc('ivan_second_resource_public', {p_slug:");
  expect(hook).toContain("from '../lib/supabase'");
  expect(page).toMatch(/noindex:\s*true/);
 });
 it('adds no stylesheet beyond what the studio scan and its shell already import', () => {
  const css = (src: string) => Array.from(src.matchAll(/^import '([^']+\.css)';/gm)).map(m => m[1]);
  const studio = readFileSync('components/scan/story/studio/StudioScan.tsx', 'utf8');
  const shell = readFileSync('components/scan/story/ScanStoryReport.tsx', 'utf8');
  const known = new Set([...css(studio).map(c => c.replace(/^\.\.\/\.\.\/\.\.\//, 'components/').replace(/^\.\.\//, 'components/scan/story/').replace(/^\.\//, 'components/scan/story/studio/')),
   ...css(shell).map(c => c.replace(/^\.\.\/\.\.\//, 'components/').replace(/^\.\//, 'components/scan/story/'))]);
  const mine = css(comp).map(c => c.replace(/^\.\.\/\.\.\/\.\.\//, 'components/').replace(/^\.\.\//, 'components/scan/story/').replace(/^\.\//, 'components/scan/story/studio/'));
  expect(mine.length).toBeGreaterThan(0);
  for (const c of mine) expect(known.has(c), c).toBe(true);
  expect(css(page)).toEqual([]);
 });
 it('is routed chrome-free at /scan/:slug/since, before the catch-all, without changing /scan/:slug or /team', () => {
  const app = readFileSync('App.tsx', 'utf8');
  const m = app.match(/const isScanReport = (\/.*\/)\.test\(location\.pathname\);/);
  expect(m).toBeTruthy();
  const re = new RegExp(m![1].slice(1, -1));
  for (const ok of ['/scan/a', '/scan/a/', '/scan/a/team', '/scan/a/team/', '/scan/a/since', '/scan/a/since/']) expect(re.test(ok), ok).toBe(true);
  for (const no of ['/scan/a/since/x', '/scan/a/other', '/scan', '/scan/']) expect(re.test(no), no).toBe(false);
  const since = app.indexOf('path="/scan/:slug/since"'), catchAll = app.indexOf('path="/scan/:slug/*"');
  expect(since).toBeGreaterThan(-1);
  expect(since).toBeLessThan(catchAll);
  expect(app).toContain('path="/scan/:slug" element={<ScanReportPage />}');
 });
});

describe('SinceScan display tidying', () => {
 it('prints a plain name when the stored name carries emoji', () => {
  expect(plainName('Pat Prospect \u2B50\uFE0F\u2B50\uFE0F')).toBe('Pat Prospect');
  expect(plainName('\u{1F4DE} Dana Buyer')).toBe('Dana Buyer');
  expect(plainName('Zo\u00EB O\u2019Neil')).toBe('Zo\u00EB O\u2019Neil');
 });
 it('ends a cut excerpt on a whole word and leaves a short or finished one alone', () => {
  const cut = 'Most freight quotes die in the inbox and nobody on the team notices until the quarter closes and the pipeline review starts, which is far too la';
  expect(cut.length).toBeGreaterThanOrEqual(138);
  expect(tidyExcerpt(cut)).toBe('Most freight quotes die in the inbox and nobody on the team notices until the quarter closes and the pipeline review starts, which is far too...');
  expect(tidyExcerpt('A short post.')).toBe('A short post.');
 });
 it('shows the plain name in the byline of a rendered page', () => {
  const a = JSON.parse(JSON.stringify(ready)) as SecondResource;
  a.prospect.name = 'Pat Prospect \u2B50\uFE0F';
  const html = renderToStaticMarkup(<SinceScan asset={a}/>);
  expect(html).toContain('Prepared for Pat Prospect');
  expect(html).not.toContain('\u2B50');
 });
});
