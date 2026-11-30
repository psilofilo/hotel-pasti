import { createClient } from '@supabase/supabase-js';

let client: any = null;

export function db() {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error('Mancano SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY');
    client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (u: any, i: any) => fetch(u, { ...i, cache: 'no-store' }) },
    });
  }
  return client;
}
