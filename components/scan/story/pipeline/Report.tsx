import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { JourneyFixture } from '../../../dev/scan-walkthrough/journey/model';
import type { StoryEdition } from '../types';
import { StoryContext } from '../context';
import { bookUrl } from '../v2/hero';
import { useMetadata } from '../../../../hooks/useMetadata';
import { useGoogleFonts } from '../../../../hooks/useGoogleFonts';
import { Audience, Criteria } from './Audience';
import { Pipeline, Qualification } from './Opportunities';
import { Proof, Evidence, type ShowProof } from './Proof';
import { Publishing } from './Publishing';
import { Glyph } from './Glyph';
import { directions } from './research';
import { startMotion } from './motion.js';
import ivan from './art/ivan-smile-g-1100.webp';
import './report.css';

const tabs = [
  ['findings', 'Pipeline'],
  ['publishing', 'Posts'],
  ['meetings', 'Fit'],
  ['results', 'Follow-up'],
  ['handoff', 'Brief'],
  ['ownership', 'Service'],
];
export default function Report({ fixture, edition }: { fixture: JourneyFixture; edition: StoryEdition }) {
  const { founder, slug } = fixture;
  const plan = useMemo(
    () => ({
      ...edition,
      brand: /^\s*[{[#]/.test(edition.brand) ? edition.companyName : edition.brand.trim() || edition.companyName,
    }),
    [edition],
  );
  const company = plan.brand || founder.company || 'your team';
  const items = useMemo(() => directions(fixture, plan), [fixture, plan]);
  const ref = useRef<HTMLDivElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const [panel, display] = useState<React.ReactNode>(null);
  const show = useCallback((next: React.ReactNode) => display(next), []);
  const evidence: ShowProof = (next) => show(<Evidence panel={next} show={evidence} />);
  const props = { items, fixture, plan, show };
  useMetadata({
    title: 'LinkedIn as a revenue line for ' + company,
    description:
      'How we’d use LinkedIn to find potential clients, start conversations and book qualified calls for ' +
      company +
      '.',
    canonical: 'https://inboundonsteroids.com/scan/' + encodeURIComponent(slug) + '/',
    ogImage: fixture.ogImage,
    noindex: true,
  });
  useGoogleFonts([plan.resource?.brand?.font]);
  useEffect(() => {
    if (
      !ref.current ||
      !window.IntersectionObserver ||
      !window.ResizeObserver ||
      !window.matchMedia ||
      !document.fonts ||
      (window as Window & { __RISE_PRERENDER__?: boolean }).__RISE_PRERENDER__
    )
      return;
    return startMotion(ref.current);
  }, [slug]);
  useEffect(() => {
    const dialog = modal.current;
    if (!dialog || !panel) return;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('button')?.focus({ preventScroll: true });
  }, [panel]);
  return (
    <StoryContext.Provider value={plan}>
      <div className="ios-report" data-report-version="20.1" id="top" ref={ref}>
        <a href="#findings" className="skip">
          Skip to the pipeline
        </a>
        <div className="room" aria-hidden="true" />
        <header>
          <div className="wrap bar">
            <a href="#top" className="logo" aria-label="Inbound on Steroids">
              inbound<span>on</span>steroids
            </a>
            <nav aria-label="Report">
              {tabs.map(([id, title]) => (
                <a key={id} href={'#' + id}>
                  {title}
                </a>
              ))}
            </nav>
            <a
              className="button compact"
              href={bookUrl(slug, 'header')}
              target="_blank"
              rel="noreferrer"
              data-scan-click="book-header"
            >
              Book a call{' '}
              <i>
                <Glyph name="up" />
              </i>
            </a>
          </div>
        </header>
        <main>
          <section id="intro" className="wrap" data-scan-section="hero">
            <div className="pitch">
              <div className="by">
                <span>
                  For <b>{founder.name}</b>
                  <i />
                  {company}
                </span>
              </div>
              <h1>
                Make LinkedIn
                <br />
                your <em>revenue line.</em>
              </h1>
              <p>
                We find potential clients for {company} through the topics they engage with on LinkedIn. We publish
                five posts a week in your voice, start conversations and book qualified calls.
              </p>
              <a className="button" href="#findings" data-scan-click="see-findings">
                See who we’d reach{' '}
                <i>
                  <Glyph name="down" />
                </i>
              </a>
            </div>
            <Audience
              fixture={fixture}
              role={plan.segments[0]?.label || plan.buyerRole}
              explain={() => show(<Criteria fixture={fixture} />)}
            />
          </section>
          <Pipeline {...props} />
          <Publishing fixture={fixture} show={show} />
          <Qualification {...props} />
          <Proof show={evidence} company={company} />
          <section className="wrap scene20" id="ownership" data-scan-section="service">
            <h2>
              We run LinkedIn. <span>You take the calls.</span>
            </h2>
            <div>
              <p>
                Share a few sales calls with clients you want more of. We’ll turn your answers into posts, reach
                out to similar companies and handle each conversation through booking.
              </p>
              <p>
                You can follow every reply on your board. Your audience, content and email list stay with {company}
                .
              </p>
              <button
                className="link20"
                data-scan-click="scope"
                onClick={() =>
                  show(
                    <>
                      <h3>Working with {company}</h3>
                      <h4>What we need from you</h4>
                      <p>
                        Show us which clients you’d like more of, who you already know and what makes a meeting
                        worth your time.
                      </p>
                      <h4>What we handle</h4>
                      <p>
                        We research companies, write and publish your posts, make useful resources for buyers and
                        run conversations from the first introduction to the calendar invitation.
                      </p>
                      <h4>What stays with you</h4>
                      <p>
                        Your LinkedIn connections, published work and the list of people who signed up for your
                        emails stay yours.
                      </p>
                    </>,
                  )
                }
              >
                Working with {company} <Glyph name="plus" />
              </button>
            </div>
          </section>
          <section className="wrap" id="close" data-scan-section="close">
            <div>
              <h2>
                Find your next
                <br />
                client
              </h2>
              <p>
                Bring a client you’d like more of. In 30 minutes, we’ll look for two more companies with a similar
                problem and draft the first message together.
              </p>
              <a
                className="button"
                href={bookUrl(slug, 'close')}
                target="_blank"
                rel="noreferrer"
                data-scan-click="book-close"
              >
                Find similar buyers with Iván{' '}
                <i>
                  <Glyph name="up" />
                </i>
              </a>
            </div>
            <img className="founder" alt="Iván Manfredi" src={ivan} loading="lazy" />
          </section>
        </main>
        <footer className="wrap">
          <a className="logo" href="#top">
            inbound<span>on</span>steroids
          </a>
          <a href="#top">Back to top ↑</a>
        </footer>
        <dialog
          ref={modal}
          aria-label="Report details"
          onClose={() => display(null)}
          onClick={(e) => {
            if (e.target === e.currentTarget) modal.current?.close();
          }}
        >
          <div className="panel20">
            <button className="exit20" aria-label="Close details" onClick={() => modal.current?.close()}>
              <Glyph name="x" />
            </button>
            {panel}
          </div>
        </dialog>
      </div>
    </StoryContext.Provider>
  );
}
