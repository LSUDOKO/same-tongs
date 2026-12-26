-- A card is a snapshot: who confirmed the drawing, when, and what the database worked out from it.
-- The browser sends only the kitchen and the name. The trigger fills in the rest.

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  kitchen_id uuid not null references public.kitchens (id) on delete cascade,
  confirmed_by text not null check (char_length(btrim(confirmed_by)) between 1 and 40),
  confirmed_at timestamptz not null default now(),
  revision int not null,
  result jsonb not null
);
create index cards_kitchen_id_idx on public.cards (kitchen_id, confirmed_at desc);

create function private.fill_card() returns trigger
language plpgsql set search_path = '' as $$
begin
  select k.revision, private.card(k.doc), now()
    into new.revision, new.result, new.confirmed_at
    from public.kitchens k where k.id = new.kitchen_id;
  return new;
end
$$;
revoke execute on function private.fill_card() from public;
grant execute on function private.fill_card() to authenticated;
create trigger fill_card before insert on public.cards
  for each row execute function private.fill_card();

alter table public.cards enable row level security;
create policy own_select on public.cards for select to authenticated
  using (exists (select 1 from public.kitchens k where k.id = kitchen_id and k.owner_id = (select auth.uid())));
create policy own_insert on public.cards for insert to authenticated
  with check (exists (select 1 from public.kitchens k where k.id = kitchen_id and k.owner_id = (select auth.uid())));
grant select on public.cards to authenticated;
grant insert (kitchen_id, confirmed_by) on public.cards to authenticated;

-- Sharing. Shared kitchens are never listable: the only way in is a link nobody can guess,
-- and the link shows the card, not the drawing.

create function private.share_kitchen(kitchen uuid, enabled boolean) returns text
language sql volatile security definer set search_path = '' as $$
  update public.kitchens
     set share_token = case when enabled
           then coalesce(share_token, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
         end
   where id = kitchen and owner_id = (select auth.uid())
  returning share_token
$$;
create function public.share_kitchen(kitchen uuid, enabled boolean) returns text
language sql volatile set search_path = '' as $$ select private.share_kitchen(kitchen, enabled) $$;

create function private.shared_card(token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
           'kitchen', k.name,
           'card', (select jsonb_build_object(
                      'confirmed_by', c.confirmed_by, 'confirmed_at', c.confirmed_at,
                      'stale', c.revision <> k.revision, 'result', c.result)
                      from public.cards c where c.kitchen_id = k.id
                     order by c.confirmed_at desc limit 1))
    from public.kitchens k
   where k.share_token = token and char_length(token) = 64
$$;
create function public.shared_card(token text) returns jsonb
language sql stable set search_path = '' as $$ select private.shared_card(token) $$;

revoke execute on function private.share_kitchen(uuid, boolean), public.share_kitchen(uuid, boolean),
                           private.shared_card(text), public.shared_card(text) from public, anon;
grant execute on function private.share_kitchen(uuid, boolean), public.share_kitchen(uuid, boolean) to authenticated;
grant usage on schema private to anon;
grant execute on function private.shared_card(text), public.shared_card(text) to anon, authenticated;
