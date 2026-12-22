import { readPeriod } from './period.ts';

const start = Date.parse('2026-11-24T15:00:00Z') / 1000;
const end = Date.parse('2026-12-24T15:00:00Z') / 1000;
const zone = 'America/New_York';
const rows = [
  {
    key: 'stripe_reporting_bindings',
    value: JSON.stringify({
      risedtc: {
        time_zone: zone,
        subscription_id: 'sub_test',
        customer_id: 'cus_test',
      },
    }),
  },
  { key: 'stripe_reporting_secret_key', value: 'test' },
];
const provider = async ({ method, url }: { method: string; url: string }) => {
  if (method !== 'GET') throw Error('expected read only');
  if (url.endsWith('/subscriptions/sub_test')) {
    return {
      id: 'sub_test',
      customer: 'cus_test',
      status: 'active',
      current_period_end: end,
      items: { data: [{ price: { recurring: { interval: 'month' } } }] },
    };
  }
  if (!url.includes('/invoices?subscription=sub_test')) {
    throw Error('unexpected endpoint');
  }
  return {
    data: [{
      billing_reason: 'subscription_cycle',
      status: 'paid',
      lines: {
        data: [{
          subscription: 'sub_test',
          type: 'subscription',
          price: { recurring: {} },
          period: { start, end },
        }],
      },
    }],
  };
};

Deno.test('publish only dates and zone for the bound RISE cycle, including the last local evening', async () => {
  const res = await readPeriod(
    rows,
    provider,
    new Date('2026-12-24T04:59:59Z'),
  );
  const want = {
    client_id: 'risedtc',
    start_date: '2026-11-24',
    end_date: '2026-12-24',
    time_zone: zone,
  };
  if (JSON.stringify(res) !== JSON.stringify(want)) {
    throw Error('wrong snapshot');
  }
});

Deno.test('a missing renewal invoice must not create a guessed period', async () => {
  const res = await readPeriod(
    rows,
    provider,
    new Date('2026-12-24T05:00:00Z'),
  );
  if (res !== null) throw Error('expired period');
});
