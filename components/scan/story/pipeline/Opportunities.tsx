import React from 'react';
import type { JourneyFixture } from '../../../dev/scan-walkthrough/journey/model';
import type { StoryEdition } from '../types';
import { firstNameOf } from '../adapter';
import { dateText, initials, openingQuestion, shorten, type Direction, type Signal } from './research';
import { Glyph, Plane } from './Glyph';

const action = (s: Signal) =>
  s.how === 'commented' ? 'commented on' : s.how === 'liked' ? 'liked' : 'engaged with';
function SignalLink({ person: s, full = false }: { person: Signal; full?: boolean }) {
  const when = dateText(s.date);
  const opening = s.postExcerpt?.normalize('NFKC');
  const link = s.postUrl;
  const who = s.source === 'own' ? 'your' : s.author + '’s';
  if (!link)
    return (
      <>
        {firstNameOf(s.name)} {action(s)} one of your LinkedIn posts.
      </>
    );
  return (
    <>
      {firstNameOf(s.name)} {action(s)}{' '}
      <a href={link} target="_blank" rel="noopener" data-scan-click="source-post">
        {who} post{when && s.dateKind === 'post' ? ' from ' + when : ''}
      </a>
      .{full ? ' ' + opening : opening && <span className="snippet20">{shorten(opening, 92)}</span>}
    </>
  );
}
function Detail({ direction: d }: { direction: Direction }) {
  const s = d.signal;
  if (!s)
    return (
      <>
        <h3>{d.title}</h3>
        <p>{d.note}</p>
        <h4>Before we reach out</h4>
        <p>
          We’d look for someone in this role discussing the problem, check their company and find out if you
          already know them.
        </p>
      </>
    );
  const date = dateText(s.date);
  return (
    <>
      <h3>{s.name}</h3>
      <p>{s.role || s.headline}</p>
      {s.profileUrl && (
        <a className="plain" href={s.profileUrl} target="_blank" rel="noopener">
          LinkedIn profile <Glyph name="up" />
        </a>
      )}
      <h4>Where we found them</h4>
      <p>
        <SignalLink person={s} full />
      </p>
      {date && s.dateKind === 'comment' && <small>Comment posted {date}</small>}
      {s.reason && (
        <>
          <h4>Why we’d check fit</h4>
          <p>{s.reason}</p>
        </>
      )}
      {s.draft && (
        <>
          <h4>Proposed first message</h4>
          <p>{s.draft}</p>
        </>
      )}
      <h4>What we’d confirm</h4>
      <p>
        Is this something {firstNameOf(s.name)} is working on now? We’d check who owns the project and whether they
        need help before asking for a call.
      </p>
    </>
  );
}
type Props = {
  items: Direction[];
  fixture: JourneyFixture;
  plan: StoryEdition;
  show: (panel: React.ReactNode) => void;
};
export function Pipeline({ items, fixture: f, plan, show }: Props) {
  const people = items.filter((d) => d.signal);
  const company = plan.brand || f.founder.company;
  const sample = people.map((d) => d.signal!).filter((s) => s.source !== 'own');
  const sources = new Set(sample.map((s) => s.postUrl?.split('?')[0]));
  return (
    <section className="wrap scene20" id="findings" data-scan-section="pipeline">
      <div className="spread">
        <h2>
          Build a steady pipeline{' '}
          <span>{company && company.length < 34 ? 'for ' + company : 'of qualified calls'}.</span>
        </h2>
        <p>
          Each day we look for people discussing problems you solve. We check their company and what they’ve
          shared, then send the first message from your LinkedIn.
        </p>
      </div>
      <div className="map20">
        <div className="dispatch">
          <button
            type="button"
            className="origin20"
            data-scan-click="replay-outreach"
            aria-label="Replay the outreach illustration"
          >
            <Plane />
            <span>From {f.founder.firstName}’s LinkedIn</span>
            <small>
              <Glyph name="restart" /> Replay
            </small>
          </button>
        </div>
        <svg className="wires" aria-hidden="true" />
        <div className="targets">
          {items.map((d, i) => (
            <article className="route" key={i}>
              <button
                className="target"
                data-scan-click={'pipeline-' + (i + 1)}
                onClick={() => show(<Detail direction={d} />)}
              >
                <span className="insignia" aria-hidden="true">
                  {d.signal ? initials(d.title) : <Glyph name="search" />}
                </span>
                <span>
                  <b>{d.title}</b>
                  <small>{d.caption}</small>
                </span>
                <Glyph name="right" />
              </button>
              <p>
                {d.signal ? (
                  <>
                    <SignalLink person={d.signal} />
                    {openingQuestion(d.signal) ? (
                      <span className="hook20">
                        <small>What we’d ask</small>
                        {openingQuestion(d.signal)}
                      </span>
                    ) : d.signal.company ? (
                      <span className="hook20">{shorten(d.signal.role || d.signal.headline, 90)}</span>
                    ) : null}
                  </>
                ) : (
                  d.note
                )}
              </p>
            </article>
          ))}
        </div>
      </div>
      <div className="fine20">
        <p>
          {sample.length > 1 && sources.size === 1 ? 'These reactions came from the same LinkedIn post. ' : ''}
          {people.length
            ? 'A reaction tells us what caught someone’s attention. We ask what they’re working on before we suggest a call.'
            : 'These are the audiences we’d research first. We’ll check each person’s role and recent activity before reaching out.'}
        </p>
        <button
          className="link20"
          data-scan-click="sources"
          onClick={() =>
            show(
              <>
                <h3>Where we’d look next</h3>
                <p>
                  We start with people already reading your posts, then look at who’s engaging with other
                  businesses in your market.
                </p>
                {plan.segments.map((s, i) => (
                  <React.Fragment key={i}>
                    <h4>{s.label}</h4>
                    <p>{s.note}</p>
                  </React.Fragment>
                ))}
                <p>We check your existing conversations and client relationships before we contact anyone.</p>
              </>,
            )
          }
        >
          Where else we look <Glyph name="plus" />
        </button>
      </div>
    </section>
  );
}

export function Qualification({ items, plan, fixture: f, show }: Props) {
  const named = items.flatMap((d) => (d.signal ? [d.signal] : []));
  const signal = named.find((s) => openingQuestion(s)) || named.find((s) => s.postUrl) || named[0];
  const other = named.find((s) => s !== signal);
  const example = signal?.postUrl && signal.author;
  const source = example ? signal.postUrl : undefined;
  const question = openingQuestion(signal);
  const mark = signal
    ? question || signal.reason || signal.role || signal.headline
    : plan.segments[0]?.note || plan.contentWhy;
  const person = signal ? firstNameOf(signal.name) : 'a buyer';
  const dated = example && dateText(signal.date);
  return (
    <section className="scene20" id="meetings" data-scan-section="qualification">
      <div className="wrap">
        <div className="spread">
          <h2>
            Save your time for <span>the right calls.</span>
          </h2>
          <p>
            We check who’s already in touch with you. Before we book a call, we find out who owns the decision,
            what they want to change and whether they want outside help.
          </p>
        </div>
        <div className="decision20">
          <figure className="original20">
            <a href={source || signal?.profileUrl} target="_blank" rel="noopener" className="by20">
              <Glyph name="network" />
              <span>
                {example || signal?.name || plan.segments[0]?.label || plan.buyerRole}
                <small>
                  {example ? 'LinkedIn post' : signal ? 'Your LinkedIn audience' : 'Who we’d look for'}
                  {dated && signal.dateKind === 'post' ? ' · ' + dated : ''}
                </small>
              </span>
              {(source || signal?.profileUrl) && <Glyph name="up" />}
            </a>
            {example && <p className="context20">{shorten(signal.postExcerpt, 154)}</p>}
            <figcaption>
              <div>
                <b>{question ? 'A question for ' + person : signal ? 'Why we’d check fit' : 'What we’d check'}</b>
                <span className="reply20">{mark.length > 94 ? shorten(mark, 210) : <mark>{mark}</mark>}</span>
                {mark.length > 210 && (
                  <button
                    className="plain"
                    onClick={() =>
                      show(
                        <>
                          <h3>In full</h3>
                          <p>{mark}</p>
                        </>,
                      )
                    }
                  >
                    Read in full <Glyph name="right" />
                  </button>
                )}
              </div>
            </figcaption>
          </figure>
          <div className="verdicts">
            <div>
              <h3>{signal ? 'When we’d invite ' + person : 'When to ask for a call'}</h3>
              <p>
                {signal
                  ? 'We’d ask what they’ve tried and what they want to change. If they have a project in mind and want outside help, we’ll book a call with you.'
                  : 'If the buyer describes a project and wants help, we check who makes the decision and agree on a reason to meet.'}
              </p>
            </div>
            <div>
              <h3>When we’d wait</h3>
              <p>
                If {other ? firstNameOf(other.name) : 'someone'} already has a team handling it, we’d ask when
                they’ll review the work. We follow up then with something useful from{' '}
                {f.founder.company || 'your team'}.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
