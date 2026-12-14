import React, {useState} from 'react';
import {Download} from 'lucide-react';
import {useStory} from '../context';
import {BrandMark} from '../BrandSlide';
import {slugify} from './data';

export function creatorShare(total: string, count: string) {
 if (!total || !count || Number(total) <= 0 || Number(count) > Number(total)) return '';
 return (Number(count) / Number(total)).toLocaleString('en', {style:'percent', maximumFractionDigits:1});
}

export function CreatorBrief() {
 const plan = useStory(), brand = plan.resource.brand;
 const [values,set] = useState<Record<string,string>>({});
 const invalid = (i: number) => Number(values['creator'+i]) > Number(values['total'+i]);
 function field(key:string, label:string, mode:'text'|'count'|'note'='text') {
  function change(e: React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>) {
   const value = e.target.value;
   if (mode!=='count' || /^\d{0,8}$/.test(value)) set(v=>({...v,[key]:value}));
  }
  const props = {value:values[key] || '',onChange:change};
  return <label>{label}{mode==='note' ? <textarea {...props} rows={2}/> : <input {...props} inputMode={mode==='count'?'numeric':'text'} maxLength={100}/>}</label>;
 }
 function save() {
  const lines = [plan.brand, 'Creator brief', ''];
  for(const i of [0,1]) {
   lines.push(values['brand'+i] || 'Brand ' + (i+1), 'Active ads: ' + (values['total'+i] || ''),
    'Creator ads: ' + (values['creator'+i] || ''), 'Creator share: ' + creatorShare(values['total'+i], values['creator'+i]),
    'Opening shot: ' + (values['shot'+i] || ''), '');
  }
  lines.push('Buyer moment',values.scene,'','Opening scene',values.opening,'','Product reveal',values.product);
  const url = URL.createObjectURL(new Blob([lines.join('\n')], {type:'text/plain;charset=utf-8'}));
  const link = document.createElement('a');
  link.download = (slugify(plan.brand)||'brand')+'-creator-brief.txt';
  link.href = url; link.click(); setTimeout(()=>URL.revokeObjectURL(url),2000);
 }
 return <div className="pc-editor" style={{background:brand.surface,color:brand.ink}}>
  <BrandMark ground={brand.surface}/>
  <h2>Competitor ad library</h2>
  <p>Turn a competitor’s opening shot into a brief for your next creator.</p>
  <h3>01　Count creator ads</h3>
  {[0,1].map(i=><fieldset key={i}>
   {field('brand'+i,'Competitor '+(i+1))}
   <div className="pc-count">{field('total'+i,'Active ads','count')}{field('creator'+i,'Creator ads','count')}</div>
   <output>{invalid(i) ? 'Creator ads can’t exceed active ads.' : 'Creator share · '+(creatorShare(values['total'+i],values['creator'+i])||'…')}</output>
  </fieldset>)}
  <p>Use the same market and date range for both brands.</p>
  <h3>02　Study the opening shot</h3>
  {[0,1].map(i=><div key={i}>{field('shot'+i,(values['brand'+i] || 'Ad '+(i+1))+' · What happens before the product appears?', 'note')}</div>)}
  <h3>03　Write the brief</h3>
  {field('scene','Which buyer moment would you like to test?', 'note')}
  {field('opening','What happens in the first three seconds?', 'note')}
  {field('product','How does the product come into the shot?', 'note')}
  <button type="button" disabled={invalid(0)||invalid(1)} onClick={save}><Download size={16}/> Save my brief</button>
 </div>;
}

export function ExampleBrief() {
 return <div className="pc-editor pc-paper-brief">
  <BrandMark ground="#f5eee3"/>
  <p>Creator brief · Protein bars</p>
  <h2>Breakfast on the run</h2>
  <p>For commuters who leave home before they’ve eaten.</p>
  <h3>Opening shot</h3><p>Keys in one hand. Phone buzzing in the other. The bus pulls up outside while the toaster is still down.</p>
  <h3>Bring in the product</h3><p>Grab the bar on the way out. Cut to the first bite on the bus. Keep the sound of the doors closing.</p>
  <h3>What to test</h3><p>Film a second opening at a desk in the afternoon. Keep the rest of the ad the same and compare how many people stay past the first three seconds.</p>
 </div>;
}
