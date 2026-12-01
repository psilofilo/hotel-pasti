-- =====================================================================
-- MIGRAZIONE 4 (comprende gia' la 3): occupanti senza nomi, limite di porzioni,
-- immagini degli eventi. Incolla nel SQL Editor di Supabase e premi Run.
-- Se alla fine vedi "Success. No rows returned" e' tutto a posto.
-- =====================================================================

-- (dalla migrazione 3) piatti importati da verificare
alter table dishes add column if not exists needs_review boolean not null default false;
create index if not exists dishes_name_idx on dishes (lower(name_it));

-- Camere: numero di occupanti, allergie e note a livello di camera
alter table stays add column if not exists guests int not null default 1 check (guests between 1 and 20);
alter table stays add column if not exists allergens text[] not null default '{}';
alter table stays add column if not exists notes text not null default '';

update stays s set guests = greatest(1, least(20, (select count(*) from persons p where p.stay_id = s.id)))
  where exists (select 1 from persons p where p.stay_id = s.id);
update stays s set allergens = coalesce((select array_agg(distinct a) from persons p cross join lateral unnest(p.allergens) a where p.stay_id = s.id), '{}');
update stays s set notes = coalesce((select string_agg(nullif(p.notes, ''), ' | ') from persons p where p.stay_id = s.id), '');

-- Eventi: immagine
alter table events add column if not exists image_url text not null default '';
insert into storage.buckets (id, name, public) values ('events', 'events', true) on conflict (id) do nothing;

-- Salvataggio ordine: per ogni portata (primi / secondi, variazioni comprese)
-- il totale non puo' superare il numero di occupanti della camera
create or replace function save_order(
  p_stay uuid, p_meal uuid, p_status text, p_items jsonb, p_bypass boolean default false
) returns void language plpgsql security definer set search_path = public as $$
declare
  v_meal meals%rowtype;
  v_dish dishes%rowtype;
  v_guests int;
  v_order uuid;
  v_item jsonb;
  v_qty int;
  v_primi int := 0;
  v_secondi int := 0;
begin
  select * into v_meal from meals where id = p_meal;
  if not found then raise exception 'meal_not_found'; end if;
  select guests into v_guests from stays where id = p_stay;
  if not found then raise exception 'stay_not_found'; end if;
  if not p_bypass and not (now() between v_meal.opens_at and v_meal.closes_at) then
    raise exception 'orders_closed';
  end if;

  insert into orders (stay_id, meal_id, status, updated_at)
  values (p_stay, p_meal, p_status, now())
  on conflict (stay_id, meal_id) do update set status = excluded.status, updated_at = now()
  returning id into v_order;

  delete from order_items where order_id = v_order;

  if p_status = 'compilato' then
    for v_item in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
      v_qty := (v_item->>'qty')::int;
      if v_qty is null or v_qty < 1 then continue; end if;
      if v_qty > 20 then raise exception 'invalid_qty'; end if;
      select * into v_dish from dishes where id = (v_item->>'dish_id')::uuid and active;
      if not found or not (v_dish.fixed or exists (
        select 1 from meal_dishes md where md.meal_id = p_meal and md.dish_id = v_dish.id
      )) then raise exception 'invalid_dish'; end if;
      if v_dish.course = 'primo' then v_primi := v_primi + v_qty; else v_secondi := v_secondi + v_qty; end if;
      insert into order_items (order_id, dish_id, course, qty) values (v_order, v_dish.id, v_dish.course, v_qty)
      on conflict (order_id, dish_id) do update set qty = least(20, order_items.qty + excluded.qty);
    end loop;
    if v_primi > v_guests or v_secondi > v_guests then raise exception 'too_many'; end if;
  end if;
end $$;

revoke all on function save_order(uuid, uuid, text, jsonb, boolean) from public, anon, authenticated;
grant execute on function save_order(uuid, uuid, text, jsonb, boolean) to service_role;
grant all on all tables in schema public to service_role;
