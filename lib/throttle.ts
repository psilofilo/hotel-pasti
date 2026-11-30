import { headers } from 'next/headers';
import { db } from './supabase';

export async function clientKey() {
  const h = await headers();
  return (h.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
}
export async function tooManyAttempts(key: string) {
  const since = new Date(Date.now() - 15 * 60000).toISOString();
  const { count } = await db().from('login_attempts').select('*', { count: 'exact', head: true }).eq('key', key).gte('at', since);
  return (count || 0) >= 10;
}
export async function recordFailure(key: string) {
  await db().from('login_attempts').insert({ key });
}
