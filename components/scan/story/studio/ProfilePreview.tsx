import React, {useEffect, useRef, useState} from 'react';
import {Link as LinkIcon, Play, Pause} from 'lucide-react';
import type {JourneyFixture, ProfileFinding} from '../../../dev/scan-walkthrough/journey/model';
import type {StoryKind} from '../../../dev/scan-walkthrough/journey/connectedModel';
import {LmCover, FirstSlide} from './Review';
import {useDrafts} from './Content';
import {afterColon, bannerLines, bookingLabel} from './data';

const AREAS = ['banner', 'headline', 'booking', 'about', 'featured'] as const;
type Area = typeof AREAS[number];
/** One short line per fix: what the change does. The proposed wording itself shows in the profile. */
const NOTES: Record<Area, [string, string]> = {
 banner: ['Banner', 'Say who you help and what to book.'],
 headline: ['Headline', 'Name your buyer and your offer.'],
 booking: ['Booking link', 'Give buyers a direct link to book a call.'],
 about: ['About', 'Open with who you help and the first step.'],
 featured: ['Featured', 'Pin proof and your free offer.'],
};
type Wire = {area: Area; path: string; x: number; y: number; startX: number; startY: number};

function LeaderLines({stage, areas, active, run}: {stage: React.RefObject<HTMLDivElement | null>; areas: Area[]; active: Area; run: number}) {
 const [wires, setWires] = useState<Wire[]>([]);
 useEffect(() => {
  const diagram = stage.current;
  if (!diagram) return;
  const nodes = areas.map(area => ({area, note: diagram.querySelector<HTMLElement>(`[data-note="${area}"]`), field: diagram.querySelector<HTMLElement>(`.kp-${area}`)})).filter(n => n.note && n.field) as {area: Area; note: HTMLElement; field: HTMLElement}[];
  function measure() {
   if (!diagram) return;
   const base = diagram.getBoundingClientRect(), profile = diagram.querySelector('.kp-profile')?.getBoundingClientRect();
   if (!profile) return;
   setWires(nodes.map(({area, note, field}) => {
    const a = note.getBoundingClientRect(), b = field.getBoundingClientRect(), left = a.left < profile.left;
    const startX = (left ? a.right : a.left) - base.left, startY = a.top - base.top + a.height * .5;
    const x = (left ? b.left : b.right) - base.left, y = b.top - base.top + b.height * .5, mid = (startX + x) / 2;
    return {area, x, y, startX, startY, path: `M ${startX} ${startY} C ${mid} ${startY}, ${mid} ${y}, ${x} ${y}`};
   }));
  }
  measure();
  diagram.addEventListener('kp-settle', measure);
  const observer = new ResizeObserver(measure);
  observer.observe(diagram);
  for (const {field, note} of nodes) { observer.observe(field); observer.observe(note); }
  return () => { observer.disconnect(); diagram.removeEventListener('kp-settle', measure); };
 }, [stage, areas]);
 return <svg className="kp-wires" aria-hidden="true">{wires.map(w => <g key={w.area} data-active={w.area === active}>
  <path className="kp-track" d={w.path}/>{w.area === active && <path key={run} className="kp-trace" d={w.path} pathLength="1"/>}<circle cx={w.startX} cy={w.startY} r="1.8"/><circle cx={w.x} cy={w.y} r="1.8"/>
 </g>)}</svg>;
}

function Versions({edited, current, proposed}: {edited: boolean; current: React.ReactNode; proposed: React.ReactNode}) {
 // Both versions size the grid cell so a longer edit never moves another field.
 return <div className="kp-versions">{[current, proposed].map((node, i) => <div key={i} aria-hidden={edited !== Boolean(i)}>{node}</div>)}</div>;
}
const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The founder's LinkedIn profile as scanned, and with each audited fix applied, one at a time. */
export function ProfilePreview({fixture, kind}: {fixture: JourneyFixture; kind: StoryKind}) {
 const audit = fixture.profileAudit!;
 const findings = Object.fromEntries(audit.findings.filter(f => (AREAS as readonly string[]).includes(f.area)).map(f => [f.area, f])) as Partial<Record<Area, ProfileFinding>>;
 const [areas] = useState<Area[]>(() => AREAS.filter(a => findings[a]?.fix));
 const stops = areas.map(area => ({area, label: NOTES[area][0], note: NOTES[area][1]}));
 const [edits, setEdits] = useState<Area[]>(() => reduceMotion() ? [...areas] : []);
 const [index, setIndex] = useState(0), [run, setRun] = useState(0);
 const [phase, setPhase] = useState<'idle' | 'drawing' | 'reading'>('idle');
 const [tour, setTour] = useState<'off' | 'playing' | 'paused'>('off');
 const interacted = useRef(false), region = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null);
 const selected = stops[index] || stops[0];
 const allEdited = edits.length === stops.length, allScanned = edits.length === 0;
 const drafts = useDrafts();
 useScaledArt(region, allEdited);
 const field = (area: Area) => ({className: 'kp-field kp-' + area, 'data-focus': selected?.area === area || undefined, 'data-edited': edits.includes(area)});
 function startField(i: number) { setIndex(i); setEdits(old => old.filter(a => a !== stops[i].area)); setRun(n => n + 1); setPhase('drawing'); }
 function selectStop(i: number) { interacted.current = true; setTour('off'); startField(i); }
 function compare(proposed: boolean) { interacted.current = true; setTour('off'); setPhase('idle'); setEdits(proposed ? stops.map(s => s.area) : []); }
 function toggleTour() {
  interacted.current = true;
  if (tour === 'playing') { setTour('paused'); return; }
  if (tour === 'off') { setEdits([]); startField(0); }
  setTour('playing');
 }
 useEffect(() => {
  if (!region.current || !stops.length) return;
  const observer = new IntersectionObserver(([entry]) => {
   if (entry.intersectionRatio >= .45 && !interacted.current && !reduceMotion()) { interacted.current = true; startField(0); setTour('playing'); }
   if (!entry.isIntersecting) setTour(t => t === 'playing' ? 'paused' : t);
  }, {threshold: [0, .45]});
  observer.observe(region.current);
  return () => observer.disconnect();
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);
 useEffect(() => {
  if (tour === 'paused' || !selected) return;
  if (phase === 'drawing') {
   const t = window.setTimeout(() => { setEdits(old => [...old.filter(a => a !== selected.area), selected.area]); setPhase('reading'); }, reduceMotion() ? 0 : 750);
   return () => clearTimeout(t);
  }
  if (tour === 'playing' && phase === 'reading') {
   const t = window.setTimeout(() => { if (index === stops.length - 1) { setTour('off'); setPhase('idle'); } else startField(index + 1); }, 2400);
   return () => clearTimeout(t);
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [index, phase, run, selected?.area, tour]);
 const proposed = (area: Area) => afterColon(findings[area]?.fix || '');
 const current = (area: Area, fallback: string) => { const f = findings[area]; return f?.state === 'present' && f.quote ? f.quote : fallback; };
 const banner = bannerLines(findings.banner?.fix);
 const booking = findings.booking, bookingNow = booking?.state === 'present' && booking.quote ? booking.quote.replace(/^https?:\/\/(www\.)?|\/$/g, '') : 'No booking link yet';
 const avatar = audit.avatarUrl || fixture.founder.avatarUrl;
 const activity = drafts.slice(0, 3);
 return <section ref={region} className="kp" id="profile" aria-labelledby="kp-title" data-step={edits.length}>
  <div className="kp-pin">
   <header className="kp-head"><h2 id="kp-title">Your LinkedIn profile</h2>
    {!!stops.length && <div className="kp-controls"><div className="kp-switch" data-version={allEdited ? 'proposed' : allScanned ? 'scanned' : 'partial'} role="group" aria-label="Profile version">{['As scanned', 'Proposed'].map((name, i) =>
     <button key={name} type="button" aria-pressed={i === 1 ? allEdited : allScanned} onClick={() => compare(i === 1)}>{name}</button>)}</div>
     <button className="kp-tour" type="button" aria-pressed={tour === 'playing'} onClick={toggleTour}>{tour === 'playing' ? <Pause size={12}/> : <Play size={12}/>} {tour === 'playing' ? 'Pause tour' : tour === 'paused' ? 'Resume tour' : 'Play tour'}</button></div>}
   </header>
   <div className="kp-stage" ref={stage}>
    <div className="kp-profile" aria-label="LinkedIn profile preview">
     <div className="kp-chrome" aria-hidden="true"><i>in</i><span>LinkedIn / {fixture.founder.name}</span></div>
     <div className="kp-identity">
      <div {...field('banner')}>
       {audit.bannerUrl ? <img src={audit.bannerUrl} alt={edits.includes('banner') ? '' : current('banner', 'Profile banner')}/> : <div className="sx-banner-blank" aria-hidden="true"/>}
       {edits.includes('banner') && banner.length > 0 && <div className="kp-banner-edit"><strong>{banner[0]}</strong>{banner[1] && <span>{banner[1]}</span>}{banner[2] && <b>{banner[2]}</b>}</div>}
      </div>
      <div className="kp-person">{avatar ? <img className="kp-avatar" src={avatar} alt=""/> : <span className="kp-avatar sx-av">{fixture.founder.name[0]}</span>}
       <strong>{fixture.founder.name}</strong>
       <div {...field('headline')}><Versions edited={edits.includes('headline')} current={current('headline', fixture.founder.headline || 'No headline read')} proposed={proposed('headline') || current('headline', fixture.founder.headline)}/></div>
       <div {...field('booking')}><LinkIcon size={12}/><Versions edited={edits.includes('booking')} current={bookingNow} proposed={bookingLabel(booking?.fix)}/></div>
      </div>
     </div>
     <div {...field('about')}><b>About</b><Versions edited={edits.includes('about')} current={<p>{current('about', 'No About section read.')}</p>} proposed={<p>{proposed('about') || current('about', '')}</p>}/></div>
     <div {...field('featured')}><b>Featured</b><Versions edited={edits.includes('featured')} proposed={<p className="sx-featured">{proposed('featured')}</p>} current={findings.featured?.state === 'present' && findings.featured.quote ? <p>{findings.featured.quote}</p> : <p className="kp-unread">This section wasn’t visible in the scan.</p>}/></div>
     {allEdited && !!activity.length && <div className="kp-more"><div className="kp-field kp-activity"><b>Activity</b><div className="kp-acts">{activity.map(a => <div className="kp-act" key={a.key}><div className="kpf-post-art kpf-scale sx-act-art" data-crop="1"><div className="kpf-scale-in bp-section">{a.key === 'carousel' ? <FirstSlide/> : a.key === 'magnet' ? <LmCover fixture={fixture} kind={kind}/> : <p className="sx-act-text">{a.text.split('\n')[0]}</p>}</div></div><p>{a.text.split('\n')[0]}</p></div>)}</div></div></div>}
    </div>
    {stops.map((s, i) => <button className="kp-callout" type="button" key={s.area} data-note={s.area} aria-pressed={index === i} onClick={() => selectStop(i)}>
     <span className="kp-number">{String(i + 1).padStart(2, '0')}</span><span><strong>{s.label}</strong><small>{s.note}</small></span>
    </button>)}
    {selected && <LeaderLines stage={stage} areas={areas} active={selected.area} run={run}/>}
   </div>
  </div>
 </section>;
}

// the post artwork is drawn at feed size and scaled down to the card, so it keeps its proportions
function useScaledArt(root: React.RefObject<HTMLElement | null>, key?: unknown) {
 useEffect(() => {
  const el = root.current; if (!el) return;
  const boxes = [...el.querySelectorAll<HTMLElement>('.kpf-scale')];
  const fit = () => boxes.forEach(box => { const inner = box.firstElementChild as HTMLElement; if (!inner || !inner.offsetWidth) return; const k = box.clientWidth / inner.offsetWidth; inner.style.transform = `scale(${k})`; if (!box.dataset.crop) box.style.height = inner.offsetHeight * k + 'px'; });
  const ro = new ResizeObserver(fit); boxes.forEach(b => ro.observe(b)); fit();
  return () => ro.disconnect();
 }, [root, key]);
}
