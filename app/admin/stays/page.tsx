import Link from 'next/link';
import { randomInt } from 'node:crypto';
import { requireStaff } from '@/lib/session';
import { db } from '@/lib/supabase';
import { romeToday, addDays, fmtDate } from '@/lib/time';
import { createStay, addPerson, removePerson, deleteStay } from '../actions';

export const dynamic = 'force-dynamic';

export default async function Stays({ searchParams }: { searchParams: Promise<{ e?: string; ok?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const today = romeToday();
  const { data: stays } = await db().from('stays').select('*, persons(id,name)')
    .gte('check_out', today).order('room');
  const suggestedPin = String(randomInt(10000, 100000));

  return (
    <>
      <h1 className="text-3xl font-bold">Camere e ospiti</h1>
      {sp.e && <p className="rounded-xl bg-red-50 p-3 text-red-800">Controlla i dati: camera, date e almeno un nome sono obbligatori.</p>}
      {sp.ok && <p className="rounded-xl bg-green-50 p-3 text-green-800">Soggiorno creato. Comunica camera e PIN all'ospite (puoi stampare il biglietto).</p>}

      <form action={createStay} className="card grid gap-4 sm:grid-cols-2">
        <h2 className="text-xl font-bold sm:col-span-2">Nuovo check-in</h2>
        <div><label className="label">Numero camera</label><input name="room" required className="input" /></div>
        <div><label className="label">PIN (puoi cambiarlo)</label><input name="pin" defaultValue={suggestedPin} className="input" /></div>
        <div><label className="label">Arrivo</label><input type="date" name="check_in" defaultValue={today} required className="input" /></div>
        <div><label className="label">Partenza</label><input type="date" name="check_out" defaultValue={addDays(today, 7)} required className="input" /></div>
        <div className="sm:col-span-2">
          <label className="label">Ospiti (un nome per riga)</label>
          <textarea name="names" rows={3} required className="input" placeholder={'Mario Rossi\nAnna Rossi'} />
        </div>
        <button className="btn-primary sm:col-span-2">Crea soggiorno</button>
      </form>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Soggiorni attivi e futuri</h2>
        {(!stays || !stays.length) && <p className="text-navy/70">Nessun soggiorno.</p>}
        {(stays || []).map((st: any) => (
          <div key={st.id} className="card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xl font-bold">Camera {st.room} <span className="ml-2 rounded-lg bg-sun/40 px-2 py-0.5 font-mono text-base">PIN {st.pin}</span></p>
                <p className="text-sm text-navy/70">{fmtDate(st.check_in, 'it', { day: 'numeric', month: 'short' })} → {fmtDate(st.check_out, 'it', { day: 'numeric', month: 'short' })}</p>
              </div>
              <div className="flex gap-2">
                <Link href={`/admin/stays/${st.id}`} className="btn-ghost">Biglietto</Link>
                <form action={deleteStay}>
                  <input type="hidden" name="id" value={st.id} />
                  <button className="btn-danger">Elimina</button>
                </form>
              </div>
            </div>
            <ul className="mt-3 flex flex-wrap gap-2">
              {st.persons.map((p: any) => (
                <li key={p.id}>
                  <form action={removePerson} className="chip gap-2 py-1">
                    {p.name}
                    <input type="hidden" name="id" value={p.id} />
                    <button title="Rimuovi" className="font-bold text-red-700">×</button>
                  </form>
                </li>
              ))}
            </ul>
            <form action={addPerson} className="mt-3 flex gap-2">
              <input type="hidden" name="stay_id" value={st.id} />
              <input name="name" placeholder="Aggiungi ospite" className="input max-w-xs" />
              <button className="btn-ghost">Aggiungi</button>
            </form>
          </div>
        ))}
        <p className="text-sm text-navy/60">Eliminare un soggiorno cancella anche i suoi ordini.</p>
      </section>
    </>
  );
}
