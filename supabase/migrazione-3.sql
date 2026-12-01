-- MIGRAZIONE 3: importazione menu + traduzioni automatiche
-- Incolla nel SQL Editor di Supabase e premi Run.
alter table dishes add column if not exists needs_review boolean not null default false;
create index if not exists dishes_name_idx on dishes (lower(name_it));
