import { useState } from 'react';
import { ArrowUpRight, Check, Columns2, GalleryVerticalEnd, Image, LayoutGrid, MessageCircle, PlayCircle, Undo2 } from 'lucide-react';
import { dayKey, fmtDay, fmtWeekday, fmtWhen, type Post, type PostStatus } from '../data/model';
import { useNav } from '../ui/nav';
import { useLocal } from '../data/store';
import { feedbackFor, formatOf } from '../data/overview';
import { LinkedInPost } from '../ui/LinkedInPost';
import { LmTag, Thumb } from '../ui/kit';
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
function ReadingList({ posts }: { posts: Post[] }) {
  const { model: m, openPost } = useNav();
  const { statusOf, canAct } = useLocal();
  return (
    <ul className="reading-list">
      {posts.map(p => {
        const date = p.scheduledAt && dayKey(p.scheduledAt, m.theme.tz);
        const intro = p.body.trim().split(/\n+/)[0] || p.hook;
        return <li key={p.id}>
          <button className="read-item" data-testid="pipe-card" onClick={() => openPost(p.id)}>
            {date && <time className="read-day" dateTime={date}>
              <b>{Number(date.slice(-2))}</b>
              <span>{fmtWeekday(date)} <br/>{fmtDay(date).split(' ')[1]}</span>
            </time>}
            <span className="read-body">
              <strong>{p.title}</strong>
              {intro !== p.title && <span>{intro}</span>}
            </span>
            {p.image && <Thumb src={p.image} text={p.hook} size={64} rounded={8}/>}
          </button>
          <div className="read-meta">
            <span>{p.format}{p.isLeadMagnet && <LmTag/>}</span>
            <PostDate post={p} status={statusOf(p)} />
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => openPost(p.id, canAct)}>{canAct ? 'Edit' : 'Open'}</button>
        </li>;
      })}
    </ul>
  );
}

function Gallery({ posts }: { posts: Post[] }) {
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
        return <li key={p.id}>
          <button className="gallery-post" data-testid="pipe-card" onClick={() => status === 'needs_ok' ? openFocus(p.id, posts.map(item => item.id)) : openPost(p.id)}>
            <Thumb src={p.image} text={p.hook} size="fill" rounded={15} />
            <span className="gallery-tags">
              {kind !== 'Text' && <Icon size={14}/>} {p.format}
              {p.isLeadMagnet && <LmTag/>}
              {note && <span className="open-note"><MessageCircle size={12}/>{note.mentioned ? 'Mentioned you' : note.open}</span>}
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
  const [pairs, setPairs] = useState(false);
  const list = m.posts.filter(p => !leadMagnetsOnly || p.isLeadMagnet);
  const categories: [PostStatus, string][] = rise
    ? [['scheduled', 'Scheduled'], ['buffer', 'In the buffer']]
    : [['needs_ok', "Needs your team’s OK"], ['approved', 'Approved'], ['scheduled', 'Scheduled']];
  const sections = categories.map(([id, label]) => ({ id, label, items: list.filter(p => statusOf(p) === id) }));
  const current = sections.find(g => g.id === tab) || sections.find(g => g.items.length) || sections[0];
  const items = current.items;
  if (current.id === 'scheduled') items.sort((a, b) => (a.scheduledAt || '9').localeCompare(b.scheduledAt || '9'));
  const showPairs = pairs && current.id === 'needs_ok';
  const toggle = (value: boolean) => {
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
              onClick={() => { setTab(id); setPairs(false); track('expand', null, { which: 'posts:' + id }); }}>
              {label}<span>{items.length}</span>
            </button>
          ))}
        </div>
        {current.id === 'needs_ok' && (items.length > 0 || showPairs) && (
          <div className="seg" role="group" aria-label="Review layout">
            <button aria-pressed={!showPairs} onClick={() => toggle(false)}><LayoutGrid size={14}/> Covers</button>
            <button aria-pressed={showPairs} onClick={() => toggle(true)}><Columns2 size={14}/> Side by side</button>
          </div>
        )}
      </div>
      {showPairs ? <Pairs posts={items}/> :
        !items.length ? <div className="board-empty">No posts in this section. <button className="board-link" onClick={() => go('content')}>View published posts <ArrowUpRight size={15}/></button></div>
        : rise ? <ReadingList posts={items}/> : <Gallery posts={items}/>}
    </section>
  );
}
