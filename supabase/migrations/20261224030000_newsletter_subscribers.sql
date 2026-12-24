-- People who asked for the newsletter. Anyone can add an address; only the owner can see or remove one.
create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (char_length(email) <= 254 and email = lower(email) and email ~ '^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>".]{2,}$'),
  page text not null default '' check (char_length(page) <= 200),
  created_at timestamptz not null default now()
);
alter table public.subscribers enable row level security;
revoke all on public.subscribers from anon, authenticated;
grant insert (email, page) on public.subscribers to anon;
grant select, delete on public.subscribers to authenticated;
create policy "Anyone can subscribe" on public.subscribers for insert to anon with check (true);
create policy "The owner reads subscribers" on public.subscribers for select to authenticated using ((select private.is_owner()));
create policy "The owner removes subscribers" on public.subscribers for delete to authenticated using ((select private.is_owner()));

-- An address that is already there is skipped in silence, so nobody can use the form to find out who subscribed.
-- A flood of sign-ups is refused.
create or replace function private.before_subscribe() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.email := lower(btrim(new.email));
  new.created_at := now();
  if exists (select 1 from public.subscribers s where s.email = new.email) then return null; end if;
  if (select count(*) from public.subscribers s where s.created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Too many sign-ups at once.';
  end if;
  return new;
end;
$$;
revoke all on function private.before_subscribe() from public, anon, authenticated;
create index subscribers_created_at on public.subscribers (created_at);
create trigger before_subscribe before insert on public.subscribers for each row execute function private.before_subscribe();
