/* Studio layer for the studio scan layout, ported from the approved plan-page-studio-kit (studio.js), itself ported from
   inboundonsteroids.com (site.js + analogy.js): one dark lit room, sticky nav, red thread drawn with scroll, word-by-word
   display entries, count-ups, DM playback, camera creep, carousel autoplay, rack focus, founder cutout at the close, and
   the shop window scene. Every prospect-specific word comes in through `cfg` (built from the scan in StudioScan.tsx).
   Transforms/opacity only on scroll. Returns a stop function that removes what it added to the page. */
/* eslint-disable */
// @ts-nocheck
export function startStudioLayer(cfg) {
  let dead = false;
  const ac = new AbortController();
  // Everything this layer starts is tracked here, so stop() ends all of it: window and document listeners, observers,
  // timers and frames. The names below shadow the globals for the rest of this function.
  const timers = new Set(), intervals = new Set(), observers = new Set();
  const addEventListener = (type, fn, opts) => window.addEventListener(type, fn, { ...(typeof opts === 'object' ? opts : { capture: !!opts }), signal: ac.signal });
  const docOn = (type, fn, opts) => document.addEventListener(type, fn, { ...(typeof opts === 'object' ? opts : { capture: !!opts }), signal: ac.signal });
  const setTimeout = (fn, ms) => { const id = window.setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms); timers.add(id); return id; };
  const clearTimeout = (id) => { timers.delete(id); window.clearTimeout(id); };
  const setInterval = (fn, ms) => { const id = window.setInterval(() => { if (!dead) fn(); }, ms); intervals.add(id); return id; };
  const clearInterval = (id) => { intervals.delete(id); window.clearInterval(id); };
  const requestAnimationFrame = (fn) => window.requestAnimationFrame((t) => { if (!dead) fn(t); });
  const IntersectionObserver = class extends window.IntersectionObserver { constructor(cb, o) { super((...a) => { if (!dead) cb(...a); }, o); observers.add(this); } };
  const fontsReady = (fn) => (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { if (!dead) fn(); });
  const scenes = new Set(), anims = new Set();
  // every Web Animation the layer starts, so stop() can cancel the ones still running
  // after stop() nothing new may run: a scene step resuming from an await gets an already cancelled animation
  const anim = (node, kf, o) => { const a = node.animate(kf, o); if (dead) { a.cancel(); return a; } anims.add(a); a.finished.then(() => anims.delete(a), () => anims.delete(a)); return a; };
  const ResizeObserver = class extends window.ResizeObserver { constructor(cb) { super((...a) => { if (!dead) cb(...a); }); observers.add(this); } };
  const added = [];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mobile = () => innerWidth <= 860;
  const PIN_H = 680; // pinned scroll scenes need this much height; ProfilePreview.tsx uses the same number
  const CAL = cfg.book;
  const EXPO = 'cubic-bezier(.16,1,.3,1)', BACK = 'cubic-bezier(.34,1.45,.64,1)', WALK = 'cubic-bezier(.4,0,.6,1)';

  const html = document.documentElement;
  html.classList.add('st', RM ? 'st-rm' : 'st-js');


  /* ---------- entry observer ---------- */
  const pending = new Set();
  const enter = (t) => { if (!pending.has(t)) return; pending.delete(t); t.classList.add('on'); ioRaw.unobserve(t); t.dispatchEvent(new CustomEvent('enter')); };
  const ioRaw = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) enter(e.target); }), { rootMargin: '0px 0px -12% 0px', threshold: 0 });
  const io = { observe: (t) => { pending.add(t); ioRaw.observe(t); } };
  // a fast scroll can jump past an element between observer checks: anything already above the fold enters too
  function sweep() { const vh = innerHeight * .88; pending.forEach((t) => { if (t.getBoundingClientRect().top < vh) enter(t); }); }
  function onEnter(el, fn) { if (RM) { fn(); return; } el.addEventListener('enter', fn, { once: true }); io.observe(el); }

  function init() {
    const body = document.body;
    const isMob = mobile();
    body.querySelectorAll(':scope > .st-room, :scope > .st-grain, :scope > #stNav, :scope > #st-thread').forEach((n) => n.remove());
    // Skip heavy ambient blur/grain layers on mobile WebViews to keep scroll smooth at 60fps.
    if (!isMob) {
      body.insertAdjacentHTML('afterbegin', '<div class="st-room" aria-hidden="true"><div class="st-pool p1"></div><div class="st-pool p2"></div><div class="st-vig"></div></div><div class="st-grain" aria-hidden="true"></div>');
    }
    const buyersLink = $('#buyers') ? '<a class="t" href="#buyers">Buyers</a>' : '';
    body.insertAdjacentHTML('beforeend', `<header class="st-nav" id="stNav"><div class="st-wrap"><a class="st-mark" href="#top" aria-label="InboundOnSteroids">inbound<b>on</b>steroids</a><nav aria-label="${cfg.navLabel}"><a class="t" href="#content">The posts</a><a class="t" href="#resource">${cfg.kitLabel}</a>${buyersLink}<a class="t" href="#conversations">Outreach</a><a class="st-btn" href="${CAL}" target="_blank" rel="noreferrer" data-scan-click="book-nav"><span class="dsk">Book a call with us</span><span class="mob">Book a call</span><i>↗</i></a></nav></div></header>`);
    const hero = $('.rv-hero'); if (hero) hero.id = 'top';

    swipes(); words(); counts(); dms(); scene(); closeCut(); carousel(); rack(); rail();
    if (!isMob) { thread(); creepInit(); }
    $$('.rv-chapter>header p, .go-target header p, .go-target dl, .rv-panels, .rv-note, .bp-workbench, .kp-head, .sp-stage, .bc-example, .studio-result-lead, .studio-results-support, .sv2-offer-lines, .sp-close p, .sp-close-cta, .st-scene-copy, .dart-board').forEach((el, i) => {
      if (el.closest('details')) return;
      el.setAttribute('data-st-in', ''); if (RM || isMob) el.classList.add('on'); else io.observe(el);
    });

    const nav = $('#stNav');
    let ticking = false;
    function frame() { ticking = false; nav.classList.toggle('solid', scrollY > 40); if (!RM && !isMob) { creep(); drawThread(); } sweep(); }
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true, signal: ac.signal });
    frame();
  }

  /* ---------- brick slab behind one phrase per view ---------- */
  function wrapPhrase(root, phrase) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = walker.nextNode());) {
      const i = n.textContent.indexOf(phrase); if (i < 0) continue;
      const mid = n.splitText(i); mid.splitText(phrase.length);
      const s = document.createElement('span'); s.className = 'swipe'; mid.replaceWith(s); s.appendChild(mid); return s;
    }
  }
  function swipes() {
    const dh = $('#diagnosis .dart-head h2'); if (dh) wrapPhrase(dh, 'could go.');
    const ch = $('.sp-close h2'); if (ch) wrapPhrase(ch, 'next clients');
    const big = $('.studio-result-metric strong'); if (big) big.classList.add('swipe');
  }

  /* ---------- display lines land word by word ---------- */
  function words() {
    $$('.rv-hero h1, .rv-chapter>header h2, #diagnosis .dart-head h2, .go-target h2, .rv-heading h2, #stories h2, .sp-close h2, #kp-title').forEach((h) => {
      let i = 0;
      const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), nodes = [];
      for (let n; (n = walker.nextNode());) nodes.push(n);
      nodes.forEach((n) => {
        const parts = n.textContent.split(/(\s+)/); if (!parts.some((p) => p.trim())) return;
        const frag = document.createDocumentFragment();
        parts.forEach((p) => {
          if (!p) return;
          if (!p.trim()) { frag.appendChild(document.createTextNode(p)); return; }
          const w = document.createElement('span'); w.className = 'w'; w.style.setProperty('--i', i++); w.textContent = p; frag.appendChild(w);
        });
        n.replaceWith(frag);
      });
      h.classList.add('seam');
      if (RM || mobile() || h.closest('.rv-hero')) requestAnimationFrame(() => h.classList.add('on')); else io.observe(h);
    });
  }

  /* ---------- real numbers count up as they land ---------- */
  function counts() {
    const ease = (t) => 1 - Math.pow(2, -10 * t);
    $$('.rv-stat, .studio-result-metric span:first-child, .studio-result-metric strong, .studio-support-metric').forEach((el) => {
      const node = [...el.childNodes].find((n) => n.nodeType === 3 && /\d/.test(n.textContent)); if (!node || RM) return;
      const m = node.textContent.match(/^(\D*)(\d+)(.*)$/s); if (!m) return;
      // the real number is kept on the element, so a second start never reads the 0 it wrote
      if (el.dataset.stTo === undefined) el.dataset.stTo = m[2];
      const to = +el.dataset.stTo; node.textContent = m[1] + '0' + m[3];
      // starts the moment any of the number shows, so it never sits on 0 at the bottom of the screen
      const run = () => {
        const t0 = performance.now();
        const step = (t) => { const k = Math.min(1, (t - t0) / 900); node.textContent = m[1] + Math.round(to * ease(k)) + m[3]; if (k < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      };
      const ob = new IntersectionObserver(([e]) => { if (e.isIntersecting) { ob.disconnect(); run(); } }, { threshold: 0 });
      ob.observe(el);
    });
  }

  /* ---------- each DM plays out once, with typing before the buyer speaks ---------- */
  function dms() {
    $$('#conversations .sp-dm-thread').forEach((th) => {
      const ms = $$(':scope > p', th); if (RM || !ms.length) return;
      ms.forEach((m) => m.classList.add('st-m'));
      th.style.position = 'relative';
      const typing = document.createElement('div'); typing.className = 'st-typing'; typing.innerHTML = '<i></i><i></i><i></i>';
      onEnter(th, async () => {
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        // the first two messages are there on arrival, so the card never opens empty
        ms.slice(0, 2).forEach((m) => m.classList.add('on'));
        await sleep(300);
        for (const m of ms.slice(2)) {
          // the dots sit in the reply's own slot, so nothing above them moves
          if (!m.classList.contains('is-mine')) { typing.style.top = m.offsetTop + 'px'; typing.style.left = m.offsetLeft + 'px'; th.appendChild(typing); typing.classList.add('on'); await sleep(600); typing.classList.remove('on'); th.removeChild(typing); }
          m.classList.add('on'); await sleep(m.classList.contains('is-mine') ? 300 : 500);
        }
      });
    });
  }

  /* ---------- the carousel in the first post turns on its own ---------- */
  function carousel() {
    // the carousel is a swipe strip now: the reader moves it, nothing turns on its own
    return;
    const post = $('#bp-post-0'); if (!post || RM) return;
    const next = $('button[aria-label="Next slide"]', post), prev = $('button[aria-label="Previous slide"]', post); if (!next) return;
    let timer, user = false, vis = false;
    const tick = () => {
      if (user || !vis) return;
      if (!next.disabled) next.click();
      else { let k = 0; const back = () => { if (!prev.disabled && k++ < 10) { prev.click(); requestAnimationFrame(back); } }; back(); }
    };
    $('.bp-decknav', post).addEventListener('pointerdown', (e) => { if (e.isTrusted) { user = true; clearInterval(timer); } });
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; clearInterval(timer); if (vis && !user) timer = setInterval(tick, 3400); }).observe(post);
  }

  /* ---------- the five drafts: a pinned rail you slide through (desktop), a swipe deck (phone) ---------- */
  function rail() {
    const feed = $('#content .bp-feed'); if (!feed) return;
    const items = $$(':scope > .bp-feeditem', feed), n = items.length; if (n < 2) return;
    const NAV = 76, EDGE = .06; // EDGE: a short hold on the first and last card before the pin moves on
    let mode = '', spacer = null, track = null, count = null, raf = 0, last = -1;
    // ?feed=pin keeps the pinned rail, ?feed=row a swipe row on every screen; otherwise a still grid on desktop, a swipe deck on phones
    const forced = new URLSearchParams(location.search).get('feed');
    const want = () => RM ? 'still' : forced === 'pin' ? (innerWidth > 860 && innerHeight >= PIN_H ? 'pin' : 'swipe') : forced === 'row' || innerWidth <= 860 ? 'swipe' : 'grid';
    function teardown() {
      feed.classList.remove('st-rail', 'st-swipe', 'st-grid');
      if (track) { track.before(feed); track.parentNode.removeChild(track); track = null; spacer = null; }
      items.forEach((it) => { it.style.transform = ''; it.style.zIndex = ''; it.style.removeProperty('--dim'); it.style.opacity = ''; });
      last = -1;
    }
    function setup() {
      const m = want(); if (m === mode) return; teardown(); mode = m;
      if (!count) { count = document.createElement('div'); count.className = 'st-rail-count'; count.setAttribute('aria-hidden', 'true'); count.innerHTML = items.map(() => '<i></i>').join('') + '<span></span>'; feed.appendChild(count); }
      if (m === 'pin') {
        // the feed and its scroll runway live in their own track, so the pin ends exactly where the runway ends
        feed.classList.add('st-rail');
        track = document.createElement('div'); track.className = 'st-rail-track'; feed.before(track);
        spacer = document.createElement('div'); spacer.className = 'st-rail-space'; spacer.style.height = ((n - 1) * 20) + 'vh';
        track.append(feed, spacer);
      } else if (m === 'swipe') feed.classList.add('st-swipe');
      else if (m === 'grid') {
        // still posts in columns; each one rises in the first time it scrolls into view
        feed.classList.add('st-grid');
        const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
        items.forEach((it, i) => { it.style.setProperty('--k', String(i % 3)); io.observe(it); });
      }
      // in the swipe deck the counter sits under the deck, outside the scrolling row
      if (m === 'swipe') feed.after(count); else feed.appendChild(count);
      paint();
    }
    function place(f, k, spacing) {
      items.forEach((it, i) => {
        const d = i - f, a = Math.abs(d), c = Math.min(a, 2);
        const sc = k * (1 - .09 * c), rot = Math.max(-2, Math.min(2, d)) * 2.6, y = c * 20;
        it.style.transform = mode === 'pin'
          ? `translate(-50%,-50%) translate3d(${(d * spacing).toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`
          : `translate3d(0,${(c * 8).toFixed(1)}px,0) rotate(${(rot * .4).toFixed(2)}deg) scale(${(1 - .04 * Math.min(a, 1)).toFixed(4)})`;
        it.style.zIndex = String(20 - Math.round(a * 4));
        // the card in the middle stays fully lit; the dim starts once a card is clearly off centre
        it.style.setProperty('--dim', (Math.min(1.4, Math.max(0, a - .18) / .82) * .42).toFixed(3));
        if (mode === 'pin') it.style.opacity = String(Math.max(0, Math.min(1, 1 - (a - 2.1) * 1.6)));
      });
      const cur = Math.max(0, Math.min(n - 1, Math.round(f)));
      $$('i', count).forEach((dot, i) => dot.classList.toggle('on', i === cur));
      $('span', count).textContent = `${cur + 1} / ${n}`;
    }
    function progress() { const H = innerHeight - NAV, sp = spacer.getBoundingClientRect(); return { H, sp, p: Math.max(0, Math.min(1, (NAV + H - sp.top) / sp.height)) }; }
    const toF = (p) => Math.max(0, Math.min(1, (p - EDGE) / (1 - 2 * EDGE))) * (n - 1);
    // scroll position that puts card i in the middle of the rail
    function railTop(i) { const { H, sp } = progress(); return scrollY + sp.top - NAV - H + (EDGE + (i / (n - 1)) * (1 - 2 * EDGE)) * sp.height; }
    function paint() {
      raf = 0;
      if (mode === 'pin') {
        const { H, sp, p } = progress();
        // far off screen and already settled at an end: nothing to move
        if ((sp.top > innerHeight * 1.6 || sp.bottom < -innerHeight * .6) && (p === 0 || p === 1) && last === p) return;
        last = p;
        const w = items[0].offsetWidth, tallest = Math.max(...items.map((it) => it.offsetHeight));
        const k = Math.min(1, (H - 112) / tallest);
        place(toF(p), k, w * .74 * k);
      } else if (mode === 'swipe') {
        const R = feed.getBoundingClientRect(), mid = R.left + R.width / 2, w = items[0].offsetWidth + 12;
        const best = items.reduce((b, it, i) => { const r = it.getBoundingClientRect(); const d = (r.left + r.width / 2 - mid) / w; return Math.abs(d) < Math.abs(b.d) ? { i, d } : b; }, { i: 0, d: 1e9 });
        place(best.i + best.d, 1, 0);
      }
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(paint); };
    addEventListener('scroll', kick, { passive: true }); feed.addEventListener('scroll', kick, { passive: true });
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { setup(); last = -1; kick(); }, 150); });
    // "see more" changes a card's height; re-fit the rail
    feed.addEventListener('click', () => setTimeout(() => { last = -1; kick(); }, 60));
    const centred = () => Math.round(toF(progress().p));
    // a side card is a door: click it and the rail slides there
    items.forEach((it, i) => it.addEventListener('click', (e) => {
      if (mode !== 'pin' || !spacer || !e.isTrusted || e.detail === 0) return;
      if (i === centred()) return;
      e.preventDefault(); e.stopPropagation();
      scrollTo({ top: railTop(i), behavior: 'smooth' });
    }, true));
    // keyboard focus on a side card brings that card to the middle
    items.forEach((it, i) => it.addEventListener('focusin', () => {
      if (mode !== 'pin' || !spacer || i === centred()) return;
      scrollTo({ top: railTop(i), behavior: 'auto' });
    }));
    // links to a post (#bp-post-N) go to that card's spot on the rail
    docOn('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#bp-post-"]'); if (!a || mode !== 'pin' || !spacer) return;
      const i = items.findIndex((it) => it.querySelector(a.getAttribute('href')) || it.id === a.getAttribute('href').slice(1)); if (i < 0) return;
      e.preventDefault(); history.replaceState(null, '', a.getAttribute('href'));
      scrollTo({ top: railTop(i), behavior: RM ? 'auto' : 'smooth' });
    });
    setup();
    const m = location.hash.match(/^#bp-post-(\d+)$/);
    if (m && mode === 'pin') requestAnimationFrame(() => scrollTo({ top: railTop(Math.min(n - 1, +m[1])), behavior: 'auto' }));
  }

  /* ---------- hero covers: rack focus between the post and the kit ---------- */
  function rack() {
    const st = $('.rv-editions'); if (!st || RM) return;
    let t; new IntersectionObserver(([e]) => { clearInterval(t); if (e.isIntersecting) t = setInterval(() => { if (!st.matches(':hover')) st.classList.toggle('st-swap'); }, 3600); }).observe(st);
  }

  /* ---------- camera creep on the big artifacts ---------- */
  const creeps = new Set();
  function creepInit() {
    const cio = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting ? creeps.add(e.target) : creeps.delete(e.target)), { rootMargin: '10% 0px' });
    $$('.rv-editions, .st-scene .az-stage, .bc-example').forEach((el) => { el.classList.add('st-creep'); cio.observe(el); });
  }
  function creep() {
    const vh = innerHeight;
    creeps.forEach((el) => {
      const r = el.getBoundingClientRect(), p = clamp(1 - (r.top + r.height / 2) / vh, 0, 1.3);
      el.style.scale = (1 + .015 * p).toFixed(4); // its own property, so it never fights the entry transform
    });
  }

  /* ---------- founder cutout over the closing line ---------- */
  function closeCut() {
    const sec = $('.sp-close'), copy = sec && $(':scope > div', sec), h = copy && $('h2', copy); if (!h) return;
    sec.classList.add('st-close');
    const cut = document.createElement('div'); cut.className = 'st-cut'; cut.innerHTML = `<img src="${cfg.cut}" alt="Ivan Manfredi">`; copy.appendChild(cut);
    const place = () => {
      const ws = $$('.w', h), last = ws[ws.length - 1]; if (!last) return;
      const C = copy.getBoundingClientRect(), L = last.getBoundingClientRect(), fs = parseFloat(getComputedStyle(h).fontSize);
      const hw = .478, hx = .498, ratio = 1.2064;
      const w = (mobile() ? clamp(innerWidth * .277, 92, 139) : clamp(fs * 1.47, 151, 260)) / hw;
      let left = L.right - C.left + fs * (mobile() ? .05 : .2) - hx * w;
      left = clamp(left, C.width * .25, C.width - w * (mobile() ? .8 : .62));
      // measure the word at rest (its entry transform may still be running) and seat the head just under it
      const ty = new DOMMatrix(getComputedStyle(last).transform).m42 || 0;
      const top = L.top - ty - C.top + L.height * .5 + fs * .32;
      const show = Math.max(w * ratio * (mobile() ? .5 : .62), w * hw * (mobile() ? 2.1 : 2.4));
      Object.assign(cut.style, { width: w + 'px', left: left + 'px', top: top + 'px', height: Math.min(w * ratio, show) + 'px' });
      const p = $('p', copy), hb = h.getBoundingClientRect().bottom - C.top;
      if (p) {
        p.style.marginTop = mobile() ? Math.max(0, top + show - hb - 20) + 'px' : '';
        p.parentElement.style.setProperty('--st-copyw', mobile() ? 'none' : clamp(left - 40, 380, 600) + 'px');
      }
    };
    fontsReady(place); addEventListener('resize', place); setTimeout(place, 900);
  }

  /* ---------- the red thread ----------
     Path in page coordinates through the side gutters, crossing between sections, ending at the closing button.
     The SVG is ~3 viewports tall and hops with the reader, so each draw step repaints a small layer. */
  let svg, tl, tg, th, LEN = 0, BL = 1, xs = [], ys = [], lens = [], trigs = [], curL = 0, svgTop = -1, CH = 0, W = 0, H = 0;
  function pageY(el) { return el.getBoundingClientRect().top + scrollY; }
  function thread() {
    document.body.insertAdjacentHTML('afterbegin', '<svg id="st-thread" aria-hidden="true"><defs><radialGradient id="st-hg"><stop offset="0" stop-color="#F06A45" stop-opacity=".55"/><stop offset="1" stop-color="#F06A45" stop-opacity="0"/></radialGradient></defs><path class="glow" id="st-tg"/><path id="st-tl"/><g id="st-th"><circle r="16" fill="url(#st-hg)"/><circle r="4.5" fill="#F06A45"/></g></svg>');
    svg = $('#st-thread'); tl = $('#st-tl'); tg = $('#st-tg'); th = $('#st-th');
    let rz; const rebuild = () => { clearTimeout(rz); rz = setTimeout(buildThread, 150); };
    fontsReady(buildThread); addEventListener('load', buildThread); addEventListener('resize', rebuild);
    new ResizeObserver(rebuild).observe($('#root'));
  }
  function buildThread() {
    W = html.clientWidth; H = html.scrollHeight; CH = Math.ceil(innerHeight * 3);
    const mob = mobile(), L = mob ? W * .022 : W * .035, R = mob ? W * .022 : W * .965;
    // in page order, whatever order the sections are mounted in
    const order = ['#diagnosis', '#content', '#resource', '.sp-profile', '#target', '#buyers', '#conversations', '#nurture', '#calls', '#stories', '.sp-close'].map((s) => $(s)).filter(Boolean).sort((a, b) => pageY(a) - pageY(b));
    const hero = $('.rv-hero'), pts = [];
    if (hero) pts.push([mob ? L : W * .9, pageY(hero) + hero.offsetHeight * .72]);
    let side = 'R';
    order.forEach((el, i) => {
      const y = pageY(el), last = i === order.length - 1, x0 = side === 'R' ? R : L, x1 = last ? L : (side === 'R' ? L : R);
      if (mob) { pts.push([L, y + 40]); return; }
      if (x0 === x1) pts.push([x0, y + 60]); else pts.push([x0, y - 70], [x1, y + 60]);
      side = x1 === L ? 'L' : 'R';
    });
    const btn = $('.sp-close-cta');
    if (btn) { const r = btn.getBoundingClientRect(), bx = r.left + scrollX, by = r.top + scrollY + r.height / 2; pts.push([L, by - 120], [bx - 70, by + 30], [bx - 4, by]); }
    if (pts.length < 2) { svg.style.display = 'none'; return; }
    let d = `M${pts[0][0]},${pts[0][1]}`; xs = [pts[0][0]]; ys = [pts[0][1]]; lens = [0]; let len = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2, t = 6;
      const c1 = [p1[0] + (p2[0] - p0[0]) / t, p1[1] + (p2[1] - p0[1]) / t], c2 = [p2[0] - (p3[0] - p1[0]) / t, p2[1] - (p3[1] - p1[1]) / t];
      d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
      for (let k = 1; k <= 24; k++) {
        const s = k / 24, u = 1 - s;
        const x = u * u * u * p1[0] + 3 * u * u * s * c1[0] + 3 * u * s * s * c2[0] + s * s * s * p2[0];
        const y = u * u * u * p1[1] + 3 * u * u * s * c1[1] + 3 * u * s * s * c2[1] + s * s * s * p2[1];
        len += Math.hypot(x - xs[xs.length - 1], y - ys[ys.length - 1]); xs.push(x); ys.push(y); lens.push(len);
      }
    }
    LEN = len; tl.setAttribute('d', d); tg.setAttribute('d', d); BL = tl.getTotalLength();
    [tl, tg].forEach((p) => { p.style.strokeDasharray = BL; });
    trigs = []; let my = -1e9, atMax = 0, trig = -1e9;
    for (let i = 0; i < ys.length; i++) { if (ys[i] >= my) { my = ys[i]; atMax = lens[i]; } trig = Math.max(trig, my + .12 * (lens[i] - atMax)); trigs.push(trig); }
    svg.setAttribute('width', W); svg.style.height = CH + 'px'; svgTop = -1;
    curL = RM ? LEN : targetLen(); paintThread();
  }
  function targetLen() {
    const vh = innerHeight, end = clamp((scrollY + vh - (H - vh * .5)) / (vh * .5), 0, 1), y = scrollY + vh * (.82 + .4 * end);
    let lo = 0, hi = trigs.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (trigs[mid] < y) lo = mid + 1; else hi = mid; }
    return lens[lo] || 0;
  }
  function pointAt(l) {
    let lo = 0, hi = lens.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (lens[mid] < l) lo = mid + 1; else hi = mid; }
    const i = Math.max(1, lo), f = (l - lens[i - 1]) / ((lens[i] - lens[i - 1]) || 1);
    return [xs[i - 1] + (xs[i] - xs[i - 1]) * f, ys[i - 1] + (ys[i] - ys[i - 1]) * f];
  }
  function placeSvg() {
    const want = clamp(Math.floor((scrollY - innerHeight) / (innerHeight * .5)) * innerHeight * .5, 0, Math.max(0, H - CH));
    if (want === svgTop) return;
    svgTop = want; svg.style.transform = `translate3d(0,${want}px,0)`; svg.setAttribute('viewBox', `0 ${want} ${W} ${CH}`); svg.setAttribute('height', CH);
  }
  function paintThread() {
    placeSvg();
    const off = BL - curL * (BL / (LEN || 1));
    tl.style.strokeDashoffset = off; tg.style.strokeDashoffset = off;
    const p = pointAt(curL);
    th.setAttribute('transform', `translate(${p[0].toFixed(1)},${p[1].toFixed(1)})`);
    th.style.opacity = curL > 2 && curL < LEN - 2 ? 1 : 0;
  }
  function drawThread() {
    if (!svg || !lens.length) return;
    if (H !== html.scrollHeight) { buildThread(); return; }
    placeSvg();
    const t = RM ? LEN : targetLen(); if (Math.abs(t - curL) > .5) { curL = t; paintThread(); }
  }

  /* ---------- shop window scene (engine from analogy.js) ---------- */
  const SP = 3;
  function wait(ms, tok) {
    if (RM) return Promise.resolve().then(() => { if (tok.dead) throw 'stop'; });
    return new Promise((res, rej) => {
      let left = ms / SP, last = performance.now();
      const tick = () => { if (tok.dead) return rej('stop'); const now = performance.now(); if (!tok.st._hidden) left -= now - last; last = now; if (left <= 0) res(); else setTimeout(tick, Math.min(40, left)); };
      tick();
    });
  }
  function A(el, kf, o = {}) {
    const a = anim(el, kf, Object.assign({ fill: 'forwards', easing: EXPO }, o, { duration: RM ? 1 : (o.duration || 400) / SP, delay: RM ? 0 : (o.delay || 0) / SP }));
    const st = el.closest('.az-stage'); if (st && st._hidden) a.pause();
    return a.finished.then(() => {}, () => new Promise(() => {}));
  }
  const op = (el) => +getComputedStyle(el).opacity;
  const fade = (el, to, d = 400, o = {}) => A(el, [{ opacity: op(el) }, { opacity: to }], Object.assign({ duration: d, easing: 'ease' }, o));
  const T = (x, y, s) => `translate(${x}px,${y}px) ${s}`;
  function show(el, from, d = 600, o = {}) { const b = el._x !== undefined ? T(el._x, el._y, el._s) : ''; return A(el, [{ opacity: 0, transform: (b + ' ' + from).trim() }, { opacity: 1, transform: b || 'none' }], Object.assign({ duration: d, easing: BACK }, o)); }
  function rel(st, el) { const R = st.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - R.left + r.width / 2, y: r.top - R.top + r.height / 2, l: r.left - R.left, t: r.top - R.top, w: r.width, h: r.height }; }
  function put(el, x, y, suf = 'translate(-50%,-50%)') { el._x = x; el._y = y; el._s = suf; const t = T(x, y, suf); el.style.transform = t; anim(el, [{ transform: t }, { transform: t }], { duration: 0, fill: 'forwards' }); }
  function move(el, x, y, d, ease = WALK, suf) { suf = suf || el._s || 'translate(-50%,-50%)'; const f = T(el._x, el._y, suf), t = T(x, y, suf); el._x = x; el._y = y; el._s = suf; return A(el, [{ transform: f }, { transform: t }], { duration: d, easing: ease }); }
  async function walk(el, x, y, speed = .32) { const d = Math.max(250, Math.hypot(x - el._x, y - el._y) / speed); el.classList.add('az-walk'); await move(el, x, y, d, 'cubic-bezier(.3,0,.7,1)'); el.classList.remove('az-walk'); }
  function clearAnims(st) { st.getAnimations({ subtree: true }).forEach((a) => { if (typeof CSSAnimation !== 'undefined' && a instanceof CSSAnimation) return; if (typeof CSSTransition !== 'undefined' && a instanceof CSSTransition) return; a.cancel(); }); }
  function cap(st, t) {
    const c = $('.az-cap', st); if (c.textContent === t) return; if (RM) { c.textContent = t; return; }
    anim(c, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(4px)' }], { duration: 160, fill: 'forwards' }).finished.then(() => { if (dead || !c.isConnected) return; c.textContent = t; anim(c, [{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: EXPO, fill: 'forwards' }); }).catch(() => {});
  }
  function el(cls, parent, h = '') { const e = document.createElement('div'); e.className = cls; if (h) e.innerHTML = h; if (parent) parent.appendChild(e); return e; }
  const PERSON = `<svg viewBox="0 0 40 100" aria-hidden="true"><ellipse class="sh" cx="20" cy="97" rx="15" ry="3"/>
<g class="lg l"><rect x="11.5" y="58" width="7.5" height="38" rx="3.75"/></g><g class="lg r"><rect x="21" y="58" width="7.5" height="38" rx="3.75"/></g>
<g class="arm a1"><rect x="2.5" y="27" width="7" height="31" rx="3.5"/></g>
<path class="bd" d="M8 35 Q8 24 20 24 Q32 24 32 35 L32 63 Q32 66 29 66 L11 66 Q8 66 8 63 Z"/>
<g class="arm a2"><rect x="30.5" y="27" width="7" height="31" rx="3.5"/></g>
<circle class="hd" cx="20" cy="12.5" r="9.5"/></svg>`;
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = (c) => Math.max(0, Math.min(255, Math.round(c * (1 + k)))); return '#' + [f(n >> 16), f(n >> 8 & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join(''); }
  function person(st, color, h) { const p = el('az-fig az-abs', st, PERSON); p.style.setProperty('--c', color); p.style.setProperty('--c2', shade(color, -.12)); p.style.height = h + 'px'; return p; }

  function scene() {
    const head = $('#diagnosis .dart-head'); if (!head) return;
    head.classList.add('st-scene-head');
    const copy = el('st-scene-copy', null, `<p>Buyers look at your profile before they reply. We’d fill it with posts and ${cfg.aNoun} they can use.</p>`);
    head.querySelector('h2').after(copy);
    const tiles = cfg.tiles.map((s) => `<div class="az-tile"><div class="az-old"></div><div class="az-nw">${s}</div></div>`).join('');
    const wrap = el('st-scene', head, `<div id="az-win"><div class="az-stage az-win" role="img" aria-label="${cfg.sceneLabel}">
      <div class="az-sky"></div><div class="az-pave"></div><div class="az-lamp"></div><div class="az-pool"></div>
      <div class="az-shop"><div class="az-sign">${cfg.company}</div><div class="az-awn"><svg viewBox="0 0 200 30" preserveAspectRatio="none" aria-hidden="true"></svg></div>
        <div class="az-facade"><div class="az-glass"><div class="az-prof az-paper"><div class="az-ph"><div class="az-av"></div><div class="az-ls"><i style="width:70%"></i><i style="width:95%"></i></div></div><div class="az-tiles">${tiles}</div></div></div>
          <div class="az-door"><div class="az-in"></div><div class="az-leaf"></div><svg class="az-bell" viewBox="0 0 30 34" aria-hidden="true"><line x1="15" y1="0" x2="15" y2="9" stroke="#6B675F" stroke-width="2"/><path d="M5 26 Q5 10 15 10 Q25 10 25 26 Z" fill="#C9B48A"/><rect x="3" y="25" width="24" height="3" rx="1.5" fill="#B09B72"/><circle cx="15" cy="30" r="3" fill="#B09B72"/></svg></div></div></div>
      <div class="az-bub az-dm az-paper"></div><div class="az-bub az-r az-reply az-paper"><small>Sam</small>${cfg.reply}</div><div class="az-cap" aria-hidden="true"></div></div></div>`);
    const st = $('.az-stage', wrap);
    { const s = $('.az-awn svg', st); let h = ''; for (let i = 0; i < 10; i++) { const c = i % 2 ? '#6B5A48' : '#D9D0C2'; h += `<rect x="${i * 20}" y="3" width="20" height="18" fill="${c}"/><path d="M${i * 20} 20 a10 9 0 0 0 20 0 z" fill="${c}"/>`; } s.innerHTML = '<rect x="0" y="0" width="200" height="4" fill="#3A352F"/>' + h; }

    const run = async (st, tok) => {
      $$('.az-fig,.az-think', st).forEach((e) => e.remove());
      const dm = $('.az-dm', st), rp = $('.az-reply', st), gl = $('.az-glass', st), sign = $('.az-sign', st), door = $('.az-door', st), leaf = $('.az-leaf', st), bell = $('.az-bell', st), pool = $('.az-pool', st), nws = $$('.az-nw', st);
      [dm, rp].forEach((e) => { e.style.opacity = 0; }); gl.classList.remove('az-lit'); sign.classList.remove('az-lit'); door.classList.remove('az-lit'); pool.style.opacity = 0;
      nws.forEach((n) => { n.style.opacity = 0; n.style.transform = 'translateY(30%) rotate(-6deg)'; }); leaf.style.transform = 'none';
      const W = st.clientWidth, H = st.clientHeight, street = H * .9, g = rel(st, gl), dr = rel(st, door);
      const dmTxt = (n) => `<small>LinkedIn · now</small>${cfg.dm(n)}`;
      let p = person(st, '#8C8378', H * .3); put(p, W + 40, street, 'translate(-50%,-100%)');
      const think = (txt, d = 1100) => { const t = el('az-think az-paper az-abs', st); t.textContent = txt; const pr = p.getBoundingClientRect(), R = st.getBoundingClientRect(); put(t, pr.left - R.left + pr.width * .75, pr.top - R.top - 6, 'translate(-10%,-100%)'); show(t, 'scale(.6) translateY(8px)', 400); return wait(d, tok).then(() => fade(t, 0, 250)).then(() => t.remove()); };
      dm.innerHTML = dmTxt('Alex'); cap(st, `Alex, a buyer, gets a message from ${cfg.first}.`); await wait(300, tok);
      show(dm, 'translateY(-14px) scale(.94)', 600); await wait(1500, tok);
      cap(st, `First thing Alex does is open ${cfg.first}’s profile.`);
      await walk(p, g.x + W * .02, street); await wait(200, tok);
      await think('Hmm.', 1000); cap(st, 'Nothing in the window for a buyer yet, so they walk on.');
      fade(dm, 0, 400); await walk(p, W + 60, street); p.style.display = 'none'; await wait(300, tok);
      cap(st, `We fill the window with posts and ${cfg.aNoun} buyers can use.`);
      gl.classList.add('az-lit'); sign.classList.add('az-lit'); door.classList.add('az-lit'); fade(pool, 1, 900);
      for (const n of nws) { await wait(260, tok); A(n, [{ opacity: 0, transform: 'translateY(30%) rotate(-6deg)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: BACK }); }
      await wait(1100, tok);
      p = person(st, '#8FA0A6', H * .3); put(p, W + 40, street, 'translate(-50%,-100%)');
      dm.innerHTML = dmTxt('Sam'); show(dm, 'translateY(-14px) scale(.94)', 600);
      cap(st, 'Next time someone checks, they stay and read.');
      await walk(p, g.x + W * .02, street); await think('Oh, useful.', 1100);
      await walk(p, dr.x, street);
      A(leaf, [{ transform: 'perspective(500px) rotateY(0)' }, { transform: 'perspective(500px) rotateY(-72deg)' }], { duration: 600, easing: EXPO });
      A(bell, [{ transform: 'rotate(0)' }, { transform: 'rotate(22deg)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(10deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(0)' }], { duration: 1100, easing: 'ease-out' });
      await wait(300, tok); await A(p, [{ opacity: 1 }, { opacity: 0 }], { duration: 400 });
      A(leaf, [{ transform: 'perspective(500px) rotateY(-72deg)' }, { transform: 'perspective(500px) rotateY(0)' }], { duration: 600, easing: EXPO });
      fade(dm, 0, 300); await wait(200, tok); show(rp, 'translateY(-14px) scale(.94)', 600); cap(st, 'And Sam replies.');
    };

    let tok = { dead: true }, started = false, lastW = 0; st._hidden = false; scenes.add({ end: () => { tok.dead = true; st.getAnimations({ subtree: true }).forEach((a) => a.cancel()); } });
    const start = () => { tok.dead = true; tok = { dead: false, st }; started = true; lastW = st.clientWidth; clearAnims(st); $('.az-cap', st).textContent = ''; run(st, tok).catch((e) => { if (e !== 'stop') console.error(e); }); };
    if (RM) { st.classList.add('az-on'); requestAnimationFrame(start); }
    else new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { o.disconnect(); st.classList.add('az-on'); start(); } }), { threshold: .15 }).observe(st);
    new IntersectionObserver((es) => es.forEach((e) => {
      const hid = !RM && !e.isIntersecting; if (hid === st._hidden) return; st._hidden = hid;
      st.getAnimations({ subtree: true }).forEach((a) => { try { hid ? a.pause() : a.play(); } catch (_) {} });
    }), { threshold: 0 }).observe(st);
    let rt; new ResizeObserver(() => { if (!started || Math.abs(st.clientWidth - lastW) < 4) return; clearTimeout(rt); rt = setTimeout(start, 200); }).observe(st);
  }
  // wait until React has rendered the whole plan (called last, so every binding above exists)
  // starts a frame later, so a start that is stopped at once (React StrictMode, a slug change) never touches the page
  requestAnimationFrame(function ready() { if (dead) return; if ($('.sp-close h2')) init(); else requestAnimationFrame(ready); });
  return function stop() {
    dead = true; ac.abort();
    timers.forEach((id) => window.clearTimeout(id)); intervals.forEach((id) => window.clearInterval(id)); observers.forEach((o) => o.disconnect());
    timers.clear(); intervals.clear(); observers.clear();
    scenes.forEach((sc) => sc.end()); scenes.clear();
    anims.forEach((a) => { try { a.cancel(); } catch (_) {} }); anims.clear();
    document.querySelectorAll('.st-room, .st-grain, #stNav, #st-thread, .st-cut, .st-scene, .st-scene-copy').forEach((n) => n.remove());
    html.classList.remove('st-js', 'st-rm');
  };
}
