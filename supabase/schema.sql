-- =====================================================================
-- Schema completo. Incollalo nel SQL Editor di Supabase e premi "Run".
-- =====================================================================
create extension if not exists pgcrypto;

create table if not exists dishes (
  id uuid primary key default gen_random_uuid(),
  course text not null check (course in ('primo','secondo')),
  fixed boolean not null default false,            -- true = alternativa sempre disponibile
  name_it text not null, name_en text not null default '', name_de text not null default '',
  desc_it text not null default '', desc_en text not null default '', desc_de text not null default '',
  allergens text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists stays (                 -- un soggiorno = una camera con il suo PIN
  id uuid primary key default gen_random_uuid(),
  room text not null,
  pin text not null,
  check_in date not null,
  check_out date not null,
  created_at timestamptz not null default now(),
  check (check_out >= check_in)
);

create table if not exists persons (               -- le persone della camera
  id uuid primary key default gen_random_uuid(),
  stay_id uuid not null references stays(id) on delete cascade,
  name text not null,
  allergens text[] not null default '{}',
  notes text not null default ''
);

create table if not exists meals (                 -- pranzo / cena di un giorno
  id uuid primary key default gen_random_uuid(),
  meal_date date not null,
  meal_type text not null check (meal_type in ('pranzo','cena')),
  opens_at timestamptz not null,
  closes_at timestamptz not null,
  unique (meal_date, meal_type)
);

create table if not exists meal_dishes (           -- i piatti del giorno
  meal_id uuid not null references meals(id) on delete cascade,
  dish_id uuid not null references dishes(id) on delete cascade,
  primary key (meal_id, dish_id)
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references persons(id) on delete cascade,
  meal_id uuid not null references meals(id) on delete cascade,
  status text not null check (status in ('compilato','non_mangia')),
  updated_at timestamptz not null default now(),
  unique (person_id, meal_id)
);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  dish_id uuid not null references dishes(id),
  course text not null check (course in ('primo','secondo')),
  unique (order_id, course)                        -- max 1 primo e 1 secondo
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  date_from date not null,
  date_to date,
  title_it text not null, title_en text not null default '', title_de text not null default '',
  desc_it text not null default '', desc_en text not null default '', desc_de text not null default '',
  location text not null default '',
  url text not null default ''
);

create table if not exists login_attempts (
  id bigserial primary key,
  key text not null,
  at timestamptz not null default now()
);
create index if not exists login_attempts_idx on login_attempts (key, at);

-- Sicurezza: RLS attiva e nessuna policy = nessun accesso dalla chiave pubblica.
-- L'app usa solo la chiave service_role, lato server.
alter table dishes enable row level security;
alter table stays enable row level security;
alter table persons enable row level security;
alter table meals enable row level security;
alter table meal_dishes enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table events enable row level security;
alter table login_attempts enable row level security;

-- Salvataggio atomico di un ordine. La finestra di apertura/chiusura
-- viene controllata QUI, con l'orologio del server.
create or replace function save_order(
  p_person uuid, p_meal uuid, p_status text,
  p_primo uuid, p_secondo uuid, p_bypass boolean default false
) returns void language plpgsql security definer set search_path = public as $$
declare
  v_meal meals%rowtype;
  v_order uuid;
begin
  select * into v_meal from meals where id = p_meal;
  if not found then raise exception 'meal_not_found'; end if;
  if not p_bypass and not (now() between v_meal.opens_at and v_meal.closes_at) then
    raise exception 'orders_closed';
  end if;

  if p_primo is not null and not exists (
    select 1 from dishes d where d.id = p_primo and d.course = 'primo' and d.active
      and (d.fixed or exists (select 1 from meal_dishes md where md.meal_id = p_meal and md.dish_id = d.id))
  ) then raise exception 'invalid_dish'; end if;

  if p_secondo is not null and not exists (
    select 1 from dishes d where d.id = p_secondo and d.course = 'secondo' and d.active
      and (d.fixed or exists (select 1 from meal_dishes md where md.meal_id = p_meal and md.dish_id = d.id))
  ) then raise exception 'invalid_dish'; end if;

  insert into orders (person_id, meal_id, status, updated_at)
  values (p_person, p_meal, p_status, now())
  on conflict (person_id, meal_id) do update set status = excluded.status, updated_at = now()
  returning id into v_order;

  delete from order_items where order_id = v_order;
  if p_status = 'compilato' then
    if p_primo is not null then insert into order_items (order_id, dish_id, course) values (v_order, p_primo, 'primo'); end if;
    if p_secondo is not null then insert into order_items (order_id, dish_id, course) values (v_order, p_secondo, 'secondo'); end if;
  end if;
end $$;

revoke all on function save_order(uuid, uuid, text, uuid, uuid, boolean) from public, anon, authenticated;

-- Alternative sempre disponibili
insert into dishes (course, fixed, name_it, name_en, name_de, allergens) values
 ('primo','t','Pasta in bianco','Plain pasta with olive oil','Nudeln mit Olivenöl','{gluten}'),
 ('primo','t','Pasta al pomodoro','Pasta with tomato sauce','Nudeln mit Tomatensauce','{gluten,celery}'),
 ('primo','t','Pasta al ragù','Pasta with meat sauce','Nudeln mit Fleischsauce','{gluten,celery}'),
 ('secondo','t','Carne ai ferri','Grilled meat','Gegrilltes Fleisch','{}'),
 ('secondo','t','Affettati','Cold cuts','Aufschnitt','{}'),
 ('secondo','t','Formaggi','Cheeses','Käseauswahl','{milk}');
