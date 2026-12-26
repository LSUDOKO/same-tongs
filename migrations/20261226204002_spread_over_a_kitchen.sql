-- Every place an allergen can end up, over every order the dishes might be called in.
--
-- One row of `hit` is a fact: after step n of this job, the allergen is on this thing
-- ('food' is the food of that job). A fact leads to new facts in two ways:
--   touch:   a later step of the same job, unless a full wash comes first;
--   carried: the tool is still dirty when the next job starts.
-- Prep jobs lead to the next prep job, the last one leads to every dish, and any dish can be
-- followed by any dish. Fryer oil and other things that never get a full wash lead everywhere,
-- tomorrow's prep included. UNION drops facts already known, so the walk always ends.
--
-- jit is off because compiling this query takes far longer than running it on one kitchen.

create function private.spread(doc jsonb, sources text[]) returns table (job text, thing text)
language sql immutable set search_path = '' set jit = off as $$
  with recursive
  item as materialized (select id, washable from private.items(doc)),
  job as materialized (select id, pos, phase from private.jobs(doc)),
  step as materialized (select * from private.steps(doc)),
  following as materialized (
    select j.id, (select min(p.pos) from job p where p.phase = 'prep' and p.pos > j.pos and j.phase = 'prep') as next_prep
      from job j
  ),
  leads_to as materialized (
    select f.id as job, true as washable, d.id as next
      from following f join job d on case when f.next_prep is null then d.phase = 'dish' else d.pos = f.next_prep end
    union all
    select j.id, false, d.id from job j cross join job d
  ),
  hit (job, n, thing) as (
    select s, 0, 'food'::text from unnest(sources) s
    union
    select e.job, e.n, e.thing
      from hit h cross join lateral (
        select s.job, s.n, case when s.a = h.thing then s.b else s.a end as thing
          from step s
         where s.job = h.job and s.n > h.n and not s.wash and h.thing in (s.a, s.b)
           and not exists (select 1 from step w
                            where w.job = h.job and w.wash and w.a = h.thing and w.n > h.n and w.n < s.n)
        union all
        select l.next, 0, h.thing
          from item i join leads_to l on l.washable = i.washable
         where i.id = h.thing and l.job = h.job
           and not exists (select 1 from step w
                            where w.job = h.job and w.wash and w.a = h.thing and w.n > h.n)
      ) e
  )
  select distinct hit.job, hit.thing from hit
$$;

-- The pass card: for each allergen in the kitchen, what a server may and may not say.
create function private.card(doc jsonb) returns jsonb
language sql immutable set search_path = '' set jit = off as $$
  select coalesce(jsonb_object_agg(a.allergen, x.entry), '{}')
    from (select distinct e as allergen from private.jobs(doc) j, jsonb_array_elements_text(j.allergens) e) a
    cross join lateral (
      with
      src as (select j.id from private.jobs(doc) j where j.allergens ? a.allergen),
      hit as materialized (select * from private.spread(doc, array(select id from src))),
      dish as (
        select j.name, j.pos,
               case when j.id in (select id from src) then 'holds'
                    when exists (select 1 from hit h where h.job = j.id and h.thing = 'food') then 'route'
                    else 'none' end as answer
          from private.jobs(doc) j where j.phase = 'dish'),
      tool as (
        select i.name, i.washable from private.items(doc) i
         where exists (select 1 from hit h where h.thing = i.id))
      select jsonb_build_object(
        'holds', (select coalesce(jsonb_agg(name order by pos), '[]') from dish where answer = 'holds'),
        'route', (select coalesce(jsonb_agg(name order by pos), '[]') from dish where answer = 'route'),
        'none',  (select coalesce(jsonb_agg(name order by pos), '[]') from dish where answer = 'none'),
        'wash',  (select coalesce(jsonb_agg(name order by name), '[]') from tool where washable),
        'never', (select coalesce(jsonb_agg(name order by name), '[]') from tool where not washable)) as entry
    ) x
$$;

revoke execute on function private.spread(jsonb, text[]), private.card(jsonb) from public;
grant execute on function private.spread(jsonb, text[]), private.card(jsonb) to authenticated;
