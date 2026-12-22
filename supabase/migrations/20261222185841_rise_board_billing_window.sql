-- One service-only snapshot. Never put Stripe credentials or identifiers on a board.
create table public.rise_board_billing_window (
  client_id text primary key check (client_id = 'risedtc'),
  start_date date not null,
  end_date date not null check (end_date > start_date),
  time_zone text not null,
  checked_at timestamptz not null default now()
);
alter table public.rise_board_billing_window enable row level security;
revoke all on public.rise_board_billing_window from public, anon, authenticated;
grant select, insert, update on public.rise_board_billing_window to service_role;

-- Let board-truth-flush recompute even when nobody books on renewal day.
create function public.rise_board_billing_changed() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or (new.start_date, new.end_date, new.time_zone)
      is distinct from (old.start_date, old.end_date, old.time_zone) then
    perform public.board_truth_mark_dirty('risedtc', 'RISE billing window changed');
  end if;
  return new;
end
$$;
revoke all on function public.rise_board_billing_changed() from public, anon, authenticated;
create trigger rise_board_billing_changed after insert or update on public.rise_board_billing_window
for each row execute function public.rise_board_billing_changed();
