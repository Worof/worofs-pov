-- One table holds every kind of content. The public can read what is published; only the owner can do anything else.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- The owner is the confirmed account with this address that was created in the dashboard.
-- An account made through public sign-up has confirmation_sent_at set, so it never counts, even with the same address.
create or replace function private.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u
    where u.id = (select auth.uid())
      and lower(u.email) = 'worofyousef@gmail.com'
      and u.email_confirmed_at is not null
      and u.confirmation_sent_at is null
      and u.deleted_at is null
  );
$$;
revoke all on function private.is_owner() from public, anon;
grant execute on function private.is_owner() to authenticated;

-- What the studio and the refresh route ask before they trust a session.
create or replace function public.am_i_owner() returns boolean
language sql stable security invoker set search_path = '' as $$ select private.is_owner(); $$;
revoke all on function public.am_i_owner() from public, anon;
grant execute on function public.am_i_owner() to authenticated;

-- Nobody else can even have an account.
create or replace function private.only_the_owner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if lower(coalesce(new.email, '')) <> 'worofyousef@gmail.com' then
    raise exception 'This site has one owner and does not accept accounts.';
  end if;
  return new;
end;
$$;
revoke all on function private.only_the_owner() from public, anon, authenticated;
create trigger only_the_owner before insert or update of email on auth.users
  for each row execute function private.only_the_owner();

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type ~ '^[a-z]{2,30}$'),
  slug text not null check (char_length(slug) between 1 and 120),
  position integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published')),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now(),
  unique (type, slug)
);
alter table public.entries enable row level security;
revoke all on public.entries from anon, authenticated;
grant select on public.entries to anon;
grant select, insert, update, delete on public.entries to authenticated;

create policy "Anyone reads what is published" on public.entries for select to anon using (status = 'published');
create policy "The owner reads everything" on public.entries for select to authenticated using ((select private.is_owner()));
create policy "The owner adds" on public.entries for insert to authenticated with check ((select private.is_owner()));
create policy "The owner edits" on public.entries for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));
create policy "The owner deletes" on public.entries for delete to authenticated using ((select private.is_owner()));

create or replace function private.touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end; $$;
create trigger touch before update on public.entries for each row execute function private.touch();

-- Images: anyone can see them, only the owner can add or remove them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/webp', 'image/jpeg', 'image/png', 'image/gif', 'image/avif'])
on conflict (id) do nothing;
create policy "The owner lists images" on storage.objects for select to authenticated using (bucket_id = 'media' and (select private.is_owner()));
create policy "The owner adds images" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select private.is_owner()));
create policy "The owner replaces images" on storage.objects for update to authenticated using (bucket_id = 'media' and (select private.is_owner())) with check (bucket_id = 'media' and (select private.is_owner()));
create policy "The owner deletes images" on storage.objects for delete to authenticated using (bucket_id = 'media' and (select private.is_owner()));
