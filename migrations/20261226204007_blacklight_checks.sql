-- One night with UV powder: which dish was dusted, and what each surface did under the lamp.

create table public.checks (
  id uuid primary key default gen_random_uuid(),
  kitchen_id uuid not null references public.kitchens (id) on delete cascade,
  dusted text not null check (dusted ~ '^[a-z0-9_-]{1,24}$'),
  marks jsonb not null check (
    jsonb_typeof(marks) = 'object' and pg_column_size(marks) < 8000
    and not jsonb_path_exists(marks, '$.* ? (@ != "glow" && @ != "dark")')),
  created_at timestamptz not null default now()
);
create index checks_kitchen_id_idx on public.checks (kitchen_id, created_at desc);

alter table public.checks enable row level security;
create policy own_select on public.checks for select to authenticated
  using (exists (select 1 from public.kitchens k where k.id = kitchen_id and k.owner_id = (select auth.uid())));
create policy own_insert on public.checks for insert to authenticated
  with check (exists (select 1 from public.kitchens k where k.id = kitchen_id and k.owner_id = (select auth.uid())));
create policy own_delete on public.checks for delete to authenticated
  using (exists (select 1 from public.kitchens k where k.id = kitchen_id and k.owner_id = (select auth.uid())));
grant select, delete on public.checks to authenticated;
grant insert (kitchen_id, dusted, marks) on public.checks to authenticated;
