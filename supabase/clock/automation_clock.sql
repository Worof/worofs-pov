-- The clock. Every five minutes, if anything is due, the database knocks on the site's door and the site takes the next steps.
-- Kept apart from the migrations because it needs two extensions that only exist on Supabase.
create extension if not exists pg_net;
create extension if not exists pg_cron;

create or replace function private.knock() returns void language plpgsql security definer set search_path = '' as $$
declare door text := (select r.site from private.runner r);
begin
  if door is null then return; end if;
  update private.runner set clock_at = now();
  if exists (select 1 from public.automation_runs r where r.status = 'active' and r.due_at <= now())
     or exists (select 1 from public.automations a where a.status = 'on' and a.trigger->>'type' in ('date', 'repeat', 'anniversary', 'quiet', 'unopened')) then
    perform net.http_post(url := door || '/api/automation/run', body := '{}'::jsonb, timeout_milliseconds := 5000);
  end if;
end; $$;
revoke all on function private.knock() from public, anon, authenticated;
select cron.schedule('automations', '*/5 * * * *', 'select private.knock()');
