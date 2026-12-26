-- A kitchen is one document: its tools, its prep jobs in order, and its dishes.
-- It is saved whole, so a half-finished save can never leave a route missing.

create schema private;
grant usage on schema private to authenticated;

create function private.items(doc jsonb) returns table (id text, name text, washable boolean)
language sql immutable rows 30 set search_path = '' as $$
  select i ->> 'id', i ->> 'name', (i ->> 'washable')::boolean
    from jsonb_array_elements(doc -> 'items') i
$$;

create function private.jobs(doc jsonb) returns table (id text, name text, pos int, phase text, allergens jsonb)
language sql immutable rows 30 set search_path = '' as $$
  select j ->> 'id', j ->> 'name', pos::int, j ->> 'phase', j -> 'allergens'
    from jsonb_array_elements(doc -> 'jobs') with ordinality as t (j, pos)
$$;

create function private.steps(doc jsonb) returns table (job text, n int, wash boolean, a text, b text)
language sql immutable rows 120 set search_path = '' as $$
  select j ->> 'id', n::int, s ->> 'do' = 'wash', s ->> 'a', s ->> 'b'
    from jsonb_array_elements(doc -> 'jobs') j,
         jsonb_array_elements(j -> 'steps') with ordinality as t (s, n)
$$;

create function private.valid_kitchen(doc jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select pg_column_size(doc) < 200000
     and jsonb_array_length(doc -> 'items') <= 60
     and jsonb_array_length(doc -> 'jobs') <= 80
     and (select count(distinct id) = count(*) and coalesce(bool_and(
            id ~ '^[a-z0-9_-]{1,24}$' and id <> 'food' and washable is not null
            and char_length(name) between 1 and 40), true)
            from private.items(doc))
     and (select count(distinct id) = count(*) and coalesce(bool_and(
            id ~ '^[a-z0-9_-]{1,24}$' and phase in ('prep', 'dish') and jsonb_typeof(allergens) = 'array'
            and char_length(name) between 1 and 40), true)
            from private.jobs(doc))
     and not exists (
       select 1 from private.steps(doc) s
        where s.wash is null
           or s.n > 24
           or (s.wash and not exists (select 1 from private.items(doc) i where i.id = s.a and i.washable))
           or (not s.wash and (s.a is null or s.b is null or s.a = s.b))
           or (not s.wash and exists (
                select 1 from unnest(array[s.a, s.b]) e
                 where e <> 'food' and not exists (select 1 from private.items(doc) i where i.id = e))))
$$;

-- What the routes depend on. Moving a tool on the bench or changing a price is not a change to the kitchen.
create function private.meaning(doc jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'jobs', doc -> 'jobs',
    'items', (select jsonb_agg(i - 'x' - 'y' - 'price') from jsonb_array_elements(doc -> 'items') i))
$$;

create table public.kitchens (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid() references auth."user" (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  doc jsonb not null check (private.valid_kitchen(doc)),
  version int not null default 1,
  revision int not null default 1,
  share_token text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on column public.kitchens.version is 'Goes up on every save. A save that names an old version changes nothing.';
comment on column public.kitchens.revision is 'Goes up only when routes could have changed. A pass card made at an older revision is out of date.';
create index kitchens_owner_id_idx on public.kitchens (owner_id);

create function private.stamp_kitchen() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.version := old.version + 1;
  new.updated_at := now();
  if private.meaning(new.doc) is distinct from private.meaning(old.doc) then
    new.revision := old.revision + 1;
  end if;
  return new;
end
$$;
create trigger stamp_kitchen before update of name, doc on public.kitchens
  for each row execute function private.stamp_kitchen();

create function private.limit_kitchens() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.kitchens k where k.owner_id = new.owner_id) >= 20 then
    raise exception 'One account can hold 20 kitchens' using errcode = 'P0001';
  end if;
  return new;
end
$$;
create trigger limit_kitchens before insert on public.kitchens
  for each row execute function private.limit_kitchens();

revoke execute on all functions in schema private from public;
grant execute on all functions in schema private to authenticated;

alter table public.kitchens enable row level security;
create policy own_select on public.kitchens for select to authenticated using (owner_id = (select auth.uid()));
create policy own_insert on public.kitchens for insert to authenticated with check (owner_id = (select auth.uid()));
create policy own_update on public.kitchens for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy own_delete on public.kitchens for delete to authenticated using (owner_id = (select auth.uid()));
grant select, delete on public.kitchens to authenticated;
grant insert (name, doc), update (name, doc) on public.kitchens to authenticated;
