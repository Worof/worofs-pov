-- Messages from the "Write to me" pop-up. Anyone can leave one; only the owner can read, mark or delete them.
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  email text not null check (char_length(email) <= 254 and email ~ '^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>".]{2,}$'),
  message text not null check (char_length(btrim(message)) between 1 and 5000),
  about text not null default '' check (char_length(about) <= 200),
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index messages_created_at on public.messages (created_at desc);
alter table public.messages enable row level security;
revoke all on public.messages from anon, authenticated;
grant insert (name, email, message, about) on public.messages to anon;
grant select, delete, update (read) on public.messages to authenticated;
create policy "Anyone can leave a message" on public.messages for insert to anon with check (true);
create policy "The owner reads messages" on public.messages for select to authenticated using ((select private.is_owner()));
create policy "The owner marks messages" on public.messages for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));
create policy "The owner deletes messages" on public.messages for delete to authenticated using ((select private.is_owner()));

-- A flood is refused: 5 messages an hour from one address, 30 an hour in all.
create or replace function private.before_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.name := btrim(new.name);
  new.email := lower(btrim(new.email));
  if (select count(*) from public.messages m where m.created_at > now() - interval '1 hour' and m.email = new.email) >= 5
    or (select count(*) from public.messages m where m.created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Too many messages at once.';
  end if;
  return new;
end;
$$;
revoke all on function private.before_message() from public, anon, authenticated;
create trigger before_message before insert on public.messages for each row execute function private.before_message();
