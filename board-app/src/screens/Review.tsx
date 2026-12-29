import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleDashed, Clock3, Image, Link2, ListChecks, MessageCircle, MessageSquareText, Monitor, PenLine, Play, Smartphone, Undo2, X } from 'lucide-react';
import type { Model, Post } from '../data/model';
import { feedbackFor, formatOf } from '../data/overview';
import { nextInReview, reviewState, type ReviewState } from '../data/feedback';
import { plural } from '../data/copy';
import { useLocal } from '../data/store';
import { LinkedInPost } from '../ui/LinkedInPost';
import { Comments } from '../ui/Comments';
import { DiscussionTabs } from '../ui/discussion';
import { useDiscussion } from '../ui/useDiscussion';
import { Thumb, useIsPhone, useMedia } from '../ui/kit';
import { Why } from './Focus';
import logo from '../brand/swish.png';

type Props = { m: Model; startId?: string; subset?: string[]; onClose: () => void; onPost: (id: string | null) => void };
const labels = { approved: 'Approved', requested: 'Changes requested', later: 'Later', pending: 'To review', unavailable: 'No longer in review' };
const icons = { approved: CheckCircle2, requested: MessageSquareText, later: Clock3, pending: CircleDashed, unavailable: CircleDashed };

function Status({ state }: { state: ReviewState }) {
  const Icon = icons[state];
  return <span className="decision" data-state={state}><Icon size={14}/>{labels[state]}</span>;
}

function ReviewCard({ post, children, approve, later, enabled }: {
  post: Post; children: React.ReactNode; approve: () => void; later: () => void; enabled: boolean;
}) {
  const x = useMotionValue(0);
  const opacity = useTransform(x, [-120, -10, 10, 120], [1, 0, 0, 1]);
  const [right, setRight] = useState(false);
  // The native carousel and the video scrubber own their horizontal gestures.
  const swipe = enabled && !post.videoUrl && post.images.length < 2;
  return <motion.div className="review-card" data-testid="swipe-card" style={{ x }}
    drag={swipe ? 'x' : false} dragSnapToOrigin dragElastic={0.7} dragDirectionLock
    onDrag={(_, info) => setRight(info.offset.x > 0)}
    onDragEnd={(_, info) => {
      if (!swipe) return;
      if (info.offset.x > 110) approve();
      else if (info.offset.x < -110) later();
    }}>
    {children}
    {swipe && <motion.div className="swipe-label" style={{ opacity }} aria-hidden><b>{right ? 'Approve' : 'Later'}</b></motion.div>}
  </motion.div>;
}

export function Review({ m, startId, subset, onClose, onPost }: Props) {
  const { approve, unapprove, canApprove, local, statusOf, isResolved, toast, feedbackDrafts } = useLocal();
  const [snapshot] = useState(() => m.posts.filter(p => statusOf(p) === 'needs_ok' && (!subset || subset.includes(p.id))));
  const current = new Map(m.posts.map(p => [p.id, p]));
  const queue = snapshot.map(p => current.get(p.id) || p);
  const [idx, setIdx] = useState(() => Math.max(0, queue.findIndex(p => p.id === startId)));
  const [summary, setSummary] = useState(!queue.length);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState<{ id: string; prior: ReviewState }>();
  const [later, setLater] = useState<Set<string>>(() => new Set());
  const [receipt, setReceipt] = useState<{ id: string; action: 'approved' | 'requested' | 'later' }>();
  const [error, setError] = useState('');
  const phone = useIsPhone();
  const stacked = useMedia('(max-width: 935px)');
  const picker = useRef<HTMLDialogElement>(null);
  // The toolbar sets a reading preference for the batch. "…more" and links
  // from the comments expand just the current post.
  const [fullBatch, setFullBatch] = useState(false);
  const [phoneWidth, setPhoneWidth] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const full = fullBatch || expanded;
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const post = queue[idx];
  const layout = useRef<HTMLDivElement>(null);
  const reveal = () => setExpanded(true);
  const d = useDiscussion(post?.id || '', layout, false, reveal);
  const all = [...m.comments, ...local.comments];
  const feedback = feedbackFor(all, isResolved);
  const states = queue.map(p => p.id === saving?.id ? saving.prior : reviewState(current.get(p.id), statusOf, !!feedback.get(p.id)?.requested, later.has(p.id)));
  const count = (s: ReviewState) => states.filter(x => x === s).length;
  const handled = count('approved') + count('requested');
  const state = states[idx];
  const waiting = all.some(c => c.ref === post?.id && c.id.startsWith('tmp-'));
  const locked = !!saving || editing || waiting;
  const eligible = canApprove && state !== 'approved' && state !== 'unavailable';
  const requesting = !!d.draft.request && eligible;
  const actionable = !locked && eligible && !requesting;
  const firstLeft = states.findIndex(s => s === 'pending' || s === 'later');
  const visible = !summary && !!post;

  useEffect(() => { onPost(visible ? post.id : null); }, [visible, post?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.focus({ preventScroll: true });
    return () => { document.body.style.overflow = overflow; opener?.focus({ preventScroll: true }); };
  }, []);
  useEffect(() => {
    if (!panel.current?.contains(document.activeElement)) panel.current?.focus({ preventScroll: true });
  }, [idx, summary]);

  const pick = () => {
    const dialog = picker.current;
    if (!dialog) return;
    dialog.showModal();
    const current = dialog.querySelector<HTMLButtonElement>('[aria-current="step"]');
    current?.focus({ preventScroll: true });
    current?.scrollIntoView({ block: 'center', behavior: 'instant' });
  };
  const show = (i: number) => {
    if (i < 0 || i >= queue.length) return;
    picker.current?.close();
    if (i !== idx) setExpanded(false);
    setError(''); setSummary(false); setIdx(i); setEditing(false);
    d.setChat(false); d.setTab('comments');
  };
  const advance = (action: 'approved' | 'requested' | 'later') => {
    setReceipt({ id: post.id, action });
    if (action === 'later') setLater(s => new Set(s).add(post.id));
    const next = nextInReview(states, idx);
    if (next < 0) setSummary(true);
    else show(next);
  };
  const accept = async () => {
    if (!actionable) return;
    setSaving({ id: post.id, prior: state }); setError('');
    const ok = await approve(post.id);
    setSaving(undefined);
    if (ok) advance('approved');
    else setError('Approval didn’t save. This post is still waiting.');
  };
  const undo = async (id: string) => {
    if (locked || !local.approved[id] || !canApprove) return;
    setSaving({ id, prior: 'approved' }); setError('');
    const ok = await unapprove(id);
    setSaving(undefined);
    if (ok) {
      setLater(s => { const next = new Set(s); next.delete(id); return next; });
      setReceipt(undefined); show(queue.findIndex(p => p.id === id));
    } else setError('Couldn’t undo the approval. Try again.');
  };
  const skip = () => {
    if (locked) return;
    if (state === 'approved' || state === 'unavailable' || state === 'requested') {
      const next = nextInReview(states, idx);
      if (next < 0) setSummary(true); else show(next);
    } else advance('later');
  };
  const request = () => {
    if (actionable) d.compose({ request: true });
  };
  const copy = async () => {
    const url = new URL(location.href);
    for (const key of [...url.searchParams.keys()]) if (key !== 'k' && key !== 'board') url.searchParams.delete(key);
    url.searchParams.set('view', 'posts'); url.searchParams.set('review', post.id);
    try { await navigator.clipboard.writeText(url.toString()); toast('Review link copied'); }
    catch { window.prompt('Copy this review link', url.toString()); }
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (picker.current?.open) return;
      const el = e.target as HTMLElement;
      if (e.key === 'Tab' && panel.current) {
        const list = [...panel.current.querySelectorAll<HTMLElement>('a[href],button:enabled,textarea,input,select,video[controls]')].filter(x => x.offsetParent);
        const first = list[0], last = list.at(-1);
        if (e.shiftKey && (el === first || el === panel.current)) { e.preventDefault(); last?.focus(); }
        if (!e.shiftKey && el === last) { e.preventDefault(); first?.focus(); }
      }
      if (e.defaultPrevented || e.isComposing || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (el.matches('textarea,input,select,[contenteditable=true]')) {
        if (e.key === 'Escape' && el.getAttribute('aria-expanded') !== 'true') panel.current?.focus();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (editing) return;
        if (stacked && d.chat) d.setChat(false); else if (summary && queue.length) show(idx); else onClose();
        return;
      }
      if (!visible || locked || el.closest('video,[data-testid="slides"],[role="listbox"]')) return;
      switch (e.key.toLowerCase()) {
        case 'a': void accept(); break;
        case 'n': request(); break;
        case 'c': d.compose(); break;
        case 'e': if (eligible) { d.setArt(false); d.setChat(false); setEditing(true); } break;
        case 'arrowleft': show(idx - 1); break;
        case 'arrowright': if (idx < queue.length - 1) show(idx + 1); else setSummary(true); break;
        default: return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const format = post && formatOf(post);
  const hasMedia = post && !!(post.image || post.videoUrl);
  const readAs = (showAll: boolean) => {
    setExpanded(false);
    setFullBatch(showAll);
    d.setArt(false);
    panel.current?.querySelector('.review-preview')?.scrollTo({ top: 0 });
  };
  const jumpMedia = () => {
    d.setArt(!d.art);
    panel.current?.querySelector('.review-preview')?.scrollTo({ top: 0 });
  };
  const previous = receipt && queue.findIndex(p => p.id === receipt.id);
  const banner = error ? <span role="alert" className="review-error">{error}</span> :
    receipt && previous != null && previous >= 0 && states[previous] === receipt.action ? (
      <div className="last-action" role="status">
        {phone && <span>Post {previous + 1}</span>}<Status state={receipt.action}/>
        {receipt.action === 'approved' && local.approved[receipt.id] ?
          <button disabled={locked} onClick={() => void undo(receipt.id)}><Undo2 size={14}/> Undo</button> :
          <button disabled={locked} onClick={() => show(previous)}>View post</button>}
      </div>
    ) : null;
  return <motion.div className="post-review" role="dialog" aria-label="Review posts" aria-modal tabIndex={-1} data-testid="focus" ref={panel}
    initial={{opacity: 0, y: reduce ? 0 : 8}} animate={{opacity: 1, y: 0}} exit={{opacity: 0}}
    transition={{duration: 0.18, ease: [0.23,1,0.32,1]}}>
    <header className="review-top">
      <div className="review-brand"><img alt="SwishDM" src={logo}/><span>Post review</span></div>
      {visible && <div className="review-nav">
        <button disabled={locked || idx === 0} onClick={() => show(idx - 1)} aria-label="Previous post"><ChevronLeft size={17}/></button>
        <button className="review-picker" onClick={pick} disabled={locked} aria-haspopup="dialog" title="Choose a post">
          <span aria-live="polite" data-testid="focus-counter">Post {idx + 1} of {queue.length}
            {phone && <span className="phone-progress" aria-hidden>
              {queue.map((p,i) => <i key={p.id} data-state={states[i]} data-current={i === idx}/>)}
            </span>}
          </span>
          <ChevronDown size={15}/>
        </button>
        <button disabled={locked} onClick={() => idx + 1 < queue.length ? show(idx + 1) : setSummary(true)}
          aria-label={idx + 1 < queue.length ? 'Next post' : 'Show summary'}><ChevronRight size={17}/></button>
      </div>}
      <div className="review-menu">
        {visible && <>
          <button className="review-tool" onClick={copy} aria-label="Copy a link to this review" data-testid="focus-copy-link"><Link2 size={17}/><span>Copy link</span></button>
          <button className="review-tool" disabled={locked} aria-label="Summary" onClick={() => setSummary(true)}><ListChecks size={18}/><span>Summary</span></button>
        </>}
        <button className="review-close" aria-label="Close review" onClick={onClose}><X size={18}/></button>
      </div>
    </header>
    {visible ? <>
      <DiscussionTabs d={d} details/>
      {phone && d.chat && <button className="thread-origin" onClick={() => d.setChat(false)} aria-label={'Back to preview of ' + post.title}>
        <Thumb key={post.id} src={post.image} text={post.hook} size={40} rounded={8}/>
        <strong className="clamp-2">{post.title}</strong><ChevronRight size={17}/>
      </button>}
      <dialog ref={picker} className="review-queue" aria-label="Choose a post"
        onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <nav className="review-rail" aria-label="Drafts in review">
          <div className="batch-progress">
            <h2>{subset ? 'This batch' : 'Review queue'}</h2>
            <button className="review-close" aria-label="Close queue" onClick={() => picker.current?.close()}><X size={17}/></button>
            <p><span>{handled} of {queue.length} reviewed</span>{count('later') > 0 && <span>{count('later')} later</span>}</p>
            <div className="batch-meter" aria-hidden>{queue.map((p,i) => <i key={p.id} data-state={states[i]}/>)}</div>
          </div>
          <div className="batch-items scroll-quiet">
            {queue.map((p,i) => {
              const info = feedback.get(p.id);
              return <button key={p.id} disabled={locked} onClick={() => show(i)} aria-current={i === idx ? 'step' : undefined}
                aria-label={'Post ' + (i + 1) + ', ' + p.title + ', ' + labels[states[i]]}>
                <div className="rail-art"><Thumb src={p.image} text={p.hook} size="fill" rounded={7}/></div>
                <span className="rail-overview"><strong className="clamp-2">{p.title}</strong>
                  <span>{states[i] === 'pending' ? p.format : <Status state={states[i]}/>}
                    {info && <span className="note-count"><MessageCircle size={12}/> {info.open}</span>}
                    {feedbackDrafts.get(p.id)?.text && i !== idx && <span>Unsent</span>}
                  </span>
                </span>
              </button>;
            })}
          </div>
          {firstLeft >= 0 && count('later') > 0 && <button className="rail-summary" disabled={locked}
            onClick={() => show(states.indexOf('later'))}>Revisit later posts <ArrowRight size={16}/></button>}
        </nav>
      </dialog>
      <div ref={layout} className="review-layout" data-chat={d.chat} data-edit={editing}>
        <section className="review-preview scroll-quiet" data-art={d.art && !editing} data-narrow={!phone && phoneWidth && !d.art && !editing} key={post.id} aria-label="LinkedIn preview">
          <div className="review-inner">
            <div className="preview-tools">
              {editing || d.art ? <span>{editing ? 'Edit post' : post.format}</span> :
                <div className="preview-mode" role="group" aria-label="LinkedIn preview">
                  <button aria-pressed={!full} onClick={() => readAs(false)} aria-label="Feed preview">
                    <span className="network-mark" aria-hidden>in</span><span>Feed<span className="mode-long"> preview</span></span>
                  </button>
                  <button aria-pressed={full} onClick={() => readAs(true)} title="Keep the full text open for this batch">Full post</button>
                </div>}
              {!phone && !editing && !d.art && <button onClick={() => {
                setPhoneWidth(!phoneWidth);
                panel.current?.querySelector('.review-preview')?.scrollTo({ top: 0 });
              }} data-testid="preview-width" title={phoneWidth ? 'Show at desktop width' : 'Show at phone width'}>
                {phoneWidth ? <><Monitor size={15}/> Desktop</> : <><Smartphone size={15}/> Phone</>}
              </button>}
              {hasMedia && !editing && <button onClick={jumpMedia}>{d.art ? <ArrowLeft size={14}/> : post.videoUrl ? <Play size={14}/> : <Image size={14}/>}
                {d.art ? 'Back to post' : format === 'Video' ? 'Watch video' : format === 'Carousel' ? 'View slides' : 'View image'}</button>}
              {eligible && !editing && <button disabled={locked} onClick={() => { d.setArt(false); setEditing(true); }} data-testid="focus-edit"><PenLine size={15}/> Edit <kbd>E</kbd></button>}
            </div>
            <ReviewCard post={post} approve={accept} later={skip} enabled={phone && !reduce && actionable && !d.chat && !d.art}>
              <LinkedInPost post={post} model={m} notes={!editing} editing={editing} onEditDone={() => setEditing(false)}
                feed={{ full, reveal, art: d.art }}
                active={d.active} changes onLineMarker={d.openThread} onAnnotate={i => d.note(post, i)} onMedia={d.media}/>
            </ReviewCard>
          </div>
        </section>
        <aside className="review-sidebar">
          <Comments key={post.id} post={post} m={m} discussion={d} onLine={d.setLine} focusNote={d.focusNote} onFocused={d.clearFocus}
            details={<Why post={post}/>} onRequested={eligible ? () => advance('requested') : undefined}/>
        </aside>
      </div>
      <footer className="review-dock" data-chat={d.chat}>
        <div className="dock-notice">{banner || <span className="dock-help">{canApprove ? handled + ' of ' + queue.length + ' reviewed' : 'You can read and comment.'}
          {canApprove && <span className="batch-meter" aria-hidden>{queue.map((p,i) => <i key={p.id} data-state={states[i]}/>)}</span>}
        </span>}</div>
        {editing ? <span className="review-hint">Save or cancel your edit in the post.</span> :
          <div className="decision-tools">
            <button className="review-tool" onClick={skip} disabled={locked}>{eligible && state !== 'requested' ? 'Later' : 'Continue'}<ArrowRight size={16}/></button>
            {requesting && <button className="btn btn-outline" disabled={locked} onClick={() => d.update({ request: false })}>Cancel request</button>}
            {eligible && !requesting && <>
              <button className="btn btn-outline" data-testid="focus-notes" onClick={request} disabled={locked}>
                <MessageSquareText size={16}/> Request changes <kbd>N</kbd>
              </button>
              <button className="btn btn-primary" data-testid="focus-approve" onClick={() => void accept()} disabled={locked}>
                <Check size={18}/> {saving ? 'Saving…' : 'Approve'} <kbd>A</kbd>
              </button>
            </>}
            {state === 'approved' && <><Status state="approved"/>{local.approved[post.id] && canApprove && <button className="btn btn-outline" disabled={locked} onClick={() => void undo(post.id)}><Undo2 size={16}/> Undo approval</button>}</>}
            {state === 'unavailable' && <Status state={state}/>}
          </div>}
        <div className="dock-status" role="status">{saving ? 'Saving…' : waiting ? 'Sending…' : d.count > 0 ? plural(d.count, 'open thread') : null}</div>
      </footer>
    </> : <section className="summary-scroll" data-testid="focus-done">
      <div className="batch-recap">
        <div className="recap-top">
          <div><span>Review summary</span>
            <h2>{queue.length ? handled === queue.length ? 'Batch reviewed' : handled + ' of ' + queue.length + ' reviewed' : 'No posts to review'}</h2>
          </div>
          <div className="recap-actions">
            {firstLeft >= 0 && <button className="btn btn-outline" disabled={locked} onClick={() => show(firstLeft)}>Continue review <ArrowRight size={15}/></button>}
            <button className="btn btn-primary" onClick={onClose}>Back to board</button>
          </div>
        </div>
        <div className="recap-totals">
          <span><CheckCircle2 size={18}/>{count('approved')} approved</span>
          <span><MessageSquareText size={17}/>{plural(count('requested'),'change request')}</span>
          <span><Clock3 size={17}/>{count('pending') + count('later')} left</span>
        </div>
        {error && <p role="alert" className="review-error">{error}</p>}
        {queue.map((p,i) => <div key={p.id} className="recap-item">
          <button disabled={locked} onClick={() => show(i)}>
            <Thumb src={p.image} text={p.hook} size={54} rounded={9}/>
            <strong>{p.title}</strong><Status state={states[i]}/>
          </button>
          {canApprove && local.approved[p.id] && <button aria-label={'Undo approval for ' + p.title} disabled={locked} onClick={() => void undo(p.id)}><Undo2 size={15}/> Undo</button>}
        </div>)}
      </div>
    </section>}
  </motion.div>;
}
