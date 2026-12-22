-- Read-only check against the current verified Stripe period and the actual dashboard function.
do $test$
declare
  w public.rise_board_billing_window%rowtype;
  report jsonb;
  totals jsonb;
  first_at timestamptz;
  cutoff timestamptz;
  weekly_booked int;
begin
  select * into strict w from public.rise_board_billing_window where client_id = 'risedtc';
  first_at := w.start_date::timestamp at time zone w.time_zone;
  cutoff := least(now(), w.end_date::timestamp at time zone w.time_zone);
  totals := public.rise_month_numbers(first_at, cutoff);
  report := public.rise_outreach_truth_compute()->'month';
  if report->>'window_start' is distinct from w.start_date::text
      or report->>'next_report' is distinct from w.end_date::text
      or report->>'time_zone' is distinct from w.time_zone
      or report->'booked' is distinct from totals->'callsBooked'
      or report->'replies' is distinct from totals->'replied'
      or report->'accepted' is distinct from totals->'accepted'
      or report->'invites' is distinct from totals->'invites' then
    raise exception 'Published totals diverge from the billing period';
  end if;
  select coalesce(sum((s->>'booked')::int),0) into weekly_booked
    from jsonb_array_elements(report->'by_week') s;
  if weekly_booked is distinct from (report->>'booked')::int then
    raise exception 'Weekly booking rows do not cover the period';
  end if;
end
$test$;
