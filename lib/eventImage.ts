import { randomUUID } from 'node:crypto';
import { db } from './supabase';

const MAX = 5 * 1024 * 1024;
const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
const UA = 'Mozilla/5.0 (compatible; HotelEventBot/1.0)';

function privateHost(h: string) {
  return /^(localhost|.*\.local|.*\.internal)$/i.test(h) || /^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) || h === '::1' || h.startsWith('[');
}

async function download(url: string): Promise<{ buf: Buffer; type: string } | null> {
  const u = new URL(url);
  if (!/^https?:$/.test(u.protocol) || privateHost(u.hostname)) return null;
  const res = await fetch(u, { headers: { 'user-agent': UA, accept: 'image/*' }, signal: AbortSignal.timeout(8000), cache: 'no-store' });
  if (!res.ok) return null;
  const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!TYPES[type]) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length === 0 || buf.length > MAX) return null;
  return { buf, type };
}

/** Cerca l'immagine di copertina (og:image) della pagina indicata, oppure scarica il link se e' gia' un'immagine */
export async function imageFromLink(link: string): Promise<{ buf: Buffer; type: string } | null> {
  try {
    const u = new URL(link);
    if (!/^https?:$/.test(u.protocol) || privateHost(u.hostname)) return null;
    const res = await fetch(u, { headers: { 'user-agent': UA, accept: 'text/html,image/*' }, redirect: 'follow', signal: AbortSignal.timeout(8000), cache: 'no-store' });
    if (!res.ok) return null;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (ct.startsWith('image/')) return download(u.toString());
    const html = (await res.text()).slice(0, 500000);
    const candidates: string[] = [];
    for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
      if (/(?:property|name)\s*=\s*["'](?:og:image(?::secure_url|:url)?|twitter:image(?::src)?)["']/i.test(tag)) {
        const c = tag.match(/content\s*=\s*["']([^"']+)["']/i);
        if (c) candidates.push(c[1]);
      }
    }
    const l = html.match(/<link\b[^>]*rel\s*=\s*["']image_src["'][^>]*>/i)?.[0]?.match(/href\s*=\s*["']([^"']+)["']/i);
    if (l) candidates.push(l[1]);
    for (const c of candidates) {
      try {
        const abs = new URL(c.replace(/&amp;/g, '&'), res.url || u).toString();
        const img = await download(abs);
        if (img) return img;
      } catch { /* prova la prossima */ }
    }
  } catch { /* link non raggiungibile */ }
  return null;
}

/** Salva l'immagine su Supabase Storage e restituisce l'indirizzo pubblico */
export async function uploadEventImage(buf: Buffer, type: string): Promise<string | null> {
  const ext = TYPES[type.toLowerCase()];
  if (!ext || buf.length === 0 || buf.length > MAX) return null;
  const path = `${randomUUID()}.${ext}`;
  const { error } = await db().storage.from('events').upload(path, buf, { contentType: type, upsert: false });
  if (error) throw new Error(error.message);
  return db().storage.from('events').getPublicUrl(path).data.publicUrl;
}
