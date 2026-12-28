import React, { useEffect, useRef, useState } from 'react';
import type { DtcCommercialEvidence } from '../../lib/scanTypes';
const words = (value: string) => value.replace(/[—–]/g, ',');

// A stored domain is a source identifier; only an explicit company name supplies the brand.
export function displayBrandName(companyName: string) {
  const name = companyName.trim();
  return /^https?:\/\//i.test(name) || /^[^\s/]+\.[a-z]{2,}\/?$/i.test(name) ? '' : name;
}


export function Evidence({ test, verbatim = false, fullPlan = false }: { test: DtcCommercialEvidence['tests'][number]; verbatim?: boolean; fullPlan?: boolean }) {
  const text = verbatim ? (value: string) => value : words;
  return <details className="ris-evidence"><summary>{fullPlan ? 'Full test plan & sources' : 'Sources & how to check the result'} <span aria-hidden="true">+</span></summary><div>{fullPlan ? <p dir="auto"><strong>What we saw</strong><br />{text(test.observation)}</p> : null}<p dir="auto"><strong>What to measure</strong><br />{text(test.measure)}</p><p dir="auto">{fullPlan ? <><strong>Test setup</strong><br /></> : null}{text(test.test)}</p>{test.evidence.map((e, i) => <blockquote key={i}><p dir="auto">“{e.quote}”</p><a href={e.source_url} target="_blank" rel="noopener noreferrer">{e.kind === 'ad' ? 'View the public ad' : 'Open source page'} ↗</a></blockquote>)}</div></details>;
}


// Account for the fixed nav after desktop layout and leave the booking action in reach on short phones.
function scrollTarget(target: HTMLElement) {
  if (target.id !== 'rise-conversation') return target;
  const title = target.querySelector('h2'), booking = target.querySelector<HTMLElement>('.ris-booking');
  if (!title || !booking) return target;
  return booking.getBoundingClientRect().bottom - title.getBoundingClientRect().top > window.innerHeight - 145 ? booking : title;
}

export function useRiseStoryMotion() {
  const root = useRef<HTMLDivElement>(null), wrapper = useRef<HTMLDivElement>(null), content = useRef<HTMLDivElement>(null);
  const smoother = useRef<any>(null);
  const refreshLayout = useRef<() => void>(() => {});
  const landing = useRef<{ target: HTMLElement; until: number } | null>(null);
  // Lazy captures can resize earlier sections during an anchor jump. Correct only that
  // navigation, and yield immediately to the next touch, wheel or keyboard interaction.
  const settle = () => {
    const jump = landing.current;
    if (!jump || performance.now() > jump.until || !jump.target.isConnected) return;
    const el = scrollTarget(jump.target);
    const top = el.classList.contains('ris-booking') ? Math.round(innerHeight * .38)
      : el.tagName === 'H2' ? 132 : 104;
    const offset = el.getBoundingClientRect().top - top;
    if (Math.abs(offset) < 3) return;
    if (smoother.current) smoother.current.scrollTo(Math.max(0, smoother.current.scrollTop() + offset), false);
    else window.scrollBy({ top: offset, behavior: 'instant' });
  };
  const land = (target: HTMLElement) => {
    landing.current = { target, until: performance.now() + 1800 };
    settle();
  };
  useEffect(() => {
    let cancelled = false, context: any, media: any, observer: ResizeObserver | undefined, timer: ReturnType<typeof setTimeout>;
    const node = root.current;
    if (!node || typeof window.matchMedia !== 'function' || (window as Window & { __RISE_PRERENDER__?: boolean }).__RISE_PRERENDER__) return;
    const release = () => { landing.current = null; };
    const interrupts = ['wheel', 'touchstart', 'pointerdown', 'keydown', 'popstate'];
    interrupts.forEach(type => window.addEventListener(type, release, { passive: true }));
    Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('gsap/ScrollSmoother')]).then(([g, t, smooth]) => {
      if (cancelled || !wrapper.current || !content.current) return;
      const gsap = g.gsap, ScrollTrigger = t.ScrollTrigger, ScrollSmoother = smooth.ScrollSmoother;
      gsap.registerPlugin(ScrollTrigger, ScrollSmoother);
      refreshLayout.current = () => ScrollTrigger.refresh();
      context = gsap.context(() => {
        media = gsap.matchMedia();
        media.add({ motion: '(prefers-reduced-motion: no-preference)', desktop: '(min-width: 901px)' }, (ctx: any) => {
          if (!ctx.conditions.motion) return;
          if (ctx.conditions.desktop) smoother.current = ScrollSmoother.create({ wrapper: wrapper.current!, content: content.current!, smooth: 0.65, smoothTouch: 0, effects: false });
          if (node.classList.contains('ris-edition')) {
            const progress = node.querySelector('.ris-reading');
            if (progress) gsap.to(progress, { scaleX: 1, ease: 'none',
              scrollTrigger: { start: 0, end: 'max', scrub: true, invalidateOnRefresh: true } });
            const sun = node.querySelector('.ris-sun');
            if (sun) gsap.to(sun, { rotation: 19, yPercent: 9, ease: 'none', transformOrigin: '50% 50%',
              scrollTrigger: { trigger: node.querySelector('.ris-hero'), start: 'top top', end: 'bottom top', scrub: .4 } });
            node.querySelectorAll('.ris-standard-finding .ris-takeaway').forEach(el => {
              gsap.fromTo(el, { '--reveal': 0 }, { '--reveal': 1, duration: .65, ease: 'power3.out',
                scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
            });
          }
          gsap.from(node.querySelectorAll('.ris-hero [data-reveal]'), { y: 12, duration: 0.45, stagger: 0.045, ease: 'power2.out' });
          node.querySelectorAll('main [data-reveal]').forEach(el => gsap.from(el, { y: 12, duration: 0.4, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } }));
          node.querySelectorAll('[data-parallax]').forEach(el => gsap.fromTo(el, { y: 22 }, { y: -22, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.6 } }));
          return () => { smoother.current?.kill(); smoother.current = null; };
        });
      }, node);
      observer = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(() => { ScrollTrigger.refresh(); settle(); }, 90); });
      observer.observe(content.current);
      document.fonts?.ready.then(() => { if (!cancelled) { ScrollTrigger.refresh(); settle(); } });
      if (location.hash) {
        const target = document.getElementById(location.hash.slice(1));
        if (target && node.contains(target)) land(target);
      }
    }).catch(() => { /* Native scroll and visible content remain the fallback. */ });
    return () => {
      interrupts.forEach(type => window.removeEventListener(type, release));
      release();
      cancelled = true; clearTimeout(timer); observer?.disconnect(); media?.revert(); context?.revert(); smoother.current = null; refreshLayout.current = () => {}; };
  }, []);
  const navigate = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = (event.target as Element).closest('a[href^="#"]');
    const id = anchor?.getAttribute('href')?.slice(1), target = id ? document.getElementById(id) : null;
    if (!target || !root.current?.contains(target)) return;
    event.preventDefault();
    const disclosure = target.closest('details');
    if (disclosure && !disclosure.open) { disclosure.open = true; refreshLayout.current(); }
    const el = scrollTarget(target);
    refreshLayout.current();
    land(target);
    if (!el.matches('a,button')) el.tabIndex = -1;
    el.focus({ preventScroll: true }); history.pushState(null, '', `#${id}`);
  };
  return { root, wrapper, content, navigate };
}

// Private exports embed the same VTT as a data URL. WebKit rejects that local track in CORS mode.
const methodCaptions = "https://bjbvqvzbzczjbatgmccb.supabase.co/storage/v1/object/public/post-videos/rise-dtc/scan-20261014-mattan-method-excerpt.vtt";

function TeamLink() {
  const [status, setStatus] = useState<'ready' | 'copying' | 'copied' | 'manual'>('ready');
  const [link, setLink] = useState('');
  const [fileCopy, setFileCopy] = useState(false);
  useEffect(() => { setFileCopy(window.location.protocol === 'file:'); }, []);
  useEffect(() => {
    if (status !== 'copied') return;
    const timer = window.setTimeout(() => setStatus('ready'), 2400);
    return () => window.clearTimeout(timer);
  }, [status]);

  const copyTeamLink = async () => {
    const { protocol, origin, pathname } = window.location;
    if (status === 'copying' || (protocol !== 'http:' && protocol !== 'https:')) return;
    // A teammate starts at the cover, without the sender's section or owner flags.
    const url = origin + pathname;
    setStatus('copying');
    try {
      await navigator.clipboard.writeText(url);
      setStatus('copied');
    } catch {
      setLink(url);
      setStatus('manual');
    }
  };
  return <>
    <button type="button" hidden={fileCopy} disabled={fileCopy || status === 'copying'} className="ris-share-btn" data-scan-click="share-team-link" onClick={copyTeamLink} aria-live="polite">
      {status === 'copied' ? 'Link copied ✓' : 'Copy link for team'}
    </button>
    {status === 'manual' && <label className="ris-team-link">
      <span role="status">Couldn’t copy automatically. Select and copy this report link.</span>
      <input type="text" readOnly value={link} onFocus={event => event.currentTarget.select()} onClick={event => {
        // WebKit can collapse the selection at the end of the click.
        const input = event.currentTarget;
        window.requestAnimationFrame(() => { if (document.activeElement === input) input.select(); });
      }} />
    </label>}
  </>;
}

export function RiseCallClose({ companyName, bookingUrl, cases = [] }: { companyName: string; bookingUrl: string; cases?: { name: string; url: string; headline?: string; image?: string }[] }) {
  const brandName = displayBrandName(companyName);
  return <>
        <section id="rise-method" className="ris-method ris-shell ris-section"><div className="ris-method-grid"><div data-reveal><p className="ris-label">How RISE helps</p><h2>RISE runs paid ads for DTC brands.</h2><p className="ris-body">We run Meta and Google campaigns, produce creative, and improve the pages people buy from. Your product margins and ad costs guide what we test and scale.</p><p className="ris-method-context">For {brandName || 'your brand'}, the next step is checking the findings in this review against your actual sales and advertising costs.</p><a className="ris-explore" href="#rise-conversation">Talk through the growth opportunity <span>↓</span></a></div>{cases.some(c => c.headline) ? <div className="ris-results" data-reveal><h3>Published client results</h3>{cases.filter(c => c.headline).slice(0, 2).map(c => <a className="ris-result-card" href={c.url} key={c.url} target="_blank" rel="noopener noreferrer">{c.image ? <img src={c.image} alt="" loading="lazy" /> : null}<div><span>{c.name}</span><strong>{c.headline}</strong><span>Read the case study ↗</span></div></a>)}<p>Separate RISE client engagements.</p></div> : null}</div><div className="ris-method-video"><p className="ris-method-video-title">Watch Mattan explain the RISE method <small>1 min 16 sec · Method excerpt</small></p><video controls playsInline preload="none" crossOrigin={methodCaptions.startsWith('data:text/vtt') ? undefined : 'anonymous'} data-scan-video="method-video" poster="https://bjbvqvzbzczjbatgmccb.supabase.co/storage/v1/object/public/post-videos/rise-dtc/scan-20261014-mattan-method-poster.jpg"><source src="https://bjbvqvzbzczjbatgmccb.supabase.co/storage/v1/object/public/post-videos/rise-dtc/scan-20261014-mattan-method-excerpt.mp4" type="video/mp4" /><track kind="captions" src={methodCaptions} srcLang="en" label="English" default />Your browser does not support this video.</video></div></section>
        <section id="rise-conversation" className="ris-close"><div className="ris-shell"><div className="ris-close-grid" data-reveal><img src="https://resources.risedtc.com/tools/assets/mattan.jpg" alt="Mattan Danino" width={300} height={350} loading="lazy" /><div><p className="ris-label">Mattan Danino / RISE DTC</p><h2>{brandName ? `Let’s RISE ${brandName}` : 'Let’s plan your next paid test'}</h2><p>Happy to sanity-check these against your ad costs and product margins to pick the first paid test for {brandName || 'your brand'}{/[.!?]$/.test(brandName || '') ? '' : '.'}</p><p className="ris-close-model">RISE runs both a monthly Growth retainer and a performance model tied to growth above an agreed baseline, after ad spend. Grab a time for a quick chat to see whether {brandName || 'your brand'} is eligible.</p><div className="ris-close-actions"><a className="ris-booking" href={bookingUrl} data-cta="close" data-scan-click="book-close" target="_blank" rel="noopener noreferrer">Get 30 min with Mattan ↗</a><TeamLink /><button type="button" className="ris-share-btn" data-scan-click="print-brief" onClick={() => { if (typeof window !== 'undefined') window.print(); }}>Print brief</button></div><p className="ris-close-alt">Not ready for a call yet? Reply on LinkedIn and we’ll send 2 more ad concepts for your store.</p></div></div></div></section>
  </>;
}
