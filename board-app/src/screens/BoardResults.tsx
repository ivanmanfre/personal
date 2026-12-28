import { useId, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, ChartSpline, MessagesSquare } from 'lucide-react';
import { addDays, ago, dayKey, fmtDay } from '../data/model';
import { contentTotals } from '../data/content';
import { fmtInt } from '../data/derive';
import { intentLabel, intentTone, plural } from '../data/copy';
import { replyWeeks } from '../data/overview';
import { useNav, type PeopleKind } from '../ui/nav';
import { Sheet, Thumb } from '../ui/kit';
import { Detail } from './Content';

function PostResults() {
  const { model: m, go, openPost } = useNav();
  const [index, setIndex] = useState(0);
  const [detail, setDetail] = useState<string>();
  const rows = m.content.posts.filter(r => m.inWindow(r.at));
  const totals = contentTotals(rows, m.content.icp?.mode || null);
  const measured = rows.filter(r => r.measured);
  const views = measured.every(r => r.profileViewsKnown !== false);
  const current = Math.min(index, rows.length - 1);
  const item = rows[current];
  const active = rows.find(r => r.key === detail);
  const values = [
    [rows.length === 1 ? 'Post' : 'Posts', rows.length],
    [totals.impressions === 1 ? 'Impression' : 'Impressions', totals.measured ? totals.impressions : null],
    [totals.profileViews === 1 ? 'Profile view' : 'Profile views', totals.measured && views ? totals.profileViews : null],
    [totals.reactions === 1 ? 'Reaction' : 'Reactions', totals.measured ? totals.reactions : null],
  ] as const;
  return (
    <section className="publish-summary" data-k="content">
      <div className="board-heading">
        <h2>On LinkedIn</h2>
        <span className="result-period">{m.window.short}</span>
        <button className="board-link" onClick={() => go('content')}>Published <ArrowUpRight size={15}/></button>
      </div>
      {totals.measured < rows.length && <div className="result-period">{totals.measured} of {rows.length} measured</div>}
      <dl className="board-totals" data-testid="content-line">
        {values.map(([label, value]) => <div key={label}>
          <dt>{label}</dt><dd>{value == null ? <span aria-label="Not reported">–</span> : fmtInt(value)}</dd>
        </div>)}
      </dl>
      {item ? (
        <div className="recent-post">
          <button className="post-line" onClick={() => item.measured ? setDetail(item.key) : item.postId ? openPost(item.postId) : go('content')}
            aria-label={'View results for ' + item.title}>
            <Thumb key={item.key} src={item.image} text={item.hook} size={46} rounded={9} />
            <span className="line-copy" aria-live="polite">
              <span>{fmtDay(dayKey(item.at, m.theme.tz))} · {item.measured ? `${fmtInt(item.impressions)} ${item.impressions === 1 ? 'impression' : 'impressions'}` : 'Awaiting stats'}</span>
              <strong>{item.title}</strong>
            </span>
          </button>
          {rows.length > 1 && <div className="board-pager">
            <button aria-label="Newer published post" disabled={current === 0} onClick={() => setIndex(current - 1)}><ChevronLeft size={16}/></button>
            <button aria-label="Older published post" disabled={current + 1 === rows.length} onClick={() => setIndex(current + 1)}><ChevronRight size={16}/></button>
          </div>}
        </div>
      ) : <p className="board-empty">No new posts in this period.</p>}
      <Sheet open={!!active} onClose={() => setDetail(undefined)} eyebrow={active ? fmtDay(dayKey(active.at, m.theme.tz)) : ''} title={active?.title || ''} width={600}>
        {active && <div className="summary-details">
          <p>{fmtInt(active.impressions)} impressions · {plural(active.reactions, 'reaction')} · {plural(active.comments, 'comment')}</p>
          <Detail r={active} m={m} onOpenPost={() => { setDetail(undefined); openPost(active.postId!); }}/>
        </div>}
      </Sheet>
    </section>
  );
}

/** Show individual reported weekly observations, separate from the period's distinct reply count. */
function Replies() {
  const { model } = useNav();
  const weeks = replyWeeks(model, model.asOf);
  const [pick, setPick] = useState<string>();
  const [hover, setHover] = useState<string>();
  const id = useId();
  if (weeks.length < 2) return null;
  const chosen = weeks.find(d => d.week === (hover || pick)) || weeks.at(-1)!;
  const max = Math.max(1, ...weeks.map(d => d.value ?? 0));
  const points = weeks.map(({value, week}, i) => ({
    week, value, x: (i + .5) * 480 / weeks.length, y: 84 - (value || 0) * 70 / max,
  }));
  return (
    <div className="reply-graph">
      <div className="graph-head">
        <span aria-live="polite">{fmtDay(chosen.week)} – {fmtDay(addDays(chosen.week, 6))} <b>{chosen.value ?? 'No data'}</b></span>
      </div>
      <div className="plot" onPointerLeave={() => setHover(undefined)}>
        <svg viewBox="0 0 480 90" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={id} gradientUnits="userSpaceOnUse" x2="0" y2="84">
              <stop stopColor="currentColor" stopOpacity=".28"/><stop offset="1" stopColor="currentColor" stopOpacity=".015"/>
            </linearGradient>
          </defs>
          {[14,49,84].map(y => <path key={y} d={`M0 ${y}H480`} stroke="var(--line)" strokeDasharray={y === 84 ? undefined : '3 4'}/>)}
          {points.map(({ x,y,value,week }, i) => {
            const prev = points[i - 1];
            if (value == null || prev?.value == null) return null;
            const d = `M${prev.x} ${prev.y} L${x} ${y}`;
            return <g key={week}>
              <path d={`M${prev.x} 84 V${prev.y} L${x} ${y} V84Z`} fill={model.theme.edition === 'swish' ? '#eaf0ff' : `url(#${id})`}/>
              <path d={d} fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
            </g>;
          })}
        </svg>
        {points.map(({ week, value, y }, i) => (
          <button key={week} className="plot-point" aria-pressed={chosen.week === week}
            aria-label={`Week of ${fmtDay(week)}, ${value == null ? 'no data' : plural(value, 'reply', 'replies')}`}
            onPointerEnter={e => { if (e.pointerType === 'mouse') setHover(week); }}
            onFocus={() => setHover(week)} onBlur={() => setHover(undefined)} onClick={() => setPick(week)}>
            {value != null && <i style={{ top: y / .9 + '%' }} />}
            <span className={i === 0 || i === weeks.length - 1 || (i % 2 === 0 && i < weeks.length - 2) ? 'tick' : ''}>{fmtDay(week)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function OutreachResults() {
  const { model: m, go, openPeople } = useNav();
  const [showPeople, setPeople] = useState(false);
  const hasWeeks = replyWeeks(m, m.asOf).length > 1;
  const r = m.results;
  const people = m.people.filter(p => m.inWindow(p.when)).slice(0, 3);
  const conversations = people.length > 0 && (showPeople || !hasWeeks);
  const values: [PeopleKind, string, number | null][] = [
    ['reached', r.reachedLabel === 'invited' ? 'Invited' : 'Reached', r.reached],
    ['replied', 'Replied', r.repliedCount],
    ['positive', 'Said yes', r.positive.length],
    ['booked', r.bookedCount === 1 ? 'Call booked' : 'Calls booked', r.bookedCount],
  ];
  return (
    <section className="outreach-summary" data-k="outreach">
      <div className="board-heading">
        <h2>Outreach</h2>
        <span className="result-period">{m.window.short}</span>
        <button className="board-link" onClick={() => go('outreach')}>See breakdown <ArrowUpRight size={15}/></button>
      </div>
      <div className="board-totals" data-k="results">
        {values.map(([key, label, count]) => count != null && <button key={key} onClick={() => openPeople(key)} data-testid={`tile-${key}`}>
          <span>{label}</span><b>{fmtInt(count)}</b>
        </button>)}
      </div>
      {r.positiveNote && <p className="period-note">“Said yes” covers 7 days of positive replies and this period’s bookings.</p>}
      <div className="outreach-detail">
        {hasWeeks && people.length > 0 ? <div className="trend-options" role="group" aria-label="Outreach view">
          <button aria-pressed={!conversations} onClick={() => setPeople(false)}><ChartSpline size={15}/> Weekly replies</button>
          <button aria-pressed={conversations} onClick={() => setPeople(true)}><MessagesSquare size={15}/> Recent chats</button>
        </div> : (hasWeeks || conversations) && <h3>{conversations ? 'Recent conversations' : 'Weekly replies'}</h3>}
        {!conversations && hasWeeks && <Replies />}
        {conversations && <div className="recent-people" data-k="people">
          {people.map(p => <button key={p.name} onClick={() => openPeople(p.kind)}>
            <span className="truncate">{p.name}{p.company && <span className="text-mute"> · {p.company}</span>}</span>
            <span data-tone={intentTone(p.intent)}>{intentLabel(p.intent)}</span>
            <span>{ago(p.when)}</span>
          </button>)}
        </div>}
      </div>
    </section>
  );
}

export function BoardResults() {
  const { model: m } = useNav();
  return (
    <aside className="board-results">
      <PostResults />
      {m.hasOutreach && <OutreachResults />}
    </aside>
  );
}
