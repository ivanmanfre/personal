import React, { useEffect, useRef, useState } from 'react';
import type { JourneyFixture } from '../../../dev/scan-walkthrough/journey/model';
import { storageImage, withOriginal } from '../v2/storageImage';
import { initials, samplesFor, shorten } from './research';
import { Glyph } from './Glyph';
import { plot } from './plot.js';

export function Avatar({ fixture: f }: { fixture: JourneyFixture }) {
  const [failed, setFailed] = useState(false);
  const url = f.profileAudit?.avatarUrl || f.founder.avatarUrl;
  return url && !failed ? (
    <img
      alt=""
      src={storageImage(url, 400)}
      referrerPolicy="no-referrer"
      onError={withOriginal(url, () => setFailed(true))}
    />
  ) : (
    <span className="initial">{initials(f.founder.name)}</span>
  );
}

export function Audience({
  fixture: f,
  role,
  explain,
  separate,
}: {
  fixture: JourneyFixture;
  role: string;
  explain: () => void;
  separate?: boolean;
}) {
  const samples = samplesFor(f).filter((s) => !separate || s.label !== 'Other posts');
  const [index, select] = useState(0),
    sample = samples[index];
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!sample || !canvas.current || !window.ResizeObserver || !window.matchMedia) return;
    return plot(canvas.current, sample.matches, sample.total);
  }, [sample?.total, sample?.matches, index]);
  const portrait = (
    <div className="subject">
      <Avatar fixture={f} />
      <Glyph name="network" />
    </div>
  );
  if (!sample)
    return (
      <figure className="field">
        <div className="quiet-field">
          <svg viewBox="0 0 440 300" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <ellipse
                key={i}
                cx="220"
                cy="150"
                rx={199 - i * 4}
                ry={95 + i * 6}
                transform={'rotate(' + (-18 + i * 5) + ' 220 150)'}
                stroke="currentColor"
                opacity={0.88 - i * 0.1}
                fill="none"
              />
            ))}
          </svg>
          {portrait}
        </div>
        <figcaption>
          <div className="role-key">Who we’d look for</div>
          <p>{role}</p>
        </figcaption>
      </figure>
    );
  return (
    <figure className="field">
      <div className="constellation">
        <canvas ref={canvas} id="network" aria-hidden="true" width={600} height={518} />
        {portrait}
        <div className="datum" aria-live="polite" aria-atomic="true">
          <div className="count">
            <b>{sample.matches}</b> of <span>{sample.total.toLocaleString('en')}</span>
          </div>
          <div className="group-name">{sample.description}</div>
        </div>
      </div>
      <figcaption>
        <div className="role-key">Matching job titles</div>
        <div className="rubric">{shorten(sample.definition, 190)}</div>
        <button className="method" onClick={explain} data-scan-click="criteria">
          How we counted <Glyph name="plus" />
        </button>
        {samples.length > 1 && (
          <div className="field-choices" role="group" aria-label="Compare the samples">
            {samples.map((s, i) => (
              <button
                key={s.label}
                aria-pressed={i === index}
                data-scan-click={'sample-' + i}
                onClick={() => select(i)}
              >
                {s.label} <b>{((s.matches / s.total) * 100).toFixed(1)}%</b>
                {separate && (
                  <small>
                    {s.matches.toLocaleString('en')} of {s.total.toLocaleString('en')}
                  </small>
                )}
              </button>
            ))}
          </div>
        )}
      </figcaption>
    </figure>
  );
}

export function Criteria({ fixture: f, separate }: { fixture: JourneyFixture; separate?: boolean }) {
  const samples = samplesFor(f).filter((s) => !separate || s.label !== 'Other posts');
  return (
    <>
      <h3>Who we counted</h3>
      <p>{samples[0]?.definition}</p>
      {samples.map((s) => (
        <p key={s.label}>
          <strong>
            {s.matches} of {s.total.toLocaleString('en')} {s.description}
          </strong>{' '}
          had job titles that matched the audience we’d look for.
          {s.label === 'Your posts' && !!f.audience?.posts && <> We checked {f.audience.posts} of your posts.</>}
          {s.label === 'Other posts' && !!f.outsideBuyers?.postsRead && (
            <> We checked {f.outsideBuyers.postsRead} posts in your market.</>
          )}
        </p>
      ))}
      <p>
        One person can appear in several samples. We check their current job, any work you’ve already done together
        and their interest in a project before suggesting a call.
      </p>
    </>
  );
}
