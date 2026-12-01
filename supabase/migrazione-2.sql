-- =====================================================================
-- MIGRAZIONE 2: ordini per camera (piu' piatti e quantita') + francese
-- Incollala nel SQL Editor di Supabase e premi Run.
-- ATTENZIONE: cancella gli ordini di prova gia' presenti.
-- =====================================================================
alter table dishes add column if not exists name_fr text not null default '';
alter table dishes add column if not exists desc_fr text not null default '';
alter table events add column if not exists title_fr text not null default '';
alter table events add column if not exists desc_fr text not null default '';

drop function if exists save_order(uuid, uuid, text, uuid, uuid, boolean);
drop table if exists order_items;
drop table if exists orders;

create table orders (
  id uuid primary key default gen_random_uuid(),
  stay_id uuid not null references stays(id) on delete cascade,
  meal_id uuid not null references meals(id) on delete cascade,
  status text not null check (status in ('compilato','non_mangia')),
  updated_at timestamptz not null default now(),
  unique (stay_id, meal_id)
);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  dish_id uuid not null references dishes(id),
  course text not null check (course in ('primo','secondo')),
  qty int not null check (qty between 1 and 20),
  unique (order_id, dish_id)
);

alter table orders enable row level security;
alter table order_items enable row level security;
create index if not exists orders_meal_idx on orders (meal_id);

create or replace function save_order(
  p_stay uuid, p_meal uuid, p_status text, p_items jsonb, p_bypass boolean default false
) returns void language plpgsql security definer set search_path = public as $$
declare
  v_meal meals%rowtype;
  v_dish dishes%rowtype;
  v_order uuid;
  v_item jsonb;
  v_qty int;
begin
  select * into v_meal from meals where id = p_meal;
  if not found then raise exception 'meal_not_found'; end if;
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
      insert into order_items (order_id, dish_id, course, qty) values (v_order, v_dish.id, v_dish.course, v_qty)
      on conflict (order_id, dish_id) do update set qty = least(20, order_items.qty + excluded.qty);
    end loop;
  end if;
end $$;

revoke all on function save_order(uuid, uuid, text, jsonb, boolean) from public, anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on function save_order(uuid, uuid, text, jsonb, boolean) to service_role;
