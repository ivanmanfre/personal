import { readBillingForReport } from './stripe-billing-window.js';

type Config = { key: string; value: string }[];
type Request = (
  opts: { method: string; url: string; headers: Record<string, string> },
) => Promise<unknown>;

export async function readPeriod(rows: Config, request: Request, now: Date) {
  const binding = rows.find((r) => r.key === 'stripe_reporting_bindings');
  const timeZone = binding && JSON.parse(binding.value)?.risedtc?.time_zone;
  if (!timeZone) throw Error('missing RISE billing binding');
  const day = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  const { current } = await readBillingForReport({
    clientId: 'risedtc',
    day,
    request,
    readConfig: async () => rows,
  });
  if (!current) return null;
  return {
    client_id: 'risedtc',
    start_date: current.start_date,
    end_date: current.end_date,
    time_zone: timeZone,
  };
}
