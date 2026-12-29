import React, { useState } from 'react';
import { useStory } from '../../context';
import { Glyph } from '../Glyph';
import type { ShowProof } from '../Proof';
import mattan from '../art/mattan-av.webp';
import davorin from '../art/davorin-av.jpg';
import { commerceAudience } from './sources';
import './bookings.css';

// Selected bookings documented in /case/arch/ and /case/rise-dtc/.
// The evidence available for one conversation doesn't explain the other bookings.
const clients = {
  arch: {
    brand: 'ARCH',
    photo: davorin,
    person: 'Davorin Smit',
    calls: [
      ['Plus500 Canada', 'CEO'],
      ['ZiMAD', 'Chief Business Development Officer'],
      ['Pixel Federation', 'Strategic Partnerships'],
    ],
    buyer: 'Pixel Federation',
    reason:
      'Their partnerships lead asked for a call after reading our audit of 56 videos about TrainStation 3.',
    panel: 'arch',
  },
  rise: {
    brand: 'RISE DTC',
    photo: mattan,
    person: 'Mattan Danino',
    calls: [
      ['The Heart Company', 'Founder and CEO'],
      ['Good Candy', 'Co-founder and Chief Commercial Officer'],
      ['Krack’d Snacks', 'Founder and CEO'],
    ],
    buyer: 'Krack’d Snacks',
    reason: 'The founder confirmed a time when we followed up 60 days after sending our store review.',
    panel: 'messages',
  },
} as const;

export function ClientBookings({ show }: { show: ShowProof }) {
  const plan = useStory();
  const [key, select] = useState<keyof typeof clients>(() => (commerceAudience(plan) ? 'rise' : 'arch'));
  const client = clients[key];
  return (
    <aside
      id="bookings"
      className="evidence-band"
      data-scan-section="booking-example"
      aria-label="Client bookings"
    >
      <div className="wrap clients22">
        <div className="clients22-choose">
          <h2>
            Calls we booked <br />
            for {client.brand}
          </h2>
          <div role="group" aria-label="Choose a client">
            {(['arch', 'rise'] as const).map((id) => (
              <button
                key={id}
                aria-pressed={key === id}
                onClick={() => select(id)}
                data-scan-click={'bookings-' + id}
              >
                <img src={clients[id].photo} alt="" width="28" height="28" />
                {clients[id].brand}
              </button>
            ))}
          </div>
        </div>
        <div className="clients22-ink" key={key} aria-live="polite" aria-atomic="true">
          <div>
            <dl aria-label={'Calls booked for ' + client.person}>
              {client.calls.map(([org, role]) => (
                <div key={org}>
                  <dt>{org}</dt>
                  <dd>{role}</dd>
                </div>
              ))}
            </dl>
            <button className="clients22-link" data-scan-click="client-bookings" onClick={() => show('roll')}>
              More bookings <Glyph name="plus" />
            </button>
          </div>
          <div className="clients22-detail">
            <strong>{client.buyer}</strong>
            <p>{client.reason}</p>
            <button
              className="clients22-link"
              data-scan-click="booking-transcript"
              onClick={() => show(client.panel)}
            >
              Read the LinkedIn exchange <Glyph name="right" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
