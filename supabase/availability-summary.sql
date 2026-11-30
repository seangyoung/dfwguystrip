-- Run once in the Supabase SQL Editor for existing projects.
-- Participants receive anonymous counts only; profile IDs and individual schedules stay private.
create or replace function public.get_availability_summary()
returns table(day date, status public.availability_status, response_count bigint)
language sql stable security definer set search_path = public as $$
  select response.day, response.status, count(*)::bigint as response_count
  from public.availability_responses as response
  join public.candidate_dates as candidate on candidate.day = response.day
  where candidate.is_open and auth.uid() is not null
  group by response.day, response.status;
$$;

revoke all on function public.get_availability_summary() from public;
grant execute on function public.get_availability_summary() to authenticated;
