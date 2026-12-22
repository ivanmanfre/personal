// Vendored from tools/outreach-reporting/stripe-billing-window.js (shared reporting resolver).
// Embedded verbatim into the billing-linked report nodes by the patch script.
// Stripe access is read-only. Calendar dates are resolved in the client's zone.
function stripeBillingLocalTime(day, timeZone, hour = 0) {
  const nominal = Date.parse(day + 'T' + String(hour).padStart(2,'0') + ':00:00Z');
  const offset = at => {
    const parts = new Intl.DateTimeFormat('en-US', {timeZone, timeZoneName:'longOffset'}).formatToParts(new Date(at));
    const name = parts.find(p => p.type === 'timeZoneName').value;
    if (name === 'GMT') return 0;
    const match = /^GMT([+-])(\d{2}):(\d{2})$/.exec(name);
    if (!match) throw new Error('billing_timezone_offset_invalid');
    return (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3])) * 60000;
  };
  const guess = nominal - offset(nominal);
  return new Date(nominal - offset(guess));
}
function stripeBillingMidnight(day, timeZone) {
  return stripeBillingLocalTime(day, timeZone);
}

async function resolveStripeBillingWindow({subscriptionId, previousSubscriptionId, cutoverAt, customerId, key, request, day, timeZone}) {
  if (!/^sub_[A-Za-z0-9]+$/.test(subscriptionId || '') || !/^cus_[A-Za-z0-9]+$/.test(customerId || '') || !key) {
    throw new Error('billing_binding_missing');
  }
  const dateKey = value => {
    const date = new Date(value * 1000);
    if (!Number.isFinite(date.getTime())) throw new Error('billing_timestamp_invalid');
    const parts = new Intl.DateTimeFormat('en-CA', {timeZone, year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(date);
    return ['year','month','day'].map(type => parts.find(p => p.type === type).value).join('-');
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '') || new Date(day + 'T00:00:00Z').toISOString().slice(0,10) !== day) {
    throw new Error('billing_report_day_invalid');
  }
  const stripe = path => request({method:'GET', url:'https://api.stripe.com/v1/' + path,
    headers:{Authorization:'Bearer ' + key, 'Stripe-Version':'2024-06-20'}, json:true, timeout:30000});
  const all = async path => {
    const rows = [];
    let cursor = '';
    for (let page = 0; page < 20; page++) {
      const result = await stripe(path + (path.includes('?') ? '&' : '?') + 'limit=100' + (cursor ? '&starting_after=' + encodeURIComponent(cursor) : ''));
      if (!Array.isArray(result.data)) throw new Error('billing_list_invalid');
      rows.push(...result.data);
      if (!result.has_more) return rows;
      const next = result.data[result.data.length - 1]?.id;
      if (!next || next === cursor) throw new Error('billing_pagination_invalid');
      cursor = next;
    }
    throw new Error('billing_pagination_limit');
  };
  const subscription = await stripe('subscriptions/' + subscriptionId);
  if (subscription.id !== subscriptionId || (subscription.customer?.id || subscription.customer) !== customerId) {
    throw new Error('billing_customer_mismatch');
  }
  if (!['active','trialing','past_due'].includes(subscription.status)) throw new Error('billing_subscription_status:' + subscription.status);
  const intervals = new Set((subscription.items?.data || []).map(i => i.price?.recurring)
    .filter(Boolean).map(r => r.interval + ':' + (r.interval_count || 1)));
  if (intervals.size !== 1) throw new Error('billing_interval_ambiguous');
  const invoiceSources = [{id:subscriptionId, invoices:await all('invoices?subscription=' + subscriptionId)}];
  if (previousSubscriptionId || cutoverAt != null) {
    if (!/^sub_[A-Za-z0-9]+$/.test(previousSubscriptionId || '') || previousSubscriptionId === subscriptionId
      || !Number.isInteger(cutoverAt) || cutoverAt <= 0) throw new Error('billing_migration_invalid');
    const previous = await stripe('subscriptions/' + previousSubscriptionId);
    if (previous.id !== previousSubscriptionId || (previous.customer?.id || previous.customer) !== customerId) {
      throw new Error('billing_customer_mismatch');
    }
    if (previous.current_period_end !== cutoverAt || subscription.start_date > cutoverAt) {
      throw new Error('billing_migration_boundary_invalid');
    }
    invoiceSources.push({id:previousSubscriptionId, invoices:await all('invoices?subscription=' + previousSubscriptionId)});
  }
  const starts = new Set();
  for (const source of invoiceSources) for (const invoice of source.invoices) {
    if (['void','uncollectible'].includes(invoice.status)) continue;
    if (!['subscription_create','subscription_cycle','subscription_update'].includes(invoice.billing_reason)) continue;
    const lines = invoice.lines?.has_more ? await all('invoices/' + invoice.id + '/lines') : invoice.lines?.data;
    if (!Array.isArray(lines)) throw new Error('billing_invoice_lines_invalid');
    for (const line of lines) {
      if (line.type !== 'subscription' || line.proration || (line.subscription?.id || line.subscription) !== source.id) continue;
      if (!line.price?.recurring && !line.plan?.interval) continue;
      // Trial-update invoices are $0 and must preserve the prior paid-cycle start.
      // A normal recurring invoice can be $0 after a coupon or customer credit.
      if (invoice.billing_reason === 'subscription_update' && !(line.amount > 0)) continue;
      if (!(line.period?.end > line.period?.start)) throw new Error('billing_invoice_period_invalid');
      // The replacement setup must not restart the already-paid reporting period.
      if (previousSubscriptionId && (source.id === subscriptionId ? line.period.start < cutoverAt : line.period.start >= cutoverAt)) continue;
      starts.add(dateKey(line.period.start));
    }
  }
  if (!starts.size && previousSubscriptionId) throw new Error('billing_migration_history_missing');
  if (!starts.size) starts.add(dateKey(subscription.start_date));
  const itemEnds = [...new Set((subscription.items?.data || []).map(i => i.current_period_end).filter(Boolean))];
  const renewal = subscription.current_period_end || (itemEnds.length === 1 ? itemEnds[0] : null);
  if (!renewal) throw new Error('billing_renewal_missing');
  if (previousSubscriptionId && renewal < cutoverAt) throw new Error('billing_migration_boundary_invalid');
  const renewalDate = dateKey(renewal);
  const boundaries = [...new Set([...starts, renewalDate])].sort();
  if (boundaries.length < 2 || boundaries[boundaries.length - 1] !== renewalDate) throw new Error('billing_boundaries_invalid');
  const periods = boundaries.slice(1).map((end, i) => ({start_date:boundaries[i], end_date:end,
    previous_start_date:i > 0 ? boundaries[i - 1] : null}));
  const current = periods.find(p => p.start_date <= day && day < p.end_date) || null;
  const completed = periods.filter(p => p.end_date <= day).pop() || null;
  return {source:'stripe',subscription_id:subscriptionId,customer_id:customerId,time_zone:timeZone,
    renewal_date:renewalDate,current,completed,periods};
}

async function readBillingForReport({clientId, day, readConfig, request}) {
  const rows = await readConfig('integration_config?key=in.(stripe_reporting_secret_key,stripe_reporting_bindings)&select=key,value');
  const values = Object.fromEntries((Array.isArray(rows) ? rows : []).map(row => [row.key, row.value]));
  let bindings;
  try { bindings = typeof values.stripe_reporting_bindings === 'string' ? JSON.parse(values.stripe_reporting_bindings) : values.stripe_reporting_bindings; }
  catch (_) { throw new Error('billing_binding_invalid'); }
  const binding = bindings && bindings[clientId];
  if (!binding || !binding.time_zone || !values.stripe_reporting_secret_key) throw new Error('billing_binding_missing:' + clientId);
  return resolveStripeBillingWindow({subscriptionId:binding.subscription_id,customerId:binding.customer_id,
    previousSubscriptionId:binding.previous_subscription_id,cutoverAt:binding.cutover_at,
    timeZone:binding.time_zone,key:values.stripe_reporting_secret_key,request,day});
}
export { readBillingForReport };
