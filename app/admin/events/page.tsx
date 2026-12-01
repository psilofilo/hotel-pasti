import { requireStaff } from '@/lib/session';
import { db } from '@/lib/supabase';
import { fmtDate, romeToday } from '@/lib/time';
import { saveEvent, deleteEvent, setEventImage } from '../actions';
import ImageField from '@/components/ImageField';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export default async function EventsAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; e?: string; img?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const { data } = await db().from('events').select('*').order('date_from');
  const today = romeToday();
  return (
    <>
      <h1 className="text-3xl font-bold">Eventi a Cesenatico</h1>
      {sp.ok && <p className="rounded-xl bg-green-50 p-3 text-green-800">Evento salvato.{sp.img === '1' ? ' Immagine aggiunta.' : sp.img === '0' ? ' Nessuna immagine trovata: puoi caricarla a mano dall\'elenco qui sotto.' : ''}</p>}
      {sp.e && <p className="rounded-xl bg-red-50 p-3 text-red-800">Data di inizio e titolo italiano sono obbligatori.</p>}
      <form action={saveEvent} className="card grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <h2 className="col-span-full text-xl font-bold">Nuovo evento</h2>
        <div><label className="label">Dal *</label><input type="date" name="date_from" required className="input" /></div>
        <div><label className="label">Al (se dura più giorni)</label><input type="date" name="date_to" className="input" /></div>
        <div className="lg:col-span-2"><label className="label">Luogo</label><input name="location" className="input" /></div>
        {(['it', 'en', 'de', 'fr'] as const).map((l) => (
          <div key={l}>
            <label className="label">Titolo ({l.toUpperCase()}){l === 'it' ? ' *' : ''}</label>
            <input name={`title_${l}`} required={l === 'it'} className="input" />
            <label className="label mt-2">Descrizione ({l.toUpperCase()})</label>
            <textarea name={`desc_${l}`} rows={2} className="input" />
          </div>
        ))}
        <div className="lg:col-span-2">
          <label className="label">Link della pagina dell'evento (facoltativo)</label>
          <input name="url" type="url" className="input" placeholder="https://" />
          <p className="mt-1 text-sm text-navy/60">Se non carichi una foto, prendo in automatico l'immagine di copertina da questo link.</p>
        </div>
        <div className="lg:col-span-2">
          <label className="label">Oppure carica una foto</label>
          <ImageField />
        </div>
        <button className="btn-primary col-span-full">Aggiungi evento</button>
      </form>

      <section className="space-y-2">
        {(data || []).map((ev: any) => (
          <div key={ev.id} className={`card space-y-3 ${(ev.date_to || ev.date_from) < today ? 'opacity-50' : ''}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex gap-3">
                {ev.image_url
                  ? <img src={ev.image_url} alt="" className="h-16 w-24 rounded-lg object-cover" />
                  : <div className="flex h-16 w-24 items-center justify-center rounded-lg bg-foam text-xs text-navy/50">nessuna foto</div>}
                <div>
                  <p className="font-semibold">{ev.title_it}</p>
                  <p className="text-sm text-navy/70">{fmtDate(ev.date_from, 'it', { day: 'numeric', month: 'short', year: 'numeric' })}{ev.date_to ? ` → ${fmtDate(ev.date_to, 'it', { day: 'numeric', month: 'short' })}` : ''}{ev.location ? ` · ${ev.location}` : ''}</p>
                </div>
              </div>
              <form action={deleteEvent}><input type="hidden" name="id" value={ev.id} /><button className="btn-danger">Elimina</button></form>
            </div>
            <details>
              <summary className="cursor-pointer text-sm font-semibold underline">Cambia immagine</summary>
              <form action={setEventImage} className="mt-2 flex flex-wrap items-end gap-3">
                <input type="hidden" name="id" value={ev.id} />
                <div className="min-w-[220px] flex-1"><ImageField /></div>
                <button className="btn-ghost">{ev.url ? 'Salva (se vuoto: riprendi dal link)' : 'Salva immagine'}</button>
              </form>
            </details>
          </div>
        ))}
      </section>
    </>
  );
}
