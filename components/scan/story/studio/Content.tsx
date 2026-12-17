import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowLeft, ArrowRight, Globe2, ThumbsUp, MessageCircle, Repeat2, Send, Maximize2, X} from 'lucide-react';
import type {JourneyFixture} from '../../../dev/scan-walkthrough/journey/model';
import type {StoryKind} from '../../../dev/scan-walkthrough/journey/connectedModel';
import {VoiceSources} from './VoiceSources';
import {useStory} from '../context';
import {BrandSlide} from '../BrandSlide';
import {StudioBrain} from '../StudioBrain';
import {IllustratedCover, canIllustrate} from './SampleArt';
import {LmCover} from './Review';
import {resourceNoun} from './data';

/** The carousel's slides side by side: swipe, drag or use the arrows. Each slide eases in as it reaches the middle. */
function Carousel({reader = false, initial = 0}: {reader?: boolean; initial?: number}) {
 const dialog = useRef<HTMLDialogElement>(null);
 const [open, setOpen] = useState(false);
 const plan = useStory(), slides = plan.slides || [];
 const strip = useRef<HTMLDivElement>(null), [page, setPage] = useState(0), drag = useRef<{x: number; left: number} | null>(null);
 useEffect(() => {
  const el = strip.current; if (!el) return; let raf = 0;
  if (initial) el.scrollLeft = initial * el.clientWidth;
  const paint = () => { raf = 0; const w = el.clientWidth || 1; [...el.children].forEach((c, i) => { const d = (i * w - el.scrollLeft) / w; (c as HTMLElement).style.setProperty('--d', d.toFixed(3)); (c as HTMLElement).style.setProperty('--ad', Math.min(1, Math.abs(d)).toFixed(3)); }); setPage(Math.round(el.scrollLeft / w)); };
  const kick = () => { if (!raf) raf = requestAnimationFrame(paint); };
  el.addEventListener('scroll', kick, {passive: true}); paint();
  return () => { el.removeEventListener('scroll', kick); cancelAnimationFrame(raf); };
 }, [initial]);
 function go(i: number) { const el = strip.current; if (el) el.scrollTo({left: Math.max(0, Math.min(i, slides.length - 1)) * el.clientWidth, behavior: 'smooth'}); }
 // a mouse can drag the strip like a finger
 const down = (e: React.PointerEvent) => { if (e.pointerType !== 'mouse' || !strip.current) return; drag.current = {x: e.clientX, left: strip.current.scrollLeft}; strip.current.classList.add('is-drag'); };
 const move = (e: React.PointerEvent) => { if (drag.current && strip.current) strip.current.scrollLeft = drag.current.left - (e.clientX - drag.current.x); };
 const up = () => { const el = strip.current; if (!drag.current || !el) return; drag.current = null; el.classList.remove('is-drag'); go(Math.round(el.scrollLeft / el.clientWidth)); };
 return <><div className="bp-carousel">
  <div className="bp-strip" ref={strip} tabIndex={0} aria-label={`Carousel, ${slides.length} slides`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} onKeyDown={e => { if (['ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); go(page + (e.key === 'ArrowRight' ? 1 : -1)); } }}>
   {slides.map((sl, i) => <div key={i} className="bp-slide sx-slide" aria-label={`Slide ${i + 1} of ${slides.length}: ${sl.title}`}>{i === 0 && canIllustrate(sl) ? <IllustratedCover/> : <BrandSlide index={i}/>}</div>)}
  </div>
  <div className="mb-controls">
   <button type="button" aria-label="Previous slide" data-scan-click="action-carousel-prev" disabled={!page} onClick={() => go(page - 1)}><ArrowLeft size={17}/></button>
   <div className="mb-track">{slides.map((_, i) => <button key={i} type="button" aria-label={`Slide ${i+1}`} aria-current={page===i} onClick={()=>go(i)}/>)}</div>
   <button type="button" aria-label="Next slide" data-scan-click="action-carousel-next" disabled={page === slides.length - 1} onClick={() => go(page + 1)}><ArrowRight size={17}/></button>
  </div>
 </div>
 {!reader && <>
  <button className="mb-enlarge" type="button" onClick={()=>{dialog.current?.showModal();setOpen(true);}} data-scan-click="action-post-expand"><Maximize2 size={15}/>Read full size</button>
  <dialog ref={dialog} className="mb-modal" aria-label="Full-size carousel" onClose={()=>setOpen(false)}>
   <button type="button" onClick={()=>dialog.current?.close()} aria-label="Close carousel"><X size={20}/></button>
   {open && <Carousel reader initial={page}/>}
  </dialog>
 </>}
 </>;
}

export type Draft = {key: 'carousel' | 'text' | 'magnet'; text: string};
/** The drafts on the page, from the scan's own edition: the carousel post, the text post and the lead magnet post. */
export function useDrafts(): Draft[] {
 const plan = useStory();
 return ([
  {key: 'carousel', text: plan.slides?.length ? plan.post : ''},
  {key: 'text', text: plan.plainPost},
  {key: 'magnet', text: plan.magnetPost},
 ] as Draft[]).filter(d => d.text && d.text.trim());
}
const paragraphs = (text: string) => text.split(/\n{2,}|\n(?=→|-\s)/).map(s => s.trim()).filter(Boolean);

export function FeedPost({fixture, kind, draft, inGallery = false, full = false, onOpen}: {fixture: JourneyFixture; kind: StoryKind; draft: Draft; inGallery?: boolean; full?: boolean; onOpen?: () => void}) {
 const plan = useStory(), copy = paragraphs(draft.text), avatar = fixture.founder.avatarUrl || fixture.profileAudit?.avatarUrl;
 // the founder's own headline, as LinkedIn shows it under the name; no headline gives the company alone, never an assumed title
 const role = (fixture.founder.headline || '').split(/\s[|·•]\s/)[0].trim() || fixture.founder.company || '';
 // in the feed, "see more" opens the post full size; inside the full-size view the whole text is already open
 const more = (e: React.MouseEvent) => { if (onOpen) { e.preventDefault(); onOpen(); } };
 // text-only posts show a real LinkedIn-length preview (first 3 paragraphs) so they balance next to media cards
 const previewCount = draft.key === 'text' ? 3 : 1;
 return <article className="bp-post" id={inGallery ? 'bp-post-' + ['carousel', 'text', 'magnet'].indexOf(draft.key) : undefined}>
  <div className="bp-person">{avatar ? <img src={avatar} alt=""/> : <span className="sx-av">{fixture.founder.name[0]}</span>}<div><b>{fixture.founder.name}</b>{role && <small>{role}</small>}<small>Draft · <Globe2 size={11}/></small></div>{onOpen && <button type="button" className="bp-zoom-open" data-scan-click="action-post-expand" onClick={onOpen} aria-label="Open this post full size"><Maximize2 size={14}/><span>Expand</span></button>}</div>
  <div className="bp-body">{copy.slice(0, full ? copy.length : previewCount).map((p, i) => <p key={i}>{p}</p>)}{!full && copy.length > previewCount && <details><summary onClick={more}>…see more</summary>{copy.slice(previewCount).map((p, i) => <p key={i}>{p}</p>)}</details>}</div>
  {draft.key === 'carousel' ? <Carousel reader={full}/> : draft.key === 'magnet' ? <div className="sx-post-cover"><LmCover fixture={fixture} kind={kind}/></div> : null}
  {draft.key === 'magnet' && <a className="bc-case-link" href="#resource">Open the {resourceNoun(plan)} ↓</a>}
  <div className="bp-social" aria-hidden="true">{([[ThumbsUp, 'Like'], [MessageCircle, 'Comment'], [Repeat2, 'Repost'], [Send, 'Send']] as const).map(([Icon, s]) => <span key={s}><Icon size={14}/>{s}</span>)}</div>
 </article>;
}

/** One post at full size over the page: all its text, the carousel at reading size, arrows to the next draft. */
function Zoom({at, go, drafts, fixture, kind}: {at: number; go: (n: number | null) => void; drafts: Draft[]; fixture: JourneyFixture; kind: StoryKind}) {
 const card = useRef<HTMLDivElement>(null), n = drafts.length;
 useEffect(() => {
  const key = (e: KeyboardEvent) => {
   if (e.key === 'Escape') go(null);
   // arrow keys page the carousel when it has focus, otherwise they move between posts
   else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !(e.target as HTMLElement).closest?.('.bp-strip')) go((at + (e.key === 'ArrowRight' ? 1 : n - 1)) % n);
  };
  addEventListener('keydown', key);
  const root = document.documentElement, prev = root.style.overflow; root.style.overflow = 'hidden';
  card.current?.closest('.bp-zoom')?.scrollTo(0, 0);
  (card.current?.closest('.bp-zoom')?.querySelector('.bp-zoom-x') as HTMLElement | null)?.focus({preventScroll: true});
  return () => { removeEventListener('keydown', key); root.style.overflow = prev; };
 }, [at, go, n]);
 return createPortal(<div className="bp-zoom" role="dialog" aria-modal="true" aria-label={`Post ${at + 1} of ${n}, full size`} onClick={e => { if (e.target === e.currentTarget) go(null); }}>
  <div className="bp-zoom-bar"><span>Post {at + 1} of {n}</span><button type="button" className="bp-zoom-x" onClick={() => go(null)} aria-label="Close"><X size={18}/></button></div>
  {n > 1 && <button type="button" className="bp-zoom-nav bp-zoom-prev" onClick={() => go((at + n - 1) % n)} aria-label="Previous post"><ArrowLeft size={18}/></button>}
  <div className="bp-section bp-zoom-card" ref={card} onClick={e => { if (e.target === e.currentTarget) go(null); }}><div className="bp-feeditem"><FeedPost fixture={fixture} kind={kind} draft={drafts[at]} full/></div></div>
  {n > 1 && <button type="button" className="bp-zoom-nav bp-zoom-next" onClick={() => go((at + 1) % n)} aria-label="Next post"><ArrowRight size={18}/></button>}
 </div>, document.body);
}

const DRAFT_LABEL: Record<Draft['key'], string> = {carousel: 'Carousel', text: 'Founder post', magnet: 'Lead magnet'};

export function Content({fixture, kind}: {fixture: JourneyFixture; kind: StoryKind}) {
 const plan = useStory(), drafts = useDrafts(), [zoom, setZoom] = useState<number | null>(null), [mobTab, setMobTab] = useState(0);
 const active = Math.min(mobTab, Math.max(0, drafts.length - 1));
 return <div className="bp-section bp-fold-inner">
  <VoiceSources sources={plan.voiceSources}/>
  {drafts.length > 1 && <div className="sx-mob-tabs" role="tablist" aria-label="Sample LinkedIn posts">
   {drafts.map((d, k) => <button key={d.key} type="button" role="tab" aria-selected={k === active} data-scan-click="action-mobile-post-tab" onClick={() => setMobTab(k)}>{DRAFT_LABEL[d.key]}</button>)}
  </div>}
  <div className={`bp-feed sx-feed-${drafts.length}`}>{drafts.map((d, k) => <div className={`bp-feeditem${k === active ? ' is-mob-active' : ''}`} key={d.key}><FeedPost fixture={fixture} kind={kind} draft={d} inGallery onOpen={() => setZoom(k)}/></div>)}</div>
  {zoom !== null && <Zoom at={zoom} go={setZoom} drafts={drafts} fixture={fixture} kind={kind}/>}
  {plan.topicMap && <details className="rv-secondary"><summary data-scan-click="action-topic-map">How we picked these topics</summary><div className="sx-brain"><StudioBrain map={plan.topicMap} name={fixture.founder.name}/></div></details>}
 </div>;
}
