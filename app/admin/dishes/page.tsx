import Link from 'next/link';
import { requireStaff } from '@/lib/session';
import { db } from '@/lib/supabase';
import { archiveDish } from '../actions';
import DishForm from '@/components/DishForm';
import TranslateAll from '@/components/TranslateAll';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export default async function Dishes({ searchParams }: { searchParams: Promise<{ ok?: string; e?: string; q?: string; review?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const { data: all } = await db().from('dishes').select('*').eq('active', true).order('course').order('name_it');
  const list = all || [];
  const q = (sp.q || '').trim().toLowerCase();
  const filtered = list.filter((d: any) =>
    (!q || d.name_it.toLowerCase().includes(q)) && (!sp.review || d.needs_review));
  const shown = filtered.slice(0, 150);
  const missing = list.filter((d: any) => !d.name_en || !d.name_de || !d.name_fr).map((d: any) => d.id);
  const toReview = list.filter((d: any) => d.needs_review).length;

  return (
    <>
      <h1 className="text-3xl font-bold">Piatti <span className="text-lg font-normal text-navy/60">({list.length})</span></h1>
      {sp.ok && <p className="rounded-xl bg-green-50 p-3 text-green-800">Piatto salvato.</p>}
      {sp.e && <p className="rounded-xl bg-red-50 p-3 text-red-800">Il nome in italiano è obbligatorio.</p>}
      <DishForm />

      <section className="card space-y-3">
        <h2 className="text-xl font-bold">Archivio piatti</h2>
        <TranslateAll ids={missing} />
        {toReview > 0 && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-900">
            ⚠ <b>{toReview}</b> piatti importati hanno allergeni <b>da verificare</b>. Apri ogni piatto, controlla gli allergeni e salva: finché non lo fai resta segnalato.{' '}
            <Link className="font-semibold underline" href="/admin/dishes?review=1">Mostra solo questi</Link>
          </p>
        )}
        <form className="flex flex-wrap gap-2">
          <input name="q" defaultValue={sp.q || ''} placeholder="Cerca un piatto…" className="input max-w-xs" />
          {sp.review && <input type="hidden" name="review" value="1" />}
          <button className="btn-primary">Cerca</button>
          {(sp.q || sp.review) && <Link href="/admin/dishes" className="btn-ghost">Azzera</Link>}
        </form>
        <div className="space-y-2">
          {shown.map((d: any) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 ring-1 ring-navy/10">
              <div className="min-w-0">
                <p className="font-semibold">
                  <span className="chip mr-2">{d.course === 'primo' ? 'Primo' : 'Secondo'}</span>
                  {d.name_it}
                  {d.fixed && <span className="chip ml-2 bg-sun/40">variazione sempre disponibile</span>}
                  {d.needs_review && <span className="chip-warn ml-2">allergeni da verificare</span>}
                </p>
                <p className="text-sm text-navy/70">{d.name_en || '—'} · {d.name_de || '—'} · {d.name_fr || '—'}</p>
              </div>
              <div className="flex gap-2">
                <Link href={`/admin/dishes/${d.id}`} className="btn-ghost">Modifica</Link>
                <form action={archiveDish}>
                  <input type="hidden" name="id" value={d.id} />
                  <button className="btn-danger">Archivia</button>
                </form>
              </div>
            </div>
          ))}
          {shown.length === 0 && <p className="text-navy/70">Nessun piatto trovato.</p>}
          {filtered.length > shown.length && <p className="text-sm text-navy/60">Mostrati i primi {shown.length} di {filtered.length}: usa la ricerca.</p>}
        </div>
      </section>
      <p className="text-sm text-navy/60">Archiviare un piatto lo toglie dalle liste ma conserva lo storico degli ordini.</p>
    </>
  );
}
