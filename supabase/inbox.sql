-- Run once in a dedicated Supabase project using the SQL editor.
begin;
create schema if not exists inbox_private;
revoke all on schema inbox_private from public, anon, authenticated;
create table inbox_private.owner (
  singleton boolean primary key default true check (singleton),
  user_id uuid unique not null references auth.users(id) on delete cascade
);
create table inbox_private.limits (
  fingerprint text primary key,
  started timestamptz not null default now(),
  hits integer not null default 1
);
create index on inbox_private.limits(started);
revoke all on all tables in schema inbox_private from public, anon, authenticated;

create table public.portfolio_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (length(trim(name)) between 1 and 100),
  email text not null check (length(email) between 3 and 254),
  message text not null check (length(trim(message)) between 1 and 3000),
  is_read boolean not null default false,
  starred boolean not null default false,
  archived boolean not null default false
);
create index on public.portfolio_messages(created_at desc);
alter table public.portfolio_messages enable row level security;
revoke all on public.portfolio_messages from public, anon, authenticated, service_role;
grant select, delete, update (is_read, starred, archived)
  on public.portfolio_messages to authenticated;

-- The owner is provisioned in SQL. A login can never claim ownership.
create function public.is_inbox_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    -- Google is the only enabled OAuth provider. A pre-created user's
    -- primary provider can still say "email" after Google is linked.
    select 1 from inbox_private.owner o
    join auth.sessions s on s.user_id = o.user_id
    join auth.identities i on i.user_id = o.user_id and i.provider = 'google'
    where o.user_id = auth.uid()
      and s.id = (auth.jwt()->>'session_id')::uuid
      and s.created_at > now() - interval '1 hour'
      and auth.jwt()->'amr' @> '[{"method":"oauth"}]'::jsonb
  );
$$;
revoke all on function public.is_inbox_owner() from public, anon;
grant execute on function public.is_inbox_owner() to authenticated;
create policy owner_only on public.portfolio_messages for all to authenticated
  using ((select public.is_inbox_owner()))
  with check ((select public.is_inbox_owner()));

-- Only the Vercel function calls this. Quota and insert share a transaction.
create function public.submit_portfolio_message(
  p_name text, p_email text, p_message text, p_fingerprint text
) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not exists(select 1 from inbox_private.owner) then
    raise exception 'Inbox unavailable';
  end if;
  delete from inbox_private.limits where started <= now() - interval '15 minutes';
  insert into inbox_private.limits as l (fingerprint) values (p_fingerprint)
    on conflict (fingerprint) do update set hits = l.hits + 1 where l.hits < 5;
  if not found then return false; end if;
  insert into public.portfolio_messages(name, email, message)
    values (p_name, p_email, p_message);
  return true;
end;
$$;
revoke all on function public.submit_portfolio_message(text,text,text,text)
  from public, anon, authenticated;
grant execute on function public.submit_portfolio_message(text,text,text,text)
  to service_role;
commit;
