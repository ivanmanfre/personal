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
  if (idea.domain !== domain || typeof idea.digest !== 'string' || !/^[a-f0-9]{64}$/.test(idea.digest) ||
      !filled(idea.recorded_at) || !Number.isFinite(Date.parse(idea.recorded_at)) || ![idea.heading, idea.context, idea.plan].every(filled) ||
      (idea.measure !== null && !filled(idea.measure)) || !Array.isArray(idea.sources) || idea.sources.length !== 2) return false;
  return idea.sources.every((source, i) => {
    try {
      const url = new URL(source.url);
      return filled(source.url) && !/[\s\\@]/.test(source.url) && filled(source.quote) && url.protocol === 'https:' && !url.username && !url.password &&
        (i === 1 || host(url.hostname) === host(domain));
    } catch { return false; }
  });
}

export function ResearchIdea({ idea, domain }: { idea?: Idea; domain: string }) {
  if (!idea || !valid(idea, domain)) return null;
  const date = new Date(idea.recorded_at).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
  // The approved plan can repeat the title and metric verbatim on older reports.
  const key = (s: string) => s.trim().toLowerCase().replace(/[.?!]+$/, '');
  const repeated = [idea.heading, idea.context, idea.measure, idea.measure && `${idea.heading} and measure ${idea.measure}`]
    .some(text => text && key(text) === key(idea.plan));
  const paragraphs = idea.context.trim().split(/\n+/);
  if (paragraphs.length === 1 && paragraphs[0].length > 220) {
    const [context] = paragraphs;
    const boundary = context.search(/(?<=[.!?]) (?=(?:You |Your |We |I |The |That |This |But ))/);
    if (boundary > 0) paragraphs.splice(0, 1, context.slice(0, boundary), context.slice(boundary + 1));
  }
  return (
    <section className="ris-idea" id="growth-idea" aria-labelledby="growth-idea-title" data-scan-section="growth-idea" data-idea-digest={idea.digest}>
      <div className="ris-shell ris-idea-layout">
        <header>
          <p className="ris-label">Proposed experiment</p>
          <h2 id="growth-idea-title" dir="auto">{idea.heading}</h2>
        </header>
        <div className="ris-idea-context">
          {paragraphs.map((text, i) => <p key={i} dir="auto">{text}</p>)}
          {!repeated && <p dir="auto" className="ris-idea-plan">{idea.plan}</p>}
        </div>
        {idea.measure && <div className="ris-idea-measure">
          <h3>What to measure</h3>
          <p dir="auto">{idea.measure}</p>
        </div>}
        <details className="ris-evidence">
          <summary>Sources <span aria-hidden="true">+</span></summary>
          <div>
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
    </section>
  );
}
