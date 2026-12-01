import Link from 'next/link';
import { randomInt } from 'node:crypto';
import { requireStaff } from '@/lib/session';
import { db } from '@/lib/supabase';
import { romeToday, addDays, fmtDate } from '@/lib/time';
import { createStay, setGuests, deleteStay } from '../actions';

export const dynamic = 'force-dynamic';

export default async function Stays({ searchParams }: { searchParams: Promise<{ e?: string; ok?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const today = romeToday();
  const { data: stays } = await db().from('stays').select('*').gte('check_out', today);
  const list = [...(stays || [])].sort((a: any, b: any) => a.room.localeCompare(b.room, 'it', { numeric: true }));
  const suggestedPin = String(randomInt(10000, 100000));
  const totalGuests = list.reduce((n: number, s: any) => n + s.guests, 0);

  return (
    <>
      <h1 className="text-3xl font-bold">Camere</h1>
      {sp.e && <p className="rounded-xl bg-red-50 p-3 text-red-800">Controlla i dati: camera, date e numero di occupanti (da 1 a 20) sono obbligatori.</p>}
      {sp.ok && <p className="rounded-xl bg-green-50 p-3 text-green-800">Camera creata. Comunica numero camera e PIN all'ospite (puoi stampare il biglietto).</p>}

      <form action={createStay} className="card grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <h2 className="col-span-full text-xl font-bold">Nuovo check-in</h2>
        <div><label className="label">Camera</label><input name="room" required className="input" /></div>
        <div><label className="label">Occupanti</label><input type="number" name="guests" min={1} max={20} defaultValue={2} required className="input" /></div>
        <div><label className="label">PIN (modificabile)</label><input name="pin" defaultValue={suggestedPin} className="input" /></div>
        <div><label className="label">Arrivo</label><input type="date" name="check_in" defaultValue={today} required className="input" /></div>
        <div><label className="label">Partenza</label><input type="date" name="check_out" defaultValue={addDays(today, 7)} required className="input" /></div>
        <button className="btn-primary col-span-full">Crea soggiorno</button>
      </form>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Camere attive e future <span className="text-base font-normal text-navy/60">({list.length} camere · {totalGuests} persone)</span></h2>
        {list.length === 0 && <p className="text-navy/70">Nessun soggiorno.</p>}
        <div className="grid gap-3 md:grid-cols-2">
          {list.map((st: any) => (
            <div key={st.id} className="card space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xl font-bold">Camera {st.room}</p>
                  <p className="text-sm text-navy/70">{fmtDate(st.check_in, 'it', { day: 'numeric', month: 'short' })} → {fmtDate(st.check_out, 'it', { day: 'numeric', month: 'short' })}</p>
                </div>
                <span className="rounded-lg bg-sun/40 px-2 py-1 font-mono text-lg font-bold">PIN {st.pin}</span>
              </div>
              <div className="flex flex-wrap items-end justify-between gap-2">
                <form action={setGuests} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={st.id} />
                  <label className="text-sm font-medium">Occupanti</label>
                  <input type="number" name="guests" min={1} max={20} defaultValue={st.guests} className="input w-20" />
                  <button className="btn-ghost">Salva</button>
                </form>
                <div className="flex gap-2">
                  <Link href={`/admin/stays/${st.id}`} className="btn-ghost">Biglietto</Link>
                  <form action={deleteStay}><input type="hidden" name="id" value={st.id} /><button className="btn-danger">Elimina</button></form>
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="text-sm text-navy/60">Eliminare una camera cancella anche i suoi ordini.</p>
      </section>
    </>
  );
}
