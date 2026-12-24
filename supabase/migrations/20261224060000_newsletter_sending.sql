-- Writing, sending and measuring the newsletter. Only the owner can see any of it; a reader can only act on the links in an email they received.

-- Contacts ---------------------------------------------------------------------------------------
alter table public.subscribers
  add column name text not null default '' check (char_length(name) <= 120),
  add column status text not null default 'active' check (status in ('active', 'unsubscribed')),
  add column unsubscribed_at timestamptz,
  add column token uuid not null default gen_random_uuid() unique;

grant insert (email, page, name, status, unsubscribed_at) on public.subscribers to authenticated;
grant update (name, status, unsubscribed_at) on public.subscribers to authenticated;
create policy "The owner adds contacts" on public.subscribers for insert to authenticated with check ((select private.is_owner()));
create policy "The owner edits contacts" on public.subscribers for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));

-- Someone who left and signs up again is back on the list. An import never brings back someone who left.
create or replace function private.before_subscribe() returns trigger
language plpgsql security definer set search_path = '' as $$
declare visitor boolean := (select auth.uid()) is null;
begin
  new.email := lower(btrim(new.email));
  new.created_at := now();
  if visitor and (select count(*) from public.subscribers s where s.created_at > now() - interval '1 minute' and s.page <> 'import') >= 20 then
    raise exception 'Too many sign-ups at once.';
  end if;
  if visitor then
    update public.subscribers s set status = 'active', unsubscribed_at = null where s.email = new.email and s.status = 'unsubscribed';
  end if;
  if exists (select 1 from public.subscribers s where s.email = new.email) then return null; end if;
  return new;
end;
$$;

-- Issues -----------------------------------------------------------------------------------------
create table public.newsletters (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (char_length(slug) between 1 and 120),
  subject text not null default '' check (char_length(subject) <= 250),
  preheader text not null default '' check (char_length(preheader) <= 300),
  lang text not null default 'ar' check (lang in ('ar', 'en')),
  format text not null default 'text' check (format in ('text', 'html')),
  body text not null default '' check (char_length(body) <= 400000),
  on_site boolean not null default true,
  status text not null default 'draft' check (status in ('draft', 'sending', 'sent')),
  links text[] not null default '{}',
  web_views integer not null default 0,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.newsletters enable row level security;
revoke all on public.newsletters from anon, authenticated;
grant select (slug, subject, preheader, lang, format, body, sent_at) on public.newsletters to anon;
grant select, delete on public.newsletters to authenticated;
grant insert (slug, subject, preheader, lang, format, body, on_site) on public.newsletters to authenticated;
grant update (slug, subject, preheader, lang, format, body, on_site) on public.newsletters to authenticated;
create policy "Anyone reads past issues" on public.newsletters for select to anon using (status <> 'draft' and on_site);
create policy "The owner reads issues" on public.newsletters for select to authenticated using ((select private.is_owner()));
create policy "The owner writes issues" on public.newsletters for insert to authenticated with check ((select private.is_owner()));
create policy "The owner edits issues" on public.newsletters for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));
create policy "The owner deletes issues" on public.newsletters for delete to authenticated using ((select private.is_owner()));

-- What people received stays what it was: once an issue goes out, only its place on the site can change.
create or replace function private.keep_what_was_sent() returns trigger language plpgsql set search_path = '' as $$
begin
  if old.status <> 'draft' and (new.slug, new.subject, new.preheader, new.lang, new.format, new.body) is distinct from (old.slug, old.subject, old.preheader, old.lang, old.format, old.body) then
    raise exception 'This issue has already been sent.';
  end if;
  return new;
end; $$;
create trigger keep_what_was_sent before update on public.newsletters for each row execute function private.keep_what_was_sent();
create trigger touch before update of slug, subject, preheader, lang, format, body, on_site on public.newsletters for each row execute function private.touch();

-- One row for each person an issue goes to -------------------------------------------------------
create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  newsletter_id uuid not null references public.newsletters (id) on delete cascade,
  subscriber_id uuid references public.subscribers (id) on delete set null,
  email text not null,
  status text not null default 'queued' check (status in ('queued', 'sending', 'sent', 'failed')),
  error text not null default '',
  claimed_at timestamptz,
  sent_at timestamptz,
  opened_at timestamptz,
  opens integer not null default 0,
  clicked_at timestamptz,
  clicked integer[] not null default '{}',
  unsubscribed_at timestamptz,
  unique (newsletter_id, email)
);
create index deliveries_subscriber on public.deliveries (subscriber_id);
create index deliveries_waiting on public.deliveries (newsletter_id, status);
alter table public.deliveries enable row level security;
revoke all on public.deliveries from anon, authenticated;
grant select on public.deliveries to authenticated;
create policy "The owner reads results" on public.deliveries for select to authenticated using ((select private.is_owner()));

create view public.newsletter_results with (security_invoker = true) as
  select newsletter_id,
    count(*)::int as people,
    count(*) filter (where status = 'sent')::int as sent,
    count(*) filter (where status in ('queued', 'sending'))::int as waiting,
    count(*) filter (where status = 'failed')::int as failed,
    count(opened_at)::int as opened,
    count(clicked_at)::int as clicked,
    count(unsubscribed_at)::int as unsubscribed
  from public.deliveries group by newsletter_id;
create view public.contact_results with (security_invoker = true) as
  select subscriber_id, count(*)::int as sent, count(opened_at)::int as opened, count(clicked_at)::int as clicked
  from public.deliveries where status = 'sent' and subscriber_id is not null group by subscriber_id;
revoke all on public.newsletter_results, public.contact_results from anon, authenticated;
grant select on public.newsletter_results, public.contact_results to authenticated;

-- Sending. The site calls these with the owner's own session --------------------------------------
create or replace function private.owner_only() returns void language plpgsql stable security definer set search_path = '' as $$
begin if not private.is_owner() then raise exception 'Only the owner can do this.' using errcode = '42501'; end if; end; $$;

/* Locks the issue and lists everyone it goes to. Running it again adds nobody twice. */
create or replace function public.newsletter_start(issue uuid, targets text[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare total integer;
begin
  perform private.owner_only();
  perform 1 from public.newsletters n where n.id = issue and n.status = 'draft' for update;
  if not found then raise exception 'This issue has already been sent.'; end if;
  insert into public.deliveries (newsletter_id, subscriber_id, email)
    select issue, s.id, s.email from public.subscribers s where s.status = 'active' on conflict do nothing;
  get diagnostics total = row_count;
  if total = 0 then raise exception 'There is nobody to send to.'; end if;
  update public.newsletters n set status = 'sending', sent_at = now(), links = targets where n.id = issue;
  return total;
end; $$;

/* Hands out the next few people. Each is given to one caller only, unless that caller vanished. Whoever left meanwhile is dropped. */
create or replace function public.newsletter_claim(issue uuid, how_many integer) returns table (id uuid, email text, name text, token uuid)
language plpgsql security definer set search_path = '' as $$
begin
  perform private.owner_only();
  delete from public.deliveries d where d.newsletter_id = issue and d.status = 'queued'
    and not exists (select 1 from public.subscribers s where s.id = d.subscriber_id and s.status = 'active');
  return query
    with next as (
      select d.id from public.deliveries d
      where d.newsletter_id = issue and (d.status = 'queued' or (d.status = 'sending' and d.claimed_at < now() - interval '5 minutes'))
      order by d.email limit least(how_many, 50) for update skip locked
    ), taken as (
      update public.deliveries d set status = 'sending', claimed_at = now() from next where d.id = next.id returning d.id, d.email, d.subscriber_id
    )
    select t.id, t.email, coalesce(s.name, ''), coalesce(s.token, t.id) from taken t left join public.subscribers s on s.id = t.subscriber_id;
end; $$;

/* Records what happened to each of them, and closes the issue after the last one. Returns how many are left. */
create or replace function public.newsletter_report(issue uuid, results jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare remaining integer;
begin
  perform private.owner_only();
  update public.deliveries d
    set status = r.status, error = left(coalesce(r.error, ''), 300), sent_at = case when r.status = 'sent' then now() end
    from jsonb_to_recordset(results) as r (id uuid, status text, error text)
    where d.id = r.id and d.newsletter_id = issue and d.status = 'sending' and r.status in ('sent', 'failed', 'queued');
  select count(*) into remaining from public.deliveries d where d.newsletter_id = issue and d.status in ('queued', 'sending');
  if remaining = 0 then update public.newsletters n set status = 'sent' where n.id = issue and n.status = 'sending'; end if;
  return remaining;
end; $$;

/* Puts the addresses that failed back in the queue. */
create or replace function public.newsletter_retry(issue uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare total integer;
begin
  perform private.owner_only();
  update public.deliveries d set status = 'queued', error = '' where d.newsletter_id = issue and d.status = 'failed';
  get diagnostics total = row_count;
  if total > 0 then update public.newsletters n set status = 'sending' where n.id = issue; end if;
  return total;
end; $$;

-- What a reader's email can do. Every id is random, so nobody can guess another reader's ------------
create or replace function public.newsletter_opened(delivery uuid) returns void
language sql security definer set search_path = '' as $$
  update public.deliveries d set opens = least(d.opens + 1, 9999), opened_at = coalesce(d.opened_at, now()) where d.id = delivery;
$$;

/* Returns the address behind a link. Only addresses that were in the issue exist here, so the site can't be used to disguise others. */
create or replace function public.newsletter_clicked(delivery uuid, link integer) returns text
language plpgsql security definer set search_path = '' as $$
declare target text;
begin
  select n.links[link] into target from public.deliveries d join public.newsletters n on n.id = d.newsletter_id where d.id = delivery;
  if target is not null then
    update public.deliveries d set clicked_at = coalesce(d.clicked_at, now()), opened_at = coalesce(d.opened_at, now()), opens = greatest(d.opens, 1),
      clicked = case when link = any (d.clicked) then d.clicked else d.clicked || link end where d.id = delivery;
  end if;
  return target;
end; $$;

/* Works even if the issue was deleted since, or the contact was removed and added again. */
create or replace function public.newsletter_unsubscribe(reader uuid, delivery uuid default null) returns boolean
language plpgsql security definer set search_path = '' as $$
declare who uuid;
begin
  select s.id into who from public.subscribers s where s.token = reader;
  if who is null then select s.id into who from public.deliveries d join public.subscribers s on s.email = d.email where d.id = delivery; end if;
  if who is null then return false; end if;
  update public.subscribers s set status = 'unsubscribed', unsubscribed_at = coalesce(s.unsubscribed_at, now()) where s.id = who;
  update public.deliveries d set unsubscribed_at = coalesce(d.unsubscribed_at, now()) where d.id = delivery and d.subscriber_id = who;
  return true;
end; $$;

create or replace function public.newsletter_viewed(issue text) returns void
language sql security definer set search_path = '' as $$
  update public.newsletters n set web_views = n.web_views + 1 where n.slug = issue and n.status <> 'draft' and n.on_site;
$$;

revoke all on function private.keep_what_was_sent(), private.owner_only() from public, anon, authenticated;
revoke all on function public.newsletter_start(uuid, text[]), public.newsletter_claim(uuid, integer), public.newsletter_report(uuid, jsonb), public.newsletter_retry(uuid) from public, anon;
grant execute on function public.newsletter_start(uuid, text[]), public.newsletter_claim(uuid, integer), public.newsletter_report(uuid, jsonb), public.newsletter_retry(uuid) to authenticated;
revoke all on function public.newsletter_opened(uuid), public.newsletter_clicked(uuid, integer), public.newsletter_unsubscribe(uuid, uuid), public.newsletter_viewed(text) from public;
grant execute on function public.newsletter_opened(uuid), public.newsletter_clicked(uuid, integer), public.newsletter_unsubscribe(uuid, uuid), public.newsletter_viewed(text) to anon, authenticated;
