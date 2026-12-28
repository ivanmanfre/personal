import { useState } from 'react';
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, CircleCheck, Clock3, Files, MessageCircle, Undo2 } from 'lucide-react';
import type { Post } from '../data/model';
import { dayKey, fmtDay, fmtWeekday, fmtWhen } from '../data/model';
import { reviewMinutes, upcoming } from '../data/derive';
import { feedbackFor, formatOf, pageOf } from '../data/overview';
import { plural } from '../data/copy';
import { useLocal } from '../data/store';
import { useNav } from '../ui/nav';
import { LmTag, Thumb } from '../ui/kit';
import { CoverFan, Sunrise } from '../ui/BoardArt';
import { TimeEdit, useCanRetime } from '../ui/TimeEdit';
import { BoardResults } from './BoardResults';

function Lead({ queue, next }: { queue: ReviewQueue; next?: Post }) {
  const { waiting, startReview, subject } = queue;
  const { model: m, openPost, go } = useNav();
  const canRetime = useCanRetime();
  const { canAct, statusOf } = useLocal();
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
      {rise ? <Sunrise /> : review || next ? <CoverFan posts={review ? waiting : [next!]} open={review ? startReview : openPost} /> : null}
      <div className="lead-copy">
        <p className="lead-date">{review || !time ? `${fmtWeekday(today, 'long')} ${fmtDay(today)} · ${m.theme.tzLabel === 'UK' ? 'London' : 'Pacific time'}` : 'Next on LinkedIn'}</p>
        <h1 data-testid="action-title" className={review ? 'batch-title' : ''}>{title}</h1>
        {review ? (
          <>
            <p>Your team approves each post before it goes live.</p>
            <div className="lead-actions">
              <button className="btn btn-primary" onClick={() => startReview(waiting[0].id)} data-testid="review-cta">Start review <ArrowRight size={16} /></button>
              <span className="review-time"><Clock3 size={14} /> About {reviewMinutes(waiting.length)} min</span>
            </div>
          </>
        ) : (
          <>
            <p>{next && when ? <><CalendarDays size={16} />
              {canRetime(next, statusOf(next)) ? <TimeEdit key={next.id} id={next.id} at={next.scheduledAt!} text={when} tight /> : when}</>
              : approved ? `${plural(approved, 'approved post')} awaiting a date.` : 'Scheduled posts will appear here.'}</p>
            <div className="lead-actions">
              <button className="btn btn-primary" onClick={open}>{next ? 'Open post' : 'View posts'} <ArrowRight size={16} /></button>
              {next && canAct && <button className="btn btn-outline" onClick={() => openPost(next.id, true)}>Edit</button>}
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
  const label = m.mentionables.find(x => x.email === me?.toLowerCase())?.label;
  const feedback = feedbackFor(posts.length ? [...m.comments, ...local.comments] : [], isResolved, label);
  const groups = [
    { name: 'All', items: posts },
    { name: 'Mentioned you', items: posts.filter(p => feedback.get(p.id)?.mentioned) },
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
  return { selected, groups, setFilter, feedback, startReview, waiting, subject };
}

function ReviewList({ queue }: { queue: ReviewQueue }) {
  const { local, canApprove, approve, unapprove } = useLocal();
  const { selected, groups, setFilter, feedback, startReview } = queue;
  const [page, setPage] = useState(0);
  const list = pageOf(selected.items, page, 4);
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
            <li className="queue-line" key={p.id}>
              <button className="post-line" onClick={() => startReview(p.id)} disabled={done}>
                <Thumb src={p.image} text={p.hook} size={48} rounded={9} />
                <span className="line-copy">
                  <strong>{p.title}</strong>
                  <span>{p.format}{p.isLeadMagnet && <LmTag />}
                    {note && <span className="open-note"><MessageCircle size={13}/>{note.mentioned ? 'Mentioned you' : plural(note.open, 'open note')}</span>}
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
                  {canApprove && <button className="btn btn-outline btn-sm" data-testid="approve-inline" onClick={() => approve(p.id)}>Approve</button>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Schedule({ posts, afterNext }: { posts: Post[]; afterNext: boolean }) {
  const { model: m, openPost, go } = useNav();
  const { canAct, pull, unpull, local, statusOf } = useLocal();
  const canRetime = useCanRetime();
  const [page, setPage] = useState(0);
  const list = pageOf(posts, page, 5);
  const rise = m.theme.edition === 'rise';
  const tz = m.theme.tz;
  return (
    <section className="desk-queue" data-k="list">
      <div className="board-heading">
        <h2>{afterNext ? 'Later in the buffer' : 'Scheduled'}</h2>
        <Pager list={list} name="scheduled posts" setPage={setPage}/>
        <button className="board-link" onClick={() => go('posts', 'calendar')}><CalendarDays size={15} /> Calendar</button>
      </div>
      {!list.total && <p className="board-empty">No other posts scheduled.</p>}
      <ul>
        {list.shown.map(p => {
          const day = dayKey(p.scheduledAt!, tz);
          const { time } = fmtWhen(p.scheduledAt!, tz);
          const pulled = local.pulled[p.id] === 'pending';
          return (
            <li key={p.id} className="queue-line timed-line">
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
                  <span className="line-format">{p.format}</span>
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
  const dates = upcoming(m, p => local.pulled[p.id] === 'pending' ? 'scheduled' : statusOf(p), m.asOf);
  const later = dates.filter(p => p.id !== next?.id);
  const showReview = drafts.length > 0;
  const last = scheduled.at(-1)?.scheduledAt;
  const late = m.posts.some(p => statusOf(p) === 'scheduled' && p.scheduledAt && Date.parse(p.scheduledAt) < m.asOf.getTime());
  return (
    <div className="board-home">
      <Lead queue={queue} next={next}/>
      <div className="board-work">
        {showReview ? <ReviewList queue={queue} /> : <Schedule posts={later} afterNext={!!next && !team} />}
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
