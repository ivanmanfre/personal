import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarClock, CircleCheck, ExternalLink, Image as ImageIcon, PenLine, RotateCcw, Undo2 } from 'lucide-react';
import type { Model, PostStatus } from '../data/model';
import { addDays, dayKey, fmtDay, fmtWeekday, fmtWhen, sourceLinkLabel, wallTime, wallToUtc } from '../data/model';
import { PhotoPicker, photoSwappable, usePhotos } from './Photos';
import { fmtInt, whenLabel } from '../data/derive';
import { plural } from '../data/copy';
import { useLocal } from '../data/store';
import { PeopleList } from '../screens/Outreach';
import { LinkedInPost } from './LinkedInPost';
import { Sheet, useIsPhone } from './kit';
import { Comments } from './Comments';
import { DiscussionTabs, PreviewToolbar } from './discussion';
import { useDiscussion } from './useDiscussion';
import { Sunrise } from './BoardArt';
import { useNav } from './nav';
import type { PeopleKind } from './nav';

export const STATUS_LABEL = (s: PostStatus, m: Model) => ({
  needs_ok: m.theme.mode === 'team' ? "Needs your team's OK" : 'Needs your OK',
  approved: 'Approved',
  buffer: 'In the buffer',
  scheduled: 'Scheduled',
  live: 'Live on LinkedIn',
  archived: 'Archived',
}[s]);

export function PeopleSheet({ m, kind, onClose }: { m: Model; kind: PeopleKind | null; onClose: () => void }) {
  const r = m.results;
  const conf = kind && {
    booked: { title: plural(r.bookedCount, 'call') + ' booked', people: r.booked, note: undefined as string | undefined },
    positive: { title: `${r.positive.length} said yes`, people: r.positive, note: r.positiveNote },
    replied: { title: `${r.repliedCount} replied`, people: r.replied, note: r.repliedNote },
    reached: { title: `${fmtInt(r.reached || 0)} ${r.reachedLabel}`, people: r.reachedPeople, note: undefined },
  }[kind];
  return (
    <Sheet open={!!kind} onClose={onClose} eyebrow={m.window.label} title={conf ? conf.title : ''}>
      {conf && (
        <div className="pt-5">
          {conf.note && <p className="text-[13.5px] text-mute mb-4">{conf.note}</p>}
          {kind === 'reached' && !conf.people.length && r.reachedByWeek.length ? (
            <div>
              <p className="text-[14px] text-soft mb-5">Week by week, {m.window.short}.</p>
              <div className="grid gap-2 pb-2 border-b hair" style={{ gridTemplateColumns: 'minmax(0,1fr) repeat(4, 64px)' }}>
                {['Week', 'Invited', 'Connected', 'Replied', 'Booked'].map((h, i) => <span key={h} className={`eyebrow !tracking-[0.06em] ${i ? 'text-right' : ''}`}>{h}</span>)}
              </div>
              {r.reachedByWeek.map(w => (
                <div key={w.start} className="grid gap-2 py-3 border-b hair text-[14px] tnum" style={{ gridTemplateColumns: 'minmax(0,1fr) repeat(4, 64px)' }}>
                  <span className="text-ink">{fmtDay(w.start)} to {w.end ? fmtDay(addDays(w.end, -1)) : 'today'}</span>
                  <span className="text-right text-soft">{w.invites}</span>
                  <span className="text-right text-soft">{w.accepted}</span>
                  <span className="text-right text-soft">{w.replies}</span>
                  <span className={`text-right ${w.booked ? 'text-accent-fg font-semibold' : 'text-soft'}`}>{w.booked}</span>
                </div>
              ))}
            </div>
          ) : (
            <PeopleList people={conf.people} />
          )}
        </div>
      )}
    </Sheet>
  );
}

export function PostSheet({ m, postId, edit: editStart, comments, onClose, onReview }: { m: Model; postId: string | null; edit?: boolean; comments?: boolean; onClose: () => void; onReview: (id: string) => void }) {
  const { statusOf, approve, unapprove, pull, unpull, restore, local, canAct, canApprove, reschedule, setPhoto } = useLocal();
  const { go } = useNav();
  const photos = usePhotos(m.slug);
  const layout = useRef<HTMLDivElement>(null);
  const d = useDiscussion(postId || '', layout, comments);
  const branded = !!m.theme.edition;
  const phone = useIsPhone();
  const preview = useRef<HTMLDivElement>(null);
  const post = m.posts.find(p => p.id === postId) || null;
  const [editing, setEditing] = useState(false);
  const [panel, setPanel] = useState<null | 'move' | 'photo'>(null);
  // These controls are at the bottom of long posts on mobile. Reveal their panel immediately.
  useEffect(() => {
    if (phone && branded && (panel || editing)) preview.current?.scrollTo({ top: 0 });
  }, [phone, branded, panel, editing]);
  const [day, setDay] = useState('');
  const [time, setTime] = useState('09:00');
  const [line, setLine] = useState<string | null>(null);
  const [focusNote, setFocusNote] = useState<string | null>(null);
  const clearFocus = useCallback(() => setFocusNote(null), []);
  useEffect(() => {
    setEditing(!!editStart && !!post);
    setPanel(null);
    setLine(null);
  }, [postId, editStart]); // eslint-disable-line

  if (!post) return <Sheet open={false} onClose={onClose} title="">{null}</Sheet>;
  const tz = m.theme.tz;
  const s = statusOf(post);
  const when = whenLabel(post, m);
  const today = dayKey(new Date(), tz);
  const moveDays = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const busyDays = new Set(m.posts.filter(p => p.id !== post.id && p.scheduledAt && (statusOf(p) === 'scheduled')).map(p => dayKey(p.scheduledAt!, tz)));
  const editable = s === 'needs_ok' || s === 'approved' || s === 'buffer' || s === 'scheduled';
  const canEdit = editable && canAct && (m.theme.mode === 'buffer' || canApprove);
  const canPhoto = canEdit && photoSwappable(post.style) && !!photos && photos.length > 0;
  const row = s === 'live' ? m.content.posts.find(r => r.postId === post.id) : undefined;
  const liveUrl = post.url || row?.url;
  const captured = row?.capturedAt ? fmtWhen(row.capturedAt, tz) : undefined;
  const late = s === 'scheduled' && post.scheduledAt && new Date(post.scheduledAt) < new Date();
  const pulled = local.pulled[post.id];
  const openMove = () => {
    const at = post.scheduledAt;
    setDay(at ? dayKey(at, tz) : addDays(today, 1));
    setTime(at ? wallTime(at, tz) : '09:00');
    d.setArt(false);
    setPanel(p => (p === 'move' ? null : 'move'));
  };
  const target = day && /^\d{2}:\d{2}$/.test(time) ? wallToUtc(day, time, tz) : '';
  const past = !!target && new Date(target).getTime() < Date.now() + 60_000;
  const same = !!target && !!post.scheduledAt && new Date(target).getTime() === new Date(post.scheduledAt).getTime();
  const targetLabel = target ? (() => { const w = fmtWhen(target, tz); return `${w.day}, ${w.time} ${m.theme.tzLabel}`; })() : '';
  const verb = s === 'buffer' ? 'Scheduled for' : 'Moved to';
  // First Mon-Fri with no other scheduled post, at the picked time, that is still ahead of now.
  const nextOpen = (() => {
    if (!/^\d{2}:\d{2}$/.test(time)) return '';
    for (let i = 0; i <= 365; i++) {
      const d = addDays(today, i);
      const dow = new Date(d + 'T12:00:00Z').getUTCDay();
      if (dow === 0 || dow === 6 || busyDays.has(d)) continue;
      const at = wallToUtc(d, time, tz);
      if (new Date(at).getTime() < Date.now() + 60_000) continue;
      return at;
    }
    return '';
  })();
  const nextOpenLabel = nextOpen ? (() => { const w = fmtWhen(nextOpen, tz); return `${w.day}, ${w.time} ${m.theme.tzLabel}`; })() : '';

  const media = !!(post.image || post.videoUrl);
  const art = d.art && !editing && media;
  const card = (
    <LinkedInPost key={post.id} post={post} model={m} editing={editing} onEditDone={() => setEditing(false)} changes
      active={branded ? d.active : line} onLineMarker={branded ? d.openThread : setFocusNote} notes={branded && !editing}
      feed={branded ? d.feed : undefined}
      onAnnotate={branded ? i => d.note(post, i) : undefined} onMedia={branded ? d.media : undefined} />
  );
  const mobileSchedule = phone && m.theme.edition === 'rise' && canEdit && !editing;
  const dock = mobileSchedule && !panel;
  const picking = mobileSchedule && panel === 'move';
  const actions = (
    <div className="flex flex-wrap items-center gap-2" data-testid="drawer-actions">
      {s === 'needs_ok' && canApprove && !editing && (
        <>
          <button className="btn btn-primary" onClick={() => approve(post.id)} data-testid="drawer-approve">Approve</button>
          <button className="btn btn-outline" onClick={() => onReview(post.id)}>Review with line notes</button>
        </>
      )}
      {s === 'approved' && (
        <div className="flex items-center gap-2.5 h-10 pl-4 pr-1.5 rounded-full bg-wash text-[14px] min-w-0 flex-1">
          <CircleCheck size={17} className="text-accent-fg shrink-0" />
          <span className="font-semibold text-accent-fg">Approved</span>
          <span className="text-soft truncate flex-1 min-w-0 max-sm:hidden">· goes into the next open slot</span>
          {post.status === 'needs_ok' && local.approved[post.id] && <button className="btn btn-text btn-sm ml-auto" onClick={() => unapprove(post.id)}><Undo2 size={14} /> Undo</button>}
        </div>
      )}
      {canEdit && !editing && <button className="btn btn-outline" onClick={() => { d.setArt(false); setEditing(true); }} data-testid="drawer-edit"><PenLine size={15} /> Edit</button>}
      {(s === 'scheduled' || s === 'buffer') && canEdit && !editing && <button className="btn btn-outline" aria-expanded={panel === 'move'} onClick={openMove} data-testid="drawer-move"><CalendarClock size={15} /> {s === 'buffer' ? 'Schedule' : 'Move'}</button>}
      {canPhoto && !editing && <button className="btn btn-outline" aria-expanded={panel === 'photo'} onClick={() => { d.setArt(false); setPanel(p => (p === 'photo' ? null : 'photo')); }} data-testid="drawer-photo"><ImageIcon size={15} /> {post.image ? 'Change picture' : 'Add a picture'}</button>}
      {(s === 'buffer' || s === 'scheduled') && m.theme.mode === 'buffer' && canAct && !editing && <button className="btn btn-text" onClick={() => pull(post.id)} data-testid="drawer-pull">Pull</button>}
      {s === 'archived' && pulled && (
        <div className="flex items-center gap-2.5 h-10 pl-4 pr-1.5 rounded-full bg-sunk text-[14px] min-w-0 flex-1" data-testid="pulled-receipt">
          <span className="font-semibold text-ink">Pulled</span>
          <span className="text-soft truncate flex-1 min-w-0">· this one stays off LinkedIn</span>
          {pulled === 'pending' && <button className="btn btn-text btn-sm ml-auto" onClick={() => unpull(post.id)}><Undo2 size={14} /> Undo</button>}
        </div>
      )}
      {s === 'archived' && !pulled && canAct && <button className="btn btn-outline" onClick={() => restore(post.id)} data-testid="drawer-restore"><RotateCcw size={15} /> Restore</button>}
      {s === 'live' && liveUrl && (
        <a className="btn btn-outline" href={liveUrl} target="_blank" rel="noreferrer">Open on LinkedIn <ExternalLink size={14} /></a>
      )}
    </div>
  );

  return (
    <Sheet open={!!postId} onClose={onClose} width={branded ? 1176 : 1040} postLayout={branded}
      eyebrow={<>{late ? `Not out yet · was due ${when}` : <>{STATUS_LABEL(s, m)}{when && s !== 'archived' ? ` · ${when}` : ''}</>}</>}
      title={<><span className="clamp-2">{post.title}</span>{m.theme.edition === 'rise' && <Sunrise/>}</>}>
      {branded && <DiscussionTabs d={d}/>}
      <div ref={layout} data-chat={d.chat} className={branded ? "post-split" : "pt-5 grid grid-cols-[minmax(0,1fr)] gap-7 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8"}>
        <div ref={preview} data-art={branded && art} data-narrow={branded && !phone && d.phoneWidth && !art && !editing}
          className={branded ? "sheet-preview review-preview scroll-quiet" : "min-w-0 grid grid-cols-[minmax(0,1fr)] gap-5 content-start"}>
          {!dock && !picking && actions}

          {panel === 'move' && (
            <div className="rounded-[14px] border hair p-4" data-testid="move-panel">
              {picking ? <div className="move-heading">
                <strong>{fmtDay(today)} – {fmtDay(moveDays[13])}</strong>
                <button type="button" onClick={() => setPanel(null)}>Cancel</button>
              </div> : <div className="eyebrow mb-3">{s === 'buffer' ? 'Schedule for' : 'Move to'} · {m.theme.tzLabel === 'PT' ? 'Pacific time' : m.theme.tzLabel === 'UK' ? 'UK time' : `${m.theme.tzLabel} time`}</div>}
              {nextOpen && !(post.scheduledAt && new Date(nextOpen).getTime() === new Date(post.scheduledAt).getTime()) && (
                <button className="btn btn-outline btn-sm mb-3" onClick={() => {
                  if (picking) { setDay(dayKey(nextOpen, tz)); return; }
                  reschedule(post.id, nextOpen, nextOpenLabel, verb); setPanel(null);
                }} data-testid="move-next-open">
                  <CalendarClock size={15} /> {picking ? 'Select next opening · ' + fmtDay(dayKey(nextOpen, tz)) : 'Next open weekday · ' + nextOpenLabel}
                </button>
              )}
              <div className={picking ? 'move-calendar' : 'flex flex-wrap gap-1.5'}>
                {moveDays.map(d => (
                  <button key={d} aria-pressed={day === d} className={picking ? 'relative' : `btn btn-sm relative ${day === d ? 'btn-primary' : 'btn-outline'}`} onClick={() => setDay(d)} data-testid="move-day"
                    aria-label={picking ? (d === today ? 'Today, ' : '') + fmtWeekday(d) + ' ' + fmtDay(d) + (busyDays.has(d) ? ', already has a post' : '') : undefined}>
                    {picking ? <><span>{fmtWeekday(d)[0]}</span><b>{Number(d.slice(8))}</b></> : d === today ? 'Today' : `${fmtWeekday(d)} ${Number(d.slice(8))}`}
                    {busyDays.has(d) && <span className="busy-day absolute top-1 right-1.5 h-1.5 w-1.5 rounded-full" style={{ background: day === d ? 'var(--accent-ink)' : 'var(--accent)' }} aria-label="already has a post" />}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <label className="text-[13px] text-soft inline-flex items-center gap-2">{picking ? 'Date' : 'Other date'}
                  <input type="date" min={today} max={addDays(today, 365)} value={day} onChange={e => e.target.value && setDay(e.target.value)} className="h-9 rounded-full border hair bg-paper px-3 text-[13.5px] text-ink tnum" data-testid="move-date" />
                </label>
                <label className="text-[13px] text-soft inline-flex items-center gap-2">Time{picking && ' (' + m.theme.tzLabel + ')'}
                  <input type="time" step={900} value={time} onChange={e => setTime(e.target.value)} className="h-9 rounded-full border hair bg-paper px-3 text-[13.5px] text-ink tnum" data-testid="move-time" />
                </label>
                <button className="btn btn-primary btn-sm" disabled={!target || past || same} style={!target || past || same ? { opacity: 0.45 } : undefined}
                  onClick={() => { reschedule(post.id, target, targetLabel, verb); setPanel(null); }} data-testid="move-confirm">
                  {s === 'buffer' ? (target ? `Schedule for ${targetLabel}` : 'Schedule') : (target ? `Move to ${targetLabel}` : 'Move')}
                </button>
              </div>
              <p className="mt-2 text-[12px] text-mute">{past ? 'That time has already passed. Pick a later one.' : busyDays.size ? 'A dot marks a day with a scheduled post.' : ''}</p>
            </div>
          )}

          {panel === 'photo' && photos && (
            <PhotoPicker photos={photos} current={post.image} onPick={u => { setPhoto(post.id, u); setPanel(null); }} onClose={() => setPanel(null)} />
          )}

          {row && row.measured && (
            <div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-5 gap-y-4">
                {([['Impressions', row.impressions], ['Reactions', row.reactions], ['Comments', row.comments], ['Profile views', row.profileViewsKnown === false ? null : row.profileViews]] as const).map(([k, v]) => (
                  <div key={k} className="stat !py-0.5 !pl-3.5"><div className="numeral text-[28px]">{v == null ? <span aria-label="Not reported">–</span> : fmtInt(v)}</div><div className="text-[12.5px] text-mute mt-1.5">{k}</div></div>
                ))}
              </div>
              <p className="mt-3 text-[12.5px] text-mute">
                {[captured ? `Updated ${captured.day}, ${captured.time} ${m.theme.tzLabel}` : '', row.reached ? `Reached ${fmtInt(row.reached)} people` : '', row.outPct != null ? `${row.outPct}% outside your network` : '',
                  m.slug === 'swishdm-live' && row.inboundDms != null ? `${row.inboundDms} buyer ${row.inboundDms === 1 ? 'conversation' : 'conversations'} from this post` : '',
                  row.icp && m.content.icp ? `${row.icp.n} of ${row.icp.of} who engaged ${m.content.icp.mode === 'owners' ? 'own a store' : 'fit your buyer'}` : '']
                  .filter(Boolean).join(' · ')}
                {' '}<button className="link !text-[12.5px]" onClick={() => { onClose(); go('content'); }}>All post numbers <ArrowRight size={12} /></button>
              </p>
            </div>
          )}
          {s === 'live' && (!row || !row.measured) && <p className="text-[13px] text-mute">LinkedIn numbers for this post are not in yet.</p>}

          {branded ? <div className="review-inner">
            {!editing && <PreviewToolbar post={post} d={d} phone={phone} editing={editing}/>}
            <div className="review-card">{card}</div>
          </div> : card}

          {m.reviewMode && m.theme.mode !== 'buffer' && (
            <dl className="grid grid-cols-[minmax(0,1fr)] sm:grid-cols-2 gap-x-6 gap-y-3 pt-4 border-t hair">
              {post.source && <div><dt className="text-[12px] text-mute">Where it came from</dt><dd className="text-[14px] text-ink mt-0.5">{post.source}{post.sourceUrl && <a className="link !text-[13px] block mt-1" href={post.sourceUrl} target="_blank" rel="noopener noreferrer">{sourceLinkLabel(post.sourceUrl)}</a>}</dd></div>}
              {post.topic && <div><dt className="text-[12px] text-mute">Topic</dt><dd className="text-[14px] text-ink mt-0.5">{post.topic}</dd></div>}
              <div><dt className="text-[12px] text-mute">Format</dt><dd className="text-[14px] text-ink mt-0.5">{[post.format, post.angle].filter(Boolean).join(' · ')}</dd></div>
            </dl>
          )}
        </div>
        <aside className={branded ? "review-sidebar" : "min-w-0 hair max-lg:pt-6 max-lg:border-t lg:border-l lg:pl-8 lg:sticky lg:top-6 self-start"}>
          <Comments key={post.id} post={post} m={m} discussion={branded ? d : undefined} onLine={branded ? d.setLine : setLine}
            focusNote={branded ? d.focusNote : focusNote} onFocused={branded ? d.clearFocus : clearFocus} />
        </aside>
        {dock && !d.chat && <div className="schedule-dock">{actions}</div>}
      </div>
    </Sheet>
  );
}
