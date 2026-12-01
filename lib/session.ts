import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from './supabase';
import { romeToday } from './time';

export type Session =
  | { role: 'guest'; stayId: string; room: string }
  | { role: 'admin' | 'kitchen' };

function secret() {
  const s = process.env.SESSION_SECRET || '';
  if (s.length < 16) throw new Error('SESSION_SECRET mancante o troppo corta');
  return new TextEncoder().encode(s);
}

export async function createSession(s: Session, hours = 72) {
  const token = await new SignJWT(s as any)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(`${hours}h`)
    .sign(secret());
  (await cookies()).set('session', token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: hours * 3600,
  });
}

export async function getSession(): Promise<Session | null> {
  const t = (await cookies()).get('session')?.value;
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, secret());
    return payload as any;
  } catch {
    return null;
  }
}

export async function destroySession() {
  (await cookies()).delete('session');
}

/** Pagine/azioni degli ospiti: ritorna il soggiorno valido, altrimenti rimanda al login */
export async function requireGuest() {
  const s = await getSession();
  if (!s || s.role !== 'guest') redirect('/login');
  const today = romeToday();
  const { data } = await db().from('stays').select('id,room,check_in,check_out,guests,allergens,notes').eq('id', (s as any).stayId).maybeSingle();
  if (!data || data.check_out < today) redirect('/login');
  return data as { id: string; room: string; check_in: string; check_out: string; guests: number; allergens: string[]; notes: string };
}

/** Pagine/azioni del personale. onlyAdmin=false permette anche la cucina (solo report) */
export async function requireStaff(onlyAdmin = true) {
  const s = await getSession();
  if (!s || s.role === 'guest') redirect('/admin/login');
  if (onlyAdmin && s.role !== 'admin') redirect('/admin/report');
  return s as { role: 'admin' | 'kitchen' };
}
