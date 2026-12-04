import React from 'react';
import {Paperclip, ArrowUpRight} from 'lucide-react';
import type {JourneyFixture} from '../../../dev/scan-walkthrough/journey/model';
import {useStory} from '../context';
import {SARAH, TOM, firstOf, resourceNoun, say, slugify} from './data';

type P = {name: string; initials: string};
function Head({p, role, status}: {p: P; role: string; status: string}) {
 return <header className="ob-head"><span className="ob-av">{p.initials}<i aria-hidden="true"/></span><div><b>{p.name}</b>{role && <small>{role}</small>}<em>{status}</em></div><span className="ob-in" aria-hidden="true">in</span></header>;
}
const Me = ({children}: {children: React.ReactNode}) => <p className="is-mine">{children}</p>;
const Them = ({children}: {children: React.ReactNode}) => <p>{children}</p>;

/** Warm reply: Sarah (a placeholder) commented the keyword; the messages are the scan's own drafts. */
function Warm({fixture}: {fixture: JourneyFixture}) {
 const plan = useStory(), first = firstOf(fixture), noun = resourceNoun(plan), avatar = fixture.founder.avatarUrl || fixture.profileAudit?.avatarUrl;
 const skills = (plan.resource?.mode === 'skills' && plan.resource.options?.[0]?.skills) || [], questions = plan.resource?.mode === 'assessment' ? plan.resource.options?.[0]?.assessment?.questions : undefined;
 const file = skills.length
  ? <p className="is-mine ob-file"><span className="ob-file-icon"><Paperclip size={15}/></span><span><b>{(slugify(plan.resource.title) || 'kit') + '.zip'}</b><small>{skills.length === 1 ? 'One Claude skill' : `${skills.length} Claude skills`}</small></span></p>
  : <p className="is-mine ob-file"><span className="ob-file-icon"><ArrowUpRight size={15}/></span><span><b>{plan.resource?.title || plan.magnet}</b><small>{questions ? `${questions} questions · free` : 'Free'}</small></span></p>;
 return <div className="ob-col">
  <h3 className="ob-title"><span>01</span>Warm reply</h3>
  <article className="sp-dm ob-dm" data-mockup="linkedin" aria-label={`Example LinkedIn conversation with ${SARAH.first}`}>
   <Head p={SARAH} role={plan.buyerRole} status="Active now"/>
   {plan.keyword && <div className="ob-trigger">{avatar ? <img src={avatar} alt=""/> : null}<div><small>{SARAH.first} commented on {first}’s post · 2h</small><b>{plan.keyword}</b></div></div>}
   <div className="ob-day">Today</div>
   <div className="sp-dm-thread">
    <Me>Hey {SARAH.first}, here’s the {noun}.</Me>
    {file}
    {say(plan.message, SARAH.first).map((t, i) => <Me key={'m' + i}>{t}</Me>)}
    {plan.reply && <Them>{plan.reply}</Them>}
    {say(plan.next, SARAH.first).map((t, i) => <Me key={'n' + i}>{t}</Me>)}
   </div>
   {avatar && <div className="ob-seen" aria-hidden="true"><img src={avatar} alt=""/>Seen</div>}
  </article>
 </div>;
}

/** Signal-based outreach: the signal we watch for, then the scan's own first message to Tom (a placeholder). */
function Signal() {
 const plan = useStory();
 if (!plan.coldMessage) return null;
 return <div className="ob-col">
  <h3 className="ob-title"><span>02</span>Signal-based outreach</h3>
  {plan.coldTrigger && <article className="ob-post sx-signal" aria-label="The signal we watch for">
   <span className="ob-flag">The signal we watch for</span>
   <p>{plan.coldTrigger}</p>
  </article>}
  <article className="sp-dm ob-dm" data-mockup="linkedin" aria-label={`Example message to ${TOM.first}`}>
   <Head p={TOM} role={plan.buyerRole} status="Sent today"/>
   <div className="sp-dm-thread">
    <Me>Hi {TOM.first}, saw your post.</Me>
    {say(plan.coldMessage, TOM.first).map((t, i) => <Me key={i}>{t}</Me>)}
   </div>
  </article>
 </div>;
}

export function Outreach({fixture, newsletter}: {fixture: JourneyFixture; newsletter: React.ReactNode}) {
 return <div className="ob">
  <div className="ob-grid"><Warm fixture={fixture}/><Signal/></div>
  <div className="ob-col ob-news"><h3 className="ob-title"><span>03</span>Newsletter</h3>{newsletter}</div>
 </div>;
}
