import React, {useRef, useState} from 'react';
import {ArrowRight, Download, X} from 'lucide-react';
import {useStory} from '../context';
import {BrandResource} from '../BrandResource';
import {downloadSkills} from '../SkillKit';
import {Workbook, isCreatorBrief} from './SampleArt';
import {CreatorBrief, ExampleBrief} from './CreatorBrief';
import {resourceNoun} from './data';

type Panel = 'resource' | 'builder' | 'brief';

export function LeadMagnet() {
 const plan = useStory(), r = plan.resource;
 const skills = r.mode === 'skills' ? r.options[0]?.skills || [] : [];
 const creator = isCreatorBrief(plan);
 const modal = useRef<HTMLDialogElement>(null);
 const [panel, setPanel] = useState<Panel | null>(null);
 function open(next: Panel) {
  setPanel(next);
  const el = modal.current;
  if (!el) return;
  if (!el.open) el.showModal();
  el.scrollTop = 0;
 }
 const primary = creator ? 'Open the brief builder' : skills.length ? 'Try the Claude skills' : 'Open the ' + resourceNoun(plan);
 return <div className="pc-kit">
  <button type="button" className="pc-open" data-scan-click="action-lm-preview" onClick={()=>open(creator ? 'builder' : 'resource')}>
   <Workbook/><span className="pc-button">{primary}<ArrowRight size={20}/></span>
  </button>
  {!!skills.length && <button type="button" className="pc-download" data-scan-click="action-lm-download" onClick={()=>downloadSkills(plan.brand, r.title, skills)}>
   <Download size={16}/>Download {skills.length > 1 ? 'all ' + skills.length + ' Claude skills' : 'the Claude skill'} (.zip)
  </button>}
  {creator && <button type="button" className="pc-example" data-scan-click="action-lm-brief" onClick={()=>open('brief')}>See a finished brief for a protein bar brand ↗</button>}
  <dialog ref={modal} className="pc-dialog" aria-label={plan.brand + ' · ' + r.title}>
   <div className="pc-tabs">
    {creator ? (['builder','brief','resource'] as const).map((id,i)=><button type="button" key={id} aria-pressed={panel===id} onClick={()=>open(id)}>{['Builder','Brief','Skills'][i]}</button>) : <strong>{plan.brand}</strong>}
    <button type="button" aria-label="Close lead magnet" onClick={()=>modal.current?.close()}><X size={20}/></button>
   </div>
   {creator && <div hidden={panel!=='builder'}><CreatorBrief/></div>}
   {creator && panel==='brief' && <ExampleBrief/>}
   {panel==='resource' && <BrandResource/>}
  </dialog>
  {!!skills.length && <details className="rv-secondary sx-worked">
   <summary data-scan-click="action-lm-skills">Read the starter prompts</summary>
   {skills.map(s=><section key={s.name}><h3>{s.title}</h3><p>{s.tryIt}</p></section>)}
  </details>}
 </div>;
}
