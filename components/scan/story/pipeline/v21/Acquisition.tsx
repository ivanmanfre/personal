import React, { useEffect, useRef } from 'react';
import { Inbox, Send, MessageSquare, ThumbsUp, Search } from 'lucide-react';
import type { JourneyFixture } from '../../../../dev/scan-walkthrough/journey/model';
import type { StoryEdition } from '../../types';
import { useStory } from '../../context';
import { profileLink } from '../../profileLink';
import { dateText, initials, shorten, type Signal } from '../research';
import type { ShowProof } from '../Proof';
import { Glyph } from '../Glyph';
import { audiences, buyerLine, outsideSignals, outsideSample } from './data';
import './chapters.css';

type Show = (panel: React.ReactNode) => void;
export function HeroCopy({ plan }: { plan: StoryEdition }) {
  const who = buyerLine(plan);
  return (
    <>
      We book qualified calls {who ? 'with ' + who : 'for ' + plan.brand}. We reach out to people active on
      industry posts and publish your work so buyers can find you too.
    </>
  );
}
export function Bookings({ show }: { show: ShowProof }) {
  const p = useStory();
  const shop =
    /\b(?:e-?commerce|amazon|shopify|retail|subscription brands?|dtc|consumer goods|online shops?|webshops?|marketplaces?)\b/i.test(
      [p.contentHeading, p.contentWhy, p.buyerRole].join(' '),
    ) || /\bmattan\b/i.test(p.researchNote);
  const conversation = () => show(shop ? 'messages' : 'arch');
  return (
    <aside
      id="bookings"
      className="evidence-band"
      aria-label="Booked calls from a client campaign"
      data-scan-section="booking-example"
    >
      <div className="wrap receipt">
        <div className="calls">
          <button
            className="count-link"
            data-scan-click="client-bookings"
            onClick={() => show('roll')}
            aria-label="See all ten bookings across two client campaigns"
          >
            <span className="handcount">
              5
              <svg viewBox="0 0 104 98" aria-hidden="true">
                <path
                  pathLength="1"
                  d="M78 12C47 1 8 31 7 61C6 92 56 92 84 68C114 42 93 5 57 10C35 13 14 29 7 48"
                />
              </svg>
            </span>
            <span>
              <b>
                calls we booked
                <br /> for {shop ? 'RISE DTC' : 'ARCH'}
              </b>
            </span>
          </button>
        </div>
        <div className="receipt-note">
          <p>
            {shop
              ? 'After our store review and follow-up, the founder of Krack’d Snacks agreed to meet Mattan on Thursday at 3:30 pm PT.'
              : 'We sent Pixel Federation an audit of 56 videos about their game. Their partnerships lead booked a call with ARCH for September 28.'}
          </p>
          <button onClick={conversation} data-scan-click="booking-transcript">
            Read the LinkedIn exchange <Glyph name="right" />
          </button>
        </div>
        <button className="ink-brief" onClick={conversation} data-scan-click="booking-reply">
          <span className="pf-mark" aria-hidden="true">
            {shop ? 'KS' : 'PF'}
          </span>
          <span>
            <b>{shop ? 'Krack’d Snacks' : 'Pixel Federation'}</b>
            <small>{shop ? 'Reply to Mattan · Sep 30, 2026' : 'To Davorin at ARCH · Sep 2026'}</small>
            <span>
              {shop
                ? 'Sounds good, thank you'
                : 'hey finally checked, actually interesting, how about a call next week?'}
            </span>
          </span>
        </button>
      </div>
    </aside>
  );
}

function Research({ p, show }: { p: StoryEdition; show: Show }) {
  const segments = audiences(p);
  return (
    <div className="targets21">
      {segments.map((s) => (
        <div key={s.label} className="segment21">
          <Search size={22} />
          <b>{s.label}</b>
          <p>{s.note}</p>
        </div>
      ))}
      {!segments.length && (
        <p>
          We’d start with the person who hires {p.brand} and check which companies they follow on LinkedIn.
        </p>
      )}
      <button
        className="link20"
        data-scan-click="sources"
        onClick={() =>
          show(
            <>
              <h3>How we’d build the list</h3>
              <p>
                We’d look at posts from competitors and people your buyers follow, then check the profiles of
                people who liked or commented on those posts.
              </p>
              <h4>Who we’d check first</h4>
              <p>{p.buyerRole}</p>
              <p>
                We’d check their current job and company, then look for a specific question we can help them
                answer. We’d leave out current clients and anyone already in a conversation with you.
              </p>
            </>,
          )
        }
      >
        How we’d build the list <Glyph name="plus" />
      </button>
    </div>
  );
}
function Trace({ source, people, show }: { source: Signal; people: Signal[]; show: Show }) {
  const sameDate = people.find((r) => r.dateKind === 'post')?.date;
  return (
    <div className="source21">
      <div className="outside21">
        <a
          href={source.postUrl}
          className="sourceLink21"
          data-scan-click="outside-post"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Glyph name="network" />
          <span>
            {source.author}
            <small>LinkedIn post{sameDate ? ' · ' + dateText(sameDate) : ''}</small>
          </span>
          <Glyph name="up" />
        </a>
        <p>{shorten(source.postExcerpt, 240)}</p>
      </div>
      <svg viewBox="0 0 120 36" preserveAspectRatio="none" fill="none" aria-hidden="true" className="flow21">
        <path d="M0 18H114m-9-7 9 7-9 7" pathLength={1} />
      </svg>
      <div className="readers21">
        {people.map((s) => {
          const href = profileLink(s.profileUrl)?.url;
          const Detail = s.how === 'liked' ? ThumbsUp : MessageSquare;
          return (
            <button
              key={s.name}
              data-scan-click="outside-person"
              onClick={() =>
                show(
                  <>
                    <h3>{s.name}</h3>
                    <p>{s.headline || s.role}</p>
                    {href && (
                      <a className="plain" href={href} rel="noopener noreferrer" target="_blank">
                        View LinkedIn profile <Glyph name="up" />
                      </a>
                    )}
                    <h4>
                      {s.how === 'liked' ? 'Liked a post by ' : 'Commented on a post by '}
                      {s.author}
                    </h4>
                    <p>{s.postExcerpt}</p>
                    <a href={s.postUrl} className="plain" rel="noopener noreferrer" target="_blank">
                      View original post <Glyph name="up" />
                    </a>
                    <h4>What we’d verify</h4>
                    <p>
                      We’d check their responsibilities today, the work their team already handles and whether
                      a project is coming up.
                    </p>
                  </>,
                )
              }
            >
              <i aria-hidden="true">{initials(s.name)}</i>
              <span>
                <small>
                  <Detail size={15} />
                  {s.how === 'liked' ? 'Liked this post' : 'Commented on this post'}
                  {s.dateKind === 'comment' ? ' · ' + dateText(s.date) : ''}
                </small>
                <b>{s.name}</b>
                <span>{shorten(s.role || s.headline, 126)}</span>
              </span>
              <Glyph name="plus" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
export function Pipeline({
  fixture,
  show,
  illustrated,
}: {
  fixture: JourneyFixture;
  show: Show;
  illustrated?: boolean;
}) {
  const p = useStory(),
    signals = outsideSignals(fixture, p);
  const sources = Array.from(new Set(signals.map((s) => s.postUrl)));
  const sample = outsideSample(fixture);
  const subject = p.brand.length <= 29 ? p.brand : 'your team';
  return (
    <section className="wrap scene20" id="findings" data-scan-section="pipeline">
      <div className="chapter21">
        <span>Outreach</span>
        <i />
        Other people’s LinkedIn posts
      </div>
      <div className="spread">
        <h2>
          Build a pipeline <span>for {subject}.</span>
        </h2>
        <p>
          {illustrated
            ? 'We find potential buyers through their comments and likes on industry and competitor posts. We check their role and company before reaching out.'
            : 'Each day we check who likes or comments on posts by industry experts and competitors. We research each company before we reach out from your LinkedIn.'}
        </p>
      </div>
      {sample && (
        <div className="market21">
          <div>
            <b>{sample.posts.toLocaleString('en')}</b>
            <span>
              {sample.posts === 1 ? 'outside post' : 'outside posts'}
              <br />
              reviewed
            </span>
          </div>
          <svg aria-hidden="true" viewBox="0 0 92 52" fill="none">
            {[0, 1, 2, 3, 4].map((i) => (
              <path pathLength="1" d={'M2 26 C 46 26 42 ' + (i * 11 + 4) + ' 86 ' + (i * 11 + 4)} key={i} />
            ))}
          </svg>
          <div>
            <b>{sample.people.toLocaleString('en')}</b>
            <span>
              {sample.people === 1 ? 'person' : 'people'} who
              <br />
              engaged
            </span>
          </div>
          <p>
            {illustrated ? 'Posts by ' : 'We looked at activity on posts by '}
            {new Intl.ListFormat('en', { type: 'conjunction' }).format(sample.sources)}
            {illustrated ? '.' : '. We still check fit before contacting anyone.'}
          </p>
        </div>
      )}
      {signals.length > 0 ? (
        <div className="trace21" data-evidence="outside">
          {sources.map((link) => {
            const people = signals.filter((s) => s.postUrl === link);
            return <Trace key={link} source={people[0]} people={people} show={show} />;
          })}
          <div className="fine20">
            {!illustrated && (
              <p>
                That activity tells us which topics caught their attention. We check who makes the decision
                and what’s on their agenda before suggesting a meeting.
              </p>
            )}
            <button
              className="link20"
              data-scan-click="sources"
              onClick={() =>
                show(
                  <>
                    <h3>Who else we’d look for</h3>
                    <Research p={p} show={show} />
                  </>,
                )
              }
            >
              Who else we’d look for <Glyph name="plus" />
            </button>
          </div>
        </div>
      ) : (
        <>
          <h3 className="start21">Who we’d look for first</h3>
          <Research p={p} show={show} />
        </>
      )}
    </section>
  );
}
export function Qualification({ show, illustrated }: { show: Show; illustrated?: boolean }) {
  const p = useStory(),
    segments = audiences(p);
  return (
    <section className="scene20" id="meetings" data-scan-section="qualification">
      <div className="wrap">
        <div className="spread">
          <h2>
            Save your time <span>for the right calls.</span>
          </h2>
          <p>
            {illustrated
              ? 'We handle replies and leave current clients and open deals with your team.'
              : 'We handle replies from both sources. We check for existing relationships and open deals so we can leave those conversations with you.'}
          </p>
        </div>
        <div className="crossing">
          <div className="cross-ins">
            <div>
              <Send className="ic" />
              <span>They reply to outreach</span>
            </div>
            <div>
              <Inbox className="ic" />
              <span>They get in touch about a post</span>
            </div>
          </div>
          <svg
            className="merge"
            viewBox="0 0 120 140"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
          >
            <g>
              <path pathLength="1" d="M0 32C55 32 45 70 90 70H120" />
              <path pathLength="1" d="M0 108C55 108 45 70 90 70H120" />
            </g>
            <circle cx="89" cy="70" r="4" />
          </svg>
          <svg
            className="bridge"
            viewBox="0 0 350 72"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
          >
            <path pathLength="1" d="M81 0C81 43 175 8 175 62" />
            <path pathLength="1" d="M269 0C269 43 175 8 175 62" />
            <circle cx="175" cy="62" r="4" />
          </svg>
          <div className="cross-step">
            <b>Does the company fit?</b>
            <p>
              {segments.length
                ? 'We’d start with ' +
                  segments[0].label.replace(/[.]+$/, '') +
                  ' and check who can hire ' +
                  p.brand +
                  '.'
                : 'We’d check whether you’ve helped a similar company and who makes the decision.'}
            </p>
          </div>
          <span className="cross-arrow">
            <Glyph name="right" />
          </span>
          <div className="cross-step">
            <b>Do they want help?</b>
            <p>
              We ask what they’ve tried, when they need a change and who should join. If they want outside
              help, we book a call.
            </p>
          </div>
        </div>
        <div className="fine20">
          <button
            className="link20"
            data-scan-click="qualify"
            onClick={() =>
              show(
                <>
                  <h3>Before we book a call</h3>
                  <p>
                    We check the buyer’s role, company size and budget against the clients you want to win.
                    You get their reason for meeting and any open questions before you join.
                  </p>
                  {segments.map((s) => (
                    <React.Fragment key={s.label}>
                      <h4>{s.label}</h4>
                      <p>{s.note}</p>
                    </React.Fragment>
                  ))}
                </>,
              )
            }
          >
            How we qualify a call <Glyph name="plus" />
          </button>
          <button
            className="link20"
            data-scan-click="exclude"
            onClick={() =>
              show(
                <>
                  <h3>Who we’d leave out</h3>
                  <p>
                    We exclude clients, active deals and anyone you already know. When a buyer has the right
                    project later in the year, we agree when to check back and keep the conversation with your
                    team.
                  </p>
                </>,
              )
            }
          >
            Who we’d leave out <Glyph name="plus" />
          </button>
        </div>
      </div>
    </section>
  );
}

// Animations are decoration. Static SVGs stay complete without observers or JS animation.
export function useChapters(root: React.RefObject<HTMLDivElement | null>, enabled: boolean) {
  useEffect(() => {
    if (!enabled || !root.current || !window.IntersectionObserver || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const running = new Set<Animation>();
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach(({ target, isIntersecting }) => {
          if (!isIntersecting) return;
          io.unobserve(target);
          if (media.matches) return;
          if (target.classList.contains('stage21')) {
            target.classList.add('arrived21');
            return;
          }
          target.querySelectorAll('path').forEach((el) => {
            if (!el.animate) return;
            const a = el.animate(
              [
                { strokeDasharray: '1', strokeDashoffset: 1 },
                { strokeDasharray: '1', strokeDashoffset: 0 },
              ],
              { duration: 750, easing: 'cubic-bezier(.22,.65,.23,1)' },
            );
            running.add(a);
            a.onfinish = () => running.delete(a);
          });
        }),
      { threshold: 0.22 },
    );
    root.current
      .querySelectorAll('.handcount svg,.flow21,.merge,.bridge,.stage21,.market21 svg')
      .forEach((el) => io.observe(el));
    const cancel = () => {
      running.forEach((a) => a.cancel());
      running.clear();
    };
    media.addEventListener?.('change', cancel);
    return () => {
      io.disconnect();
      cancel();
      media.removeEventListener?.('change', cancel);
    };
  }, [root, enabled]);
}
