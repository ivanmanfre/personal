import React from 'react';
import { Glyph } from './Glyph';
import archbrief from './art/arch-brief.webp';
import trainstation from './art/trainstation.webp';
import mattanav from './art/mattan-av.webp';
import mattan360 from './art/mattan-360.webp';
import davorinav from './art/davorin-av.jpg';
import rise1 from './art/rise-1.webp';

// Actual excerpts, in original order. Preview the accepted time, not just an offer to talk.
const riseMessages = [
  <div key="0" className="datebar">
    Jul 30, 2026
  </div>,
  <div key="1" className="msg">
    <img src={mattanav} alt="" />
    <div>
      <b>Mattan Danino</b>I took the liberty of putting together a growth scan of your store so you can see
      how we could help. May I send it over?
    </div>
  </div>,
  <div key="2" className="datebar">
    Aug 1, 2026
  </div>,
  <div key="3" className="msg">
    <span>KS</span>
    <div>
      <b>Founder · Krack’d Snacks</b>sure I'm interested
    </div>
  </div>,
  <div key="4" className="msg">
    <img src={mattanav} alt="" />
    <div>
      <b>Mattan Danino</b>Here's the growth scan. It's mostly the paid and profit side. If it's worth going
      through your real numbers live, grab a time here :)
    </div>
  </div>,
  <div key="5" className="datebar">
    Sep 30, 2026
  </div>,
  <div key="6" className="msg">
    <img src={mattanav} alt="" />
    <div>
      <b>Mattan Danino</b>would you like to chat 15min?
    </div>
  </div>,
  <div key="7" className="msg">
    <span>KS</span>
    <div>
      <b>Founder · Krack’d Snacks</b>sorry this has been on my mind but haven't had time. I'm available Thurs
      2:30pm PST
    </div>
  </div>,
  <div key="8" className="msg">
    <img src={mattanav} alt="" />
    <div>
      <b>Mattan Danino</b>booked you for Thu 3:30pm PT (invite's in your inbox). 2:30 was taken on my side.
    </div>
  </div>,
  <div key="9" className="msg">
    <span>KS</span>
    <div>
      <b>Founder · Krack’d Snacks</b>Sounds good, thank you
    </div>
  </div>,
];
const archMessages = [
  <div key="1" className="msg">
    <img src={davorinav} alt="" />
    <div>
      <b>Davorin Smit</b>Took the liberty of making you one of our creator audits for TrainStation 3: who
      covers it, which videos carry a paid label, who is missing. May I send it over?
    </div>
  </div>,
  <div key="2" className="msg">
    <span>PF</span>
    <div>
      <b>Pixel Federation</b>sure, pls do, but I cant promise you anything
    </div>
  </div>,
  <div key="3" className="msg">
    <img src={davorinav} alt="" />
    <div>
      <b>Davorin Smit</b>Of course haha, no need. Here is the full audit. If it looks interesting, would it be
      a bad idea to take 30 minutes to go through it live?
    </div>
  </div>,
  <div key="4" className="msg">
    <span>PF</span>
    <div>
      <b>Pixel Federation</b>hey finally checked, actually interesting, how about a call next week?
    </div>
  </div>,
];

export type ProofPanel = 'messages' | 'storeEvidence' | 'research' | 'brief' | 'arch' | 'roll' | 'risePost';
export type ShowProof = (panel: ProofPanel) => void;
export function Evidence({ panel, show }: { panel: ProofPanel; show: ShowProof }) {
  switch (panel) {
    case 'messages':
      return (
        <>
          <h3>RISE DTC and Krack’d Snacks</h3>
          <div className="transcript">{riseMessages}</div>
          <a
            className="plain"
            href="https://inboundonsteroids.com/case/rise-dtc/"
            target="_blank"
            rel="noopener"
          >
            Read the published case <Glyph name="up" />
          </a>
        </>
      );
    case 'arch':
      return (
        <>
          <h3>ARCH and Pixel Federation</h3>
          <p>LinkedIn excerpts from September 2026</p>
          <div className="transcript">{archMessages}</div>
          <a className="plain" href="https://inboundonsteroids.com/case/arch/" target="_blank" rel="noopener">
            Read the published case <Glyph name="up" />
          </a>
        </>
      );
    case 'research':
      return (
        <>
          <h3>The audit we sent</h3>
          <p>
            Across 14 channels, we counted 56 YouTube videos about TrainStation 3 in 30 days. They had 1,796
            views between them. That gave ARCH a concrete way to discuss which creators could reach new
            players.
          </p>
          <img src={trainstation} alt="TrainStation 3 creator audit, August 27, 2026" />
          <button className="plain" onClick={() => show('brief')}>
            See the call brief <Glyph name="right" />
          </button>
        </>
      );
    case 'brief':
      return (
        <>
          <h3>What Davorin received</h3>
          <p>Pixel Federation, September 28, 2026. We removed the contact’s name.</p>
          <a href={archbrief} target="_blank" rel="noopener">
            <img src={archbrief} alt="Open full-size redacted ARCH brief" />
          </a>
        </>
      );
    case 'storeEvidence':
      return (
        <>
          <h3>Krack’d Snacks</h3>
          <p>
            On August 1 the store had ten live products and 28 active Meta ads. We couldn’t find a
            subscription option on the public site. That gave Mattan a question to ask about repeat orders.
          </p>
          <button className="plain" onClick={() => show('messages')}>
            Read the exchange <Glyph name="right" />
          </button>
        </>
      );
    case 'risePost':
      return (
        <>
          <h3>A post we published for RISE</h3>
          <p>Another way buyers can see Mattan’s work while they decide.</p>
          <img src={rise1} alt="RISE DTC LinkedIn post" />
        </>
      );
    case 'roll':
      return (
        <>
          <h3>Calls booked for two clients</h3>
          <h4>RISE DTC</h4>
          <dl>
            <div>
              <dt>Good Candy</dt>
              <dd>Co-founder and Chief Commercial Officer</dd>
            </div>
            <div>
              <dt>Quip Protein Soda</dt>
              <dd>Co-founder, VP of Sales</dd>
            </div>
            <div>
              <dt>Panther Vision</dt>
              <dd>Founder</dd>
            </div>
            <div>
              <dt>The Heart Company</dt>
              <dd>CEO and Founder</dd>
            </div>
            <div>
              <dt>Krack’d Snacks</dt>
              <dd>Founder and CEO</dd>
            </div>
          </dl>
          <button className="plain" onClick={() => show('messages')} data-scan-click="open-messages">
            Read the Krack’d Snacks exchange <Glyph name="right" />
          </button>
          <h4>ARCH</h4>
          <dl>
            <div>
              <dt>Pixel Federation</dt>
              <dd>Strategic Partnerships</dd>
            </div>
            <div>
              <dt>ZiMAD</dt>
              <dd>Chief Business Development Officer</dd>
            </div>
            <div>
              <dt>Plus500</dt>
              <dd>CEO, Plus500 Canada</dd>
            </div>
            <div>
              <dt>DoktorABC</dt>
              <dd>Head of Influencer Marketing</dd>
            </div>
            <div>
              <dt>Iterative Games</dt>
              <dd>Co-founder and CEO</dd>
            </div>
          </dl>
          <button className="plain" onClick={() => show('arch')} data-scan-click="open-arch">
            Read the Pixel Federation exchange <Glyph name="right" />
          </button>
        </>
      );
  }
}

export function Proof({
  show,
  company,
  separate,
  illustrated,
}: {
  separate?: boolean;
  illustrated?: boolean;
  show: ShowProof;
  company: string;
}) {
  return (
    <>
      <section id="results" className="scene20" data-scan-section="follow-up">
        <div className="wrap">
          <div className="proofline">
            <div className="credit20">
              <img width="46" height="46" src={mattan360} alt="" />
              <div>
                <b>Mattan Danino</b>
                <small>Founder, RISE DTC</small>
              </div>
            </div>
            <a
              href="https://inboundonsteroids.com/case/rise-dtc/"
              target="_blank"
              rel="noopener"
              className="link20"
            >
              RISE DTC case study <Glyph name="up" />
            </a>
          </div>
          <div className="spread">
            <h2>
              Keep booking calls <span>while buyers decide.</span>
            </h2>
            {illustrated ? (
              <div>
                <button className="link20" onClick={() => show('risePost')}>
                  A post we published for RISE <Glyph name="up" />
                </button>
              </div>
            ) : (
              <p>
                We follow up on earlier conversations while we start new ones. For Mattan, we wrote posts from
                his sales calls and reached out to founders active in ecommerce discussions on LinkedIn.
              </p>
            )}
          </div>
          <div className="cal-scene">
            <div className="cal-art">
              <div className="cal-still" aria-hidden="true">
                <div className="cal-block">
                  <div className="cal-leaves"></div>
                  <div className="cal-sheet">
                    <div className="cal-paper">
                      <span className="cal-day">1</span>
                      <span className="cal-weekday">Saturday</span>
                    </div>
                  </div>
                  <div className="cal-head">
                    <span className="cal-month">August</span>
                    <small>2026</small>
                  </div>
                  <div className="cal-rings">
                    <i></i>
                    <i></i>
                  </div>
                </div>
              </div>
              <div className="cal-transport">
                <button type="button" id="play" aria-label="Pause timeline">
                  <svg viewBox="0 0 24 24" className="cal-pause">
                    <path d="M8.5 6v12M15.5 6v12" />
                  </svg>
                  <svg viewBox="0 0 24 24" className="cal-start">
                    <path d="M8 5 19 12 8 19Z" />
                  </svg>
                  <svg viewBox="0 0 24 24" className="cal-replay">
                    <path d="M4 9v-5M4 9h5M4 9a8.5 8.5 0 1 1-.15 6.1" />
                  </svg>
                </button>
                <div className="cal-time">
                  <label htmlFor="scrub">Time since the review</label>
                  <div className="cal-ticks" aria-hidden="true"></div>
                  <input
                    id="scrub"
                    min="0"
                    max="60"
                    defaultValue="0"
                    type="range"
                    step="1"
                    aria-valuetext="August 1, review sent"
                  />
                  <div className="cal-times">
                    <span>Aug 1</span>
                    <span>Sep 30</span>
                  </div>
                </div>
              </div>
            </div>
            <div
              className="cal-log"
              role="group"
              aria-label="Booking timeline. Choose a date to move the calendar."
            >
              <svg className="cal-loop" aria-hidden="true" preserveAspectRatio="none">
                <path className="cal-past" pathLength="1" />
                <path className="cal-active" pathLength="1" />
                <circle r="3.5" />
              </svg>
              <button type="button" className="cal-event" data-value="0" aria-pressed="true">
                <span className="cal-dot"></span>
                <time dateTime="2026-08-01">Aug 1</time>
                <span className="cal-entry">
                  <b>Krack’d Snacks</b>
                  <span>We sent a store review showing 28 active ads and no visible way to subscribe.</span>
                </span>
              </button>
              <button type="button" className="cal-event" data-value="5" aria-pressed="false">
                <span className="cal-dot"></span>
                <time dateTime="2026-08-06">Aug 6</time>
                <span className="cal-entry">
                  <b>Panther Vision</b>
                  <span>While Krack’d was quiet, Panther Vision’s founder booked a call with Mattan.</span>
                </span>
              </button>
              <button type="button" className="cal-event" data-value="60" aria-pressed="false">
                <span className="cal-dot"></span>
                <time dateTime="2026-09-30">Sep 30</time>
                <span className="cal-entry">
                  <b>Krack’d Snacks</b>
                  <span>
                    We followed up <strong>60 days after the review.</strong> The founder confirmed a time for
                    the call.
                  </span>
                </span>
              </button>
            </div>
          </div>
          {separate && (
            <div className="parallel" aria-label="Two booking timelines, synchronized with the calendar">
              <div>
                <b>Krack’d Snacks</b>
                <span className="timeline-track">
                  <i />
                  <strong>Review sent</strong>
                  <em>Booked Sep 30</em>
                </span>
              </div>
              <div>
                <b>Panther Vision</b>
                <span className="timeline-track">
                  <i />
                  <em>Booked Aug 6</em>
                </span>
              </div>
            </div>
          )}
          <div className="proofend">
            <div>
              {illustrated ? (
                <h3>How the founder replied</h3>
              ) : (
                <>
                  <h3>We booked calls with five founders</h3>
                  <p>
                    Mattan’s other three bookings came from <b>Good Candy</b>, <b>Quip Protein Soda</b> and{' '}
                    <b>The Heart Company</b>.
                  </p>
                </>
              )}
              <button
                className="link20"
                onClick={() => show('storeEvidence')}
                data-scan-click="open-storeEvidence"
              >
                Inside the store review <Glyph name="plus" />
              </button>
            </div>
            <div className="thread20">
              <div>
                <Glyph name="network" /> <b>Krack’d Snacks</b>
                <span>Sep 30, 2026</span>
              </div>
              <div className="thread-content">{riseMessages.slice(illustrated ? -3 : -2)}</div>
              <button onClick={() => show('messages')} data-scan-click="open-messages">
                Full exchange <Glyph name="right" />
              </button>
            </div>
          </div>

          {!illustrated && (
            <div className="fine20">
              <p>
                For {company}, we’d keep track of what each buyer is waiting for. When they reach a decision
                date or announce a relevant change, we can pick up where they left off.
              </p>
              <button className="link20" onClick={() => show('risePost')}>
                A post we published for RISE <Glyph name="up" />
              </button>
            </div>
          )}
        </div>
      </section>
      <section className="scene20" id="handoff" data-scan-section="handoff">
        <div className="wrap">
          <div className="spread">
            <h2>
              Know what to ask <span>on the first call.</span>
            </h2>
            <p>
              You get the conversation and a brief with the buyer’s priorities, the evidence behind them and
              the questions still open. Here’s what we prepared for{' '}
              <a href="https://inboundonsteroids.com/case/arch/" target="_blank" rel="noopener">
                Davorin at ARCH
              </a>
              .
            </p>
          </div>
          <div className="handoff20">
            <div className="portfolio20">
              <button
                className="audit20"
                onClick={() => show('research')}
                data-scan-click="open-research"
                aria-label="Open the TrainStation 3 audit"
              >
                <img alt="The TrainStation 3 audit for Pixel Federation" src={trainstation} />
              </button>
              <button
                className="paper20"
                onClick={() => show('brief')}
                data-scan-click="open-brief"
                aria-label="Enlarge the redacted ARCH call brief"
              >
                <img
                  alt="Pixel Federation call brief, September 28, 2026. The contact’s name is removed."
                  src={archbrief}
                />
                <span>
                  <Glyph name="magnify" />
                </span>
              </button>
            </div>
            <div className="reader20">
              <h3>Pixel Federation</h3>
              <p>
                ARCH helps studios hire creators to promote their games. We reviewed{' '}
                <button onClick={() => show('research')} data-scan-click="open-research">
                  56 videos about TrainStation 3
                </button>{' '}
                and shared the audit with the studio’s partnerships lead.
              </p>
              <div className="thread20">
                <div>
                  <Glyph name="network" /> <b>LinkedIn excerpts</b>
                  <span>Sep 2026</span>
                </div>
                <div className="thread-content">
                  {archMessages[0]}
                  <small className="interval20">After we sent the audit</small>
                  {archMessages[3]}
                </div>
                <button onClick={() => show('arch')} data-scan-click="open-arch">
                  Full exchange <Glyph name="right" />
                </button>
              </div>
            </div>
          </div>

          <div className="fine20">
            {!illustrated && (
              <p>
                For each call we book you, we’ll separate what the buyer told us from the questions you still
                need to ask.
              </p>
            )}
            <button className="link20" onClick={() => show('roll')} data-scan-click="bookings-evidence">
              {illustrated ? 'See the booking list' : '10 client bookings'} <Glyph name="plus" />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
