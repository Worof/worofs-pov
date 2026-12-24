-- Automations: something happens, then steps run by themselves. The owner designs them; the site runs them, holding a key whose fingerprint is kept here.

alter table public.subscribers add column tags text[] not null default '{}' check (cardinality(tags) <= 50);
grant insert (tags) on public.subscribers to authenticated;
grant update (tags) on public.subscribers to authenticated;

create table public.automations (
  id uuid primary key default gen_random_uuid(),
  name text not null default '' check (char_length(name) <= 120),
  status text not null default 'draft' check (status in ('draft', 'on', 'paused')),
  trigger jsonb not null default '{"type":"subscribed"}' check (jsonb_typeof(trigger) = 'object'),
  steps jsonb not null default '[]' check (jsonb_typeof(steps) = 'array' and pg_column_size(steps) < 2000000),
  options jsonb not null default '{}' check (jsonb_typeof(options) = 'object'),
  turned_on_at timestamptz,
  last_fired timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  automation_id uuid not null references public.automations (id) on delete cascade,
  subscriber_id uuid not null references public.subscribers (id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'done', 'stopped')),
  step text,
  due_at timestamptz not null default now(),
  claimed_at timestamptz,
  context jsonb not null default '{}',
  reason text not null default '',
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
create unique index automation_runs_one_at_a_time on public.automation_runs (automation_id, subscriber_id) where status = 'active';
create index automation_runs_due on public.automation_runs (due_at) where status = 'active';
create index automation_runs_person on public.automation_runs (subscriber_id);
create table public.automation_log (
  id bigint generated always as identity primary key,
  run_id uuid not null references public.automation_runs (id) on delete cascade,
  automation_id uuid not null references public.automations (id) on delete cascade,
  step text not null,
  outcome text not null,
  at timestamptz not null default now()
);
create index automation_log_steps on public.automation_log (automation_id, step);
create index automation_log_run on public.automation_log (run_id);

-- An email sent by an automation is a delivery like any other, with links of its own.
alter table public.deliveries
  alter column newsletter_id drop not null,
  add column automation_id uuid references public.automations (id) on delete set null,
  add column run_id uuid references public.automation_runs (id) on delete set null,
  add column step text,
  add column links text[] not null default '{}';
create unique index deliveries_once_a_step on public.deliveries (run_id, step) where run_id is not null;
create index deliveries_automation on public.deliveries (automation_id);
create or replace view public.newsletter_results with (security_invoker = true) as
  select newsletter_id,
    count(*)::int as people,
    count(*) filter (where status = 'sent')::int as sent,
    count(*) filter (where status in ('queued', 'sending'))::int as waiting,
    count(*) filter (where status = 'failed')::int as failed,
    count(opened_at)::int as opened,
    count(clicked_at)::int as clicked,
    count(unsubscribed_at)::int as unsubscribed
  from public.deliveries where newsletter_id is not null group by newsletter_id;

do $$ declare t text; begin
  foreach t in array array['automations', 'automation_runs', 'automation_log'] loop
    execute format('alter table public.%I enable row level security; revoke all on public.%I from anon, authenticated; grant select on public.%I to authenticated; create policy "The owner reads" on public.%I for select to authenticated using ((select private.is_owner()))', t, t, t, t);
  end loop;
end $$;
grant insert (name, status, trigger, steps, options), update (name, status, trigger, steps, options), delete on public.automations to authenticated;
create policy "The owner adds" on public.automations for insert to authenticated with check ((select private.is_owner()));
create policy "The owner edits" on public.automations for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));
create policy "The owner deletes" on public.automations for delete to authenticated using ((select private.is_owner()));
create trigger touch before update of name, trigger, steps, options on public.automations for each row execute function private.touch();

create or replace function private.automation_switched() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'on' and (tg_op = 'INSERT' or old.status <> 'on') then new.turned_on_at := now(); new.last_fired := null; end if;
  return new;
end; $$;
create trigger automation_switched before insert or update of status on public.automations for each row execute function private.automation_switched();

create view public.automation_results with (security_invoker = true) as
  select a.id as automation_id,
    (select count(*)::int from public.automation_runs r where r.automation_id = a.id) as entered,
    (select count(*)::int from public.automation_runs r where r.automation_id = a.id and r.status = 'active') as active,
    (select count(*)::int from public.automation_runs r where r.automation_id = a.id and r.status = 'done') as finished,
    (select count(*)::int from public.deliveries d where d.automation_id = a.id and d.status = 'sent') as sent,
    (select count(*)::int from public.deliveries d where d.automation_id = a.id and d.opened_at is not null) as opened,
    (select count(*)::int from public.deliveries d where d.automation_id = a.id and d.clicked_at is not null) as clicked
  from public.automations a;
create view public.automation_steps with (security_invoker = true) as
  select automation_id, step, outcome, count(*)::int as n from public.automation_log group by automation_id, step, outcome;
revoke all on public.automation_results, public.automation_steps from anon, authenticated;
grant select on public.automation_results, public.automation_steps to authenticated;

-- Letting people in ------------------------------------------------------------------------------
/* One person into one automation, if its rules allow it. */
create or replace function private.enroll(a public.automations, who uuid, detail jsonb, by_hand boolean default false) returns boolean
language plpgsql security definer set search_path = '' as $$
declare kind text := a.trigger->>'type'; again boolean := coalesce((a.options->>'again')::boolean, false) or kind in ('post', 'repeat', 'anniversary');
begin
  if a.status <> 'on' or jsonb_array_length(a.steps) = 0 then return false; end if;
  if kind <> 'unsubscribed' and not exists (select 1 from public.subscribers s where s.id = who and s.status = 'active') then return false; end if;
  if not by_hand and not again and exists (select 1 from public.automation_runs r where r.automation_id = a.id and r.subscriber_id = who) then return false; end if;
  -- Two automations that set each other off can't run away: an hour has to pass before the same person enters again.
  if not by_hand and exists (select 1 from public.automation_runs r where r.automation_id = a.id and r.subscriber_id = who and r.started_at > now() - interval '1 hour') then return false; end if;
  insert into public.automation_runs (automation_id, subscriber_id, step, context) values (a.id, who, a.steps->0->>'id', coalesce(detail, '{}'))
    on conflict do nothing;
  return found;
end; $$;

/* Something happened to somebody. */
create or replace function private.happened(kind text, who uuid, detail jsonb default '{}') returns void
language plpgsql security definer set search_path = '' as $$
declare a public.automations;
begin
  for a in select * from public.automations x where x.status = 'on' and x.trigger->>'type' = kind loop
    if kind = 'subscribed' and coalesce(a.trigger->>'page', '') <> '' and not starts_with(coalesce(detail->>'page', ''), a.trigger->>'page') then continue; end if;
    if kind = 'tagged' and lower(btrim(coalesce(a.trigger->>'tag', ''))) <> detail->>'tag' then continue; end if;
    if kind in ('opened', 'clicked') and coalesce(a.trigger->>'issue', '') not in ('', coalesce(detail->>'issue', '-')) then continue; end if;
    if kind = 'clicked' and coalesce(a.trigger->>'url', '') <> '' and position(lower(a.trigger->>'url') in lower(coalesce(detail->>'url', ''))) = 0 then continue; end if;
    perform private.enroll(a, who, detail);
  end loop;
end; $$;

create or replace function private.contact_changed() returns trigger language plpgsql security definer set search_path = '' as $$
declare t text;
begin
  if tg_op = 'UPDATE' and old.status = 'active' and new.status = 'unsubscribed' then
    update public.automation_runs r set status = 'stopped', reason = 'Unsubscribed', ended_at = now() where r.subscriber_id = new.id and r.status = 'active';
    perform private.happened('unsubscribed', new.id);
  end if;
  if new.status = 'active' then
    if tg_op = 'INSERT' and new.page = 'import' then perform private.happened('added', new.id);
    elsif tg_op = 'INSERT' or old.status = 'unsubscribed' then perform private.happened('subscribed', new.id, jsonb_build_object('page', new.page)); end if;
    for t in select unnest(new.tags) except select unnest(case when tg_op = 'UPDATE' then old.tags else '{}' end) loop
      perform private.happened('tagged', new.id, jsonb_build_object('tag', t));
    end loop;
  end if;
  return null;
end; $$;
create trigger contact_changed after insert or update of status, tags on public.subscribers for each row execute function private.contact_changed();

/* A blog post is announced the first time it is published, once. */
create table private.announced (slug text primary key);
insert into private.announced select slug from public.entries where type = 'post' and status = 'published';
create or replace function private.post_published() returns trigger language plpgsql security definer set search_path = '' as $$
declare s uuid;
begin
  if new.type <> 'post' or new.status <> 'published' then return null; end if;
  insert into private.announced values (new.slug) on conflict do nothing;
  if found and exists (select 1 from public.automations a where a.status = 'on' and a.trigger->>'type' = 'post') then
    for s in select id from public.subscribers where status = 'active' loop
      perform private.happened('post', s, jsonb_build_object('post', jsonb_build_object('title', new.data->>'title', 'slug', new.slug, 'excerpt', new.data->>'excerpt', 'elsewhere', coalesce(new.data->>'elsewhere', ''))));
    end loop;
  end if;
  return null;
end; $$;
create trigger post_published after insert or update of status on public.entries for each row execute function private.post_published();

-- Opening and clicking now also start automations, and wake the ones that were waiting for it.
create or replace function public.newsletter_opened(delivery uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare d public.deliveries;
begin
  update public.deliveries x set opens = least(x.opens + 1, 9999), opened_at = coalesce(x.opened_at, now()) where x.id = delivery returning * into d;
  if d.id is null or d.opens <> 1 then return; end if;
  update public.automation_runs r set due_at = now() where r.id = d.run_id and r.status = 'active' and r.context ? 'waiting';
  if d.subscriber_id is not null and d.newsletter_id is not null then perform private.happened('opened', d.subscriber_id, jsonb_build_object('issue', d.newsletter_id)); end if;
end; $$;
create or replace function public.newsletter_clicked(delivery uuid, link integer) returns text
language plpgsql security definer set search_path = '' as $$
declare d public.deliveries; target text; first_time boolean;
begin
  select * into d from public.deliveries x where x.id = delivery;
  if d.id is null then return null; end if;
  select (coalesce(n.links, d.links))[link] into target from (select 1) one left join public.newsletters n on n.id = d.newsletter_id;
  if target is null then return null; end if;
  first_time := not link = any (d.clicked);
  update public.deliveries x set clicked_at = coalesce(x.clicked_at, now()), opened_at = coalesce(x.opened_at, now()), opens = greatest(x.opens, 1),
    clicked = case when link = any (x.clicked) then x.clicked else x.clicked || link end where x.id = delivery;
  if first_time then
    update public.automation_runs r set due_at = now() where r.id = d.run_id and r.status = 'active' and r.context ? 'waiting';
    if d.subscriber_id is not null then perform private.happened('clicked', d.subscriber_id, jsonb_build_object('issue', d.newsletter_id, 'url', target)); end if;
  end if;
  return target;
end; $$;

-- The runner -------------------------------------------------------------------------------------
create table private.runner (one boolean primary key default true check (one), fingerprint text not null, site text not null, seen_at timestamptz, clock_at timestamptz);

/* The owner's session registers the site that may run automations. Only a fingerprint of its key is stored. */
create or replace function public.automation_connect(fingerprint text, site text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.owner_only();
  if fingerprint !~ '^[0-9a-f]{64}$' or site !~ '^https?://' then raise exception 'Not a runner.'; end if;
  insert into private.runner (fingerprint, site) values (automation_connect.fingerprint, automation_connect.site)
    on conflict (one) do update set fingerprint = excluded.fingerprint, site = excluded.site;
end; $$;
create or replace function public.automation_seen() returns timestamptz language plpgsql stable security definer set search_path = '' as $$
begin perform private.owner_only(); return (select r.clock_at from private.runner r); end; $$;

create or replace function private.runner_only(key text) returns void language plpgsql security definer set search_path = '' as $$
begin
  update private.runner r set seen_at = now() where r.fingerprint = encode(sha256(convert_to(key, 'UTF8')), 'hex');
  if not found then raise exception 'Not the runner.' using errcode = '42501'; end if;
end; $$;

/* Automations that start by the clock. The site knows the calendar and decides which are due. */
create or replace function public.automation_clocks(key text) returns table (id uuid, trigger jsonb, turned_on_at timestamptz, last_fired timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  perform private.runner_only(key);
  return query select a.id, a.trigger, a.turned_on_at, a.last_fired from public.automations a where a.status = 'on' and a.trigger->>'type' in ('date', 'repeat', 'anniversary', 'quiet', 'unopened');
end; $$;

/* Starts one of them for everybody it is meant for. `moment` is when it was due, so the same moment never fires twice. */
create or replace function public.automation_fire(key text, automation uuid, moment timestamptz, today date) returns integer
language plpgsql security definer set search_path = '' as $$
declare a public.automations; s public.subscribers; n integer := 0; kind text; days integer; tag text;
begin
  perform private.runner_only(key);
  update public.automations x set last_fired = moment where x.id = automation and x.status = 'on' and (x.last_fired is null or x.last_fired < moment) returning * into a;
  if a.id is null then return 0; end if;
  kind := a.trigger->>'type'; tag := lower(btrim(coalesce(a.trigger->>'tag', ''))); days := least(greatest(coalesce((a.trigger->>'days')::numeric, 1), 1), 3650);
  for s in select * from public.subscribers x where x.status = 'active' and (tag = '' or tag = any (x.tags)) loop
    if kind = 'anniversary' and not (to_char(s.created_at at time zone 'Africa/Cairo', 'MM-DD') = to_char(today, 'MM-DD') and (s.created_at at time zone 'Africa/Cairo')::date < today) then continue; end if;
    if kind = 'quiet' and not (
      exists (select 1 from public.deliveries d where d.subscriber_id = s.id and d.status = 'sent' and d.sent_at < now() - make_interval(days => days))
      and not exists (select 1 from public.deliveries d where d.subscriber_id = s.id and d.opened_at > now() - make_interval(days => days))) then continue; end if;
    if kind = 'unopened' and not exists (
      select 1 from public.deliveries d where d.subscriber_id = s.id and d.newsletter_id is not null and d.status = 'sent' and d.opened_at is null
        and d.sent_at < now() - make_interval(days => days) and d.sent_at >= a.turned_on_at - make_interval(days => days)
        and coalesce(a.trigger->>'issue', '') in ('', d.newsletter_id::text)) then continue; end if;
    if private.enroll(a, s.id, '{}') then n := n + 1; end if;
  end loop;
  return n;
end; $$;

/* The next people whose step is due, with all the site needs to take it. A run that was taken and never reported comes back after five minutes. */
create or replace function public.automation_claim(key text, how_many integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare taken uuid[];
begin
  perform private.runner_only(key);
  with next as (
    select r.id from public.automation_runs r join public.automations a on a.id = r.automation_id
    where r.status = 'active' and r.due_at <= now() and a.status = 'on' and (r.claimed_at is null or r.claimed_at < now() - interval '5 minutes')
    order by r.due_at limit least(how_many, 50) for update of r skip locked
  ), mine as (update public.automation_runs r set claimed_at = now() from next where r.id = next.id returning r.id)
  select array_agg(mine.id) into taken from mine;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', r.id, 'automation', a.id, 'step', r.step, 'context', r.context, 'started_at', r.started_at, 'steps', a.steps, 'options', a.options, 'trigger', a.trigger, 'name', a.name,
      'person', jsonb_build_object('id', s.id, 'email', s.email, 'name', s.name, 'tags', s.tags, 'page', s.page, 'created_at', s.created_at, 'status', s.status, 'token', s.token),
      'facts', jsonb_build_object(
        'opened', coalesce((select d.opened_at is not null from public.deliveries d where d.run_id = r.id order by d.sent_at desc nulls last limit 1), false),
        'clicked', coalesce((select d.clicked_at is not null from public.deliveries d where d.run_id = r.id order by d.sent_at desc nulls last limit 1), false),
        'received', (select count(*) from public.deliveries d where d.subscriber_id = s.id and d.status = 'sent'),
        'read', (select count(*) from public.deliveries d where d.subscriber_id = s.id and d.opened_at is not null))))
    from public.automation_runs r join public.automations a on a.id = r.automation_id join public.subscribers s on s.id = r.subscriber_id
    where r.id = any (taken)), '[]');
end; $$;

/* Prepares one email. Asking again returns the same one, so a step repeated after a crash doesn't send twice. */
create or replace function public.automation_email(key text, run uuid, at_step text, targets text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare d public.deliveries;
begin
  perform private.runner_only(key);
  insert into public.deliveries (automation_id, run_id, step, subscriber_id, email, status, claimed_at, links)
    select r.automation_id, r.id, at_step, s.id, s.email, 'sending', now(), targets
    from public.automation_runs r join public.subscribers s on s.id = r.subscriber_id where r.id = run and r.status = 'active'
    on conflict (run_id, step) where run_id is not null do nothing;
  select * into d from public.deliveries x where x.run_id = run and x.step = at_step;
  return jsonb_build_object('id', d.id, 'status', d.status);
end; $$;
create or replace function public.automation_emailed(key text, delivery uuid, result text, problem text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.runner_only(key);
  update public.deliveries d set status = result, error = left(coalesce(problem, ''), 300), sent_at = case when result = 'sent' then now() end
    where d.id = delivery and d.automation_id is not null and result in ('sent', 'failed');
end; $$;

/* Moves one person on. `change` says where to and what happened on the way. False means they had already moved or stopped. */
create or replace function public.automation_move(key text, run uuid, from_step text, change jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare r public.automation_runs; other public.automations; ends boolean := coalesce((change->>'end')::boolean, false);
begin
  perform private.runner_only(key);
  update public.automation_runs x set
      step = case when ends then x.step else coalesce(change->>'step', x.step) end,
      due_at = coalesce((change->>'due')::timestamptz, now()),
      claimed_at = case when ends or change ? 'due' then null else now() end,
      context = coalesce(change->'context', x.context),
      status = case when ends then coalesce(change->>'as', 'done') else x.status end,
      reason = coalesce(change->>'reason', x.reason),
      ended_at = case when ends then now() end
    where x.id = run and x.status = 'active' and x.step is not distinct from from_step returning * into r;
  if r.id is null then return false; end if;
  if change ? 'outcome' then insert into public.automation_log (run_id, automation_id, step, outcome) values (r.id, r.automation_id, from_step, left(change->>'outcome', 60)); end if;
  if change ? 'tag' then update public.subscribers s set tags = s.tags || lower(btrim(change->>'tag')) where s.id = r.subscriber_id and not lower(btrim(change->>'tag')) = any (s.tags); end if;
  if change ? 'untag' then update public.subscribers s set tags = array_remove(s.tags, lower(btrim(change->>'untag'))) where s.id = r.subscriber_id; end if;
  if change ? 'start' then
    select * into other from public.automations a where a.id = (change->>'start')::uuid;
    if other.id is not null and other.id <> r.automation_id then perform private.enroll(other, r.subscriber_id, r.context - 'waiting'); end if;
  end if;
  if coalesce((change->>'unsubscribe')::boolean, false) then update public.subscribers s set status = 'unsubscribed', unsubscribed_at = now() where s.id = r.subscriber_id and s.status = 'active'; end if;
  return true;
end; $$;

-- By hand, from the studio -----------------------------------------------------------------------
create or replace function public.automation_add(automation uuid, with_tag text default '', address text default '') returns integer
language plpgsql security definer set search_path = '' as $$
declare a public.automations; s uuid; n integer := 0;
begin
  perform private.owner_only();
  select * into a from public.automations x where x.id = automation;
  if a.status is distinct from 'on' then raise exception 'Turn the automation on first.'; end if;
  for s in select x.id from public.subscribers x where x.status = 'active' and (with_tag = '' or lower(btrim(with_tag)) = any (x.tags)) and (address = '' or x.email = lower(btrim(address))) loop
    if private.enroll(a, s, '{}', true) then n := n + 1; end if;
  end loop;
  return n;
end; $$;
create or replace function public.automation_stop(run uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.owner_only();
  update public.automation_runs r set status = 'stopped', reason = 'Stopped by you', ended_at = now() where r.id = run and r.status = 'active';
end; $$;

do $$ declare f text; begin
  foreach f in array array['private.automation_switched()', 'private.enroll(public.automations, uuid, jsonb, boolean)', 'private.happened(text, uuid, jsonb)', 'private.contact_changed()', 'private.post_published()', 'private.runner_only(text)'] loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['public.automation_connect(text, text)', 'public.automation_seen()', 'public.automation_add(uuid, text, text)', 'public.automation_stop(uuid)'] loop
    execute 'revoke all on function ' || f || ' from public, anon; grant execute on function ' || f || ' to authenticated';
  end loop;
  foreach f in array array['public.automation_clocks(text)', 'public.automation_fire(text, uuid, timestamptz, date)', 'public.automation_claim(text, integer)', 'public.automation_email(text, uuid, text, text[])', 'public.automation_emailed(text, uuid, text, text)', 'public.automation_move(text, uuid, text, jsonb)'] loop
    execute 'revoke all on function ' || f || ' from public; grant execute on function ' || f || ' to anon, authenticated';
  end loop;
end $$;
revoke all on private.announced, private.runner from public, anon, authenticated;
