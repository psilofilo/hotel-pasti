'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/supabase';
import { createSession, destroySession, requireGuest } from '@/lib/session';
import { romeToday } from '@/lib/time';
import { LANGS } from '@/lib/i18n';
import { ALLERGEN_KEYS } from '@/lib/allergens';
import { clientKey, recordFailure, tooManyAttempts } from '@/lib/throttle';

export async function setLang(fd: FormData) {
  const l = String(fd.get('lang'));
  if ((LANGS as string[]).includes(l)) {
    (await cookies()).set('lang', l, { path: '/', maxAge: 60 * 60 * 24 * 365 });
  }
  revalidatePath('/', 'layout');
}

export async function loginGuest(fd: FormData) {
  const room = String(fd.get('room') || '').trim().toUpperCase();
  const pin = String(fd.get('pin') || '').trim();
  const key = await clientKey();
  if (await tooManyAttempts(key)) redirect('/login?e=many');
  const today = romeToday();
  const { data } = await db().from('stays').select('id,room')
    .eq('room', room).eq('pin', pin).lte('check_in', today).gte('check_out', today).limit(1);
  if (!data || !data.length) {
    await recordFailure(key);
    redirect('/login?e=1');
  }
  await createSession({ role: 'guest', stayId: data[0].id, room: data[0].room });
  redirect('/');
}

export async function logoutGuest() {
  await destroySession();
  redirect('/login');
}

export async function saveOrderAction(
  mealId: string, skip: boolean, items: { dishId: string; qty: number }[],
): Promise<{ ok: boolean; error?: string }> {
  const stay = await requireGuest();
  const { data: m } = await db().from('meals').select('meal_date').eq('id', mealId).maybeSingle();
  if (!m || m.meal_date < stay.check_in || m.meal_date > stay.check_out) return { ok: false, error: 'err_generic' };
  const clean = (items || [])
    .map((i) => ({ dish_id: String(i.dishId), qty: Math.floor(Number(i.qty)) }))
    .filter((i) => i.qty >= 1 && i.qty <= 20);
  if (!skip && clean.length === 0) return { ok: false, error: 'err_empty' };
  const { error } = await db().rpc('save_order', {
    p_stay: stay.id, p_meal: mealId, p_status: skip ? 'non_mangia' : 'compilato',
    p_items: skip ? [] : clean, p_bypass: false,
  });
  if (error) {
    const msg = String(error.message);
    return { ok: false, error: msg.includes('orders_closed') ? 'err_closed' : msg.includes('too_many') ? 'err_too_many' : 'err_generic' };
  }
  revalidatePath('/ordina');
  return { ok: true };
}

export async function updateStayAllergiesAction(allergens: string[], notes: string) {
  const stay = await requireGuest();
  const clean = (allergens || []).filter((a) => ALLERGEN_KEYS.includes(a));
  const { error } = await db().from('stays')
    .update({ allergens: clean, notes: String(notes || '').slice(0, 500) })
    .eq('id', stay.id);
  if (error) return { ok: false };
  revalidatePath('/ordina');
  return { ok: true };
}
