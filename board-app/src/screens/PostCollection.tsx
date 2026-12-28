import { useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, Check, Columns2, CopyCheck, GalleryVerticalEnd, Image, LayoutGrid, MessageCircle, PlayCircle, Undo2 } from 'lucide-react';
import { dayKey, fmtDay, fmtWeekday, fmtWhen, type Post, type PostStatus } from '../data/model';
import { useNav } from '../ui/nav';
import { useLocal } from '../data/store';
import { feedbackFor, formatOf } from '../data/overview';
import { LinkedInPost } from '../ui/LinkedInPost';
import { LmTag, Thumb, useIsPhone } from '../ui/kit';
import { TimeEdit, useCanRetime } from '../ui/TimeEdit';
import { track } from '../data/track';

function PostDate({ post, status }: { post: Post; status: PostStatus }) {
  const { model: m } = useNav();
  const canRetime = useCanRetime();
  const at = post.scheduledAt;
  if (!at) return status === 'scheduled' ? <>Time being set</> : null;
  const { day, time } = fmtWhen(at, m.theme.tz);
  const text = time + ' ' + m.theme.tzLabel;
  return <span className="post-date">
    {Date.parse(at) < m.asOf.getTime() && status === 'scheduled' && <b>Not out yet</b>}
    {m.theme.edition !== 'rise' && day}
    {canRetime(post, status) ? <TimeEdit id={post.id} at={at} text={text} tight /> : text}
  </span>;
}

/** The buffer is a reading list. A text-only post has no artificial thumbnail. */
function ReadingList({ posts, full }: { posts: Post[]; full: boolean }) {
  const { model: m, openPost } = useNav();
  const { statusOf, canAct, local, me, isResolved } = useLocal();
  const feedback = feedbackFor([...m.comments, ...local.comments], isResolved, m.mentionables.find(x => x.email === me?.toLowerCase())?.label);
  return (
    <ul className="reading-list">
      {posts.map(p => {
        const date = p.scheduledAt && dayKey(p.scheduledAt, m.theme.tz);
        const note = feedback.get(p.id);
        const intro = p.body.trim().split(/\n+/)[0] || p.hook;
        return <li key={p.id} className={full ? 'expanded-post' : undefined}>
          <button className="read-item" data-testid="pipe-card" onClick={() => openPost(p.id)}>
            {date && <time className="read-day" dateTime={date}>
              <b>{Number(date.slice(-2))}</b>
              <span>{fmtWeekday(date)} <br/>{fmtDay(date).split(' ')[1]}</span>
            </time>}
            <span className="read-body">
              <strong>{p.title}</strong>
              {!full && intro !== p.title && <span>{intro}</span>}
            </span>
            {p.image && <Thumb src={p.image} text={p.hook} size={64} rounded={8}/>}
          </button>
          <div className="read-meta">
            <span>{p.format}{p.isLeadMagnet && <LmTag/>}
              {note && <button className="open-note" onClick={() => openPost(p.id, false, true)} aria-label={'Open comments on ' + p.title}>
                <MessageCircle size={13}/> {note.mentioned ? 'Mentioned you' : note.open}
              </button>}
            </span>
            <PostDate post={p} status={statusOf(p)} />
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => openPost(p.id, canAct)}>{canAct ? 'Edit' : 'Open'}</button>
          {full && <p className="reading-text"><span>{p.body.trim() || p.hook}</span></p>}
        </li>;
      })}
    </ul>
  );
}

type Selection = { ids: string[]; toggle: (id: string) => void };

function Gallery({ posts, selection }: { posts: Post[]; selection?: Selection }) {
  const { model: m, openPost, openFocus } = useNav();
  const { statusOf, local, me, isResolved } = useLocal();
  const threads = feedbackFor([...m.comments, ...local.comments], isResolved, m.mentionables.find(x => x.email === me?.toLowerCase())?.label);
  return (
    <ul className="cover-grid">
      {posts.map(p => {
        const status = statusOf(p);
        const note = threads.get(p.id);
        const kind = formatOf(p);
        const Icon = kind === 'Video' ? PlayCircle : kind === 'Carousel' ? GalleryVerticalEnd : Image;
        const chosen = selection?.ids.includes(p.id);
        const open = () => {
          if (selection) selection.toggle(p.id);
          else if (status === 'needs_ok') openFocus(p.id, posts.map(item => item.id));
          else openPost(p.id);
        };
        return <li key={p.id}>
          <button className="gallery-post" data-testid="pipe-card" aria-pressed={chosen}
            disabled={selection?.ids.length === 2 && !chosen} onClick={open}>
            <Thumb src={p.image} text={p.hook} size="fill" rounded={15} />
            {selection && <span className="pair-check">{chosen && <Check size={17} strokeWidth={3}/>}</span>}
            <span className="gallery-tags">
              {kind !== 'Text' && <Icon size={14}/>} {p.format}
              {p.isLeadMagnet && <LmTag/>}
              {note && <span className="open-note"><MessageCircle size={12}/>{note.mentioned ? 'Mentioned you' : note.requested ? 'Changes requested' : note.open}</span>}
            </span>
            <strong>{p.title}</strong>
          </button>
          <PostDate post={p} status={status} />
        </li>;
      })}
    </ul>
  );
}

/** Keep each reviewed post in its original position while reading the pair. */
function Pairs({ posts }: { posts: Post[] }) {
  const { model: m, openFocus, openPost } = useNav();
  const { canApprove, approve, unapprove, statusOf, local } = useLocal();
  const [ids] = useState(() => new Set(posts.map(p => p.id)));
  const pairPosts = m.posts.filter(p => ids.has(p.id) && (statusOf(p) === 'needs_ok' || statusOf(p) === 'approved'));
  return (
    <div className="pair-grid">
      {pairPosts.map(p => {
        const done = statusOf(p) === 'approved';
        const review = () => openFocus(p.id, pairPosts.map(item => item.id));
        return <div key={p.id} className="review-pair" data-testid="pipe-card">
          <div className="pair-head">
            <h3>{p.title}</h3>
            {done ? <div className="queue-receipt" role="status"><Check size={16}/> Approved
              {local.approved[p.id] && <button onClick={() => unapprove(p.id)} aria-label={'Undo approval for ' + p.title}><Undo2 size={15}/></button>}
            </div> : <>
              <button className="board-link" onClick={review}>Review <ArrowUpRight size={14}/></button>
              {canApprove && <button className="btn btn-primary btn-sm" onClick={() => approve(p.id)}>Approve</button>}
            </>}
          </div>
          <LinkedInPost model={m} post={p} changes notes={!done} onLineMarker={done ? () => openPost(p.id) : review}/>
        </div>;
      })}
    </div>
  );
}

export function PostCollection({ leadMagnetsOnly }: { leadMagnetsOnly: boolean }) {
  const { model: m, go } = useNav();
  const { statusOf } = useLocal();
  const rise = m.theme.edition === 'rise';
  const [tab, setTab] = useState<PostStatus>();
  const phone = useIsPhone();
  const [full, setFull] = useState(false);
  const [pairs, setPairs] = useState(false);
  const [picked, setPicked] = useState<string[]>();
  const pickButton = useRef<HTMLButtonElement>(null);
  const list = m.posts.filter(p => !leadMagnetsOnly || p.isLeadMagnet);
  const categories: [PostStatus, string][] = rise
    ? [['scheduled', 'Scheduled'], ['buffer', 'In the buffer']]
    : [['needs_ok', "Needs your team’s OK"], ['approved', 'Approved'], ['scheduled', 'Scheduled']];
  const sections = categories.map(([id, label]) => ({ id, label, items: list.filter(p => statusOf(p) === id) }));
  const current = sections.find(g => g.id === tab) || sections.find(g => g.items.length) || sections[0];
  const items = current.items;
  if (current.id === 'scheduled') items.sort((a, b) => (a.scheduledAt || '9').localeCompare(b.scheduledAt || '9'));
  const canCompare = !phone && current.id === 'needs_ok';
  const showPairs = canCompare && pairs;
  const choosing = canCompare && !!picked && !pairs;
  const selected = (picked ?? []).filter(id => items.some(p => p.id === id));
  const choose = (id: string) => setPicked(selected.includes(id) ? selected.filter(i => i !== id) : [...selected, id]);
  const toggle = (value: boolean, ids?: string[]) => {
    setPicked(ids);
    if (choosing) {
      pickButton.current?.focus({ preventScroll: true });
      pickButton.current?.scrollIntoView({ block: 'start' });
    }
    setTab(current.id);
    setPairs(value);
    track('expand', null, { which: value ? 'posts:pairs' : 'posts:covers' });
  };
  return (
    <section className="post-collection">
      <div className="collection-tools">
        <div role="group" aria-label="Post status" className="status-tabs">
          {sections.map(({ id, label, items }) => (
            <button key={id} aria-pressed={current.id === id}
              onClick={() => { setTab(id); setPairs(false); setPicked(undefined); track('expand', null, { which: 'posts:' + id }); }}>
              {label}<span>{items.length}</span>
            </button>
          ))}
        </div>
        {rise && items.length > 0 && <button className="board-link" aria-pressed={full} onClick={() => setFull(!full)}>
          <BookOpen size={16}/> {full ? 'Show openings' : 'Read full posts'}
        </button>}
        {canCompare && (items.length > 0 || showPairs) && (
          <div className="seg" role="group" aria-label="Review layout">
            <button aria-pressed={!showPairs && !choosing} onClick={() => toggle(false)}><LayoutGrid size={14}/> Covers</button>
            <button aria-pressed={showPairs && !picked} onClick={() => toggle(true)}><Columns2 size={14}/> Side by side</button>
            {(items.length >= 2 || picked) && <button ref={pickButton} aria-pressed={!!picked} onClick={() => toggle(false, [])}>
              <CopyCheck size={14}/> {showPairs && picked ? 'Change pair' : 'Pick two'}
            </button>}
          </div>
        )}
      </div>
      {choosing && <div className="choose-pair">
        <span role="status">{['Choose two covers to compare', 'Choose one more cover', 'Two posts selected'][selected.length]}</span>
        <button className="board-link" onClick={() => toggle(false)}>Cancel</button>
        <button className="btn btn-primary btn-sm" disabled={selected.length !== 2} onClick={() => toggle(true, selected)}>Compare posts</button>
      </div>}
      {showPairs ? <Pairs key={picked ? 'chosen' : 'all'} posts={picked ? items.filter(p => picked.includes(p.id)) : items}/> :
        !items.length ? <div className="board-empty">No posts in this section. <button className="board-link" onClick={() => go('content')}>View published posts <ArrowUpRight size={15}/></button></div>
        : rise ? <ReadingList posts={items} full={full}/> : <Gallery posts={items} selection={choosing ? { ids: selected, toggle: choose } : undefined}/>}
    </section>
  );
}
