import React, { useEffect, useRef, useState } from 'react';
import {
  Expand,
  Globe2,
  MessageSquare,
  Repeat2,
  Send,
  ThumbsUp,
  ArrowDownRight,
  ArrowUpRight,
  Mail,
  FileText,
  Images,
  AlignLeft,
  Image as ImageIcon,
} from 'lucide-react';
import type { JourneyFixture } from '../../../../dev/scan-walkthrough/journey/model';
import { useStory } from '../../context';
import { storageImage, withOriginal } from '../../v2/storageImage';
import { brandPalette, BrandMark } from '../../BrandSlide';
import { contrastInk } from '../../brandColors';
import { cleanCopy, RichText } from '../../RichText';
import { BrandResource } from '../../BrandResource';
import { Avatar } from '../Audience';
import { Glyph } from '../Glyph';
import { shorten } from '../research';
import { Reader } from './Reader';
import { publications, scannedImage, hasLetter, usable } from './data';
import './publishing.css';
import { Poster, Sheet } from '../v22/Art';
import { MovingAttachment } from '../v22/MovingAttachment';
import { isExternal, ownLink, relatedPost } from '../v22/sources';
import { features, reference, excerpt, delivery, type Feature } from '../v22/editorial';
import '../v22/publishing.css';

type Show = (n: React.ReactNode) => void;
function Cover({ open }: { open: () => void }) {
  const p = useStory();
  const [failed, fail] = useState(false);
  const img = scannedImage(p.coverImage, p.slug, 'cover');
  return (
    <button
      className="cover21"
      onClick={open}
      aria-label={'Open ' + p.magnet}
      data-scan-click="resource-open"
    >
      {img && !failed ? (
        <img
          src={storageImage(img, 960)}
          onError={withOriginal(img, () => fail(true))}
          loading="lazy"
          decoding="async"
          alt={p.magnet}
        />
      ) : (
        <Artwork title={p.magnet} page={0} />
      )}
    </button>
  );
}

// Print the approved handout with the publisher’s own color and wordmark.
// A failed remote image doesn't leave a hole in a feed.
function Artwork({ title, page, body }: { title: string; page: number; body?: string }) {
  const p = useStory(),
    pal = brandPalette(p.resource.brand);
  const ink = page ? contrastInk(pal.light) : contrastInk(pal.dark);
  const ground = page ? pal.light : pal.dark;
  const color = page ? pal.textOnLight : pal.textOnDark;
  const long = title.length > 74;
  return (
    <span
      className={'art21 ' + (page ? 'inner21' : 'front21')}
      style={{ backgroundColor: ground, color: ink }}
    >
      <span className="imprint21">
        <BrandMark ground={ground} height={22} />
        {page > 0 && <span>{String(page + 1).padStart(2, '0')}</span>}
      </span>
      {!page && (
        <svg className="score21" viewBox="0 0 600 235" aria-hidden="true" preserveAspectRatio="none">
          {Array.from({ length: 41 }, (_, i) => (
            <path
              key={i}
              d={
                'M -12 ' +
                (160 + i * 3.1) +
                ' C 180 ' +
                (160 - i * 2.6) +
                ' 204 ' +
                (255 - i * 1.8) +
                ' 352 ' +
                (123 + i * 2.1) +
                ' S 496 ' +
                (-70 + i * 5) +
                ' 622 ' +
                (114 + i * 1.7)
              }
              stroke={color}
              strokeWidth={1.7}
              fill="none"
            />
          ))}
        </svg>
      )}
      <b
        style={{
          fontSize:
            (page ? (long ? 5.1 : 6.9) : Math.min(10.2, Math.max(5.45, 61 / Math.sqrt(title.length + 2)))) +
            'cqw',
        }}
      >
        {cleanCopy(title)}
      </b>
      {page > 0 && body && <span className="sheetCopy21">{shorten(cleanCopy(body), long ? 142 : 181)}</span>}
      {page > 0 && (
        <span className="enlarge21" style={{ color }}>
          Read full page <ArrowUpRight size={15} />
        </span>
      )}
    </span>
  );
}
function Document({ show, illustrated }: { show: Show; illustrated?: boolean }) {
  const { slides } = useStory();
  const [page, setPage] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const pages = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = pages.current;
    if (illustrated && host?.contains(document.activeElement)) {
      host.querySelector<HTMLButtonElement>('button[aria-hidden="false"]')?.focus({ preventScroll: true });
    }
  }, [page, illustrated]);
  const move = (d: number) => setPage((i) => Math.max(0, Math.min(slides.length - 1, i + d)));
  return (
    <div
      className="doc21"
      role="region"
      aria-label="LinkedIn document"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') move(-1);
        else if (e.key === 'ArrowRight') move(1);
        else if (e.key === 'Home') setPage(0);
        else if (e.key === 'End') setPage(slides.length - 1);
        else return;
        e.preventDefault();
      }}
      onTouchStart={(e) => {
        const t = e.touches[0];
        start.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
      }}
      onTouchEnd={(e) => {
        const t = e.changedTouches[0],
          s = start.current;
        start.current = null;
        if (!s || !t) return;
        const x = t.clientX - s.x;
        if (Math.abs(x) > 39 && Math.abs(x) > Math.abs(t.clientY - s.y) * 1.4) move(x > 0 ? -1 : 1);
      }}
      onTouchCancel={() => {
        start.current = null;
      }}
    >
      <div ref={pages} className="leaves21" style={{ transform: 'translate3d(' + -100 * page + '%,0,0)' }}>
        {slides.map((s, i) => (
          <button
            key={i}
            tabIndex={page === i ? 0 : -1}
            aria-hidden={page !== i}
            aria-label={'Read page ' + (i + 1) + ', ' + s.title}
            data-scan-click="slide-expand"
            onClick={() =>
              show(
                <>
                  <h3>{s.title}</h3>
                  <RichText text={s.body} />
                  {s.points?.map((line, j) => (
                    <p key={j}>{line}</p>
                  ))}
                  {s.note && <p>{s.note}</p>}
                </>,
              )
            }
          >
            {illustrated ? <Sheet page={i} /> : <Artwork page={i} title={s.title} body={s.body} />}
          </button>
        ))}
      </div>
      <div className="paginate21">
        <button
          aria-label="Previous slide"
          disabled={page === 0}
          onClick={() => move(-1)}
          data-scan-click="post-prev"
        >
          <Glyph name="back" />
        </button>
        <span aria-live="polite">
          {page + 1} / {slides.length}
        </span>
        <div aria-hidden="true">
          <i style={{ transform: 'scaleX(' + (page + 1) / slides.length + ')' }} />
        </div>
        <button
          aria-label="Next slide"
          disabled={page === slides.length - 1}
          onClick={() => move(1)}
          data-scan-click="post-next"
        >
          <Glyph name="right" />
        </button>
      </div>
    </div>
  );
}
function FeedBody({
  item,
  show,
  open,
  visual,
  illustrated,
}: {
  item: Feature;
  show: Show;
  open: () => void;
  visual?: React.ReactNode;
  illustrated: boolean;
}) {
  const [expanded, toggle] = useState(false);
  const text = item.kind === 'text';
  const lead = item.copy.split(/\n\s*\n/)[0];
  const teaser = text
    ? item.copy
    : illustrated
      ? excerpt(item.copy)
      : shorten(lead.length < 59 ? item.copy : lead, 162);
  return (
    <>
      <div className={'nativeCopy21' + (expanded || text ? ' fullCopy21' : '')}>
        {expanded ? item.copy : teaser.replace(/…$/, '')}
        {!text && teaser !== item.copy && (
          <>
            {' '}
            <button onClick={() => toggle((v) => !v)} data-scan-click="read-post" aria-expanded={expanded}>
              {expanded ? 'Show less' : '…more'}
            </button>
          </>
        )}
      </div>
      {visual || (item.kind === 'resource' && <Cover open={open} />)}
      {item.kind === 'document' && <Document show={show} illustrated={illustrated} />}
    </>
  );
}

export function Publishing({
  fixture: f,
  show,
  illustrated = false,
}: {
  fixture: JourneyFixture;
  show: Show;
  illustrated?: boolean;
}) {
  const p = useStory(),
    posts: Feature[] = illustrated ? features(p) : publications(p);
  const photo = f.profileAudit?.avatarUrl || f.founder.avatarUrl;
  const [index, choose] = useState(0);
  const [reply, preview] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const openReply = (event: React.MouseEvent<HTMLButtonElement>) => {
    trigger.current = event.currentTarget;
    preview(true);
  };
  const closeReply = () => {
    preview(false);
    trigger.current?.focus({ preventScroll: true });
  };
  const [direction, turn] = useState(1);
  const nav = useRef<HTMLDivElement>(null);
  const item = posts[index],
    letter = hasLetter(p);
  const readResource = () =>
    show(
      <div className="scan-journey example20">
        <BrandResource publisher />
      </div>,
    );
  const readEmail = () =>
    show(
      <>
        <h3>{p.subject}</h3>
        <RichText text={p.email} />
      </>,
    );
  const select = (i: number, keyboard = false) => {
    if (i === index) return;
    preview(false);
    turn(i > index ? 1 : -1);
    choose(i);
    if (keyboard) nav.current?.querySelectorAll('button')[i]?.focus({ preventScroll: true });
  };
  useEffect(() => {
    const list = nav.current;
    if (!list) return;
    const active = list.querySelectorAll('button')[index];
    if (!active) return;
    const sync = () => {
      list.style.setProperty('--cursor', active.offsetTop + 'px');
      list.style.setProperty('--segment', active.offsetHeight + 'px');
    };
    sync();
    if (!window.ResizeObserver) return;
    const observer = new ResizeObserver(sync);
    observer.observe(list);
    observer.observe(active);
    return () => observer.disconnect();
  }, [index]);
  const inbound = item?.kind === 'resource';
  const cue = illustrated
    ? inbound
      ? p.keyword
      : ''
    : inbound &&
        /^[\p{L}\p{N}_-]{2,20}$/u.test(p.keyword) &&
        !/^(?:example|sample|keyword|tbd|test)$/i.test(p.keyword) &&
        (scannedImage(p.coverImage, p.slug, 'cover') || item.copy.includes(p.keyword))
      ? p.keyword
      : '';
  const title = f.founder.headline && usable(f.founder.headline) ? f.founder.headline.trim() : p.brand;
  const canReply =
    inbound &&
    usable(p.message) &&
    p.message.length < 625 &&
    !/https?:|\b(?:alex|example|sample|mock)\b|\[.+?\]/i.test(p.message);
  // Citations follow the selected draft. An outside reaction can't source a founder post.
  const citation = illustrated ? reference(p.publishingSource, p, item) : undefined;
  const activity = citation && ownLink(citation.url, p.founderName)?.activity;
  const ref = activity && !isExternal(f, activity) ? citation : undefined;
  const related = illustrated && !ref ? relatedPost(f, p, item) : undefined;
  const actions = posts.some((post) => post.kind === 'document');
  const kit = illustrated && inbound ? delivery(p) : undefined;
  const poster = <Poster photo={photo} actions={actions} />;
  const visual =
    illustrated && inbound ? (
      !canReply ? (
        <div className="surface22">{poster}</div>
      ) : (
        <button
          className="surface22"
          data-scan-click="preview-cover"
          aria-label={'Preview the private reply to ' + p.keyword + ', ' + item.title}
          aria-expanded={reply}
          onClick={reply ? closeReply : openReply}
        >
          {poster}
        </button>
      )
    ) : item?.kind === 'graphic' && item.slide !== undefined ? (
      <button
        className="surface22"
        data-scan-click="graphic-open"
        aria-label={'Read ' + item.title}
        onClick={() =>
          show(
            <>
              <h3>{item.title}</h3>
              <RichText text={item.copy} />
              {p.slides[item.slide!].points?.map((point, i) => (
                <p key={i}>{point}</p>
              ))}
            </>,
          )
        }
      >
        <Sheet graphic photo={photo} page={item.slide} />
      </button>
    ) : null;
  const controls = (
    <button
      className="link20 follow21"
      onClick={reply ? closeReply : openReply}
      data-scan-click="preview-message"
      aria-expanded={reply}
    >
      <MessageSquare size={16} />
      {reply ? 'Back to the post' : 'See the private reply'} <Glyph name="right" />
    </button>
  );
  return (
    <section
      id="publishing"
      data-publishing-version={illustrated ? '22' : undefined}
      data-scan-section="content"
      className="scene20"
    >
      <div className="wrap">
        <div className="chapter21">
          <span>Publishing</span>
          <i />
          On {f.founder.firstName}’s LinkedIn
        </div>
        <div className={'studio21' + (illustrated ? ' press22' : '') + (!item ? ' sparse21' : '')}>
          <div className="story21">
            <h2>
              Give buyers a reason <span>to come to you.</span>
            </h2>
            {illustrated ? (
              <p>
                We turn your sales calls into <strong>five posts a week.</strong> We write, design and publish
                them, then handle replies.
                {ref && (
                  <>
                    {' '}
                    {ref.question} We’d turn{' '}
                    <a
                      className="origin22"
                      data-scan-click="post-origin"
                      href={ref.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {ref.topic}
                      {'\u00a0'}
                      <ArrowUpRight size={14} />
                    </a>{' '}
                    into {ref.benefit}
                  </>
                )}
                {related && (
                  <>
                    {' '}
                    <a
                      className="origin22"
                      data-scan-click="post-origin"
                      href={related.url}
                      title={related.label}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Your related post{'\u00a0'}
                      <ArrowUpRight size={14} />
                    </a>
                  </>
                )}
              </p>
            ) : (
              <p>
                We turn the questions you answer on sales calls into <strong>five posts a week.</strong> We
                write, design and publish them on your profile, then handle the replies.
              </p>
            )}
          </div>
          {item && (
            <div className="rack21">
              <div
                className="postList21"
                role="group"
                aria-label="Preview posts for your profile"
                ref={nav}
                onKeyDown={(e) => {
                  const delta = ['ArrowRight', 'ArrowDown'].includes(e.key)
                    ? 1
                    : ['ArrowLeft', 'ArrowUp'].includes(e.key)
                      ? -1
                      : 0;
                  if (!delta && e.key !== 'Home' && e.key !== 'End') return;
                  e.preventDefault();
                  select(
                    delta
                      ? (index + posts.length + delta) % posts.length
                      : e.key === 'Home'
                        ? 0
                        : posts.length - 1,
                    true,
                  );
                }}
              >
                {posts.map((post, i) => {
                  const Icon =
                    post.kind === 'resource'
                      ? FileText
                      : post.kind === 'document'
                        ? Images
                        : post.kind === 'graphic'
                          ? ImageIcon
                          : AlignLeft;
                  return (
                    <button
                      type="button"
                      key={post.kind}
                      aria-pressed={i === index}
                      aria-controls="post-preview"
                      data-scan-click={'publish-' + post.kind}
                      onClick={() => select(i)}
                    >
                      <Icon size={19} strokeWidth={1.7} />
                      <span>
                        <small>
                          {post.label}
                          {post.kind === 'graphic' && (
                            <span className="from22"> · From slide {post.slide! + 1}</span>
                          )}
                        </small>
                        {post.title}
                      </span>
                      <ArrowDownRight size={21} />
                    </button>
                  );
                })}
              </div>
              {illustrated && (
                <div className="mobileTitle22" aria-live="polite">
                  {item.kind === 'graphic' && <span>Slide {item.slide! + 1} · </span>}
                  {item.title}
                </div>
              )}
            </div>
          )}
          {item && (
            <div className="stage21" data-reply={reply}>
              <article
                className="feed21"
                id="post-preview"
                aria-label={'LinkedIn preview for ' + f.founder.name}
                data-publication={item.kind}
              >
                <div className="profile21">
                  <Avatar fixture={f} />
                  <div>
                    <b>{f.founder.name}</b>
                    <span title={title}>{title}</span>
                    <span>
                      {illustrated ? 'Post preview' : 'Anyone on LinkedIn'} ·{' '}
                      <Globe2 size={13} strokeWidth={2.1} />
                    </span>
                  </div>
                  <button
                    onClick={() =>
                      show(
                        <>
                          <h3>{item.title}</h3>
                          <RichText text={item.copy} />
                          {inbound && (
                            <button className="plain" onClick={readResource}>
                              Open the resource <Glyph name="right" />
                            </button>
                          )}
                        </>,
                      )
                    }
                    aria-label="Read the full post"
                    data-scan-click="full-post"
                  >
                    <Expand size={18} />
                  </button>
                </div>
                <div
                  key={item.kind}
                  className="swap21"
                  style={{ '--side': direction * 14 + 'px' } as React.CSSProperties}
                >
                  <FeedBody
                    item={item}
                    show={show}
                    open={readResource}
                    illustrated={illustrated}
                    visual={visual}
                  />
                </div>
                <div className="social21">
                  <span aria-hidden="true">
                    <ThumbsUp />
                    Like
                  </span>
                  {canReply ? (
                    <button
                      type="button"
                      data-scan-click="preview-comment"
                      aria-label="Preview what happens after a comment"
                      aria-expanded={reply}
                      onClick={reply ? closeReply : openReply}
                    >
                      <MessageSquare />
                      Comment
                    </button>
                  ) : (
                    <span aria-hidden="true">
                      <MessageSquare />
                      Comment
                    </span>
                  )}
                  <span aria-hidden="true">
                    <Repeat2 />
                    Repost
                  </span>
                  <span aria-hidden="true">
                    <Send />
                    Send
                  </span>
                </div>
              </article>
              {reply && canReply && (
                <Reader
                  fixture={f}
                  close={closeReply}
                  open={readResource}
                  thumbnail={illustrated ? <MovingAttachment>{poster}</MovingAttachment> : null}
                  fileLabel={kit?.label}
                />
              )}
            </div>
          )}
          <div className="path21" aria-live="polite">
            <div key={item?.kind}>
              {inbound ? (
                <>
                  <h3>
                    {cue ? (
                      <>
                        When someone comments <em>{cue}</em>
                      </>
                    ) : (
                      'When a reader asks for it'
                    )}
                  </h3>
                  {illustrated ? (
                    (kit?.description || !canReply) && (
                      <p>{kit?.description || 'We send it by DM and ask how they plan to use it.'}</p>
                    )
                  ) : (
                    <p>
                      We send the resource privately, then ask what they’re working on. If the project fits{' '}
                      {p.brand}, we arrange a call.
                    </p>
                  )}
                  {canReply && controls}
                  {(illustrated || !canReply) && (
                    <button
                      className="link20"
                      onClick={readResource}
                      data-scan-click={illustrated ? 'resource-open' : 'resource-detail'}
                    >
                      {kit ? 'Open the kit' : 'Open the resource'} <Glyph name="right" />
                    </button>
                  )}
                </>
              ) : (
                <>
                  <h3>When a reader has a question</h3>
                  <p>
                    {illustrated
                      ? 'We reply on your behalf and take project questions to DMs.'
                      : 'We check their role and company, then follow up privately about the problem they raised. If they want help, we book time with you.'}
                  </p>
                </>
              )}
              {letter && (
                <button className="link20" onClick={readEmail} data-scan-click="weekly-samples">
                  <Mail size={17} /> Preview the newsletter <Glyph name="plus" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
