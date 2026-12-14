import React, {useId} from 'react';
import {ChartNoAxesCombined, FileSearch, Layers, MessagesSquare, PenTool, Music2, Gamepad2} from 'lucide-react';
import {useStory} from '../context';
import type {StoryEdition} from '../types';
import {BrandMark, brandPalette} from '../BrandSlide';
import {cleanCopy} from '../RichText';

// Only a kit that actually contains the ad library and creative teardown skills
// can offer the interactive brief. Company names and scan slugs never select it.
export function isCreatorBrief(plan: StoryEdition) {
 const names = plan.resource.options[0]?.skills?.map(s => s.name) || [];
 return plan.resource.mode === 'skills' && names.includes('competitor-ad-library-checklist') && names.includes('creator-ad-teardown');
}
function Illustration(){ const red='var(--sx-accent)', ink='#10100f', paper='#f8f5ed'; const uid=React.useId();
return <svg className="mb-art" viewBox="0 0 400 255" aria-hidden="true">
<defs>
<pattern id={uid+"screen"} width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#171717" opacity=".6"/></pattern>
<clipPath id={uid+"loupe"}><circle cx="237" cy="125" r="81"/></clipPath>
</defs>
{[[-8,60,-18],[103,31,-6],[215,32,12],[315,70,23]].map(([x,y,r],j)=><g key={j} transform={'translate('+x+' '+y+') rotate('+r+' 57 77)'}>
<rect width="118" height="158" rx="8" fill={paper} stroke={ink} strokeWidth="3"/>
<circle cx="14" cy="14" r="6" fill={ink}/><rect x="24" y="12" width="40" height="4" fill={ink}/><path d="M92 14h16" stroke={ink} strokeWidth="3" strokeDasharray="3 3"/>
<rect x="6" y="26" width="106" height="106" fill={j%2?'#bbb7ac':red}/>
{j===0||j===2?<g><path d="M14 132q5-40 42-38t48 38Z" fill={ink}/><circle cx="55" cy="72" r="25" fill={ink}/><path d="M39 70Q55 70 63 53l12 15q0 26-15 26T39 70" fill={paper}/><path d="M49 73h3m12 0h3m-14 9q6 6 11-1" stroke={ink} strokeWidth="2" fill="none"/></g>:<g transform="rotate(18 60 75)"><rect x="38" y="40" width="42" height="77" fill={ink}/><path d="M38 61h42v32H38Z" fill={paper}/><path d="M44 69h28m-28 6h28m-28 6h12" stroke="black" strokeWidth="4"/></g>}
<path d="M6 26h106v106H6z" fill={"url(#"+uid+"screen)"}/><circle cx="15" cy="145" r="5"/><path d="M26 145h20m50 0h13" stroke={ink} strokeWidth="4"/></g>)}
<path d="M288 179l95 96" stroke="#111" strokeWidth="47"/><path d="M288 179l95 96" stroke={red} strokeWidth="36"/><path d="M309 192l72 73" stroke="#ff9e7b" strokeWidth="4"/>
<circle cx="237" cy="125" r="94" fill={red} stroke={ink} strokeWidth="4"/>
<g clipPath={"url(#"+uid+"loupe)"}><circle cx="237" cy="125" r="81" fill={paper}/><g transform="rotate(9 237 125)"><path d="M146 52h192v149H146z" fill={"url(#"+uid+"screen)"} opacity=".32"/>
<path d="M176 213q0-67 58-67t65 67" fill={ink}/><path d="M224 136v19q11 18 25-1v-29" fill={paper} stroke={ink} strokeWidth="3"/>
<path d="M193 99q-5-42 38-41 47-6 44 45l7 39-77 1z" fill={ink}/>
<path d="M210 99q14 0 31-23 6 15 24 20-2 48-27 48t-28-45" fill={paper} stroke={ink} strokeWidth="3"/>
<path d="M221 101h7m18 0h7m-17 1-3 10h6m-13 9q9 12 21-1" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round"/>
<path d="M214 177l-13-44-13-3-4 3 6 34-4-10-10 2 7 28 16 6" fill={paper} stroke={ink} strokeWidth="3"/>
<g transform="rotate(-23 188 130)"><path d="M175 98h29v70h-29z" fill={red} stroke={ink} strokeWidth="2"/><path d="M175 106h29m-29 54h29" stroke={ink} strokeDasharray="2 2"/><path d="M183 115h13m-13 6h13m-13 6h13" stroke={paper} strokeWidth="4"/></g>
<path d="M180 144l18-6q5 1 4 6l-19 8 20-6q6 1 3 7l-21 7 20-4q6 3 1 7l-19 6" fill={paper} stroke={ink} strokeWidth="2.5"/>
</g></g><circle cx="237" cy="125" r="81" stroke={ink} strokeWidth="3" fill="none"/>
<path d="M169 66q31-32 75-30" stroke="#ffb098" strokeWidth="3" fill="none" strokeLinecap="round"/>
<path d="M105 19v-18M91 22L80 8m40 14 9-14" stroke={red} strokeWidth="4"/>
</svg>}
function Cut(){
 const id=useId().replace(/:/g,'')
 return <svg className="pc-art" viewBox="0 0 360 265" aria-hidden="true">
 <defs>
 <pattern id={id+'p'} width="3.3" height="3.3" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><circle cx="1.45" cy="1.45" r="1" fill="#141210" opacity=".36"/></pattern>
 <pattern id={id+'stripes'} width="38" height="22" patternUnits="userSpaceOnUse" patternTransform="skewX(-35)"><rect width="18" height="22" fill="#fff9e9"/></pattern>
 <pattern id={id+'stripes2'} width="38" height="22" patternUnits="userSpaceOnUse" patternTransform="skewX(35)"><rect width="18" height="22" fill="#fff9e9"/></pattern>
 </defs>
 <circle cx="200" cy="159" r="141" fill="var(--sx-accent)"/>
 <circle cx="200" cy="159" r="141" fill={'url(#'+id+'p)'} opacity=".46"/>
 <g fill="#151412"><path d="M56 34q2 23 22 24-19 2-22 25-2-22-21-25 20-2 21-24"/><path d="M320 7q1 16 15 17-13 2-15 17-1-15-14-17 13-1 14-17"/></g>
 <g transform="translate(93 119) rotate(-12)">
 <path d="M15 14L210 9v131H15z" fill="#a1291b"/>
 <rect width="202" height="132" rx="7" fill="#11110f" stroke="#151411" strokeWidth="4"/>
 <rect width="202" height="21" fill={'url(#'+id+'stripes2)'}/>
 <g transform="rotate(-16 5 0)"><rect x="-2" y="-25" width="207" height="24" rx="3" fill="#161513" stroke="#171613" strokeWidth="3"/><rect y="-24" width="202" height="21" fill={'url(#'+id+'stripes)'}/></g>
 <path d="M-5-26h19l22 40v10H-5Z" fill="#1e1e1b" stroke="#090807" strokeWidth="2"/>
 {[[-1,-20],[4,14],[25,14]].map(([x,y])=><circle key={x} cx={x+2} cy={y} r="3.4" fill="#f3eddd"/>)}
 <path d="M7 25h188M9 96h182M10 118h180m-128-22v21m74-21v21" stroke="#eee9dc" strokeWidth="1.7" fill="none"/>
 <path d="M83 36v48l43-24z" fill="#fff9ec"/>
 <path d="M17 106h31m23 0h46m31 0h34" stroke="#fff9ec" strokeWidth="3"/>
 </g>
 {['M-20 142C62 129 97 202 31 246C-32 287 37 310 126 222C223 125 287 310 396 171'].map(d=><g key={d} fill="none">
 <path d={d} stroke="#f6f1e4" strokeWidth="54"/><path d={d} stroke="#12120f" strokeWidth="50"/>
 <path d={d} stroke="#f7f0dc" strokeWidth="44" strokeDasharray="4 5"/>
 <path d={d} stroke="#12120f" strokeWidth="35"/>
 <path d={d} stroke="var(--sx-accent)" strokeWidth="29" strokeDasharray="34 4"/>
 <path d={d} stroke={'url(#'+id+'p)'} strokeWidth="29" strokeDasharray="34 4"/>
 </g>)}
 <path d="M84 9l8 20m12-28 1 19M121 5l-4 12" stroke="#161411" strokeWidth="3.4" fill="none" strokeLinecap="round"/>
 </svg>
}

function PrintArt({topic, cover = false}: {topic: string; cover?: boolean}) {
 const Symbol = /game|gaming/i.test(topic) ? Gamepad2 : /music|artist|fan\b/i.test(topic) ? Music2 :
  /audit|review|search|assessment|score/i.test(topic) ? FileSearch : /rate|growth|budget|sales/i.test(topic) ? ChartNoAxesCombined :
  /brand|design|creative/i.test(topic) ? PenTool : /event|partner|message/i.test(topic) ? MessagesSquare : Layers;
 const id = useId();
 return <svg className={cover ? 'pc-art' : 'mb-art'} viewBox="0 0 360 224" aria-hidden="true">
  <defs><pattern id={id} width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#171611" opacity=".55"/></pattern></defs>
  <circle cx="176" cy="160" r="139" fill="var(--sx-accent)"/>
  <circle cx="176" cy="160" r="139" fill={`url(#${id})`}/>
  <g stroke="#191815" strokeWidth="4" fill="#fffaf0">
   <rect x="61" y="52" width="135" height="179" rx="8" transform="rotate(-18 128 140)"/>
   <rect x="167" y="58" width="137" height="180" rx="8" transform="rotate(19 235 140)"/>
   <g transform="rotate(-6 180 134)"><rect x="105" y="27" width="150" height="202" rx="9"/>
    <path d="M119 50h121M119 183h121m-121 13h68"/><Symbol x={131} y={65} size={98} stroke="#151412" strokeWidth={1.6}/>
   </g>
   <path d="M304 6q0 26 24 27-24 0-24 26-2-26-26-26 24-1 26-27Z" fill="var(--sx-accent)"/>
  </g>
 </svg>;
}

export function Workbook() {
 const plan = useStory(), creator = isCreatorBrief(plan);
 const title = creator ? 'Creator brief builder' : cleanCopy(plan.resource.title || plan.magnet).split(', ')[0];
 const size = title.length <= 21 ? 8.15 : title.length <= 32 ? 6.7 : title.length <= 48 ? 5.3 : 4.5;
 return <div className="pc-product" aria-hidden="true"><div className="pc-stack">
  <div className="pc-back"><span>03</span></div><div className="pc-back pc-mid"><span>02</span></div>
  <div className="pc-front"><div className="pc-paper">
   <div className="pc-mast"><BrandMark ground="#fffaf0"/><span>01</span></div>
   <div className="pc-cover-title" style={{fontSize: size + 'cqw'}}>{title}</div>
   {creator ? <Cut/> : <PrintArt topic={title} cover/>}
  </div>
  <div className="pc-rings">{Array.from({length:18},(_,i)=><i key={i}/>)}</div></div>
 </div></div>;
}

export function IllustratedCover() {
 const plan = useStory(), p = brandPalette(plan.resource.brand), slide = plan.slides[0];
 const creator = isCreatorBrief(plan) && /competitor/i.test(slide.title);
 const title = cleanCopy(slide.title);
 const size = title.length < 36 ? 10.1 : title.length < 53 ? 8.7 : 7.3;
 return <div className="mb-plate" style={{background:p.dark,color:p.light}}>
  <div className="mb-brand"><BrandMark ground={p.dark}/><span>01 / {String(plan.slides.length).padStart(2,'0')}</span></div>
  <h3 style={{fontSize:(creator?11.6:size)+'cqw'}}>{creator ? <>What did their<br/>ads <em style={{color:p.textOnDark}}>miss?</em></> : title}</h3>
  <div className="mb-deck">{creator ? <>A 3-step guide to writing a creator brief<br/>from your competitors’ ads.</> : cleanCopy(slide.body)}</div>
  {creator ? <Illustration/> : <PrintArt topic={plan.resource.title}/>}
 </div>;
}

export function canIllustrate(slide: StoryEdition['slides'][number]) {
 return !slide.note && !slide.points?.length && slide.title.length <= 78 && slide.body.length <= 120;
}
