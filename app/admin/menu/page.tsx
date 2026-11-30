import Link from 'next/link';
import { requireStaff } from '@/lib/session';
import { db } from '@/lib/supabase';
import { addDays, fmtDate, romeToday, romeToUtcIso, utcToRomeLocal } from '@/lib/time';
import { saveMenu } from '../actions';

export const dynamic = 'force-dynamic';

export default async function MenuAdmin({ searchParams }: { searchParams: Promise<{ date?: string; saved?: string; e?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : addDays(romeToday(), 1);
  const sb = db();
  const [{ data: dishes }, { data: meals }] = await Promise.all([
    sb.from('dishes').select('*').eq('active', true).eq('fixed', false).order('name_it'),
    sb.from('meals').select('*, meal_dishes(dish_id)').eq('meal_date', date),
  ]);
  const prev = addDays(date, -1), next = addDays(date, 1);
  const dayBefore = addDays(date, -1);

  return (
    <>
      <h1 className="text-3xl font-bold">Menu del giorno</h1>
      <div className="card flex flex-wrap items-center gap-3">
        <Link className="btn-ghost" href={`/admin/menu?date=${prev}`}>← Giorno prima</Link>
        <form className="flex items-center gap-2">
          <input type="date" name="date" defaultValue={date} className="input" />
          <button className="btn-primary">Vai</button>
        </form>
        <Link className="btn-ghost" href={`/admin/menu?date=${next}`}>Giorno dopo →</Link>
        <p className="w-full text-lg font-semibold capitalize">{fmtDate(date, 'it', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </div>
      {sp.saved && <p className="rounded-xl bg-green-50 p-3 text-green-800">Menu di {sp.saved} salvato.</p>}
      {sp.e && <p className="rounded-xl bg-red-50 p-3 text-red-800">{sp.e === '2' ? "L'orario di chiusura deve essere dopo l'apertura." : 'Compila apertura e chiusura.'}</p>}
      {(!dishes || !dishes.length) && (
        <p className="rounded-xl bg-sun/30 p-3">Non hai ancora piatti del giorno: <Link className="underline" href="/admin/dishes">inseriscili qui</Link>.</p>
      )}

      {(['pranzo', 'cena'] as const).map((type) => {
        const meal: any = (meals || []).find((m: any) => m.meal_type === type);
        const selected: string[] = meal ? meal.meal_dishes.map((x: any) => x.dish_id) : [];
        const opens = meal ? utcToRomeLocal(meal.opens_at) : `${dayBefore}T18:00`;
        const closes = meal ? utcToRomeLocal(meal.closes_at) : `${dayBefore}T22:00`;
        return (
          <form key={type} action={saveMenu} className="card space-y-4">
            <input type="hidden" name="date" value={date} />
            <input type="hidden" name="type" value={type} />
            <h2 className="text-2xl font-bold capitalize">{type} {meal ? '✓' : '(da creare)'}</h2>
            {(['primo', 'secondo'] as const).map((course) => (
              <fieldset key={course}>
                <legend className="label">{course === 'primo' ? 'Primi (di solito 3)' : 'Secondi (di solito 3)'}</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(dishes || []).filter((d: any) => d.course === course).map((d: any) => (
                    <label key={d.id} className="flex items-center gap-2 rounded-xl bg-white p-2.5 ring-1 ring-navy/20">
                      <input type="checkbox" name="dish" value={d.id} defaultChecked={selected.includes(d.id)} className="h-5 w-5" />
                      {d.name_it}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="label">Apertura ordini (ora italiana)</label><input type="datetime-local" name="opens" defaultValue={opens} required className="input" /></div>
              <div><label className="label">Chiusura ordini (ora italiana)</label><input type="datetime-local" name="closes" defaultValue={closes} required className="input" /></div>
            </div>
            <p className="text-sm text-navy/60">Per accettare ordini in ritardo, sposta in avanti l'orario di chiusura e salva.</p>
            <button className="btn-primary">Salva {type}</button>
          </form>
        );
      })}
    </>
  );
}
