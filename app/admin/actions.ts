'use server';
import { randomInt } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/supabase';
import { createSession, destroySession, requireStaff } from '@/lib/session';
import { romeLocalToUtc } from '@/lib/time';
import { ALLERGEN_KEYS } from '@/lib/allergens';
import { clientKey, recordFailure, tooManyAttempts } from '@/lib/throttle';

const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
function fail(error: any): never {
  throw new Error(error?.message || 'Errore database');
}

export async function loginStaff(fd: FormData) {
  const pw = s(fd, 'password');
  const key = await clientKey();
  if (await tooManyAttempts(key)) redirect('/admin/login?e=many');
  if (process.env.ADMIN_PASSWORD && pw === process.env.ADMIN_PASSWORD) {
    await createSession({ role: 'admin' }, 12);
    redirect('/admin');
  }
  if (process.env.KITCHEN_PASSWORD && pw === process.env.KITCHEN_PASSWORD) {
    await createSession({ role: 'kitchen' }, 12);
    redirect('/admin/report');
  }
  await recordFailure(key);
  redirect('/admin/login?e=1');
}
export async function logoutStaff() {
  await destroySession();
  redirect('/admin/login');
}

// ---------- Soggiorni ----------
export async function createStay(fd: FormData) {
  await requireStaff();
  const room = s(fd, 'room').toUpperCase();
  const check_in = s(fd, 'check_in');
  const check_out = s(fd, 'check_out');
  let pin = s(fd, 'pin');
  const names = s(fd, 'names').split('\n').map((n) => n.trim()).filter(Boolean);
  if (!room || !check_in || !check_out || check_out < check_in || !names.length) redirect('/admin/stays?e=1');
  if (pin.length < 4) pin = String(randomInt(10000, 100000));
  const { data, error } = await db().from('stays').insert({ room, pin, check_in, check_out }).select('id').single();
  if (error) fail(error);
  const { error: e2 } = await db().from('persons').insert(names.map((name) => ({ stay_id: data.id, name })));
  if (e2) fail(e2);
  revalidatePath('/admin/stays');
  redirect('/admin/stays?ok=1');
}
export async function addPerson(fd: FormData) {
  await requireStaff();
  const name = s(fd, 'name');
  if (name) {
    const { error } = await db().from('persons').insert({ stay_id: s(fd, 'stay_id'), name });
    if (error) fail(error);
  }
  revalidatePath('/admin/stays');
}
export async function removePerson(fd: FormData) {
  await requireStaff();
  await db().from('persons').delete().eq('id', s(fd, 'id'));
  revalidatePath('/admin/stays');
}
export async function deleteStay(fd: FormData) {
  await requireStaff();
  await db().from('stays').delete().eq('id', s(fd, 'id'));
  revalidatePath('/admin/stays');
}

// ---------- Piatti ----------
export async function saveDish(fd: FormData) {
  await requireStaff();
  const id = s(fd, 'id');
  const row = {
    course: s(fd, 'course') === 'secondo' ? 'secondo' : 'primo',
    fixed: fd.get('fixed') === 'on',
    name_it: s(fd, 'name_it'), name_en: s(fd, 'name_en'), name_de: s(fd, 'name_de'), name_fr: s(fd, 'name_fr'),
    desc_it: s(fd, 'desc_it'), desc_en: s(fd, 'desc_en'), desc_de: s(fd, 'desc_de'), desc_fr: s(fd, 'desc_fr'),
    allergens: fd.getAll('allergens').map(String).filter((a) => ALLERGEN_KEYS.includes(a)),
  };
  if (!row.name_it) redirect('/admin/dishes?e=1');
  const q = id ? db().from('dishes').update(row).eq('id', id) : db().from('dishes').insert(row);
  const { error } = await q;
  if (error) fail(error);
  revalidatePath('/admin/dishes');
  redirect('/admin/dishes?ok=1');
}
export async function archiveDish(fd: FormData) {
  await requireStaff();
  await db().from('dishes').update({ active: false }).eq('id', s(fd, 'id'));
  revalidatePath('/admin/dishes');
}

// ---------- Menu ----------
export async function saveMenu(fd: FormData) {
  await requireStaff();
  const date = s(fd, 'date');
  const type = s(fd, 'type') === 'cena' ? 'cena' : 'pranzo';
  const opens = s(fd, 'opens');
  const closes = s(fd, 'closes');
  if (!date || !opens || !closes) redirect(`/admin/menu?date=${date}&e=1`);
  const opens_at = romeLocalToUtc(opens);
  const closes_at = romeLocalToUtc(closes);
  if (closes_at <= opens_at) redirect(`/admin/menu?date=${date}&e=2`);
  const { data, error } = await db().from('meals')
    .upsert({ meal_date: date, meal_type: type, opens_at, closes_at }, { onConflict: 'meal_date,meal_type' })
    .select('id').single();
  if (error) fail(error);
  await db().from('meal_dishes').delete().eq('meal_id', data.id);
  const ids = fd.getAll('dish').map(String);
  if (ids.length) {
    const { error: e2 } = await db().from('meal_dishes').insert(ids.map((dish_id) => ({ meal_id: data.id, dish_id })));
    if (e2) fail(e2);
  }
  revalidatePath('/admin/menu');
  redirect(`/admin/menu?date=${date}&saved=${type}`);
}

// ---------- Eventi ----------
export async function saveEvent(fd: FormData) {
  await requireStaff();
  const row = {
    date_from: s(fd, 'date_from'), date_to: s(fd, 'date_to') || null,
    title_it: s(fd, 'title_it'), title_en: s(fd, 'title_en'), title_de: s(fd, 'title_de'), title_fr: s(fd, 'title_fr'),
    desc_it: s(fd, 'desc_it'), desc_en: s(fd, 'desc_en'), desc_de: s(fd, 'desc_de'), desc_fr: s(fd, 'desc_fr'),
    location: s(fd, 'location'), url: s(fd, 'url'),
  };
  if (!row.date_from || !row.title_it) redirect('/admin/events?e=1');
  const { error } = await db().from('events').insert(row);
  if (error) fail(error);
  revalidatePath('/admin/events');
  redirect('/admin/events?ok=1');
}
export async function deleteEvent(fd: FormData) {
  await requireStaff();
  await db().from('events').delete().eq('id', s(fd, 'id'));
  revalidatePath('/admin/events');
}
