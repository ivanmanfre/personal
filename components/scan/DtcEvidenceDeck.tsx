import React from 'react';

type Source = { label: string; date: string; href: string; image: React.ReactNode };

// Native radios keep both captures and their actual source pages usable before hydration.
export function EvidenceDeck({ store, other }: { store: Source; other?: Source }) {
  const sources = other ? [store, other] : [store];
  return <fieldset className="ris-deck">
    <legend className="ris-deck-reader">Reviewed sources</legend>
    <div className="ris-sun-frame"><svg aria-hidden="true" className="ris-sun" viewBox="-300 -300 600 600">
      <circle r="163" fill="#ffc71d" />
      {Array.from({ length: 64 }, (_, i) =>
        <path key={i} transform={'rotate(' + i * 5.625 + ')'} d="M-6 -160 L-2 -292 L2 -292 L6 -160Z" fill="#ffc71d" />)}
    </svg></div>
    {other && <div className="ris-deck-index">
      {sources.map((source, i) => <label key={source.href}>
        <input type="radio" name="ris-source" value={i} defaultChecked={i === 0} />
        <span>{source.label}</span>
      </label>)}
    </div>}
    <div className="ris-plates">
      {sources.map((source, i) => <figure key={source.href} className={'ris-plate ris-plate-' + i}>
        <div className="ris-print">{source.image}
          <a className="ris-plate-link" aria-label={'Open source for ' + source.label} href={source.href} target="_blank" rel="noopener noreferrer" />
        </div>
        <figcaption><a href={source.href} target="_blank" rel="noopener noreferrer">
          {source.label} · Captured {source.date} ↗
        </a></figcaption>
      </figure>)}
    </div>
  </fieldset>;
}
