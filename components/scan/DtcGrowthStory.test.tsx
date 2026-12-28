// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { fireEvent, render, screen } from '@testing-library/react';
import { DtcInsightStory, canShowStory } from './DtcInsightStory';

// Tvati, 14 October 2026: every finding reused one top-of-page screenshot and the cited ads had no image.
const AD = 'https://www.facebook.com/ads/library/?id=2187403562155683', PET = 'https://tvati.com/products/tvati-pet', SEEN = '2026-10-14T20:05:39Z';
const tests = [
  { title: 'Compare ad messages', observation: 'Two ads lead differently.', test: 'Run both ads side by side.', measure: 'Purchases per 100 clicks.', evidence: [{ kind: 'ad', source_url: AD, quote: 'Vet-approved joint and mobility support' }, { kind: 'store', source_url: PET, quote: 'No tablets, chews or powders.' }] },
  { title: 'Recommend one pack', observation: 'Size comes before packs.', test: 'Preselect one pack.', measure: 'Revenue per visitor.', evidence: [{ kind: 'store', source_url: PET, quote: 'WHAT SIZE IS YOUR PET?' }] },
];
const mark = { x: .5, y: .48, w: .4, h: .04 };
const story = () => structuredClone({ status: 'present', tests, journeys: [{ ad_url: AD, destinations: [PET], observed_at: SEEN }], presentation: { version: 'rise-standard-2026-10-14', domain: 'tvati.com', headline: tests[0].title, intro: 'We reviewed your store pages and public ads.', review: { approved: true, checked_at: SEEN }, sections: [
  { test_index: 0, headline: tests[0].title, body: tests[0].observation, action: tests[0].test, lane: 'paid', ad: { url: AD, quote: tests[0].evidence[0].quote, destinations: [PET], observed_at: SEEN },
    captures: [{ kind: 'ad', url: 'https://x.supabase.co/ad.png', source_url: AD, captured_at: SEEN, quote: 'Vet-approved joint and mobility support' }, { kind: 'page', url: 'https://x.supabase.co/p1.png', source_url: PET, captured_at: SEEN, quote: 'No tablets, chews or powders.', mark }] },
  { test_index: 1, headline: tests[1].title, body: tests[1].observation, action: tests[1].test, lane: 'store', captures: [{ kind: 'page', url: 'https://x.supabase.co/p2.png', source_url: PET, captured_at: SEEN, quote: 'WHAT SIZE IS YOUR PET?', mark }] },
] } }) as any;
const page = (data: any) => <DtcInsightStory companyName="Tvati" domain="tvati.com" data={data} ads={{}} bookingUrl="https://example.com/meeting" logo="https://example.com/logo.png" />;

describe('per-finding evidence images', () => {
  it('does not add a second period when the brand name already ends in one', () => {
    const named = (n: string) => renderToStaticMarkup(<DtcInsightStory companyName={n} domain="tvati.com" data={story()} ads={{}} bookingUrl="https://example.com/meeting" logo="https://example.com/logo.png" />);
    expect(named('twice.')).toContain('first paid test for twice.</p>');
    expect(named('twice.')).not.toContain('twice..');
    expect(named('Tvati')).toContain('first paid test for Tvati.</p>');
  });
  it('introduces the brand and honest finding count, keeping tactical titles in the findings', () => {
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(page(story()));
    expect(container.querySelector('h1')!.textContent).toBe('Tvati');
    expect(container.querySelector('.ris-hero')!.textContent).toContain('2 findings');
    expect(container.querySelector('#finding-0 h2')!.textContent).toBe(tests[0].title);
    expect(container.querySelector('.ris-chapters a strong')!.textContent).toBe(tests[0].title);
    expect(container.querySelector('.ris-chapters a small')!.textContent).toBe('Paid ads');
    expect(container.querySelector('#rise-conversation h2')!.textContent).toBe('Let’s RISE Tvati');
    expect(container.querySelector('#rise-conversation')!.textContent).toContain('product margins');
    expect(container.querySelector('#rise-conversation img')!.getAttribute('src')).toContain('mattan.jpg');
    expect(container.querySelector('a[data-cta="close"]')!.getAttribute('href')).toBe('https://example.com/meeting');
  });

  it('puts only the reviewed store quotes beside the right action and keeps the exact variant URL', () => {
    const d = story(), link = PET + '?colour=blue&size=large';
    d.tests[1].evidence.push({ kind: 'store', source_url: link, quote: 'Choose size before colour' },
      { kind: 'store', source_url: link, quote: 'Choose size before colour' },
      { kind: 'store', source_url: 'https://unrelated.example/', quote: 'A different store' });
    expect(canShowStory(d)).toBe(true);
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(page(d));
    const panel = container.querySelector('#finding-1 .ris-excerpts')!;
    expect(panel.querySelectorAll('blockquote')).toHaveLength(2);
    expect(panel.querySelectorAll('a')[1].getAttribute('href')).toBe(link);
    expect(panel.textContent).not.toContain('A different store');
    expect(container.querySelector('#finding-0 .ris-excerpts')).toBeNull();
    expect(container.querySelector('#finding-1 .ris-takeaway p')?.textContent).toBe(d.tests[1].test);
  });

  it('keeps proposed refund terms separate from the cited store text', () => {
    const d = story();
    d.tests[1].test = d.presentation.sections[1].action = 'Explain who is eligible for a refund.';
    d.tests[1].evidence.push({ kind: 'store', source_url: 'https://tvati.com/policies/refund-policy', quote: 'Return the unopened pack' });
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(page(d));
    expect(container.querySelector('.ris-policy-note')?.textContent).toContain('Confirm the terms');
    expect(container.querySelector('.ris-excerpts')?.textContent).toContain('Return the unopened pack');
    expect(container.querySelector('.ris-excerpts')?.textContent).not.toContain(d.tests[1].test);
  });

  it('uses the actual finding number for a later ad and preserves native hosted captions', () => {
    const d = story();
    d.presentation.hero_capture = { url: 'https://x.supabase.co/home.png', source_url: 'https://tvati.com/', captured_at: SEEN };
    const second = structuredClone(d.presentation.sections[0]);
    second.test_index = 2;
    d.tests.push(structuredClone(d.tests[0]));
    d.presentation.sections.splice(1,0,second);
    d.presentation.sections[0].captures.shift();
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(page(d));
    expect(container.querySelector('.ris-deck-index')?.textContent).toContain('Public ad · 02');
    expect(container.querySelector('video')?.getAttribute('crossorigin')).toBe('anonymous');
    expect(container.querySelector('video track')?.getAttribute('src')).toMatch(/^https:.*\.vtt$/);
    expect(container.querySelector('[data-scan-click="share-team-link"]')?.hasAttribute('hidden')).toBe(false);
  });

  it('keeps four reviewed findings visible before the call close', () => {
    const data = story();
    for (const title of ['Clarify the formula choice', 'Explain the free-item offer']) {
      const index = data.tests.length;
      data.tests.push({ ...data.tests[1], title });
      data.presentation.sections.push({ ...data.presentation.sections[1], test_index: index, headline: title });
    }
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(page(data));
    expect(container.querySelector('.ris-hero')!.textContent).toContain('4 findings');
    expect(container.querySelectorAll('.ris-chapters a')).toHaveLength(4);
    for (const index of [2, 3]) expect(container.querySelector(`#finding-${index}`)!.closest('details')).toBeNull();
    expect(container.querySelector('#finding-3')!.compareDocumentPosition(container.querySelector('#rise-conversation')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('pairs the page evidence beneath the explanation and compact ad evidence', () => {
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(page(story()));
    const finding = container.querySelector('#finding-0')!;
    expect(finding.querySelectorAll('.ris-standard-grid .ris-ad-shot')).toHaveLength(1);
    expect(finding.querySelectorAll('.ris-standard-grid .ris-evidence-shot:not(.ris-ad-shot)')).toHaveLength(0);
    expect(finding.querySelectorAll('.ris-page-gallery .ris-evidence-shot')).toHaveLength(1);
    expect(container.querySelectorAll('#finding-1 .ris-standard-grid .ris-evidence-shot')).toHaveLength(1);
  });

  it('compares distinct cited pages and keeps Mattan’s video visible without interaction', () => {
    const data = story();
    const secondUrl = 'https://tvati.com/pages/size-guide';
    data.tests[1].evidence.push({ kind: 'store', source_url: secondUrl, quote: 'Compare pack sizes.' });
    data.presentation.sections[1].captures.push({ kind: 'page', url: 'https://x.supabase.co/guide.png', source_url: secondUrl, captured_at: SEEN, quote: 'Compare pack sizes.', mark });
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(page(data));
    const compare = container.querySelector('#finding-1 fieldset')!;
    expect(compare.querySelector('legend')?.textContent).toBe('Compare the two store pages');
    expect(compare.querySelectorAll('input[type=radio]')).toHaveLength(2);
    expect(compare.querySelectorAll('.ris-compared-page a')[1].getAttribute('href')).toBe(secondUrl);
    expect(container.querySelector('#finding-0 fieldset')).toBeNull();
    expect(container.querySelector('#finding-0 .ris-ad-destinations li a')?.getAttribute('href')).toBe(PET);
    expect(container.querySelector('#finding-1 .ris-ad-destinations')).toBeNull();
    const video = container.querySelector('#rise-method video')!;
    expect(video.closest('details')).toBeNull();
    expect(video.hasAttribute('controls')).toBe(true);
    expect(video.querySelector('track[kind=captions]')).not.toBeNull();
  });

  it('never invents a brand by splitting a domain, and handles a single finding', () => {
    const data = story();
    data.tests = data.tests.slice(0, 1); data.presentation.sections = data.presentation.sections.slice(0, 1);
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(<DtcInsightStory companyName="tvati.com" domain="tvati.com" data={data} ads={{}} bookingUrl="https://example.com/meeting" logo="https://example.com/logo.png" />);
    expect(container.querySelector('h1')!.textContent).toBe('Your growth review');
    expect(container.querySelector('.ris-hero')!.textContent).toContain('1 finding');
    expect(container.querySelector('#rise-conversation h2')!.textContent).toBe('Let’s plan your next paid test');
  });

  it('keeps the entire reviewed action readable below the paid evidence row', () => {
    const data = story();
    const opening = 'Keep the same page and offer. Replace the opening line with the customer quote.';
    const setup = ' Give each version its own tracking tag so orders can be matched to the ad. Run both versions at equal spend. Keep the rest of the ad unchanged. Check refund requests alongside purchases before deciding which version to keep. Use separate tracking links for each version. Keep the audience unchanged while the comparison runs.';
    data.tests[0].test = opening + setup;
    data.presentation.sections[0].action = data.tests[0].test;
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(page(data));
    const finding = container.querySelector('#finding-0')!;
    expect(finding.querySelector('.ris-takeaway p')!.textContent).toBe(data.tests[0].test);
    expect(finding.querySelector('.ris-standard-grid .ris-takeaway')).toBeNull();
    expect(finding.querySelector('.ris-standard-grid')!.nextElementSibling).toBe(finding.querySelector('.ris-takeaway'));
    expect(finding.querySelector('.ris-takeaway strong')).toBeNull();
    const details = finding.querySelector('details.ris-evidence')!;
    expect(details.hasAttribute('open')).toBe(false);
    expect(details.textContent).toContain(data.tests[0].test);
    expect(details.querySelector('summary')!.textContent).toContain('Full test plan');
    expect(canShowStory(data)).toBe(true);
  });

  it('shows each finding its own ad image and marked page capture', () => {
    expect(canShowStory(story())).toBe(true);
    const html = renderToStaticMarkup(page(story()));
    expect(html).toContain('https://x.supabase.co/ad.png');
    expect(html).toContain('Ad text: “Vet-approved joint and mobility support” · Seen 14 Oct 2026');
    expect(html.match(/class="ris-mark"/g)).toHaveLength(2);
    expect(html).toContain('left:50%;top:48%;width:40%;height:4%');
    expect(html).toContain('Marked: “WHAT SIZE IS YOUR PET?”');
    expect(html.match(/aria-label="Enlarge: /g)).toHaveLength(3);
    // The shared top-of-page shot is no longer repeated across findings.
    expect(html.match(/p2\.png/g)).toHaveLength(1);
  });

  it('rejects captures that do not belong to the finding they illustrate', () => {
    const wrongQuote = story(); wrongQuote.presentation.sections[1].captures[0].quote = 'Words from another finding';
    const badMark = story(); badMark.presentation.sections[1].captures[0].mark = { x: .9, y: .5, w: .5, h: .1 };
    const noMark = story(); delete noMark.presentation.sections[1].captures[0].mark;
    const otherAd = story(); otherAd.presentation.sections[0].captures[0].source_url = 'https://www.facebook.com/ads/library/?id=999999';
    const otherAdText = story(); otherAdText.presentation.sections[0].captures[0].quote = 'Words the ad never said';
    const otherShop = story(); otherShop.presentation.sections[1].captures[0].source_url = 'https://other.com/products/tvati-pet';
    for (const bad of [wrongQuote, badMark, noMark, otherAd, otherAdText, otherShop]) expect(canShowStory(bad)).toBe(false);
  });

  it('opens a zoom view with steps, the source link and a close button', () => {
    render(page(story()));
    fireEvent.click(screen.getByRole('button', { name: /Enlarge: “WHAT SIZE IS YOUR PET\?”/ }));
    const view = screen.getByLabelText(/Zoomed view: /);
    expect(view.textContent).toContain('Marked: “WHAT SIZE IS YOUR PET?”');
    expect(view.querySelector('output')!.textContent).toBe('100%');
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in', hidden: true }));
    expect(view.querySelector('output')!.textContent).toBe('200%');
    expect(view.querySelector('a')!.getAttribute('href')).toBe(PET);
    fireEvent.click(screen.getByRole('button', { name: 'Close zoomed view', hidden: true }));
    expect(screen.queryByLabelText(/Zoomed view: /)).toBeNull();
  });
});

// 2026-11-20: one pooled line from RISE's own past scans, only beside the Meta count it names.
describe('pooled ad-count line', () => {
  const LINE = "Of the 120 DTC stores whose Meta ads we've counted, half were running 14 or more. Yours was running 6.";
  const meta = (n: number, extra: any = {}) => ({ status: 'present', resolved_via: 'homepage_link', fetched_at: SEEN, source_url: 'https://www.facebook.com/ads/library/?view_all_page_id=1', data: { active_ad_count: n }, ...extra });
  const pool = (store_count: number) => ({ version: 'ad-pool-2026-11-20', pool_n: 120, threshold: 14, store_count, line: LINE });
  const html = (ads: any, adPool: any) => renderToStaticMarkup(<DtcInsightStory companyName="Northfold" domain="northfold.example" data={story()} ads={ads} adPool={adPool} bookingUrl="https://example.com/meeting" logo="https://example.com/logo.png" />);

  it('renders once inside the public ad records, after the counts', () => {
    const out = html({ meta: meta(6) }, pool(6));
    expect(out.split('data-ad-pool="1"').length).toBe(2);
    const section = out.indexOf('id="public-ads"'), stats = out.indexOf('Active Meta ads'), line = out.indexOf('data-ad-pool="1"');
    expect(section).toBeGreaterThan(-1);
    expect(line).toBeGreaterThan(stats);
    expect(line).toBeLessThan(out.indexOf('</section>', section));
  });

  it('renders beside a verified page-confirmed zero only', () => {
    expect(html({ meta: { ...meta(0), status: 'empty', page_confirmed: true, zero_verified: 'page-zero+search-nomatch-2026-11-21' } }, pool(0))).toContain('data-ad-pool="1"');
    expect(html({ meta: { ...meta(0), status: 'empty', page_confirmed: true } }, pool(0))).not.toContain('data-ad-pool');
  });

  it('is omitted when the page shows no confirmed count or a different one', () => {
    expect(html({ meta: meta(6) }, null)).not.toContain('data-ad-pool');
    expect(html({ meta: meta(7) }, pool(6))).not.toContain('data-ad-pool');
    expect(html({ meta: meta(6, { fetched_at: undefined }) }, pool(6))).not.toContain('data-ad-pool');
    expect(html({ meta: { status: 'blocked' } }, pool(6))).not.toContain('data-ad-pool');
    expect(html({ meta: { ...meta(0), status: 'empty' } }, pool(0))).not.toContain('data-ad-pool');
    expect(html({}, pool(6))).not.toContain('data-ad-pool');
  });

  it('is omitted when the same number lost its ownership proof', () => {
    expect(html({ meta: meta(6, { resolved_via: 'search_match' }) }, pool(6))).not.toContain('data-ad-pool');
    expect(html({ meta: meta(6, { resolved_via: 'search_match', ownership: 'store-host-2026-11-16' }) }, pool(6))).toContain('data-ad-pool="1"');
  });
});

// 2026-11-23: no readable Facebook page and no active Meta ad linking to the store: a verified link zero.
describe('verified Meta link zero', () => {
  const linkZero = { status: 'empty', fetched_at: SEEN, source_url: 'https://www.facebook.com/ads/library/?q=%22northfold.example%22', data: { active_ad_count: 0 }, page_confirmed: false, zero_verified: 'store-link-search-nomatch-2026-11-23' };
  const html = (meta: any) => renderToStaticMarkup(<DtcInsightStory companyName="Northfold" domain="northfold.example" data={story()} ads={{ meta }} adPool={{ version: 'ad-pool-2026-11-20', pool_n: 120, threshold: 14, store_count: 0, line: 'x' }} bookingUrl="https://example.com/meeting" logo="https://example.com/logo.png" />);

  it('prints 0 as ads linking to the store, never as the page running none, and no pool line', () => {
    const out = html(linkZero);
    expect(out).toContain('Active Meta ads showing your domain');
    expect(out).not.toContain('No confirmed count for this review.</small></div><div');
    expect(out.indexOf('Active Meta ads showing your domain')).toBeGreaterThan(out.indexOf('id="public-ads"'));
    expect(out).not.toContain('data-ad-pool');
  });

  it('needs the exact stamp', () => {
    expect(html({ ...linkZero, zero_verified: 'something-else' })).not.toContain('showing your domain');
    expect(html({ ...linkZero, status: 'error' })).not.toContain('showing your domain');
  });

  // R5 sweep (#79): a stamped zero fails closed when its own block is missing a field or contradicts the 0
  it('a stamped zero with a missing or contradicting field prints no 0 (R5 #79)', () => {
    const pageZero = { ...linkZero, page_confirmed: true, zero_verified: 'page-zero+search-nomatch-2026-11-21', source_url: 'https://www.facebook.com/example-page' };
    const label = 'Active Meta ads on the identified Facebook page';
    expect(html(pageZero)).toContain(label);
    const broken = (z: any) => [
      { ...z, fetched_at: undefined }, { ...z, fetched_at: 'not a date' }, { ...z, source_url: undefined }, { ...z, source_url: 'javascript:alert(1)' },
      { ...z, data: undefined }, { ...z, data: { active_ad_count: '0' } }, { ...z, data: { active_ad_count: null } },
      { ...z, data: { active_ad_count: 0, records: [{ ad_archive_id: 'x' }] } }, { ...z, data: { active_ad_count: 0, sampled_ads: 3 } },
      { ...z, data: { active_ad_count: 0, capped: true } }, { ...z, domain_count: { count: 4 } }, { ...z, link_domain_fallback: 'inconclusive' },
    ];
    for (const z of broken(pageZero)) {
      const out = html(z);
      expect(out).not.toContain(label);
      expect(out).not.toMatch(/<strong>(?:<small>At least <\/small>)?0<\/strong>/);
      expect(out).not.toContain('data-ad-pool');
    }
    // the link zero is the exact-domain search itself, so a pending search is no zero (Sol r5)
    for (const z of [...broken(linkZero), { ...linkZero, link_domain_fallback: 'pending' }]) {
      const out = html(z);
      expect(out).not.toContain('showing your domain');
      expect(out).not.toMatch(/<strong>(?:<small>At least <\/small>)?0<\/strong>/);
    }
  });
});

// 2026-11-23: a store page that also runs ads to other sites has no confirmable total; the verified count of active ads
// whose destination is the store's domain prints instead, never as the page total.
describe('verified Meta domain count', () => {
  const dc = { count: 12, at_least: false, verified: 'store-link-search-count-2026-11-23', basis: 'store_link_search', fetched_at: SEEN,
               source_url: 'https://www.facebook.com/ads/library/?q=%22northfold.example%22&search_type=keyword_exact_phrase' };
  const mixed = { status: 'present', fetched_at: SEEN, source_url: 'https://www.facebook.com/ads/library/?view_all_page_id=1', data: { active_ad_count: null }, domain_count: dc };
  const html = (meta: any) => renderToStaticMarkup(<DtcInsightStory companyName="Northfold" domain="northfold.example" data={story()} ads={{ meta }} adPool={{ version: 'ad-pool-2026-11-20', pool_n: 120, threshold: 14, store_count: 0, line: 'x' }} bookingUrl="https://example.com/meeting" logo="https://example.com/logo.png" />);

  it('prints N as ads showing the domain, with its own source, and no pool line', () => {
    const out = html(mixed);
    expect(out).toContain('<strong>12</strong><span>Active Meta ads showing your domain</span>');
    expect(out).toContain('search_type=keyword_exact_phrase');
    expect(out).not.toContain('No confirmed count for this review.</small></div><div');
    expect(out).not.toContain('data-ad-pool');
  });

  it('prints a sampled search as at least N', () => {
    expect(html({ ...mixed, domain_count: { ...dc, count: 60, at_least: true } })).toContain('<small>At least </small>60</strong><span>Active Meta ads showing your domain');
  });

  it('never replaces a page total, and needs the exact stamp and a positive count', () => {
    const total = html({ ...mixed, data: { active_ad_count: 40 } });
    expect(total).toContain('<strong>40</strong><span>Active Meta ads</span>');
    expect(total).not.toContain('showing your domain');
    expect(html({ ...mixed, domain_count: { ...dc, verified: 'x' } })).not.toContain('showing your domain');
    expect(html({ ...mixed, domain_count: { ...dc, count: 0 } })).not.toContain('showing your domain');
    expect(html({ ...mixed, status: 'error' })).not.toContain('showing your domain');
  });
});

describe('Scan v3 competitor benchmark, ad mockups, hero tracking and RTL', () => {
  it('renders verified competitor benchmark and untested ad mockups, and fails closed on invalid shapes', () => {
    const data = story();
    data.presentation.competitor_benchmark = {
      version: 'rise-rivals-2026-12-10',
      store_count: 6,
      store_fresh_30d_pct: 17,
      rivals: [
        { name: 'Rival One', domain: 'rivalone.com', active_ad_count: 42, fresh_30d_pct: 55, source_url: 'https://www.facebook.com/ads/library/?view_all_page_id=10', fetched_at: SEEN },
        { name: 'Bad Rival', domain: 'bad.com', active_ad_count: -1, source_url: 'javascript:alert(1)', fetched_at: SEEN },
      ],
    };
    data.presentation.ad_mockups = [
      { title: 'Review hook on bestseller', image_url: 'https://x.supabase.co/mockup1.png', source_url: PET, product_name: 'Tvati Pet', proposed_untested: true },
      { title: 'Unlabelled mockup', image_url: 'https://x.supabase.co/mockup2.png', source_url: PET, proposed_untested: false },
    ];
    const html = renderToStaticMarkup(page(data));
    expect(html).toContain('data-scan-section="hero"');
    expect(html).toContain('dir="auto"');
    expect(html).toContain('data-rivals-benchmark="1"');
    expect(html).toContain('Rival One');
    expect(html).not.toContain('Bad Rival');
    expect(html).toContain('data-ad-mockups="1"');
    expect(html).toContain('Review hook on bestseller');
    expect(html).toContain('Proposed concept · Untested');
    expect(html).not.toContain('Unlabelled mockup');
    expect(html).toContain('data-scan-click="share-team-link"');
    expect(html).toContain('data-scan-click="print-brief"');
  });
});

describe('optional research idea', () => {
  const idea = { domain: 'tvati.com', digest: 'c'.repeat(64), recorded_at: SEEN, heading: 'Test a starter pack',
    context: 'Some shoppers want a smaller first order.', measure: 'Paid first orders.', plan: 'Offer a starter pack and measure paid first orders.',
    sources: [{ url: PET, quote: 'No tablets, chews or powders.' }, { url: 'https://example.com/start', quote: 'Starter kit' }] };
  function renderIdea(change = {}) {
    const data = story();
    data.presentation.research_idea = { ...idea, ...change };
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(page(data));
    return container;
  }
  it('keeps hero and navigation unchanged, shows the idea once before the existing call close', () => {
    const el = renderIdea();
    expect(el.querySelector('.ris-hero')!.textContent).not.toContain(idea.heading);
    expect(el.querySelectorAll('#growth-idea')).toHaveLength(1);
    expect(el.querySelector('#growth-idea')!.textContent).toContain(idea.measure);
    expect(el.querySelectorAll('#growth-idea details a')).toHaveLength(2);
    expect(el.innerHTML.indexOf('id="growth-idea"')).toBeGreaterThan(el.innerHTML.indexOf('id="finding-1"'));
    expect(el.innerHTML.indexOf('id="growth-idea"')).toBeLessThan(el.innerHTML.indexOf('id="rise-conversation"'));
    expect(renderToStaticMarkup(page(story()))).not.toContain('id="growth-idea"');
  });
  it('shows the next step before opening sources and avoids repeating the test', () => {
    const plan = 'Let buyers request a custom quote.';
    const live = renderIdea({ plan }).querySelector('#growth-idea')!;
    expect(live.querySelector('.ris-idea-context')!.textContent).toContain(plan);
    expect(live.querySelector('details')!.textContent).not.toContain(plan);
    expect(live.querySelector('details')!.hasAttribute('open')).toBe(false);
    expect(renderIdea({ plan, measure: null }).querySelector('.ris-idea-plan')!.textContent).toBe(plan);
    for (const repeated of [idea.context, idea.heading, idea.measure, 'Test a starter pack and measure paid first orders.']) {
      expect(renderIdea({ plan: repeated }).querySelector('.ris-idea-plan')).toBeNull();
    }
  });
  it('omits a mismatched or incomplete section without hiding the scan', () => {
    for (const change of [{ domain: 'other.com' }, { digest: '' }, { recorded_at: 123 }, { sources: [] },
      { sources: [idea.sources[1], idea.sources[0]] }, { sources: [idea.sources[0], { url: 'javascript:1', quote: 'x' }] }]) {
      const el = renderIdea(change);
      expect(el.querySelector('#growth-idea')).toBeNull();
      expect(el.querySelector('#rise-conversation')).toBeTruthy();
    }
  });
});
