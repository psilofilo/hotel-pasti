import { headers } from 'next/headers';
import { requireStaff } from '@/lib/session';
import { db } from '@/lib/supabase';
import { fmtDate } from '@/lib/time';
import PrintButton from '@/components/PrintButton';

export const dynamic = 'force-dynamic';

export default async function StayCard({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const { data: st } = await db().from('stays').select('*, persons(name)').eq('id', id).maybeSingle();
  if (!st) return <p>Soggiorno non trovato.</p>;
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host');
  return (
    <div className="mx-auto max-w-md space-y-4">
      <PrintButton label="Stampa biglietto" />
      <div className="card space-y-3 text-center">
        <p className="font-display text-2xl font-bold">{process.env.HOTEL_NAME || 'Hotel'}</p>
        <p className="text-sm">
          {st.persons.map((p: any) => p.name).join(', ')}<br />
          {fmtDate(st.check_in, 'it', { day: 'numeric', month: 'long' })} – {fmtDate(st.check_out, 'it', { day: 'numeric', month: 'long' })}
        </p>
        <div className="rounded-xl bg-foam p-4">
          <p>Camera / Room / Zimmer</p><p className="font-display text-4xl font-bold">{st.room}</p>
          <p className="mt-3">PIN</p><p className="font-mono text-4xl font-bold tracking-widest">{st.pin}</p>
        </div>
        <p className="text-sm">Ordina i pasti · Order your meals · Mahlzeiten wählen<br /><b>https://{host}</b></p>
        <p className="text-xs">18:00 – 22:00</p>
      </div>
    </div>
  );
}
