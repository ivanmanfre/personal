import React, {useEffect, useRef, useState} from 'react';
import {Check, Play, Pause, Video, CalendarDays, Clock, FileText, Link2, Bell} from 'lucide-react';
import type {JourneyFixture} from '../../../dev/scan-walkthrough/journey/model';
import {useStory} from '../context';
import {SARAH, clean, companyOf, firstOf, flowMessages, resourceNoun} from './data';

// step: 0 lead, 1 typing, 2 buyer, 3 founder, 4 typing, 5 answer, 6 close + link, 7 scheduler opens, 8 slot picked, 9 booked + brief
const beats = [450, 900, 1300, 1500, 1000, 1300, 1500, 1600, 1500];
const LAST = 9, HOLD = 4600;
// which step ticks each qualifying check: fit from the first message, timing from the answer, sign-off once the close is sent
const tickAt = [2, 5, 6];
const stages = [['Reply', 2], ['Qualify', 5], ['Book', 7], ['Booked', 9]] as const;
const slots = ['10:00', '11:30', '14:30', '16:00'];
const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Five weekdays from the Monday after next, so the demo calendar never shows a past date. */
function week(now = new Date()) {
 const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
 d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7 || 7));
 return Array.from({length: 5}, (_, i) => { const x = new Date(d); x.setUTCDate(d.getUTCDate() + i); return x; });
}
const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-GB', {...o, timeZone: 'UTC'});

/** The example call: the scan's own four-message exchange with Sarah (a placeholder), the checks, the booking and the brief. */
export function BookingExample({fixture}: {fixture: JourneyFixture}) {
 const plan = useStory(), founder = firstOf(fixture), company = companyOf(plan, fixture), [m1, m2, m3, m4] = flowMessages(plan);
 const root = useRef<HTMLDivElement>(null);
 const [visible, setVisible] = useState(false), [paused, setPaused] = useState(false), [step, setStep] = useState(2), [cycle, setCycle] = useState(0), [reduced, setReduced] = useState(reduceMotion);
 const [days] = useState(() => week()), pick = days[1];
 const dayLabel = fmt(pick, {weekday: 'short', day: 'numeric', month: 'short'}).replace(',', '');
 useEffect(() => {
  if (typeof matchMedia !== 'function') return;
  const media = matchMedia('(prefers-reduced-motion: reduce)'), update = () => setReduced(media.matches);
  media.addEventListener('change', update);
  // plays while any part of it sits in the middle of the screen, however tall the widget is on a phone
  const observer = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), {rootMargin: '-10% 0px -30% 0px'});
  if (root.current) observer.observe(root.current);
  return () => { observer.disconnect(); media.removeEventListener('change', update); };
 }, []);
 // the exchange plays beat by beat, then holds on the booking and starts again
 useEffect(() => {
  if (reduced) { setStep(LAST); return; }
  if (!visible || paused) return;
  if (step < LAST) { const t = setTimeout(() => setStep(s => s + 1), beats[step]); return () => clearTimeout(t); }
  const t = setTimeout(() => { setStep(2); setCycle(c => c + 1); }, HOLD);
  return () => clearTimeout(t);
 }, [step, visible, paused, reduced]);
 const msgs = [{at: 2, who: 'them', text: m1}, {at: 3, who: 'me', text: m2}, {at: 5, who: 'them', text: m3}, {at: 6, who: 'me', text: m4}].filter(m => m.text);
 const phase = step >= 9 ? 'booked' : step >= 7 ? 'book' : 'qualify';
 const toast = step >= 9 ? {icon: <CalendarDays size={15}/>, t: 'Call booked', s: `${dayLabel} · 14:30 · ${SARAH.name}`} : step >= 6 ? {icon: <Link2 size={15}/>, t: 'Booking link sent', s: `${founder}’s 30-minute call`} : step >= 2 ? {icon: <Bell size={15}/>, t: 'New message', s: SARAH.name + ' replied on LinkedIn'} : null;
 const checks = ((plan.flow?.checks || []) as {label: string; value: string}[]).filter(c => c?.label && c?.value);
 const lead = plan.keyword ? `${SARAH.first} commented ${plan.keyword} and got the ${resourceNoun(plan)}.` : `${SARAH.first} replied to ${founder}’s post.`;
 return <div className="sf bc-example bc-live bc2" ref={root} data-step={step} data-phase={phase}>
  <div className="bc-routebar"><div role="group" aria-label="How the conversation starts"><button aria-pressed="true" type="button">{plan.keyword ? 'Lead magnet request' : 'Warm reply'}{!reduced && <i className="bc-progress" key={cycle} style={{animationDuration: beats.reduce((a, b) => a + b, 0) + HOLD + 'ms', animationDelay: -beats.slice(0, step).reduce((a, b) => a + b, 0) + 'ms', animationPlayState: visible && !paused ? 'running' : 'paused'}}/>}</button></div>
   {!reduced && <button className="bc-play" type="button" aria-label={paused ? 'Play example' : 'Pause example'} onClick={() => setPaused(p => !p)}>{paused ? <Play size={14}/> : <Pause size={14}/>}</button>}</div>
  <ol className="bc2-stages" aria-label="Where the conversation is">{stages.map(([label, at], i) => <li key={label} data-on={step >= at} data-now={phase === 'qualify' ? (step < 5 ? i === 0 : i === 1) : phase === 'book' ? i === 2 : i === 3}><span>{step >= at ? <Check size={12}/> : i + 1}</span>{label}</li>)}</ol>
  <div className="bc2-grid">
   <article className="bc2-chat" aria-label={'Example LinkedIn conversation with ' + SARAH.name}>
    <header><span className="bc2-av">{SARAH.initials}<i/></span><div><b>{SARAH.name}</b>{plan.buyerRole && <small>{plan.buyerRole}</small>}</div><span className="bc2-in" aria-hidden="true">in</span></header>
    <div className="bc-exchange bc2-thread"><small className="bc2-lead">{lead}</small>
     {msgs.map((m, k) => <div className={'bc-row bc-row-' + m.who} key={k}>
      {m.who === 'them' && step === m.at - 1 && <div className="bc-typing" aria-hidden="true"><i/><i/><i/></div>}
      <p className={'bc-m bc-' + m.who} data-on={step >= m.at}>{m.text}</p>
     </div>)}
     <div className="bc-row bc-row-me"><div className="bc2-linkcard bc-m" data-on={step >= 6}><span><CalendarDays size={18}/></span><div><b>30-minute call with {founder}</b><small>Booking link</small></div></div></div>
     <div className="bc2-sys" data-on={step >= 9}><Check size={12}/>{SARAH.first} booked {dayLabel}, 14:30</div>
    </div>
   </article>
   <div className="bc2-panel">
    {toast && <div className="bc2-toast" key={toast.t} role="status"><span>{toast.icon}</span><div><b>{toast.t}</b><small>{toast.s}</small></div><em>now</em></div>}
    <section className="bc2-face bc2-qualify" aria-hidden={phase !== 'qualify'}><h3>What qualifies the call?</h3>
     <dl>{checks.map((c, i) => <div key={c.label} data-on={step >= (tickAt[i] ?? 5)}><dt><span className="bc-tick"><Check size={12}/></span>{c.label}</dt><dd>{c.value}</dd></div>)}</dl>
    </section>
    <section className="bc2-face bc2-book" aria-hidden={phase !== 'book'}>
     <div className="bc2-sched-head">{fixture.founder.avatarUrl && <img className="bc2-host" src={fixture.founder.avatarUrl} alt=""/>}<div>{company && <small>{company}</small>}<b>30-minute call with {founder}</b><span><Clock size={13}/>30 min <Video size={13}/>Google Meet</span></div></div>
     <div className="bc2-days">{days.map((d, i) => <span key={i} data-sel={i === 1}><small>{fmt(d, {weekday: 'short'})}</small><b>{fmt(d, {day: 'numeric'})}</b></span>)}</div>
     <div className="bc2-slots">{slots.map(s => <span key={s} data-sel={s === '14:30' && step >= 8}>{s}</span>)}</div>
     <div className="bc2-confirm" data-on={step >= 8}>Confirm {dayLabel}, 14:30</div>
     <svg className="bc2-cursor" data-go={step >= 8} viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 8-6 1.6L10 19z"/></svg>
    </section>
    <section className="bc2-face bc2-booked" aria-hidden={phase !== 'booked'}>
     <div className="bc2-event"><span className="bc2-date"><small>{fmt(pick, {weekday: 'short'}).toUpperCase()}</small><b>{fmt(pick, {day: 'numeric'})}</b><small>{fmt(pick, {month: 'short'}).toUpperCase()}</small></span><div><b>{SARAH.first} &amp; {founder}{plan.flow?.callTitle ? `: ${plan.flow.callTitle}` : ''}</b><small><Clock size={13}/>14:30 to 15:00 · <Video size={13}/>Google Meet</small><small>Guests: {SARAH.name}, {founder}</small></div></div>
     {plan.flow?.brief && <div className="bc2-brief"><small><FileText size={13}/>Call brief for {founder}</small><p>{clean(plan.flow.brief)}</p></div>}
    </section>
   </div>
  </div>
 </div>;
}
