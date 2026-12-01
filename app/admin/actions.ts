'use server';
import { randomInt } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/supabase';
import { createSession, destroySession, requireStaff } from '@/lib/session';
import { addDays, romeLocalToUtc, romeToUtcIso } from '@/lib/time';
import { imageFromLink, uploadEventImage } from '@/lib/eventImage';
import { translateDishes } from '@/lib/translate';
import { cleanName, normName, parseCsv } from '@/lib/csv';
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
  const guests = Math.floor(Number(s(fd, 'guests')));
  let pin = s(fd, 'pin');
  if (!room || !check_in || !check_out || check_out < check_in || !(guests >= 1 && guests <= 20)) redirect('/admin/stays?e=1');
  if (pin.length < 4) pin = String(randomInt(10000, 100000));
  const { error } = await db().from('stays').insert({ room, pin, check_in, check_out, guests });
  if (error) fail(error);
  revalidatePath('/admin/stays');
  redirect('/admin/stays?ok=1');
}
export async function setGuests(fd: FormData) {
  await requireStaff();
  const guests = Math.floor(Number(s(fd, 'guests')));
  if (guests >= 1 && guests <= 20) await db().from('stays').update({ guests }).eq('id', s(fd, 'id'));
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
    needs_review: false,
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
async function imageFromForm(fd: FormData, link: string): Promise<string> {
  const f = fd.get('image');
  try {
    if (f instanceof File && f.size > 0) {
      return (await uploadEventImage(Buffer.from(await f.arrayBuffer()), f.type || 'image/jpeg')) || '';
    }
    if (link) {
      const img = await imageFromLink(link);
      if (img) return (await uploadEventImage(img.buf, img.type)) || '';
    }
  } catch { /* l'evento si salva comunque */ }
  return '';
}

export async function saveEvent(fd: FormData) {
  await requireStaff();
  const row = {
    date_from: s(fd, 'date_from'), date_to: s(fd, 'date_to') || null,
    title_it: s(fd, 'title_it'), title_en: s(fd, 'title_en'), title_de: s(fd, 'title_de'), title_fr: s(fd, 'title_fr'),
    desc_it: s(fd, 'desc_it'), desc_en: s(fd, 'desc_en'), desc_de: s(fd, 'desc_de'), desc_fr: s(fd, 'desc_fr'),
    location: s(fd, 'location'), url: s(fd, 'url'), image_url: '',
  };
  if (!row.date_from || !row.title_it) redirect('/admin/events?e=1');
  row.image_url = await imageFromForm(fd, row.url);
  const { error } = await db().from('events').insert(row);
  if (error) fail(error);
  revalidatePath('/admin/events');
  redirect(`/admin/events?ok=1&img=${row.image_url ? 1 : 0}`);
}
export async function setEventImage(fd: FormData) {
  await requireStaff();
  const id = s(fd, 'id');
  const { data: ev } = await db().from('events').select('url').eq('id', id).maybeSingle();
  if (!ev) redirect('/admin/events');
  const image_url = await imageFromForm(fd, ev.url);
  if (image_url) await db().from('events').update({ image_url }).eq('id', id);
  revalidatePath('/admin/events');
  redirect(`/admin/events?ok=1&img=${image_url ? 1 : 0}`);
}
export async function deleteEvent(fd: FormData) {
  await requireStaff();
  await db().from('events').delete().eq('id', s(fd, 'id'));
  revalidatePath('/admin/events');
}

// ---------- Traduzioni automatiche ----------
export async function translateFormAction(name_it: string, desc_it: string) {
  await requireStaff();
  try {
    const [r] = await translateDishes([{ id: 'x', name_it, desc_it }]);
    return { ok: true as const, r };
  } catch (e: any) {
    return { ok: false as const, error: e?.message === 'NO_KEY' ? 'no_key' : 'api' };
  }
}

export async function translateBatchAction(ids: string[]): Promise<{ ok: boolean; done: number; error?: string }> {
  await requireStaff();
  const { data } = await db().from('dishes').select('*').in('id', ids.slice(0, 10));
  const todo = (data || []).filter((d: any) => !d.name_en || !d.name_de || !d.name_fr);
  if (!todo.length) return { ok: true, done: 0 };
  let out;
  try {
    out = await translateDishes(todo.map((d: any) => ({ id: d.id, name_it: d.name_it, desc_it: d.desc_it })));
  } catch (e: any) {
    return { ok: false, done: 0, error: e?.message === 'NO_KEY' ? 'no_key' : 'api' };
  }
  let done = 0;
  for (const t of out as any[]) {
    const d = todo.find((x: any) => x.id === t.id);
    if (!d) continue;
    const upd: any = {};
    for (const l of ['en', 'de', 'fr']) {
      if (!d['name_' + l]) upd['name_' + l] = t['name_' + l];
      if (!d['desc_' + l] && d.desc_it) upd['desc_' + l] = t['desc_' + l];
    }
    // gli allergeni suggeriti si applicano solo ai piatti importati e ancora vuoti: restano "da verificare"
    if (d.needs_review && (!d.allergens || d.allergens.length === 0)) upd.allergens = t.allergens;
    if (Object.keys(upd).length) { await db().from('dishes').update(upd).eq('id', d.id); done++; }
  }
  revalidatePath('/admin/dishes');
  return { ok: true, done };
}

// ---------- Copia di un menu da un altro giorno ----------
const defaultTimes = (date: string) => ({
  opens_at: romeToUtcIso(addDays(date, -1), '18:00'),
  closes_at: romeToUtcIso(addDays(date, -1), '22:00'),
});

export async function copyMenu(fd: FormData) {
  await requireStaff();
  const from = s(fd, 'from');
  const to = s(fd, 'to');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from === to) redirect(`/admin/menu?date=${to}&e=3`);
  const { data: src } = await db().from('meals').select('meal_type, meal_dishes(dish_id)').eq('meal_date', from);
  if (!src || !src.length) redirect(`/admin/menu?date=${to}&e=3`);
  for (const m of src) {
    const { data: existing } = await db().from('meals').select('id').eq('meal_date', to).eq('meal_type', m.meal_type).maybeSingle();
    let id = existing?.id;
    if (!id) {
      const { data, error } = await db().from('meals').insert({ meal_date: to, meal_type: m.meal_type, ...defaultTimes(to) }).select('id').single();
      if (error) fail(error);
      id = data.id;
    }
    await db().from('meal_dishes').delete().eq('meal_id', id);
    if (m.meal_dishes.length) {
      const { error } = await db().from('meal_dishes').insert(m.meal_dishes.map((x: any) => ({ meal_id: id, dish_id: x.dish_id })));
      if (error) fail(error);
    }
  }
  revalidatePath('/admin/menu');
  redirect(`/admin/menu?date=${to}&copied=1`);
}

// ---------- Importazione CSV: anagrafica dei piatti ----------
export async function importMenuCsv(fd: FormData) {
  await requireStaff();
  const file = fd.get('file');
  if (!(file instanceof File) || file.size === 0) redirect('/admin/import?e=1');
  if (file.size > 3_000_000) redirect('/admin/import?e=2');
  const rows = parseCsv(await file.text());
  const head = (rows[0] || []).map((h) => normName(h));
  const [iC, iP] = [head.indexOf('portata'), head.indexOf('piatto')];
  if (iC < 0 || iP < 0) redirect('/admin/import?e=3');

  const found = new Map<string, { course: string; name_it: string }>();
  let skipped = 0, duplicates = 0;
  for (const r of rows.slice(1)) {
    const course = normName(r[iC] || '');
    const name = cleanName(r[iP] || '');
    if (!name || (course !== 'primo' && course !== 'secondo')) { skipped++; continue; }
    const k = `${course}|${normName(name)}`;
    if (found.has(k)) { duplicates++; continue; }
    found.set(k, { course, name_it: name });
  }

  const { data: existing } = await db().from('dishes').select('id,course,name_it,active');
  const known = new Map<string, { id: string; active: boolean }>();
  for (const d of existing || []) known.set(`${d.course}|${normName(d.name_it)}`, { id: d.id, active: d.active });

  const toCreate: any[] = [];
  const toWake: string[] = [];
  let alreadyThere = 0;
  for (const [k, d] of found) {
    const ex = known.get(k);
    if (!ex) toCreate.push({ course: d.course, name_it: d.name_it, needs_review: true, fixed: false });
    else { alreadyThere++; if (!ex.active) toWake.push(ex.id); }
  }
  for (let i = 0; i < toCreate.length; i += 300) {
    const { error } = await db().from('dishes').insert(toCreate.slice(i, i + 300));
    if (error) fail(error);
  }
  if (toWake.length) await db().from('dishes').update({ active: true }).in('id', toWake);
  revalidatePath('/admin/dishes');
  redirect(`/admin/import?ok=1&new=${toCreate.length}&known=${alreadyThere}&dup=${duplicates}&skipped=${skipped}`);
}
