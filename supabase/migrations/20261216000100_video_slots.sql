-- The dedicated login has execute-only access to the two online starts.
create schema learn_video;
create role learn_video_counter nologin;
create table learn_video.starts (
  slot smallint primary key check (slot between 1 and 2),
  reserved_at timestamptz not null default clock_timestamp()
);
create function learn_video.remaining(reserve boolean)
returns int language plpgsql security definer set search_path = pg_catalog as $$
declare used int;
begin
  if reserve then
    lock table learn_video.starts in exclusive mode;
  end if;
  select count(*) into used from learn_video.starts;
  if reserve then
    if clock_timestamp() < '2026-12-17 11:30:00+00' or clock_timestamp() >= '2026-12-18 00:00:00+00' or used>=2 then
      raise exception 'No online video slots available';
    end if;
    used := used+1;
    insert into learn_video.starts(slot) values (used);
  end if;
  return 2-used;
end
$$;
revoke all on schema learn_video from public;
revoke all on function learn_video.remaining(boolean) from public;
grant usage on schema learn_video to learn_video_counter;
grant execute on function learn_video.remaining(boolean) to learn_video_counter;
