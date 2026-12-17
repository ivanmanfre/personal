import React from 'react';
import {ArrowUpRight, ChevronDown} from 'lucide-react';
import type {StoryEdition} from '../types';

type Source = NonNullable<StoryEdition['voiceSources']>[number];
const names = {LinkedIn:'LinkedIn post', 'LinkedIn video':'LinkedIn video', Podcast:'podcast episode', Interview:'interview', YouTube:'YouTube video'};

function reference(item: Source) {
 if (!item || typeof item.url !== 'string' || !Object.hasOwn(names, item.kind)) return;
 try {
  const url = new URL(item.url);
  if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash) return;
  if (item.kind.startsWith('LinkedIn') && (!/^(www\.)?linkedin\.com$/.test(url.hostname) || !/^\/(posts|feed\/update)\//.test(url.pathname))) return;
  if (item.kind === 'YouTube') {
   if (!/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(item.url)) return;
  } else if (url.search) return;
  const t = item.seconds;
  if (t !== undefined && (!Number.isSafeInteger(t) || t < 0 || t > 86400)) return;
  if (t !== undefined && item.kind === 'YouTube') url.searchParams.set('t', String(t));
  const time = t === undefined ? '' : ' · '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
  return {href:url.href, name:names[item.kind], time, host:url.hostname.replace(/^www\./,'')};
 } catch { return; }
}

export function VoiceSources({sources}: {sources:StoryEdition['voiceSources']}) {
 if (!Array.isArray(sources)) return null;
 const refs = sources.slice(0,14).map(reference).filter(x=>x !== undefined);
 const items = refs.filter((r,i)=>refs.findIndex(x=>x.href===r.href)===i);
 if (!items.length) return null;
 const counts = new Map<string,number>();
 for (const {name} of items) counts.set(name,(counts.get(name) || 0)+1);
 const summary = new Intl.ListFormat('en').format([...counts].map(([name,n])=>n+' '+name+(n===1?'':'s')));
 return <details className="voice-refs">
  <summary data-scan-click="action-voice-sources">These drafts draw on {summary}. <span>View sources <ChevronDown size={14}/></span></summary>
  <ol>{items.map(({href,name,time,host},i)=><li key={href}><a href={href} target="_blank" rel="noopener noreferrer">{i+1}. {name}{time} · {host} <ArrowUpRight size={14}/></a></li>)}</ol>
 </details>;
}
