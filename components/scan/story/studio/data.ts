import type {StoryEdition} from '../types';
import type {JourneyFixture, CompetitorEngager} from '../../../dev/scan-walkthrough/journey/model';
import {bubbles} from '../StudioPlan';

/** Placeholder people for the outreach and booking demos. Invented on purpose, the way the approved page names them:
 *  a named person reads as a real conversation, an "example buyer" label does not. Their role comes from the scan. */
export const SARAH = {name: 'Sarah Lindqvist', first: 'Sarah', initials: 'SL'};
export const TOM = {name: 'Tom Becker', first: 'Tom', initials: 'TB'};

/** What the lead magnet is called in running text. */
export function resourceNoun(plan: StoryEdition): string {
 const mode = plan.resource?.mode;
 if (mode === 'skills') return 'kit';
 if (mode === 'assessment') return 'assessment';
 if (mode === 'planner') return 'planner';
 if (mode === 'question') return 'question set';
 return 'guide';
}
/** "a kit", "an assessment". */
export const withArticle = (noun: string) => (/^[aeiou]/i.test(noun) ? 'an ' : 'a ') + noun;
export const initials = (n: string) => n.split(/\s+/).map(w => w.replace(/[^\p{L}]/gu, '')[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
export const shortHead = (h: string) => h.split(/\s[|·•]\s|\s@\s/)[0].trim();
export const publication = (s: string) => s.split(' - ')[0];
export function when(s?: string): string {
 const d = s ? new Date(s.slice(0, 10) + 'T12:00:00Z') : null;
 return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('en-GB', {day: 'numeric', month: 'short', timeZone: 'UTC'}) : '';
}
export const year = (s?: string) => { const y = s ? +s.slice(0, 4) : NaN; return y > 2000 && y < 2100 ? y : null; };
/** The company name for running text: the edition's brand, else the scan's company, else "your company". */
export const companyOf = (plan: StoryEdition, fixture: JourneyFixture) => brandName(plan.brand) || (plan.companyName || fixture.founder.company || '').trim();
/** The edition's brand as a name. Some stored editions hold the brand colours there ({"ink":...}) instead of a name;
 *  that is not a name and never prints. */
export const brandName = (brand: unknown) => (typeof brand === 'string' && !/^\s*[{[#]/.test(brand) ? brand.trim() : '');
export const firstOf = (fixture: JourneyFixture) => fixture.founder.firstName || fixture.founder.name.split(/\s+/)[0] || '';
export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
/** A conversation line without its "Buyer:" / founder speaker tag. */
export const unTag = (s: string) => s.replace(/^\s*[^:\n]{1,40}:\s+/, '').trim();
/** The first sentence of a longer text, for one-line notes. */
export const firstSentence = (s: string) => (s.split(/(?<=[.?!])\s+(?=[A-Z])/)[0] || '').trim();
/** Text after a "Rewrite it to:" or "... replace X with:" style lead-in. Handles long editorial preambles before the colon. */
export const afterColon = (s: string) => {
 const dir = s.match(/.*?\b(?:to|with|reads|say|titled|as)\s*:\s*(.+)$/is);
 if (dir) return dir[1].trim();
 return s.replace(/^[^:]{0,120}:\s*/, '').trim();
};
/** Notes written for an internal reader ("Illustrative example: ...") never print as is. */
export const clean = (s?: string) => (s || '').replace(/^\s*(illustrative|example|internal)( example)?\s*[:\-]\s*/i, '').trim();

/** The page address the lead magnet would live on. No domain on the scan: no invented one. */
export function resourceAddress(plan: StoryEdition, fixture: JourneyFixture): {host: string; path: string} | null {
 const domain = (fixture.domain || '').replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');
 if (!domain) return null;
 return {host: `resources.${domain}`, path: `/${slugify(plan.resource?.title || plan.magnet || 'resource') || 'resource'}`};
}

/** The four messages of the example call, speaker tags dropped. Missing lines stay empty and their bubbles hide. */
export function flowMessages(plan: StoryEdition): [string, string, string, string] {
 const m = (plan.flow?.messages || []).map(x => unTag(String(x || '')));
 return [m[0] || '', m[1] || '', m[2] || '', m[3] || ''];
}

/** The outside buyer we show the first message to: a stored note, matched to a person in the list. */
export function noteTarget(fixture: JourneyFixture): {person: CompetitorEngager; note: string} | null {
 const market = fixture.outsideBuyers;
 if (!market) return null;
 for (const n of market.notes || []) {
  const person = market.people.find(p => p.name === n.to);
  if (person && n.note) return {person, note: n.note};
 }
 return null;
}

/** Message bubbles with the placeholder reader's name filled in. */
export const say = (text: string, first: string) => bubbles(fillFirst(text, first));
export const fillFirst = (text: string, first: string) => (text || '').replace(/\{\s*first[\s_]?name\s*\}/gi, first).replace(/^(Hi|Hey|Hello),\s/, `$1 ${first}, `);

/** Banner text from the audit's fix: "Rewrite the banner text to: A · B · C" gives A, B and C. */
export function bannerLines(fix?: string): string[] {
 if (!fix) return [];
 return afterColon(fix).replace(/\.$/, '').split(/\s[·|•]\s/).map(s => s.trim()).filter(Boolean).slice(0, 3);
}
/** The label the audit proposes for the booking link ("labelled Book a free baseline"), else a plain one. */
export function bookingLabel(fix?: string): string {
 const m = fix?.match(/label(?:l)?ed\s+[“"']?([^.“”"']{3,40})/i);
 return m ? m[1].trim() : 'Book a call';
}

/** The buyers section shows when the scan found outside buyers, or found at least one buyer among the founder's own
 *  engagers. "0 of 45 people" with nothing else to show reads as a dead end, so a scan with neither skips the section. */
export function hasBuyerReport(fixture: JourneyFixture): boolean {
 if (fixture.outsideBuyers?.people.length) return true;
 const own = fixture.audience, n = own?.engager_icp_count;
 return !!own && (own.engagers || 0) > 0 && typeof n === 'number' && n > 0;
}
