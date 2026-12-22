import { readPeriod } from './period.ts';

const rest = Deno.env.get('SUPABASE_URL') + '/rest/v1/';
const table = 'rise_board_billing_window';

Deno.serve(async (req) => {
  const apikey = req.headers.get('apikey');
  if (req.method !== 'POST' || !apikey?.startsWith('sb_secret_')) {
    return new Response(null, { status: 403 });
  }
  // PostgREST enforces the service-only grant with the caller's own API key on every operation.
  const headers = {
    apikey,
    'Content-Type': 'application/json',
  };
  try {
    const access = await fetch(rest + table + '?select=client_id&limit=1', {
      headers,
    });
    await access.body?.cancel();
    if (!access.ok) return new Response(null, { status: access.status });
    const config = await fetch(
      rest +
        'integration_config?key=in.(stripe_reporting_bindings,stripe_reporting_secret_key)&select=key,value',
      { headers },
    );
    if (!config.ok) throw Error('config read');
    const period = await readPeriod(
      await config.json(),
      async ({ method, url, headers }) => {
        if (
          method !== 'GET' || !url.startsWith('https://api.stripe.com/v1/')
        ) throw Error('provider request');
        const response = await fetch(url, {
          method,
          headers,
          redirect: 'error',
          signal: AbortSignal.timeout(20000),
        });
        if (!response.ok) throw Error('provider read');
        return response.json();
      },
      new Date(),
    );
    if (!period) return Response.json({ pending: true }, { status: 202 });
    const saved = await fetch(rest + table, {
      method: 'POST',
      headers: {
        ...headers,
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({ ...period, checked_at: new Date().toISOString() }),
    });
    if (!saved.ok) throw Error('snapshot write');
    return Response.json(period);
  } catch {
    // Provider and database errors may carry account information.
    console.error('RISE billing window refresh failed');
    return Response.json({ error: 'refresh_failed' }, { status: 502 });
  }
});
