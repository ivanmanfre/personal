import React from 'react';
import './ResearchIdea.css';

export type Idea = {
  domain: string;
  digest: string;
  recorded_at: string;
  heading: string;
  context: string;
  plan: string;
  measure: string | null;
  sources: { url: string; quote: string }[];
};

const filled = (value: unknown) => typeof value === 'string' && value.trim().length > 0;
const host = (domain: string) => domain.toLowerCase().replace(/^www\./, '');

function valid(idea: Idea, domain: string) {
  if (idea.domain !== domain || !/^[a-f0-9]{64}$/.test(idea.digest) ||
      !Number.isFinite(Date.parse(idea.recorded_at)) || ![idea.heading, idea.context, idea.plan].every(filled) ||
      (idea.measure !== null && !filled(idea.measure)) || !Array.isArray(idea.sources) || idea.sources.length !== 2) return false;
  return idea.sources.every((source, i) => {
    try {
      const url = new URL(source.url);
      return filled(source.quote) && url.protocol === 'https:' && !url.username && !url.password &&
        (i === 1 || host(url.hostname) === host(domain));
    } catch { return false; }
  });
}

export function ResearchIdea({ idea, domain }: { idea?: Idea; domain: string }) {
  if (!idea || !valid(idea, domain)) return null;
  const date = new Date(idea.recorded_at).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
  return (
    <section className="ris-idea" id="growth-idea" aria-labelledby="growth-idea-title" data-scan-section="growth-idea" data-idea-digest={idea.digest}>
      <div className="ris-shell ris-idea-layout">
        <div>
          <p className="ris-label">Proposed experiment</p>
          <h2 id="growth-idea-title" dir="auto">{idea.heading}</h2>
        </div>
        <div>
          <p className="ris-idea-context" dir="auto">{idea.context}</p>
          <div className="ris-idea-measure">
            <h3>{idea.measure ? 'What to measure' : 'How to test it'}</h3>
            <p dir="auto">{idea.measure || idea.plan}</p>
          </div>
          <details className="ris-evidence">
            <summary>{idea.plan === idea.measure || !idea.measure ? 'Sources' : 'Test plan & sources'} <span aria-hidden="true">+</span></summary>
            <div>
              {idea.measure && idea.plan !== idea.measure && <p dir="auto">{idea.plan}</p>}
              {idea.sources.map(({ url, quote }, i) => (
                <blockquote key={i}>
                  <p dir="auto">“{quote}”</p>
                  <a href={url} target="_blank" rel="noopener noreferrer">{host(new URL(url).hostname)} ↗</a>
                </blockquote>
              ))}
              <small>Sources checked {date}</small>
            </div>
          </details>
        </div>
      </div>
    </section>
  );
}
