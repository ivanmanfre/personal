// @vitest-environment jsdom
import React from 'react';
import {describe, it, expect, afterEach, vi} from 'vitest';
import {render, cleanup, waitFor} from '@testing-library/react';
import {readFileSync} from 'node:fs';
import '../v2/__fixtures__/dom';
import ScanStoryReport from '../ScanStoryReport';
import {toStoryFixture} from '../adapter';
import {validateEdition} from '../validate';
import {scanStudioOn} from '../../../../scripts/scan-hero-switch.mjs';
import {pickLeadCase} from '../StudioResults';
import {bannerLines, bookingLabel, brandName, hasBuyerReport, withArticle} from './data';
import rich from '../../../dev/scanlab/v2-rich.json';
import thin from '../../../dev/scanlab/v2-thin.json';
import ownOnly from '../../../dev/scanlab/v2-own-only.json';
// Every fixture here is an invented scan (dev/scanlab). No real prospect appears in this file.

// The motion layer is a browser-only enhancement (it measures SVG paths and transforms that jsdom lacks); the local
// Playwright renders cover it. Here the page content is under test, so the layer is a no-op.
vi.mock('./layer.js', () => ({startStudioLayer: () => () => {}}));
afterEach(() => { cleanup(); vi.unstubAllEnvs(); });

const load = (row: any) => {
 const fixture = toStoryFixture(row), {edition, errors} = validateEdition(row.report_json.content_system.story_v1, fixture, true);
 if (!edition) throw new Error(errors.join('; '));
 return {fixture, edition};
};
const studio = async (row: any, patch: Record<string, unknown> = {}) => {
 vi.stubEnv('VITE_SCAN_HERO', '1'); vi.stubEnv('VITE_SCAN_STUDIO', '1');
 const {fixture, edition} = load(row);
 const r = render(<ScanStoryReport fixture={fixture} edition={{...edition, ...patch}}/>);
 await waitFor(() => expect(r.container.querySelector('.story-plan-studio')).toBeTruthy(), {timeout: 5000});
 return r;
};
// Every word about a prospect comes from that scan: nothing about one scan may show up on another one's page.
const words = (row: any) => {
 const cs = row.report_json.content_system, s = cs.story_v1;
 return [s.founderName, s.companyName, ...((cs.competitor_engagers?.people || []).slice(0, 5).map((p: any) => p.name))].filter(Boolean) as string[];
};

describe('scanStudioOn', () => {
 it.each([[undefined, false], [null, false], ['0', false], ['1', true], ['true', false], [' 1', false], ['', false], [1, false]])('%j -> %s', (value, on) => {
  expect(scanStudioOn(value)).toBe(on);
 });
 it('the app reads its own switch, and the deploy defaults it off', () => {
  const src = readFileSync('components/scan/story/ScanStoryReport.tsx', 'utf8');
  expect(src).toContain('scanStudioOn(import.meta.env.VITE_SCAN_STUDIO)');
  const deploy = readFileSync('.github/workflows/deploy.yml', 'utf8');
  expect(deploy.match(/VITE_SCAN_STUDIO: \$\{\{ vars\.SCAN_STUDIO \|\| '0' \}\}/g)?.length).toBe(2);
 });
});

describe('studio scan layout', () => {
 it('switch off keeps the V2 page', async () => {
  vi.stubEnv('VITE_SCAN_HERO', '1');
  const {fixture, edition} = load(rich);
  const {container} = render(<ScanStoryReport fixture={fixture} edition={edition}/>);
  expect(container.querySelector('.story-plan-v2')).toBeTruthy();
  expect(container.querySelector('.story-plan-studio')).toBeNull();
  expect(document.documentElement.classList.contains('st')).toBe(false);
 });

 it('switch on renders the studio page from the scan, with nothing from another scan', async () => {
  const {container, unmount} = await studio(rich);
  expect(document.documentElement.classList.contains('st')).toBe(true);
  const text = container.textContent || '';
  expect(text).toContain('Prepared for Marta Quillfeather · Lanternfold');
  expect(text).toMatch(/book a call with Lanternfold/);
  for (const w of words(thin)) expect(text).not.toContain(w);
  expect(text).not.toMatch(/undefined|NaN|\{"/);
  for (const id of ['diagnosis', 'content', 'resource', 'buyers', 'conversations', 'calls', 'stories']) expect(container.querySelector('#' + id), id).toBeTruthy();
  // the placeholder people in the demos are named, never "example buyer"
  expect(text).toContain('Sarah');
  expect(text).not.toMatch(/example buyer/i);
  // the offer shows no price in this layout
  expect(container.querySelector('[data-scan-section="offer"]')?.textContent).not.toMatch(/\$\d/);
  unmount();
  expect(document.documentElement.classList.contains('st')).toBe(false);
 });

 it('a thin scan (no outside buyers, no buyer among its own engagers) skips the buyers section and its link', async () => {
  const {container} = await studio(thin);
  expect(container.querySelector('#buyers')).toBeNull();
  expect(container.querySelector('a[href="#buyers"]')).toBeNull();
  expect(container.textContent).not.toMatch(/0 of \d+ people/);
  for (const w of words(rich)) expect(container.textContent).not.toContain(w);
  expect(container.textContent).toContain('Joan');
 });

 it('own buyers only: the buyers section shows the one panel', async () => {
  const {container} = await studio(ownOnly);
  expect(container.querySelector('#buyers .rv-panels.sx-one')).toBeTruthy();
  expect(container.querySelector('#buyers .rv-funnel')).toBeNull();
 });

 it('an edition whose brand field holds colours prints the company name instead', async () => {
  const {container} = await studio(rich, {brand: '{"ink":"#000000","accent":"#0d6efd","surface":"#ffffff"}'});
  const text = container.textContent || '';
  expect(text).not.toContain('{"');
  expect(text).toContain('You subscribed to Lanternfold');
 });
});

describe('studio review round 1', () => {
 it('an assessment never offers the skills download, even when the option also stores skills', async () => {
  const r0 = load(rich).edition.resource;
  const {container} = await studio(rich, {resource: {...r0, mode: 'assessment'}});
  expect(container.textContent).not.toMatch(/\.zip|Claude skills?|starter prompts/);
 });
 it('a cover that is not a string falls back to the drawn cover instead of breaking the page', async () => {
  const {container} = await studio(rich, {coverImage: 42});
  expect(container.querySelector('.story-plan-studio')).toBeTruthy();
 });
 it('the feed card uses the stored headline, never an assumed title', async () => {
  const {fixture} = load(rich);
  const {container} = await studio(rich);
  const head = fixture.founder.headline.split(/\s[|·•]\s/)[0].trim();
  expect(container.textContent).toContain(head);
 });
});

describe('studio data helpers', () => {
 it('brandName drops stored colours', () => {
  expect(brandName('Lanternfold')).toBe('Lanternfold');
  expect(brandName('{"ink":"#000"}')).toBe('');
  expect(brandName(undefined)).toBe('');
 });
 it('withArticle', () => { expect(withArticle('assessment')).toBe('an assessment'); expect(withArticle('kit')).toBe('a kit'); });
 it('bookingLabel and bannerLines read the audit fix, with a plain fallback', () => {
  expect(bookingLabel('Add a booking link labelled Book a free review.')).toBe('Book a free review');
  expect(bookingLabel('Add a booking link.')).toBe('Book a call');
  expect(bannerLines('Rewrite the banner text to: Brand films · For founders · Book a call.')).toEqual(['Brand films', 'For founders', 'Book a call']);
  expect(bannerLines('Your banner says $10M -> $20M+ and your About says $10M -> $20M. Use the same figure in both and replace Old Tagline with: Advisory for B2B growth.')).toEqual(['Advisory for B2B growth']);
  expect(bannerLines(undefined)).toEqual([]);
 });
 it('studio-port.css restores flex column + padding on .sx-slide>.brand-slide and avoids shrinking site wordmarks', () => {
  const css = readFileSync('components/scan/story/studio/studio-port.css', 'utf8');
  expect(css).toMatch(/\.sx-slide>\.brand-slide\{[^}]*display:flex[^}]*flex-direction:column[^}]*padding:/);
  expect(css).toMatch(/\.sx-site-mark \.brand-mark-lockup\{max-width:none\}/);
 });
 it('hasBuyerReport', () => {
  expect(hasBuyerReport(load(rich).fixture)).toBe(true);
  expect(hasBuyerReport(load(thin).fixture)).toBe(false);
  expect(hasBuyerReport(load(ownOnly).fixture)).toBe(true);
 });
});

describe('studio conversion & mobile-first upgrades (2026-12-10)', () => {
 it('hero shows verified buyer count badge and direct booking CTA without losing company copy', async () => {
  const {container} = await studio(rich);
  expect(container.querySelector('.rv-hero-badge')?.textContent).toMatch(/matching buyers? found active on LinkedIn/);
  expect(container.querySelector('a[data-scan-click="book-hero"]')?.getAttribute('href')).toContain('calendly.com');
  expect(container.querySelector('a[data-scan-click="action-hero-buyers"]')?.getAttribute('href')).toBe('#buyers');
 });

 it('orders real buyers before diagnosis so mobile readers hit buyer proof earlier', async () => {
  const {container} = await studio(rich);
  const buyers = container.querySelector('#buyers')!;
  const diagnosis = container.querySelector('#diagnosis')!;
  expect(buyers.compareDocumentPosition(diagnosis) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 });

 it('renders mobile post tab switcher and removes fake email input & fake Book a call in lead magnet mockup', async () => {
  const {container} = await studio(rich);
  expect(container.querySelectorAll('.sx-mob-tabs [role="tab"]').length).toBeGreaterThanOrEqual(2);
  expect(container.querySelector('.sx-lm input[type="email"]')).toBeNull();
  expect(container.querySelector('.sx-lm .lm-site-cta')).toBeNull();
  expect(container.querySelector('.sx-worked')).toBeTruthy();
 });

 it('restores partner share link and brand-safety strip in Studio OfferBlock without showing price', async () => {
  const {container} = await studio(rich);
  const offer = container.querySelector('[data-scan-section="offer"]')!;
  expect(offer.textContent).not.toMatch(/\$\d/);
  expect(offer.querySelectorAll('.sx-safety li')).toHaveLength(3);
  expect(offer.querySelector('a[data-scan-click="action-partner-share"]')?.getAttribute('href')).toMatch(/\/team\/$/);
 });

 it('selects niche-matched lead case study dynamically', () => {
  expect(pickLeadCase('Managing Director & Head of SEO - Kensho Media')).toBe('jonathan');
  expect(pickLeadCase('Founder · GEO & AI Search Agency')).toBe('jonathan');
  expect(pickLeadCase('Founder @ Creator Talent & Influencer Agency')).toBe('davorin');
  expect(pickLeadCase('CEO · Shopify Paid Media & CRO Agency')).toBe('mattan');
  expect(pickLeadCase('Founder · B2B SaaS Growth Platform')).toBe('mattan');
  expect(pickLeadCase('Executive Coach & Management Advisory')).toBe('kyle');
  expect(pickLeadCase('')).toBe('kyle');
 });
});

describe('prospect sample editions', () => {
 it('keeps the existing headlines while changing the sample artwork', async () => {
  const {container,unmount}=await studio(rich);
  expect(container.querySelector('.rv-hero h1')?.textContent).toMatch(/active buyers.*book them/i);
  expect(container.querySelector('.rv-hero .pc-product')).toBeTruthy();
  expect(container.querySelector('#resource h2')?.textContent).toBe('Your lead magnet');
  expect(container.querySelector('#resource .pc-download')).toBeTruthy();
  expect(container.querySelector('.pc-example')).toBeNull();
  unmount();
  const fallback=await studio(thin);
  expect(fallback.container.querySelector('.rv-hero h1')?.textContent).toMatch(/Make LinkedIn.*revenue line/i);
 });
 it('only offers a creator brief when both required skills are present', async () => {
  const resource=load(rich).edition.resource;
  const skills=resource.options[0].skills!.map((s,i)=>({...s,name:['competitor-ad-library-checklist','creator-ad-teardown'][i] || s.name}));
  const patched={...resource,options:[{...resource.options[0],skills}]};
  const {container,unmount}=await studio(rich,{resource:patched});
  expect(container.querySelector('.pc-example')).toBeTruthy();
  expect(container.querySelector('.pc-open')?.textContent).toContain('Open the brief builder');
  unmount();
  const assessment=await studio(rich,{resource:{...patched,mode:'assessment'}});
  expect(assessment.container.querySelector('.pc-example, .pc-download')).toBeNull();
 });
});

it('links only supported sources and adds a timestamp for a YouTube conversation', async () => {
 const post={kind:'LinkedIn',url:'https://www.linkedin.com/posts/example'};
 const {container}=await studio(rich,{voiceSources:[post,post,{kind:'YouTube',url:'https://www.youtube.com/watch?v=abcdefghijk',seconds:79},
  {kind:'LinkedIn video',url:'https://dms.licdn.com/video?signature=secret'}, {kind:'Podcast',url:'javascript:alert(1)'},null]});
 const refs=container.querySelector('#content .voice-refs')!;
 expect(refs.querySelector('summary')?.textContent).toContain('1 LinkedIn post and 1 YouTube video');
 expect(refs.querySelectorAll('a')).toHaveLength(2);
 expect(refs.querySelectorAll('a')[1].href).toContain('&t=79');
 expect(refs.textContent).toContain('1:19');
});
it('keeps older plans free of unsupported source claims', async () => {
 const {container}=await studio(rich);
 expect(container.querySelector('.voice-refs')).toBeNull();
});
