import React, { useState } from 'react';
import { ArrowRight, MessageSquare } from 'lucide-react';
import { usable } from '../v21/data';
import { useStory } from '../../context';
import { BrandMark, brandPalette, textAccentOn } from '../../BrandSlide';
import { cleanCopy } from '../../RichText';
import { storageImage, withOriginal } from '../../v2/storageImage';
import { lines, nameLine, splitPoint, coverSteps } from './editorial';

function usePress() {
  const p = useStory(),
    inks = brandPalette(p.resource.brand);
  return {
    p,
    inks,
    style: {
      '--paper22': inks.light,
      '--ink22': inks.dark,
      '--fill22': inks.accentOnLight,
      '--type22': textAccentOn(inks.accent, inks.light, 6),
      '--glow22': textAccentOn(inks.accent, inks.dark, 8),
      '--reverse22': inks.textOnDark,
    } as React.CSSProperties,
  };
}

function Signature({ ground, photo }: { ground: string; photo?: string }) {
  const p = useStory();
  const [failed, fail] = useState(false);
  return (
    <span className="signature22">
      <span className="mark22">
        <BrandMark ground={ground} height={32} />
      </span>
      <span className="credit22">
        {photo && !failed && (
          <img
            alt=""
            referrerPolicy="no-referrer"
            src={storageImage(photo, 120)}
            onError={withOriginal(photo, () => fail(true))}
            onLoad={(e) => {
              e.currentTarget.style.visibility = 'visible';
            }}
          />
        )}
        {nameLine(p.founderName)}
      </span>
    </span>
  );
}

// Portraits are limited to the scanned founder. Use a type-led cover when
// the original is unavailable or too small to support a hero crop.
export function Poster({ photo, actions }: { photo?: string; actions: boolean }) {
  const { p, inks, style } = usePress();
  const [failed, fail] = useState(false);
  const parts = lines(p),
    steps = actions ? coverSteps(p) : [];
  const portrait = photo && !failed;
  const single = steps.length > 0;
  const longest = Math.max(...(single ? steps : parts.join(' ').split(/\s+/)).map((s) => s.length));
  const size = single
    ? Math.min(12.45, 74 / longest)
    : Math.min(
        portrait ? 7.75 : 10.5,
        62 / Math.sqrt(parts.join('').length + 1),
        (portrait ? 85 : 137) / longest,
      );
  return (
    <span
      className="poster22"
      style={style}
      data-photo={!!portrait}
      data-steps={single}
      data-document={p.resource.mode === 'document'}
    >
      <Signature ground={inks.light} />
      <span className="composition22">
        <span className="display22" style={{ fontSize: Math.max(5.4, size) + 'cqw' }}>
          {(single ? steps : parts).map((s, i) => (
            <span key={i}>{s}</span>
          ))}
        </span>
        {portrait && (
          <span className="portrait22" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <img
              alt=""
              src={storageImage(photo, 640)}
              referrerPolicy="no-referrer"
              decoding="async"
              onLoad={(e) => {
                const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                if (Math.min(w, h) < 256 || w / h < 0.57 || w / h > 1.7) fail(true);
              }}
              onError={withOriginal(photo, () => fail(true))}
            />
          </span>
        )}
      </span>
      <span className="band22">
        <span>
          {single
            ? parts.map((s, i) => <span key={i}>{s}</span>)
            : usable(p.cover?.left) && p.cover.left.length <= 50
              ? cleanCopy(p.cover.left)
              : cleanCopy(p.magnet)}
        </span>
        <span className="keyword22">
          <MessageSquare aria-hidden="true" />
          <span>
            Comment <b>{p.keyword}</b>
          </span>
        </span>
      </span>
    </span>
  );
}

function Criteria({ points }: { points: string[] }) {
  const rows = points.map(splitPoint);
  const labels = rows.every((r) => r.key && r.key.length <= 12);
  const quadrant =
    labels && rows.length === 4 && rows.every((r) => r.key.length <= 8 && r.value.length <= 58);
  return (
    <span className="criteria22" data-labeled={labels} data-quadrant={quadrant}>
      {rows.map(({ key, value }, i) => (
        <span className="rule22" key={i}>
          <b>{labels ? key : String(i + 1).padStart(2, '0')}</b>
          <span>{labels ? value : cleanCopy(points[i])}</span>
        </span>
      ))}
    </span>
  );
}

// The document and the signed, single-image edit use the same approved rows.
export function Sheet({ page, graphic = false, photo }: { page: number; graphic?: boolean; photo?: string }) {
  const { p, inks, style } = usePress(),
    slide = p.slides[page];
  const points = slide.points || [],
    front = page === 0 && !points.length;
  const headline = cleanCopy(slide.title);
  const titleSize = Math.min(
    front ? 10.1 : 7.5,
    Math.max(5.55, (front ? 67 : 52) / Math.sqrt(headline.length + 2)),
  );
  return (
    <span className="paper22" style={style} data-front={front} data-graphic={graphic}>
      <Signature ground={front || graphic ? inks.dark : inks.light} photo={graphic ? photo : undefined} />
      <span className="piece22" style={{ fontSize: titleSize + 'cqw' }}>
        {headline}
      </span>
      {points.length ? (
        <Criteria points={points} />
      ) : (
        <span className="argument22">{cleanCopy(slide.body)}</span>
      )}
      {front && (
        <span className="folio22" aria-hidden="true">
          {p.slides.map((_, i) => (
            <i key={i} />
          ))}{' '}
          <ArrowRight />
        </span>
      )}
    </span>
  );
}
