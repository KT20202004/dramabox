-- Enable necessary extensions
create extension if not exists "uuid-ossp";

-- Table: public.users (extends auth.users)
create table public.users (
  id uuid references auth.users not null primary key,
  email text not null,
  coin_balance integer default 0 not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS: users
alter table public.users enable row level security;
create policy "Users can read own data" on public.users for select using (auth.uid() = id);
create policy "Users can update own data" on public.users for update using (auth.uid() = id);

-- Table: public.series
create table public.series (
  id uuid default uuid_generate_v4() primary key,
  title text not null,
  description text,
  cover_url text,
  free_until timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS: series
alter table public.series enable row level security;
create policy "Series are viewable by everyone" on public.series for select using (true);
create policy "Admins can insert series" on public.series for insert with check (auth.jwt() ->> 'role' = 'service_role' or auth.jwt() ->> 'email' = 'admin@example.com');
create policy "Admins can update series" on public.series for update using (auth.jwt() ->> 'role' = 'service_role' or auth.jwt() ->> 'email' = 'admin@example.com');
create policy "Admins can delete series" on public.series for delete using (auth.jwt() ->> 'role' = 'service_role' or auth.jwt() ->> 'email' = 'admin@example.com');

-- Table: public.episodes
create table public.episodes (
  id uuid default uuid_generate_v4() primary key,
  series_id uuid references public.series on delete cascade not null,
  episode_number integer not null,
  video_path text not null,
  is_free boolean default false not null,
  coin_cost integer default 0 not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (series_id, episode_number)
);

-- RLS: episodes
alter table public.episodes enable row level security;
create policy "Episodes are viewable by everyone" on public.episodes for select using (true);
create policy "Admins can insert episodes" on public.episodes for insert with check (auth.jwt() ->> 'role' = 'service_role' or auth.jwt() ->> 'email' = 'admin@example.com');
create policy "Admins can update episodes" on public.episodes for update using (auth.jwt() ->> 'role' = 'service_role' or auth.jwt() ->> 'email' = 'admin@example.com');
create policy "Admins can delete episodes" on public.episodes for delete using (auth.jwt() ->> 'role' = 'service_role' or auth.jwt() ->> 'email' = 'admin@example.com');

-- Table: public.purchases
create table public.purchases (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users on delete cascade not null,
  episode_id uuid references public.episodes on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, episode_id)
);

-- RLS: purchases
alter table public.purchases enable row level security;
create policy "Users can view own purchases" on public.purchases for select using (auth.uid() = user_id);

-- Table: public.watch_history
create table public.watch_history (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users on delete cascade not null,
  series_id uuid references public.series on delete cascade not null,
  last_episode_watched integer default 1 not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, series_id)
);

-- RLS: watch_history
alter table public.watch_history enable row level security;
create policy "Users can view own watch history" on public.watch_history for select using (auth.uid() = user_id);
create policy "Users can insert own watch history" on public.watch_history for insert with check (auth.uid() = user_id);
create policy "Users can update own watch history" on public.watch_history for update using (auth.uid() = user_id);

-- Function: unlock_episode
create or replace function unlock_episode(p_episode_id uuid)
returns boolean
language plpgsql
security definer
as $$
declare
  v_user_id uuid;
  v_coin_cost integer;
  v_current_balance integer;
  v_is_free boolean;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  select is_free, coin_cost into v_is_free, v_coin_cost
  from public.episodes
  where id = p_episode_id;

  if not found then
    raise exception 'Episode not found';
  end if;

  if exists (select 1 from public.purchases where user_id = v_user_id and episode_id = p_episode_id) then
    return true;
  end if;

  if v_is_free then
    insert into public.purchases (user_id, episode_id) values (v_user_id, p_episode_id);
    return true;
  end if;

  select coin_balance into v_current_balance
  from public.users
  where id = v_user_id
  for update;

  if not found then
    raise exception 'User not found';
  end if;

  if v_current_balance < v_coin_cost then
    raise exception 'Insufficient coins';
  end if;

  update public.users
  set coin_balance = coin_balance - v_coin_cost
  where id = v_user_id;

  insert into public.purchases (user_id, episode_id)
  values (v_user_id, p_episode_id);

  return true;
end;
$$;


-- Create trigger to automatically create a user record when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, email, coin_balance)
  values (new.id, new.email, 100); -- giving 100 free coins for demo
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
