import React, { useRef, useState } from 'react';
import type { JourneyFixture } from '../../../dev/scan-walkthrough/journey/model';
import { useStory } from '../context';
import { BrandResource } from '../BrandResource';
import { brandPalette, BrandMark } from '../BrandSlide';
import { cleanCopy, RichText } from '../RichText';
import { week, shorten } from './research';
import { Avatar } from './Audience';
import { Glyph } from './Glyph';
import '../story-brand.css';

type Show = (node: React.ReactNode) => void;
function Document({ show }: { show: Show }) {
  const plan = useStory();
  const slides = plan.slides;
  const [current, set] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const move = (d: number) => set((i) => (i + slides.length + d) % slides.length);
  const colors = brandPalette(plan.resource.brand);
  const docStyle = {
    '--ground': colors.dark,
    '--tone': colors.light,
    '--highlight': colors.textOnDark,
    '--accent-art': colors.accentOnDark,
  } as React.CSSProperties;
  return (
    <>
      <div
        className="paperback"
        style={docStyle}
        role="region"
        aria-label="LinkedIn document"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') move(-1);
          else if (e.key === 'ArrowRight') move(1);
          else if (e.key === 'Home') set(0);
          else if (e.key === 'End') set(slides.length - 1);
          else return;
          e.preventDefault();
        }}
        onTouchStart={(e) => {
          const p = e.touches[0];
          start.current = e.touches.length === 1 ? { x: p.clientX, y: p.clientY } : null;
        }}
        onTouchCancel={() => {
          start.current = null;
        }}
        onTouchEnd={(e) => {
          const p = e.changedTouches[0],
            a = start.current;
          start.current = null;
          if (!p || !a) return;
          const dx = p.clientX - a.x;
          if (Math.abs(dx) > 44 && Math.abs(dx) > 1.35 * Math.abs(p.clientY - a.y)) move(dx > 0 ? -1 : 1);
        }}
      >
        <div className="strip20" style={{ transform: 'translate3d(' + -100 * current + '%,0,0)' }}>
          {slides.map((s, i) => {
            const title = s.title.trim(),
              body = cleanCopy(s.body);
            const preview = shorten(body, title.length > 85 ? 82 : 155);
            const more = !!(s.points?.length || s.note || preview.length < body.length);
            return (
              <article
                key={i}
                aria-hidden={i !== current}
                ref={(el) => {
                  if (el) el.inert = i !== current;
                }}
                className={i ? 'print20 inside20' : 'print20 cover20'}
              >
                {!i ? (
                  <>
                    <BrandMark ground={colors.dark} height={25} />
                    <svg viewBox="0 0 380 400" aria-hidden="true" className="pages20">
                      {Array.from({ length: 15 }, (_, j) => (
                        <rect
                          key={j}
                          x="133"
                          y="-55"
                          width="260"
                          height="360"
                          rx="28"
                          transform={'rotate(' + (j * 4.3 - 18) + ' 367 342)'}
                          stroke="currentColor"
                          strokeWidth={j === 14 ? 2 : 0.9}
                          fill={j === 14 ? 'currentColor' : 'none'}
                          opacity={j === 14 ? 0.23 : 0.25 + j * 0.04}
                        />
                      ))}
                    </svg>
                    <b
                      style={{ fontSize: Math.min(12.4, Math.max(5.7, 70 / Math.sqrt(title.length + 5))) + 'cqw' }}
                    >
                      {title}
                    </b>
                  </>
                ) : (
                  <>
                    <small>
                      {String(i + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                    </small>
                    <b
                      style={{ fontSize: title.length > 85 ? '4.8cqw' : title.length > 48 ? '5.9cqw' : '7.1cqw' }}
                    >
                      {title}
                    </b>
                    <p>{preview}</p>
                  </>
                )}
                {(more || i === 0) && (
                  <button
                    className="expand20"
                    data-scan-click="slide-expand"
                    onClick={() =>
                      show(
                        <>
                          <h3>{title}</h3>
                          <RichText text={body} />
                          {s.points?.map((pt, k) => (
                            <p key={k}>{pt}</p>
                          ))}
                          {s.note && <p>{s.note}</p>}
                        </>,
                      )
                    }
                  >
                    {i ? 'Read in full' : 'Open slide'} <Glyph name="up" />
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </div>
      <div className="browse20">
        <button aria-label="Previous slide" data-scan-click="post-prev" onClick={() => move(-1)}>
          <Glyph name="back" />
        </button>
        <div className="segments20" aria-hidden="true">
          {slides.map((_, i) => (
            <i className={i <= current ? 'read' : ''} key={i} />
          ))}
        </div>
        <span aria-live="polite">
          {current + 1} / {slides.length}
        </span>
        <button aria-label="Next slide" data-scan-click="post-next" onClick={() => move(1)}>
          <Glyph name="right" />
        </button>
      </div>
    </>
  );
}

export function Publishing({ fixture: f, show }: { fixture: JourneyFixture; show: Show }) {
  const plan = useStory(),
    posts = week(plan);
  const teaser = shorten(cleanCopy(plan.post), 230);
  const samples = () =>
    show(
      <>
        <h3>What we’d publish for {plan.brand}</h3>
        <h4>LinkedIn post</h4>
        <RichText text={plan.post} />
        <h4>Another angle</h4>
        <RichText text={plan.plainPost} />
        <h4>For readers who opt in</h4>
        <p>
          <strong>{plan.subject}</strong>
        </p>
        <RichText text={plan.email} />
      </>,
    );
  return (
    <section className="scene20" id="publishing" data-scan-section="content">
      <div className="wrap press">
        <div className="press-copy">
          <h2>
            Give buyers a <span>reason to reply.</span>
          </h2>
          <p>
            We turn your sales calls into five posts a week. Buyers who check your profile can see how you’d solve
            a problem they have. We write, design and publish each post, then handle the replies.
          </p>
        </div>
        <div className="issue">
          <figure className="edition20">
            <figcaption>
              <div className="identity20">
                <Avatar fixture={f} />
                <div>
                  <b>{f.founder.name}</b>
                  <small>{plan.brand} · Draft for LinkedIn</small>
                </div>
                <Glyph name="network" />
              </div>
              <p>
                {teaser}
                {teaser.endsWith('…') && (
                  <>
                    {' '}
                    <button className="readPost" onClick={samples} data-scan-click="read-post">
                      more
                    </button>
                  </>
                )}
              </p>
            </figcaption>
            <Document show={show} />
          </figure>
        </div>
        <div className="week20">
          <h3>{posts.length === 5 ? 'A week on your LinkedIn' : 'Topics for your LinkedIn'}</h3>
          {plan.contentHeading?.startsWith('Reach ') && <p className="aim20">{plan.contentHeading}</p>}
          <div className="schedule">
            {posts.map((s, i) => (
              <button
                key={i}
                data-scan-click={'topic-' + (i + 1)}
                onClick={() =>
                  show(
                    <>
                      <h3>{s.title}</h3>
                      <RichText text={s.body} />
                      {s.points?.map((pt, j) => (
                        <p key={j}>{pt}</p>
                      ))}
                    </>,
                  )
                }
              >
                <small>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][i]}</small>
                {shorten(s.title, 73)}
                <Glyph name="plus" />
              </button>
            ))}
          </div>
          <p>
            We’d turn the questions behind this post into a practical resource for buyers. Here’s one they could
            use before a call.
          </p>
          <button
            className="plain material"
            data-scan-click="resource-open"
            onClick={() =>
              show(
                <div className="scan-journey example20">
                  <BrandResource />
                </div>,
              )
            }
          >
            {plan.magnet} <Glyph name="right" />
          </button>
        </div>
        <div className="fine20">
          <p>We use questions from replies to plan the next posts and write a newsletter for people who opt in.</p>
          <button className="link20" onClick={samples} data-scan-click="weekly-samples">
            Posts and newsletter <Glyph name="plus" />
          </button>
        </div>
      </div>
    </section>
  );
}
