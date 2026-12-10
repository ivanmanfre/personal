import React, {useRef} from 'react';
import {Download} from 'lucide-react';
import type {JourneyFixture} from '../../../dev/scan-walkthrough/journey/model';
import type {StoryKind} from '../../../dev/scan-walkthrough/journey/connectedModel';
import {useStory} from '../context';
import {LeadMagnetPage} from '../LeadMagnetPage';
import {SkillKit} from '../SkillKit';
import {BrandMark, brandPalette} from '../BrandSlide';
import {zip} from '../zip';
import {LmCover} from './Review';
import {companyOf, firstOf, firstSentence, resourceAddress, resourceNoun, slugify} from './data';

type Skill = {name: string; title: string; when: string; body: string; tryIt: string};
export function Waves() { return <svg viewBox="0 0 300 145" preserveAspectRatio="none" aria-hidden="true">{Array.from({length: 36}, (_, j) => <path key={j} d={`M-10 ${121 - j * 1.3} C32 ${160 - j * 2.4} 68 ${78 + j * 1.4} 100 ${96 - j * 1.4} S152 ${-46 + j * 2.5} 179 ${35 + j * .9} S233 ${160 - j * 4} 309 ${35 + j * 2.2}`} fill="none" stroke="currentColor" strokeWidth=".95"/>)}</svg>; }
/** A skill's "when" line as a short note: "Use when the user wants X" reads as "Wants X". */
const skillNote = (when: string) => { const s = firstSentence(when.replace(/^use (this )?when (the user |someone |a user |you )?/i, '')); const t = s.length > 110 ? s.split(/,\s/)[0] : s; return t ? t[0].toUpperCase() + t.slice(1) : ''; };

/** The lead magnet: what it does for each side, then a preview on the client's own resources page in their brand. */
export function LeadMagnet({fixture, kind}: {fixture: JourneyFixture; kind: StoryKind}) {
 const plan = useStory(), r = plan.resource, opt = r?.options?.[0], noun = resourceNoun(plan), company = companyOf(plan, fixture) || 'you', first = firstOf(fixture);
 // the resource mode decides what the reader gets: only a skills kit downloads skills
 const skills = (r?.mode === 'skills' ? opt?.skills || [] : []) as Skill[], assess = r?.mode === 'assessment' ? opt?.assessment : undefined, categories = assess?.categories || [], questions = assess?.questions;
 const address = resourceAddress(plan, fixture), preview = useRef<HTMLDetailsElement>(null);
 const opening = firstSentence(plan.rationale?.conversations || '');
 const benefits = [
  ['For the buyer', plan.magnetWhy || firstSentence(opt?.premise || '')],
  [`For ${company}`, 'Every download is a named lead to follow up with, on LinkedIn or by email.'],
  ['For the first message', opening || `${first} can open with what the ${noun} showed them.`],
 ].filter(([, t]) => t);
 const inside = skills.length ? skills.map(s => ({label: s.title, note: skillNote(s.when)})) : categories.map(c => ({label: c, note: ''}));
 const leadSkill = skills[0];
 const headline = (plan.cover?.lines || []).filter(Boolean).join(' ') || r?.title || plan.magnet;
 const small = skills.length ? `${skills.length === 1 ? 'One Claude skill' : `${skills.length} Claude skills`}. Live preview — no email needed to test.` : questions ? `${questions} questions. Live preview — no email needed to test.` : 'Live preview — no email needed to test.';
 function getIt(e: React.FormEvent | React.MouseEvent) {
  e.preventDefault();
  if (skills.length) {
   const files = skills.map(s => ({path: s.name + '/SKILL.md', text: '---\nname: ' + s.name + '\ndescription: ' + JSON.stringify(s.when) + '\n---\n\n' + s.body.trim() + '\n\n## Try it\n' + s.tryIt + '\n'}));
   const url = URL.createObjectURL(new Blob([zip(files)], {type: 'application/zip'})), link = document.createElement('a');
   link.href = url; link.download = (slugify(r?.title || 'kit') || 'kit') + '.zip'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 3000);
   return;
  }
  if (preview.current) { preview.current.open = true; preview.current.scrollIntoView({behavior: 'smooth', block: 'start'}); }
 }
 const brand = r?.brand ? {'--sx-surface': r.brand.surface, '--sx-ink': r.brand.ink, '--sx-accent': r.brand.accent} as React.CSSProperties : undefined;
 return <div className="bp-section bp-fold-inner">
  <ul className="lm-benefits">{benefits.map(([h, t], i) => <li key={h} style={{'--i': i} as React.CSSProperties}><small>{h}</small><p>{t}</p></li>)}</ul>
  <div className="lm-browser sx-lm" style={brand}><div className="lm-bar" aria-hidden="true"><i/><i/><i/><span className="lm-url">{address ? <><b>{address.host}</b>{address.path}</> : <b>{company}: free resources</b>}</span></div>
   <div className="lm-page">
    <div className="lm-site" aria-hidden="true"><span className="sx-site-mark">{r?.brand ? <BrandMark ground={brandPalette(r.brand).light} height={22}/> : <b>{company}</b>}</span><span>Free resources</span><span className="lm-site-badge">Live preview</span></div>
    <div className="lm-hero">
     <div className="lm-hero-copy">{plan.cover?.left && <span className="lm-tag">{plan.cover.left}</span>}
      <h3>{headline}</h3>
      {(opt?.premise || plan.magnetWhy) && <p>{firstSentence(opt?.premise || '') || plan.magnetWhy}</p>}
      <div className="lm-form sx-lm-actions">
       <button type="button" onClick={getIt} data-scan-click={skills.length ? 'action-lm-download' : 'action-lm-preview'}><Download size={15}/> {skills.length ? `Download sample ${noun} (.zip)` : `Preview the ${noun}`}</button>
       <span className="sx-lm-capture-note">Your buyers enter a work email here to unlock it</span>
      </div>
      <small>{small}</small></div>
     <div className="lm-hero-art" aria-hidden="true"><div className="lm-waves"><Waves/></div><div className="bp-stack sx-stack"><LmCover fixture={fixture} kind={kind}/></div></div>
    </div>
    {leadSkill && <div className="sx-worked">
     <small>Worked example · {leadSkill.title}</small>
     <div className="sx-worked-grid">
      <div><b>Buyer prompt</b><p>{leadSkill.tryIt}</p></div>
      <div><b>What it checks &amp; flags</b><p>{skillNote(leadSkill.when) || firstSentence(leadSkill.body)}</p></div>
     </div>
    </div>}
    {!!inside.length && <ol className="lm-inside">{inside.slice(0, 5).map((it, i) => <li key={it.label}><span>{String(i + 1).padStart(2, '0')}</span><b>{it.label}</b>{it.note && <small>{it.note}</small>}</li>)}</ol>}
    <details className="lm-try" ref={preview}><summary data-scan-click="action-lm-preview">Preview the {noun}</summary><div className="sx-lm-preview"><LeadMagnetPage kind={kind} domain={fixture.domain}/></div></details>
   </div></div>
  {!!skills.length && <details className="rv-secondary"><summary data-scan-click="action-lm-skills">Read the {skills.length === 1 ? 'skill' : `${skills.length} skills`} and starter prompts</summary><SkillKit/></details>}
 </div>;
}
