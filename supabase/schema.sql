-- JOS Phone accounts, profiles, and product updates.
-- Idempotent: safe to run more than once in the Supabase SQL editor.
-- Frontend uses only the project URL and publishable key. Never put the service_role key in this repo.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text,
  role text not null default 'user',
  marketing_opt_in boolean not null default true,
  signup_source text not null default 'josphone.com',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists display_name text;
alter table public.profiles add column if not exists role text;
alter table public.profiles add column if not exists marketing_opt_in boolean;
alter table public.profiles add column if not exists signup_source text;
alter table public.profiles add column if not exists created_at timestamptz;
alter table public.profiles add column if not exists updated_at timestamptz;

alter table public.profiles alter column role set default 'user';
alter table public.profiles alter column marketing_opt_in set default true;
alter table public.profiles alter column signup_source set default 'josphone.com';
alter table public.profiles alter column created_at set default now();
alter table public.profiles alter column updated_at set default now();

update public.profiles set role = 'user' where role is null;
update public.profiles set marketing_opt_in = true where marketing_opt_in is null;
update public.profiles set signup_source = 'josphone.com' where signup_source is null;
update public.profiles set created_at = now() where created_at is null;
update public.profiles set updated_at = now() where updated_at is null;

alter table public.profiles alter column role set not null;
alter table public.profiles alter column marketing_opt_in set not null;
alter table public.profiles alter column signup_source set not null;
alter table public.profiles alter column created_at set not null;
alter table public.profiles alter column updated_at set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_role_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_role_check check (role in ('user', 'admin'));
  end if;
end $$;

create table if not exists public.jos_updates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  category text not null default 'General',
  published boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.jos_updates add column if not exists title text;
alter table public.jos_updates add column if not exists body text;
alter table public.jos_updates add column if not exists category text;
alter table public.jos_updates add column if not exists published boolean;
alter table public.jos_updates add column if not exists created_by uuid;
alter table public.jos_updates add column if not exists created_at timestamptz;
alter table public.jos_updates add column if not exists updated_at timestamptz;

alter table public.jos_updates alter column category set default 'General';
alter table public.jos_updates alter column published set default true;
alter table public.jos_updates alter column created_at set default now();
alter table public.jos_updates alter column updated_at set default now();

update public.jos_updates set category = 'General' where category is null;
update public.jos_updates set published = true where published is null;
update public.jos_updates set created_at = now() where created_at is null;
update public.jos_updates set updated_at = now() where updated_at is null;

alter table public.jos_updates alter column title set not null;
alter table public.jos_updates alter column body set not null;
alter table public.jos_updates alter column category set not null;
alter table public.jos_updates alter column published set not null;
alter table public.jos_updates alter column created_at set not null;
alter table public.jos_updates alter column updated_at set not null;

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists profiles_created_at_desc_idx
  on public.profiles (created_at desc);

create index if not exists profiles_email_idx
  on public.profiles (email);

create index if not exists jos_updates_published_created_at_desc_idx
  on public.jos_updates (published, created_at desc);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_admin() from anon;
grant execute on function public.is_admin() to authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public;
revoke all on function public.set_updated_at() from anon, authenticated;

create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.id is distinct from old.id then
    raise exception 'Profile id cannot be changed';
  end if;

  if new.created_at is distinct from old.created_at then
    raise exception 'Profile created_at cannot be changed';
  end if;

  -- SQL editor and service role have no auth.uid(), so Lano can still promote an admin.
  -- Signed-in non-admins cannot escalate role or rewrite locked columns.
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Only an admin can change a profile role';
    end if;
    if new.email is distinct from old.email then
      raise exception 'Email cannot be changed from the profile row';
    end if;
    if new.signup_source is distinct from old.signup_source then
      raise exception 'Signup source cannot be changed';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.protect_profile_columns() from public;
revoke all on function public.protect_profile_columns() from anon, authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  opt_in boolean := true;
  source text := 'josphone.com';
  display text;
begin
  if meta ? 'marketing_opt_in' then
    begin
      opt_in := (meta->>'marketing_opt_in')::boolean;
    exception when others then
      opt_in := true;
    end;
  end if;

  if coalesce(meta->>'signup_source', '') <> '' then
    source := meta->>'signup_source';
  end if;

  display := nullif(trim(coalesce(meta->>'display_name', meta->>'full_name', '')), '');

  insert into public.profiles (
    id,
    email,
    display_name,
    role,
    marketing_opt_in,
    signup_source
  )
  values (
    new.id,
    new.email,
    display,
    'user',
    coalesce(opt_in, true),
    source
  )
  on conflict (id) do update
    set email = excluded.email,
        display_name = coalesce(public.profiles.display_name, excluded.display_name),
        marketing_opt_in = excluded.marketing_opt_in,
        signup_source = excluded.signup_source,
        updated_at = now();

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_user() from anon, authenticated;

create or replace function public.handle_user_email_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles
      set email = new.email,
          updated_at = now()
      where id = new.id;
  end if;
  return new;
end;
$$;

revoke all on function public.handle_user_email_updated() from public;
revoke all on function public.handle_user_email_updated() from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute procedure public.set_updated_at();

drop trigger if exists profiles_protect_columns on public.profiles;
create trigger profiles_protect_columns
  before update on public.profiles
  for each row
  execute procedure public.protect_profile_columns();

drop trigger if exists jos_updates_set_updated_at on public.jos_updates;
create trigger jos_updates_set_updated_at
  before update on public.jos_updates
  for each row
  execute procedure public.set_updated_at();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute procedure public.handle_new_user();

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row
  execute procedure public.handle_user_email_updated();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.jos_updates enable row level security;

drop policy if exists profiles_select_own_or_admin on public.profiles;
create policy profiles_select_own_or_admin
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_own_or_admin on public.profiles;
create policy profiles_update_own_or_admin
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

drop policy if exists jos_updates_select_published_or_admin on public.jos_updates;
create policy jos_updates_select_published_or_admin
  on public.jos_updates
  for select
  to authenticated
  using (published = true or public.is_admin());

drop policy if exists jos_updates_insert_admin on public.jos_updates;
create policy jos_updates_insert_admin
  on public.jos_updates
  for insert
  to authenticated
  with check (public.is_admin() and created_by = auth.uid());

drop policy if exists jos_updates_update_admin on public.jos_updates;
create policy jos_updates_update_admin
  on public.jos_updates
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists jos_updates_delete_admin on public.jos_updates;
create policy jos_updates_delete_admin
  on public.jos_updates
  for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Grants: anon has no table access. Authenticated access is still gated by RLS.
-- ---------------------------------------------------------------------------

revoke all on table public.profiles from anon, authenticated, public;
revoke all on table public.jos_updates from anon, authenticated, public;

grant select, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.jos_updates to authenticated;

-- Promote an existing account to admin after that person has signed up:
-- update public.profiles set role = 'admin' where email = 'YOUR_EMAIL';
