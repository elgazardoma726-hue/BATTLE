-- BATTLE cloud database schema for Supabase (Postgres)
create extension if not exists pgcrypto;

create table if not exists public.games (
  id text primary key,
  catalog_order integer not null unique,
  name text not null,
  genre text not null,
  description text not null default '',
  developer text,
  release text,
  cover text not null,
  platforms text[] not null default '{}',
  base_usd numeric(8,2),
  price_usd numeric(8,2),
  price_egp integer not null default 0,
  price_source text,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id text not null references public.games(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, game_id)
);

create table if not exists public.order_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id text not null references public.games(id),
  contact_method text not null check (contact_method in ('telegram', 'whatsapp')),
  created_at timestamptz not null default now()
);

create index if not exists favorites_game_id_idx on public.favorites(game_id);
create index if not exists order_requests_user_created_idx on public.order_requests(user_id, created_at desc);

alter table public.games enable row level security;
alter table public.profiles enable row level security;
alter table public.favorites enable row level security;
alter table public.order_requests enable row level security;

drop policy if exists "Games are readable by everyone" on public.games;
create policy "Games are readable by everyone" on public.games for select to anon, authenticated using (true);

drop policy if exists "Users can read their profile" on public.profiles;
create policy "Users can read their profile" on public.profiles for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "Users can update their profile" on public.profiles;
create policy "Users can update their profile" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "Users can read their favorites" on public.favorites;
create policy "Users can read their favorites" on public.favorites for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can add their favorites" on public.favorites;
create policy "Users can add their favorites" on public.favorites for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can remove their favorites" on public.favorites;
create policy "Users can remove their favorites" on public.favorites for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users can read their order requests" on public.order_requests;
create policy "Users can read their order requests" on public.order_requests for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can create their order requests" on public.order_requests;
create policy "Users can create their order requests" on public.order_requests for insert to authenticated with check ((select auth.uid()) = user_id);

grant select on public.games to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select, insert on public.order_requests to authenticated;

create or replace function public.create_battle_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name'))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_battle_user_created on auth.users;
create trigger on_battle_user_created
  after insert on auth.users
  for each row execute procedure public.create_battle_profile();
