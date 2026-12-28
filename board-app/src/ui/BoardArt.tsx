import { memo, useId } from 'react';
import type { Post } from '../data/model';
import { Thumb } from './kit';

/** Use the actual covers, with the first video portrait in the centre when present. */
export function CoverFan({ posts, open }: { posts: Post[]; open: (id: string) => void }) {
  const covers = posts.slice(0, 3);
  const video = covers.findIndex(p => p.style === 'video');
  if (covers.length === 3 && video !== 1) {
    const centre = Math.max(0, video);
    [covers[centre], covers[1]] = [covers[1], covers[centre]];
  }
  return (
    <div className="cover-fan" data-count={covers.length}>
      <svg viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden="true">
        <circle cx="253" cy="133" r="194" fill="#AFC4FA" />
        <path d="M-12 322 C188 138 421 207 436 -30" stroke="#0668FC" strokeWidth="38" fill="none"/>
        <path d="M16 311 C195 152 438 221 451 -16" stroke="white" strokeWidth="3" fill="none"/>
        <path d="M330 286 Q320 180 468 139" stroke="#FC5B06" strokeWidth="56" fill="none"/>
      </svg>
      {covers.map(p => (
        <button key={p.id} type="button" className="cover-print" onClick={() => open(p.id)}
          aria-label={`Open ${p.title}`} title={p.title}>
          <Thumb src={p.image} text={p.hook} size="fill" rounded={10} />
        </button>
      ))}
    </div>
  );
}

/** An engraved sunrise for the RISE buffer. Only the sun moves, once. */
export const Sunrise = memo(function Sunrise() {
  const uid = useId();
  const url = (id: string) => `url(#${uid}-${id})`;
  return (
    <div className="sunrise" aria-hidden="true">
      <svg viewBox="0 0 500 284" preserveAspectRatio="xMaxYMid slice">
        <defs>
          <radialGradient id={uid + '-glow'}>
            <stop stopColor="#ffc71d" stopOpacity=".46" />
            <stop offset=".44" stopColor="#ef9918" stopOpacity=".14" />
            <stop offset="1" stopColor="#d9991b" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={uid + '-sun'} x2="0" y2="1">
            <stop stopColor="#fff4c5"/><stop offset=".46" stopColor="#ffd959"/><stop offset="1" stopColor="#f89108"/>
          </linearGradient>
          <linearGradient id={uid + '-ridge'} x2="0" y2="1">
            <stop stopColor="#ffdc68" stopOpacity=".85"/><stop offset=".18" stopColor="#e5aa22" stopOpacity=".36"/>
            <stop offset=".76" stopColor="#efa21a" stopOpacity=".11"/><stop offset="1" stopColor="#8f741b" stopOpacity="0"/>
          </linearGradient>
          <linearGradient id={uid + '-shade'}>
            <stop stopColor="#181916"/><stop offset=".52" stopColor="#181916" stopOpacity="0"/>
          </linearGradient>
        </defs>
        <circle cx="345" cy="161" r="251" fill={url('glow')}/>
        <g stroke="#ffda74" fill="none" strokeWidth=".75">
          {[91, 110, 133, 161, 195, 235].map((r,i) => <circle key={r} cx="345" cy="153" r={r} opacity={.22 - i * .026} />)}
        </g>
        <circle className="rising-sun" cx="345" cy="153" r="74" fill={url('sun')}/>
        <g fill="#181916">
          {[0,1,2,3].map((n) => {
            const line = [
              'M0 184 Q123 111 254 164 T503 137',
              'M0 126 C126 194 218 222 332 178 S451 130 514 145',
              'M0 241 C112 196 198 154 301 194 S477 221 510 193',
              'M0 239 C125 204 201 285 337 228 S453 176 520 177',
            ][n];
            return <g key={line}>
              <path d={line + ' V340 H0Z'}/>
              {Array.from({length: 24}, (_,i) => <path key={i} d={line} stroke={url('ridge')} fill="none"
                strokeWidth={i === 0 ? 1.5 : .85} opacity={1 - i / 25}
                transform={`translate(0 ${i * 2.65 + i * i * .096})`} />)}
            </g>;
          })}
        </g>
        <path fill={url('shade')} d="M0 0H500V284H0z"/>
      </svg>
    </div>
  );
});
