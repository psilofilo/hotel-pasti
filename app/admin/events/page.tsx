import { requireStaff } from '@/lib/session';
import { db } from '@/lib/supabase';
import { fmtDate, romeToday } from '@/lib/time';
import { saveEvent, deleteEvent } from '../actions';

export const dynamic = 'force-dynamic';

export default async function EventsAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; e?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const { data } = await db().from('events').select('*').order('date_from');
  const today = romeToday();
  return (
    <>
      <h1 className="text-3xl font-bold">Eventi a Cesenatico</h1>
      {sp.ok && <p className="rounded-xl bg-green-50 p-3 text-green-800">Evento salvato.</p>}
      {sp.e && <p className="rounded-xl bg-red-50 p-3 text-red-800">Data di inizio e titolo italiano sono obbligatori.</p>}
      <form action={saveEvent} className="card grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <h2 className="text-xl font-bold col-span-full">Nuovo evento</h2>
        <div><label className="label">Dal *</label><input type="date" name="date_from" required className="input" /></div>
        <div><label className="label">Al (se dura più giorni)</label><input type="date" name="date_to" className="input" /></div>
        <div><label className="label">Luogo</label><input name="location" className="input" /></div>
        {(['it', 'en', 'de', 'fr'] as const).map((l) => (
          <div key={l}>
            <label className="label">Titolo ({l.toUpperCase()}){l === 'it' ? ' *' : ''}</label>
            <input name={`title_${l}`} required={l === 'it'} className="input" />
            <label className="label mt-2">Descrizione ({l.toUpperCase()})</label>
            <textarea name={`desc_${l}`} rows={2} className="input" />
          </div>
        ))}
        <div className="col-span-full"><label className="label">Link (facoltativo)</label><input name="url" type="url" className="input" placeholder="https://" /></div>
        <button className="btn-primary col-span-full">Aggiungi evento</button>
      </form>
      <section className="space-y-2">
        {(data || []).map((ev: any) => (
          <div key={ev.id} className={`card flex items-center justify-between gap-3 ${(ev.date_to || ev.date_from) < today ? 'opacity-50' : ''}`}>
            <div>
              <p className="font-semibold">{ev.title_it}</p>
              <p className="text-sm text-navy/70">{fmtDate(ev.date_from, 'it', { day: 'numeric', month: 'short', year: 'numeric' })}{ev.date_to ? ` → ${fmtDate(ev.date_to, 'it', { day: 'numeric', month: 'short' })}` : ''}{ev.location ? ` · ${ev.location}` : ''}</p>
            </div>
            <form action={deleteEvent}><input type="hidden" name="id" value={ev.id} /><button className="btn-danger">Elimina</button></form>
          </div>
        ))}
      </section>
    </>
  );
}
