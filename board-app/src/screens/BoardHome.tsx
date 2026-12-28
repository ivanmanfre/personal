import { useState } from 'react';
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Check, CircleCheck, Clock3, Files, MessageCircle, Pencil, Undo2 } from 'lucide-react';
import type { Post } from '../data/model';
import { dayKey, fmtDay, fmtWeekday, fmtWhen } from '../data/model';
import { reviewMinutes, upcoming } from '../data/derive';
import { bufferPeriods, feedbackFor, formatOf, pageOf } from '../data/overview';
import { plural } from '../data/copy';
import { useLocal } from '../data/store';
import { useNav } from '../ui/nav';
import { LmTag, Thumb } from '../ui/kit';
import { CoverFan, Sunrise } from '../ui/BoardArt';
import { TimeEdit, useCanRetime } from '../ui/TimeEdit';
import { BoardResults } from './BoardResults';

const BATCH_SIZE = 4;

function Lead({ queue, next, later }: { queue: ReviewQueue; next?: Post; later: boolean }) {
  const { waiting, startReview, subject } = queue;
  const { model: m, openPost, openFocus, go } = useNav();
  const canRetime = useCanRetime();
  const { canAct, statusOf, local } = useLocal();
  const batch = queue.list.shown.filter(p => !local.approved[p.id]);
  const quick = batch.length > 0 && batch.length < waiting.length;
  const complete = !batch.length && waiting.length > 0;
  const start = () => {
    if (complete) queue.nextBatch();
    else if (quick) openFocus(batch[0].id, batch.map(p => p.id));
    else startReview(waiting[0].id);
  };
  const rise = m.theme.edition === 'rise';
  const review = !rise && waiting.length > 0;
  const today = dayKey(m.asOf, m.theme.tz);
  const time = next?.scheduledAt && fmtWhen(next.scheduledAt, m.theme.tz);
  const when = time && `${time.day} at ${time.time} ${m.theme.tzLabel}`;
  const approved = m.posts.filter(p => statusOf(p) === 'approved').length;
  const title = review ? `${plural(waiting.length, subject)} to review` : next ? next.title
    : rise ? 'No upcoming dates' : 'Review queue clear';
  const open = () => next ? openPost(next.id) : go('posts', 'board');
  return (
    <section className="board-lead" data-k="action">
      {rise ? <Sunrise /> : review || next ? (
        <CoverFan posts={review ? queue.list.shown : [next!]} spotlight={queue.spotlight} approved={local.approved}
          open={id => review && !local.approved[id] ? startReview(id) : openPost(id)} />
      ) : null}
      <div className="lead-copy">
        <p className="lead-date">{review || !time ? `${fmtWeekday(today, 'long')} ${fmtDay(today)} · ${m.theme.tzLabel === 'UK' ? 'London' : 'Pacific time'}` : later ? 'Scheduled on LinkedIn' : 'Next on LinkedIn'}</p>
        <h1 aria-live="polite" data-testid="action-title" className={review ? 'batch-title' : ''}>{title}</h1>
        {review ? (
          <>
            {complete ? <p><CircleCheck size={15} /> This batch is approved.</p> :
              <p className="review-time"><Clock3 size={14} /> About {reviewMinutes(quick ? batch.length : waiting.length)} min {quick ? 'for this batch' : 'to review'}</p>}
            <div className="lead-actions">
              <button className="btn btn-primary" onClick={start} data-testid="review-cta">
                {complete ? 'Next batch' : quick ? 'Review ' + plural(batch.length, 'post') : 'Start review'} <ArrowRight size={16} />
              </button>
              {(quick || complete) && <button className="review-all" onClick={() => startReview(waiting[0].id)}>Review all {waiting.length}</button>}
            </div>
          </>
        ) : (
          <>
            <p>{next && when ? <><CalendarDays size={16} />
              {canRetime(next, statusOf(next)) ? <TimeEdit key={next.id} id={next.id} at={next.scheduledAt!} text={when} tight /> : when}</>
              : approved ? `${plural(approved, 'approved post')} awaiting a date.` : 'Scheduled posts will appear here.'}</p>
            <div className="lead-actions">
              <button className="btn btn-primary" onClick={open}>{next ? 'Open post' : 'View posts'} <ArrowRight size={16} /></button>
              {next && canAct && <button className="btn btn-outline" onClick={() => openPost(next.id, true)}><Pencil size={14}/> Edit</button>}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function Pager({ list, setPage, name }: {
  list: ReturnType<typeof pageOf<Post>>; setPage: (page: number) => void; name: string;
}) {
  if (list.pages < 2) return null;
  return (
    <div className="board-pager">
      <span aria-live="polite">{list.start}–{list.end} of {list.total}</span>
      <button disabled={!list.page} onClick={() => setPage(list.page - 1)} aria-label={'Previous ' + name}><ChevronLeft size={16}/></button>
      <button disabled={list.page + 1 === list.pages} onClick={() => setPage(list.page + 1)} aria-label={'Next ' + name}><ChevronRight size={16}/></button>
    </div>
  );
}

type ReviewQueue = ReturnType<typeof useReviewQueue>;

// The featured covers, timer and every entry into review follow the same filter.
function useReviewQueue(posts: Post[]) {
  const { model: m, openFocus } = useNav();
  const { local, statusOf, isResolved, me } = useLocal();
  const [filter, setFilter] = useState('All');
  const [page, setPage] = useState(0);
  const [active, highlight] = useState<string>();
  const label = m.mentionables.find(x => x.email === me?.toLowerCase())?.label;
  const feedback = feedbackFor(posts.length ? [...m.comments, ...local.comments] : [], isResolved, label);
  const groups = [
    { name: 'All', items: posts },
    { name: 'Mentioned you', items: posts.filter(p => feedback.get(p.id)?.mentioned) },
    { name: 'Changes requested', items: posts.filter(p => feedback.get(p.id)?.requested) },
    { name: 'Open notes', items: posts.filter(p => feedback.has(p.id)) },
    ...['Image', 'Video', 'Carousel', 'Text'].map(f => ({ name: f === 'Text' ? f : f + 's', items: posts.filter(p => formatOf(p) === f) })),
  ].filter(g => g.name === 'All' || g.items.length);
  const selected = groups.find(g => g.name === filter) || groups[0];
  const remaining = selected.items.filter(p => statusOf(p) === 'needs_ok');
  const filtered = selected !== groups[0] && remaining.length > 0;
  const waiting = filtered ? remaining : posts.filter(p => statusOf(p) === 'needs_ok');
  const subject = filtered && ['Images','Videos','Carousels'].includes(selected.name)
    ? selected.name.slice(0, -1).toLowerCase() : 'post';
  const startReview = (id: string) => openFocus(id, filtered ? remaining.map(item => item.id) : undefined);
  const list = pageOf(selected.items, page, BATCH_SIZE);
  const nextBatch = () => {
    const items = remaining.length ? selected.items : posts;
    const start = remaining.length ? list.end : 0;
    const next = items.findIndex((p, i) => i >= start && statusOf(p) === 'needs_ok');
    const resume = next < 0 ? items.findIndex(p => statusOf(p) === 'needs_ok') : next;
    if (!remaining.length) setFilter('All');
    setPage(Math.floor(Math.max(0, resume) / BATCH_SIZE));
  };
  return { selected, groups, setFilter, feedback, startReview, waiting, subject, list, setPage, nextBatch, spotlight: { active, highlight } };
}

function ReviewList({ queue }: { queue: ReviewQueue }) {
  const { local, canApprove, approve, unapprove } = useLocal();
  const { selected, groups, setFilter, feedback, startReview, list, setPage, spotlight } = queue;
  return (
    <section className="desk-queue" data-k="list">
      <div className="board-heading">
        <h2>Review queue</h2>
        <Pager list={list} name="drafts" setPage={setPage} />
      </div>
      {groups.length > 2 && <div role="group" aria-label="Filter drafts" className="queue-filters scroll-quiet">
        {groups.map(g => <button key={g.name} aria-pressed={g === selected}
          onClick={() => { setPage(0); setFilter(g.name); }}>{g.name} <span>{g.items.length}</span></button>)}
      </div>}
      <ul>
        {list.shown.map(p => {
          const note = feedback.get(p.id);
          const done = !!local.approved[p.id];
          return (
            <li className="queue-line" key={p.id} data-active={spotlight.active === p.id || undefined}
              onPointerEnter={e => { if (e.pointerType === 'mouse') spotlight.highlight(p.id); }}
              onPointerLeave={() => spotlight.highlight(undefined)} onFocus={() => spotlight.highlight(p.id)} onBlur={() => spotlight.highlight(undefined)}>
              <button className="post-line" onClick={() => startReview(p.id)} disabled={done}>
                <Thumb src={p.image} text={p.hook} size={48} rounded={9} />
                <span className="line-copy">
                  <strong>{p.title}</strong>
                  <span><span className="draft-format">{p.format}</span>{p.isLeadMagnet && <LmTag />}
                    {!note && !p.isLeadMagnet && <span className="draft-hook">{p.body.trim().split(/\n/)[0]}</span>}
                    {note && <span className="open-note"><MessageCircle size={13}/>{note.mentioned ? 'Mentioned you' : note.requested ? 'Changes requested' : plural(note.open, 'open note')}</span>}
                  </span>
                </span>
              </button>
              {done ? (
                <div className="queue-receipt" role="status" data-testid="receipt"><CircleCheck size={16} />Approved
                  <button onClick={() => unapprove(p.id)} aria-label={'Undo approval for ' + p.title}><Undo2 size={16}/></button>
                </div>
              ) : (
                <div className="queue-actions">
                  <button className={canApprove ? 'queue-open' : 'btn btn-outline btn-sm'} onClick={() => startReview(p.id)}>Open</button>
                  {canApprove && <button className="btn btn-outline btn-sm" data-testid="approve-inline" onClick={() => approve(p.id)}><Check size={15} /> Approve</button>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

type CalendarWindow = ReturnType<typeof useBuffer>;

function useBuffer(posts: Post[]) {
  const { model: m } = useNav();
  const { local } = useLocal();
  const [selection, setSelection] = useState<string>();
  // Returning to the first slot follows the schedule when that post is moved.
  const first = posts.find(p => !local.pulled[p.id]);
  const select = (id: string) => setSelection(id === first?.id ? undefined : id);
  const periods = bufferPeriods(posts, dayKey(m.asOf, m.theme.tz), m.theme.tz);
  const index = Math.max(0, periods.findIndex(p => p.posts.some(q => q.id === selection)));
  const period = periods[index];
  const visible = period?.posts.filter(p => !local.pulled[p.id]) || [];
  const featured = visible.find(p => p.id === selection) || visible[0];
  return { period, periods, index, select, featured };
}

function DateStrip({ calendar }: { calendar: CalendarWindow }) {
  const { period, featured, select } = calendar;
  const { local } = useLocal();
  if (!period) return null;
  return (
    <div className="date-strip" role="group" aria-label="Preview a scheduled post by date">
      {period.days.map(({ date, posts }) => {
        const available = posts.filter(p => !local.pulled[p.id]);
        const current = available.findIndex(p => p.id === featured?.id);
        const target = available[current + 1] || available[0];
        const weekday = fmtWeekday(date);
        return <button key={date} disabled={!target} aria-pressed={current >= 0}
          aria-label={`${weekday} ${fmtDay(date)}, ${plural(available.length, 'post')}`} title={target?.title}
          onClick={() => select(target.id)}>
          <span>{weekday[0]}</span><b>{Number(date.slice(-2))}</b>
        </button>;
      })}
    </div>
  );
}

function Schedule({ posts, calendar }: { posts: Post[]; calendar: CalendarWindow }) {
  const { model: m, openPost, go } = useNav();
  const { canAct, pull, unpull, local, statusOf, isResolved, me } = useLocal();
  const feedback = feedbackFor([...m.comments, ...local.comments], isResolved, m.mentionables.find(x => x.email === me?.toLowerCase())?.label);
  const canRetime = useCanRetime();
  const [page, setPage] = useState(0);
  const { period, periods, index, select, featured } = calendar;
  const list = pageOf(period?.posts || posts, page, period?.posts.length || 5);
  const rise = m.theme.edition === 'rise';
  const tz = m.theme.tz;
  return (
    <section className="desk-queue" data-k="list">
      <div className="board-heading">
        <h2>{rise ? 'Your buffer' : 'Scheduled'}</h2>
        {period ? <div className="board-pager">
          <button disabled={!index} aria-label="Previous scheduled posts"
            onClick={() => select(periods[index - 1].posts[0].id)}><ChevronLeft size={16}/></button>
          <span aria-live="polite">{fmtDay(period.start)} – {fmtDay(period.days[13].date)}</span>
          <button disabled={index + 1 === periods.length} aria-label="Next scheduled posts"
            onClick={() => select(periods[index + 1].posts[0].id)}><ChevronRight size={16}/></button>
        </div> : <Pager list={list} name="scheduled posts" setPage={setPage}/>}
        <button className="board-link" onClick={() => go('posts', 'calendar')}><CalendarDays size={15} /> Calendar</button>
      </div>
      {rise && <DateStrip calendar={calendar}/>}
      {!list.total && <p className="board-empty">No other posts scheduled.</p>}
      <ul>
        {list.shown.map(p => {
          const day = dayKey(p.scheduledAt!, tz);
          const { time } = fmtWhen(p.scheduledAt!, tz);
          const note = feedback.get(p.id);
          const pulled = local.pulled[p.id] === 'pending';
          return (
            <li key={p.id} className="queue-line timed-line" data-featured={p.id === featured?.id || undefined}>
              <button className="date-stamp" onClick={() => openPost(p.id)} aria-label={`Open ${p.title}`}>
                <b>{Number(day.slice(-2))}</b><span>{fmtWeekday(day)}<br/>{fmtDay(day).split(' ')[1]}</span>
              </button>
              {p.image && <button className="line-photo" onClick={() => openPost(p.id)} aria-label={`Preview ${p.title}`}>
                <Thumb src={p.image} text={p.hook} size={44} rounded={8} />
              </button>}
              <div className="line-copy">
                <button onClick={() => openPost(p.id)}><strong>{p.title}</strong></button>
                <span>
                  {canRetime(p, statusOf(p)) ? <TimeEdit id={p.id} at={p.scheduledAt!} text={time + ' ' + m.theme.tzLabel} tight /> : time + ' ' + m.theme.tzLabel}
                  {note ? <button className="open-note" onClick={() => openPost(p.id, false, true)}>
                    <MessageCircle size={13}/>{note.mentioned ? 'Mentioned you' : plural(note.open, 'open note')}
                  </button> : <span className="line-format">{p.format}</span>}
                  {p.isLeadMagnet && <LmTag />}
                </span>
              </div>
              {pulled ? <button className="board-link" data-testid="pull-undo" onClick={() => unpull(p.id)}><Undo2 size={15}/> Undo</button>
                : rise && canAct ? <div className="queue-actions">
                  <button className="btn btn-outline btn-sm" onClick={() => openPost(p.id, true)}>Edit</button>
                  <button className="queue-pull" data-testid="pull-inline" onClick={() => pull(p.id)}>Pull</button>
                </div> : <button className="btn btn-outline btn-sm" onClick={() => openPost(p.id)}>Open</button>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function BoardHome({ onResources }: { onResources: () => void }) {
  const { model: m, go, openPost } = useNav();
  const { statusOf, local } = useLocal();
  const team = m.theme.edition === 'swish';
  const drafts = team ? m.posts.filter(p => statusOf(p) === 'needs_ok' || local.approved[p.id]) : [];
  const queue = useReviewQueue(drafts);
  const scheduled = upcoming(m, statusOf, m.asOf);
  const next = scheduled[0];
  // Keep the pending pull visible until its undo window closes.
  const dates = team ? scheduled : upcoming(m, p => local.pulled[p.id] === 'pending' ? 'scheduled' : statusOf(p), m.asOf);
  const calendar = useBuffer(team ? [] : dates);
  const featured = calendar.featured || next;
  const later = team ? dates.filter(p => p.id !== next?.id) : dates;
  const showReview = drafts.length > 0;
  const last = scheduled.at(-1)?.scheduledAt;
  const late = m.posts.some(p => statusOf(p) === 'scheduled' && p.scheduledAt && Date.parse(p.scheduledAt) < m.asOf.getTime());
  return (
    <div className="board-home">
      <Lead queue={queue} next={featured} later={featured?.id !== next?.id}/>
      <div className="board-work">
        {showReview ? <ReviewList queue={queue} /> : <Schedule posts={later} calendar={calendar} />}
        {showReview && queue.waiting.length > 0 && next && <div className="next-date">
          <button className="next-title" onClick={() => openPost(next.id)}>
            <CalendarDays size={18} /><span>Next up</span><b>{fmtWhen(next.scheduledAt!, m.theme.tz).day}</b>
            <span className="truncate">{next.title}</span>
          </button>
          <button className="board-link" onClick={() => go('posts', 'calendar')}>Calendar <ArrowUpRight size={15}/></button>
        </div>}
        {!showReview && <div className="buffer-total">
          {last && <span>{scheduled.length} scheduled through {fmtDay(dayKey(last, m.theme.tz))}</span>}
          <button className="board-link" onClick={() => go('posts', 'board')}>All posts <ArrowRight size={15}/></button>
        </div>}
        {late && <button className="board-link" onClick={() => go('posts', 'board')}>Check posts past their scheduled time <ArrowRight size={14}/></button>}
      </div>
      <BoardResults />
      <div className="board-foot">
        {m.leadMagnets.length > 0 && <button onClick={onResources}><Files size={16}/>Lead magnets <span>{m.leadMagnets.length}</span><ArrowUpRight size={14}/></button>}
        <button onClick={() => go('activity')}>Changes log <ArrowUpRight size={14}/></button>
      </div>
    </div>
  );
}
