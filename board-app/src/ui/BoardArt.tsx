import { memo, useId } from 'react';
import { Check, Play } from 'lucide-react';
import type { Post } from '../data/model';
import { formatOf } from '../data/overview';
import { Thumb } from './kit';

export type Spotlight = { active?: string; highlight: (id?: string) => void };

export function CoverFan({ posts, open, spotlight, approved }: {
  posts: Post[];
  open: (id: string) => void;
  spotlight: Spotlight;
  approved: Record<string, string>;
}) {
  return (
    <div className="cover-fan" data-count={posts.length}>
      <svg className="swish-paper" viewBox="0 0 850 240" preserveAspectRatio="none" aria-hidden>
        <path fill="#0a5fdf" d="M81 245Q166 64 298-9H870V251Z"/>
        <path fill="#0668fc" d="M142 245C289 29 580 117 696-10H870V245Z"/>
        <path fill="#fc5b06" d="M449 247C718 200 785 143 855 17V250Z"/>
        <path fill="none" stroke="#fff" strokeWidth="2" d="M430 245Q793 174 852 1"/>
        <path fill="none" stroke="#afc4fa" strokeWidth="2" strokeLinecap="round"
          strokeDasharray="5 7" d="M-2 240C-10 149 125 232 110 173C100 137 45 219 187 166S628 114 814 -20"/>
      </svg>
      <svg className="swish-flash" viewBox="0 0 64 60" fill="none" stroke="#fc5b06" strokeWidth="6" strokeLinecap="round" aria-hidden>
        <path d="m48 5 6 23M12 17l24 20M4 52l20 1"/>
      </svg>
      {posts.map(p => {
        const done = !!approved[p.id];
        return (
          <button key={p.id} type="button" className="cover-print" onClick={() => open(p.id)}
            data-active={spotlight.active === p.id || undefined}
            onPointerEnter={e => { if (e.pointerType === 'mouse') spotlight.highlight(p.id); }}
            onPointerLeave={() => spotlight.highlight()} onFocus={() => spotlight.highlight(p.id)} onBlur={() => spotlight.highlight()}
            aria-label={(done ? 'Approved, open ' : 'Open ') + p.title} title={p.title}>
            <Thumb src={p.image} text={p.hook} size="fill" rounded={9} />
            {done ? <span className="cover-check"><Check size={18} strokeWidth={3}/></span>
              : formatOf(p) === 'Video' && <span className="cover-play"><Play size={16} fill="currentColor"/></span>}
          </button>
        );
      })}
    </div>
  );
}

// Piecewise silhouettes and narrow hatch marks are deterministic, so refreshing
// the data never redraws the landscape differently or restarts the sunrise.
const ridges = [
  'M0 128 49 108 102 118 161 92 213 114 276 69 302 82 318 78 364 101 385 94 432 122 466 98 485 106 529 134 566 120 590 131 644 118 691 135 746 116 784 100 817 111 853 95 937 129 970 110 1040 84 1100 92',
  'M0 118Q104 124 153 107T278 115L325 100 368 113 401 108 480 148 542 126 588 136 621 133 690 153 770 126 787 129 845 99 887 119 984 66 1017 72 1100 33',
  'M0 46L180 99 288 81 310 100 362 109 406 139 455 133 486 141 531 138 568 153 643 160 679 167 733 153 790 142 866 119 924 132 976 104 1100 68',
  'M0 141C54 88 141 65 217 101S339 125 430 145 524 147 577 164L634 178H725C781 145 829 166 898 124S1002 99 1100 61',
];
const banks = [
  'M0 106C85 53 163 118 269 129S453 182 570 186L629 190Q536 191 527 194H0Z',
  'M1100 88Q1010 85 936 127T802 174L743 184Q799 186 873 185H1100Z',
  'M0 120Q186 103 289 156T529 201L596 210Q470 211 445 218H0Z',
  'M1100 108Q1018 128 949 162T830 192L783 205Q859 205 897 216H1100Z',
  'M0 144Q205 130 320 188T531 229L623 247H0Z',
  'M1100 142Q1008 159 929 195T820 228L761 245H1100Z',
];
const reflection = Array.from({length: 65}, (_, i) => {
  const spread = i * .85 + 12;
  const x = 677 + Math.sin(i * 73) * spread - i * .25;
  const w = (4 + Math.sin(i * 53) * 3.7) * (3.5 + i / 19);
  return `M${(x-w/2).toFixed(1)} ${(178+i*.98).toFixed(1)}h${w.toFixed(1)}`;
}).join('');
const birds = [[486,64,1],[515,54,.66],[459,82,.56],[533,73,.48]];

export const Sunrise = memo(function Sunrise() {
  const uid = useId();
  const url = (id: string) => `url(#${uid}-${id})`;
  return (
    <div className="sunrise" aria-hidden="true">
      <svg viewBox="0 0 1100 240" preserveAspectRatio="xMaxYMid slice">
        <defs>
          <radialGradient id={uid+'-sky'} gradientUnits="userSpaceOnUse" cx="677" cy="145" r="460" gradientTransform="translate(0 51) scale(1 .65)">
            <stop stopColor="#ffdb6a"/><stop offset=".18" stopColor="#c97716"/><stop offset=".45" stopColor="#644119"/>
            <stop offset=".75" stopColor="#292519"/><stop offset="1" stopColor="#151714"/>
          </radialGradient>
          <linearGradient id={uid+'-sun'} x2="0" y2="1">
            <stop stopColor="#fff7d7"/><stop offset=".51" stopColor="#ffdf66"/><stop offset="1" stopColor="#ff9d11"/>
          </linearGradient>
          <linearGradient id={uid+'-edge'}>
            <stop stopColor="#ffcc41" stopOpacity="0"/><stop offset=".61" stopColor="#ffe496"/><stop offset="1" stopColor="#d69a38" stopOpacity=".3"/>
          </linearGradient>
          <linearGradient id={uid+'-depth'} x2="0" y2="1">
            <stop stopColor="#ffe394"/><stop offset=".3" stopColor="#daa142" stopOpacity=".58"/><stop offset="1" stopColor="#181914" stopOpacity=".35"/>
          </linearGradient>
          <linearGradient id={uid+'-water'}>
            <stop offset=".34" stopColor="#20211b"/><stop offset=".58" stopColor="#8f6229"/>
            <stop offset=".616" stopColor="#ecad47"/><stop offset=".66" stopColor="#a97532"/><stop offset=".84" stopColor="#292518"/>
          </linearGradient>
          <pattern id={uid+'-ripples'} patternUnits="userSpaceOnUse" width="137" height="12">
            <path d="M0 2H100M34 4H127M15 8H76M57 11H137" stroke="#191a14" strokeWidth=".9" opacity=".53"/>
          </pattern>
          <pattern id={uid+'-ink'} width="6" height="6" patternUnits="userSpaceOnUse">
            <path d="M-1 5L5 -1M1 7L7 1" stroke="#171813" strokeWidth=".7" opacity=".4"/>
          </pattern>
        </defs>
        <path fill={url('sky')} d="M0 0H1100V240H0z"/>
        <g stroke="#ffedac" fill="none">
          {[94,111,133,160,194,236,287].map((r,i) => <circle key={r} cx="677" cy="115" r={r} opacity={.24 - i*.027} strokeWidth=".8"/>)}
          <path d="M287 55h119m-61 3h83M763 70h102m-124 4h77m-267 24h77m88-66h101" stroke={url('edge')} opacity=".28"/>
        </g>
        <circle className="rising-sun" cx="677" cy="115" r="78" fill={url('sun')}/>
        <g stroke="#382914" strokeWidth="2.2" strokeLinecap="round" fill="none">
          {birds.map(([x,y,k]) => <path key={x} d="M-10-3Q-4-4 0 1Q2-4 10-5" transform={`translate(${x} ${y}) scale(${k})`}/>)}
        </g>
        {ridges.map((d,i) => <g key={d}>
          <path d={d+'V240H0Z'} fill={['#976326','#714722','#473219','#332817'][i]} stroke={url('edge')} strokeWidth=".8"/>
          <path d={d+'V240H0Z'} fill={url('ink')}/>
        </g>)}
        <path fill={url('water')} d="M0 178H1100V240H0Z"/>
        <path fill={url('ripples')} d="M0 178H1100V240H0Z"/>
        <path d={reflection} stroke="#ffea9c" opacity=".8" strokeWidth=".94"/>
        {banks.map((d,i) => <g key={d}>
          <path d={d} fill={['#302c1e','#302c1e','#22221a','#22221a','#111310','#111310'][i]}/>
          {Array.from({length:14},(_,j) => <path key={j} d={d.split('L')[0]} fill="none" stroke={url('depth')}
            strokeWidth={j ? .72 : 1} opacity={.78-j*.055} transform={`translate(0 ${j*2.6})`}/>)}
        </g>)}
      </svg>
    </div>
  );
});
