-- Fridge Rezepte: initial schema (step 2: accounts, households, fridge)

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  locale text not null default 'de' check (locale in ('de', 'en')),
  diet text not null default 'omnivore' check (diet in ('omnivore', 'vegetarian', 'vegan')),
  allergies text[] not null default '{}',
  dislikes text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Create a profile automatically for every new auth user.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, locale)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'display_name', ''),
    coalesce(nullif(new.raw_user_meta_data ->> 'locale', ''), 'de')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Households (one household per user for now)
-- ---------------------------------------------------------------------------
create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id),
  unique (user_id)
);

create table public.household_invites (
  code text primary key check (code ~ '^[A-Z0-9]{6,12}$'),
  household_id uuid not null references public.households (id) on delete cascade,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days'
);

-- Is the current user a member of the given household?
create function public.is_household_member(hid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.household_members
    where household_id = hid and user_id = (select auth.uid())
  );
$$;

-- Do the current user and the given user share a household?
create function public.shares_household_with(other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_members me
    join public.household_members them on them.household_id = me.household_id
    where me.user_id = (select auth.uid()) and them.user_id = other
  );
$$;

-- Create a household and make the caller its owner.
create function public.create_household(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  hid uuid;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;
  if exists (select 1 from public.household_members where user_id = uid) then
    raise exception 'already in a household';
  end if;

  insert into public.households (name, created_by)
  values (trim(p_name), uid)
  returning id into hid;

  insert into public.household_members (household_id, user_id, role)
  values (hid, uid, 'owner');

  return hid;
end;
$$;

-- Join a household with a valid invite code.
create function public.join_household(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  hid uuid;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  select household_id into hid
  from public.household_invites
  where code = upper(p_code) and expires_at > now();

  if hid is null then
    raise exception 'invalid invite code';
  end if;
  if exists (select 1 from public.household_members where user_id = uid) then
    raise exception 'already in a household';
  end if;

  insert into public.household_members (household_id, user_id, role)
  values (hid, uid, 'member');

  return hid;
end;
$$;

-- Leave the current household. The last member leaving deletes the household.
create function public.leave_household()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  hid uuid;
begin
  delete from public.household_members where user_id = uid returning household_id into hid;
  if hid is not null and not exists (select 1 from public.household_members where household_id = hid) then
    delete from public.households where id = hid;
  end if;
end;
$$;

revoke execute on function public.create_household(text) from public, anon;
revoke execute on function public.join_household(text) from public, anon;
revoke execute on function public.leave_household() from public, anon;
grant execute on function public.create_household(text) to authenticated;
grant execute on function public.join_household(text) to authenticated;
grant execute on function public.leave_household() to authenticated;

-- ---------------------------------------------------------------------------
-- Ingredients (shared, normalized catalog) and fridge contents
-- ---------------------------------------------------------------------------
create table public.ingredients (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_de text not null,
  name_en text not null,
  category text not null default 'other',
  base_unit text not null default 'g' check (base_unit in ('g', 'ml', 'pcs')),
  is_staple boolean not null default false
);

create table public.pantry_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  ingredient_id uuid references public.ingredients (id) on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  quantity numeric(10, 3) check (quantity is null or quantity >= 0),
  unit text check (unit in ('g', 'kg', 'ml', 'l', 'pcs', 'pack')),
  barcode text,
  brand text,
  image_url text,
  source text not null default 'manual' check (source in ('manual', 'barcode', 'photo')),
  added_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index pantry_items_household_idx on public.pantry_items (household_id);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.household_invites enable row level security;
alter table public.ingredients enable row level security;
alter table public.pantry_items enable row level security;

create policy "profiles: read own and housemates"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.shares_household_with(id));

create policy "profiles: update own"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "households: members read"
  on public.households for select to authenticated
  using (public.is_household_member(id));

create policy "households: members rename"
  on public.households for update to authenticated
  using (public.is_household_member(id))
  with check (public.is_household_member(id));

create policy "members: members read"
  on public.household_members for select to authenticated
  using (public.is_household_member(household_id));

create policy "invites: members read"
  on public.household_invites for select to authenticated
  using (public.is_household_member(household_id));

create policy "invites: members create"
  on public.household_invites for insert to authenticated
  with check (public.is_household_member(household_id) and created_by = (select auth.uid()));

create policy "invites: members delete"
  on public.household_invites for delete to authenticated
  using (public.is_household_member(household_id));

create policy "ingredients: everyone signed in reads"
  on public.ingredients for select to authenticated
  using (true);

create policy "pantry: members read"
  on public.pantry_items for select to authenticated
  using (public.is_household_member(household_id));

create policy "pantry: members insert"
  on public.pantry_items for insert to authenticated
  with check (public.is_household_member(household_id));

create policy "pantry: members update"
  on public.pantry_items for update to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

create policy "pantry: members delete"
  on public.pantry_items for delete to authenticated
  using (public.is_household_member(household_id));

-- Keep updated_at fresh.
create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger pantry_items_touch before update on public.pantry_items
  for each row execute function public.touch_updated_at();

-- Realtime for the shared fridge (and later the shopping list).
alter publication supabase_realtime add table public.pantry_items;
