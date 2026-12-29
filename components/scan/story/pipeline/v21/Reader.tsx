import React, { useEffect, useRef } from 'react';
import { ArrowUpRight, X, FileText } from 'lucide-react';
import { Avatar } from '../Audience';
import { useStory } from '../../context';
import { cleanCopy } from '../../RichText';
import type { JourneyFixture } from '../../../../dev/scan-walkthrough/journey/model';

/** This is the approved outbound part of the draft, with no invented buyer or outcome. */
export function Reader({
  fixture,
  close,
  open,
  thumbnail,
  fileLabel,
}: {
  fixture: JourneyFixture;
  close: () => void;
  open: () => void;
  thumbnail?: React.ReactNode;
  fileLabel?: string;
}) {
  const p = useStory();
  const pane = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = pane.current;
    if (!el) return;
    el.querySelector('button')?.focus({ preventScroll: true });
    // Move a clipped preview into view immediately. A smooth scroll competes
    // with the attachment tap and native dialog focus on mobile Safari.
    const rect = el.getBoundingClientRect();
    if (rect.top < 88 || rect.bottom > window.innerHeight - 8)
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, []);
  return (
    <div
      ref={pane}
      role="region"
      id="reply-view"
      className="reader21"
      aria-label="Private reply preview"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
      }}
    >
      <div className="readerBar21">
        <b>Private reply preview</b>
        <button aria-label="Close private reply" data-scan-click="reply-close" onClick={close}>
          <X size={19} />
        </button>
      </div>
      <div className="readerBody21">
        <Avatar fixture={fixture} />
        <div>
          <b>{fixture.founder.name}</b>
          <div className="outgoing21">{cleanCopy(p.message)}</div>
          <button className="attachment21" data-scan-click="reply-resource" onClick={open}>
            {thumbnail || <FileText size={23} />}
            <span>
              {p.magnet}
              {fileLabel && <small className="file22">{fileLabel} · ZIP</small>}
            </span>
            <ArrowUpRight size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
