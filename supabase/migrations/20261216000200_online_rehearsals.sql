-- Independent of the two online presentation slots and the desktop ledger.
create table learn_video.rehearsals (
  slot smallint primary key check (slot between 1 and 5),
  reserved_at timestamptz not null default clock_timestamp()
);
create function learn_video.rehearsal_remaining(reserve boolean)
returns int language plpgsql security definer set search_path = pg_catalog as $$
declare used int;
begin
  if reserve then
    lock table learn_video.rehearsals in exclusive mode;
  end if;
  select count(*) into used from learn_video.rehearsals;
  if reserve then
    if clock_timestamp() < '2026-12-16 00:00:00+00' or clock_timestamp() >= '2026-12-17 00:00:00+00' or used>=5 then
      raise exception 'No online rehearsals available';
    end if;
    used := used+1;
    insert into learn_video.rehearsals(slot) values (used);
  end if;
  return 5-used;
end
$$;
revoke all on function learn_video.rehearsal_remaining(boolean) from public;
grant execute on function learn_video.rehearsal_remaining(boolean) to learn_video_counter;
