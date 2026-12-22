-- The rest of rise_outreach_truth_compute includes unrelated live eligibility and
-- attribution rules. Replace only its final month expression, preserving ACLs.
do $migration$
declare
  ddl text := pg_get_functiondef('public.rise_outreach_truth_compute()'::regprocedure);
  marker constant text := $marker$|| jsonb_build_object('month', ($marker$;
  old_tail constant text := $tail$from mt, lateral (select public.rise_month_numbers(mt.ws_ts, now()) as mn) m
))
$function$$tail$;
  at_month int := strpos(ddl, marker);
begin
  if not exists (select 1 from public.rise_board_billing_window
                 where client_id = 'risedtc' and start_date <= (now() at time zone time_zone)::date
                   and end_date > (now() at time zone time_zone)::date) then
    raise exception 'Refresh the verified RISE billing window before switching the board';
  end if;
  if at_month = 0 or strpos(substr(ddl, at_month + 1), marker) > 0
     or strpos(substr(ddl, at_month), 'most recent 17th') = 0
     or right(rtrim(ddl, E' \n\r\t'), length(old_tail)) <> old_tail then
    raise exception 'RISE report SQL changed: inspect before replacing its month calculation';
  end if;
  execute left(ddl, at_month - 1) || $replacement$|| jsonb_build_object('month', (
  -- Bound the previous period while Stripe finalizes the next invoice. Work in
  -- local dates so even weeks containing a daylight saving change end at midnight.
  with period as materialized (
    select start_date as ws, end_date as we, time_zone as tz,
           start_date::timestamp at time zone time_zone as start_at,
           least(now(), end_date::timestamp at time zone time_zone) as cutoff
      from public.rise_board_billing_window
     where client_id = 'risedtc'
  ), totals as materialized (
    select p.*, public.rise_month_numbers(p.start_at, p.cutoff) as n from period p
  ), slices as materialized (
    select ws + i as first_day, least(ws + i + 7, we) as next_day,
           (ws + i)::timestamp at time zone tz as start_at,
           least(ws + i + 7, we)::timestamp at time zone tz as end_at, cutoff
      from period, lateral generate_series(0, we - ws - 1, 7) i
  ), weeks as materialized (
    select first_day, case when end_at <= cutoff then next_day end as after_last,
           public.rise_month_numbers(start_at, least(end_at, cutoff)) as n
      from slices where start_at < cutoff
  )
  select jsonb_build_object(
    'window_start', t.ws, 'window_end', case when t.cutoff < now() then t.we end,
    'time_zone', t.tz, 'next_report', t.we,
    'invites', t.n->'invites', 'accepted', t.n->'accepted',
    'replies', t.n->'replied', 'booked', t.n->'callsBooked',
    'by_week', coalesce((select jsonb_agg(jsonb_build_object(
        'start', w.first_day, 'end', w.after_last,
        'invites', w.n->'invites', 'accepted', w.n->'accepted',
        'replies', w.n->'replied', 'booked', w.n->'callsBooked'
      ) order by w.first_day) from weeks w), '[]'::jsonb)
  ) from totals t
))
$function$$replacement$;
end
$migration$;

select public.board_truth_mark_dirty('risedtc', 'Read verified RISE billing window');

-- Resolve every hour and retry every ten minutes at renewal until a verified
-- invoice is available. No client read makes a Stripe request.
select cron.schedule('rise-board-period', '*/10 * * * *', $job$
select net.http_post(
  url := 'https://bjbvqvzbzczjbatgmccb.supabase.co/functions/v1/rise-board-period',
  headers := jsonb_build_object('Content-Type','application/json','apikey',
    (select decrypted_secret from vault.decrypted_secrets where name='SUPABASE_SERVICE_ROLE_KEY')),
  body := '{}'::jsonb, timeout_milliseconds := 90000) as request_id
where not exists (
  select 1 from public.rise_board_billing_window
   where client_id = 'risedtc' and checked_at > now() - interval '55 minutes'
     and (now() at time zone time_zone)::date < end_date
);
$job$);
