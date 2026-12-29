import React, { useEffect, useRef } from 'react';

// Animate a copy, not the original focus target. Use stage-relative
// coordinates so a sticky report and a nested reader scroll together.
export function MovingAttachment({ children }: { children: React.ReactNode }) {
  const dest = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const target = dest.current;
    if (!target || !target.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const stage = target.closest<HTMLElement>('.stage21');
    const original = stage?.querySelector<HTMLElement>('.surface22 .poster22');
    if (!stage || !original) return;
    let ghost: HTMLDivElement | undefined;
    let flight: Animation | undefined;
    const frame = requestAnimationFrame(() => {
      const a = original.getBoundingClientRect(),
        b = target.getBoundingClientRect(),
        host = stage.getBoundingClientRect();
      const clip = target.closest('.readerBody21')?.getBoundingClientRect();
      if (!b.width || !a.width || !clip || b.top >= clip.bottom || b.bottom < clip.top) return;
      ghost = document.createElement('div');
      ghost.className = 'flight22';
      ghost.setAttribute('aria-hidden', 'true');
      Object.assign(ghost.style, {
        top: a.top - host.top + 'px',
        left: a.left - host.left + 'px',
        width: a.width + 'px',
      });
      ghost.append(original.cloneNode(true));
      stage.append(ghost);
      const finish =
        'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px) scale(' + b.width / a.width + ')';
      flight = ghost.animate(
        [
          { transform: 'translate(0,0) scale(1)', opacity: 0.97 },
          { transform: finish, opacity: 1, offset: 0.89 },
          { transform: finish, opacity: 0 },
        ],
        { duration: 540, easing: 'cubic-bezier(.28,.62,.26,1)' },
      );
      flight.onfinish = () => ghost?.remove();
    });
    return () => {
      cancelAnimationFrame(frame);
      flight?.cancel();
      ghost?.remove();
    };
  }, []);
  return (
    <span className="mini22" aria-hidden="true" ref={dest}>
      {children}
    </span>
  );
}
