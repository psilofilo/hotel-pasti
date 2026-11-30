import Link from 'next/link';
import { requireStaff } from '@/lib/session';
import { buildReport } from '@/lib/report';
import { allergenLabels } from '@/lib/allergens';
import { addDays, fmtDate, fmtTime, romeHour, romeToday, windowState } from '@/lib/time';
import PrintButton from '@/components/PrintButton';

export const dynamic = 'force-dynamic';

export default async function Report({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  await requireStaff(false);
  const sp = await searchParams;
  const today = romeToday();
  // Dalle 18 in poi mostra il giorno dopo (sono in corso gli ordini di domani)
  const def = romeHour() >= 18 ? addDays(today, 1) : today;
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : def;
  const report = await buildReport(date);
  const labels = allergenLabels('it');

  return (
    <>
      <div className="no-print card flex flex-wrap items-center gap-3">
        <Link className="btn-ghost" href={`/admin/report?date=${addDays(date, -1)}`}>←</Link>
        <form className="flex items-center gap-2">
          <input type="date" name="date" defaultValue={date} className="input" />
          <button className="btn-primary">Vai</button>
        </form>
        <Link className="btn-ghost" href={`/admin/report?date=${addDays(date, 1)}`}>→</Link>
        <PrintButton />
        <a className="btn-ghost" href={`/api/report/csv?date=${date}&type=totali`}>Excel: totali</a>
        <a className="btn-ghost" href={`/api/report/csv?date=${date}&type=ordini`}>Excel: ordini</a>
      </div>

      <h1 className="text-3xl font-bold capitalize">Riepilogo cucina · {fmtDate(date, 'it', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h1>

      {report.map((r) => (
        <section key={r.type} className="space-y-4">
          <h2 className="text-2xl font-bold capitalize">{r.type}</h2>
          {!r.meal ? (
            <p className="card">Menu non ancora caricato per questo pasto.</p>
          ) : (
            <>
              <p className="text-sm">
                {windowState(r.meal.opens_at, r.meal.closes_at) === 'open' && <span className="chip bg-sun/40 font-semibold">Ordini ancora aperti fino alle {fmtTime(r.meal.closes_at, 'it')} · dati provvisori</span>}
                {windowState(r.meal.opens_at, r.meal.closes_at) === 'upcoming' && <span className="chip">Ordini non ancora aperti</span>}
                {windowState(r.meal.opens_at, r.meal.closes_at) === 'closed' && <span className="chip bg-green-100 text-green-800">Ordini chiusi alle {fmtTime(r.meal.closes_at, 'it')} · dati definitivi</span>}
                <span className="ml-3">Compilati <b>{r.counts.compilato}</b> · Non mangiano <b>{r.counts.non_mangia}</b> · Mancanti <b>{r.counts.todo}</b></span>
              </p>

              <div className="card">
                <h3 className="text-lg font-bold">Totale porzioni</h3>
                <div className="mt-2 grid gap-4 sm:grid-cols-2">
                  {(['primo', 'secondo'] as const).map((c) => (
                    <div key={c}>
                      <p className="font-semibold">{c === 'primo' ? 'Primi' : 'Secondi'}</p>
                      <table className="mt-1 w-full text-sm">
                        <tbody>
                          {r.totals.filter((t) => t.course === c).map((t, i) => (
                            <tr key={i} className="border-b border-navy/10">
                              <td className="py-1.5">{t.name}{t.fixed && <span className="chip ml-2">alternativa</span>}</td>
                              <td className="py-1.5 text-right text-lg font-bold">{t.count}</td>
                            </tr>
                          ))}
                          {r.totals.filter((t) => t.course === c).length === 0 && <tr><td className="py-1.5 text-navy/60">Nessun ordine</td></tr>}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </div>
              </div>

              {r.rows.some((x) => x.status !== 'non_mangia' && (x.allergens.length || x.notes)) && (
                <div className="card ring-2 ring-red-300">
                  <h3 className="text-lg font-bold text-red-800">⚠ Allergie e intolleranze</h3>
                  <ul className="mt-2 space-y-2">
                    {r.rows.filter((x) => x.status !== 'non_mangia' && (x.allergens.length || x.notes)).map((x, i) => (
                      <li key={i} className="text-sm">
                        <b>Camera {x.room} · {x.person}</b>{x.status === 'todo' && <span className="chip ml-2">non ha ancora ordinato</span>}
                        <span className="ml-2 inline-flex flex-wrap gap-1">{x.allergens.map((a) => <span key={a} className="chip-warn">{labels[a]}</span>)}</span>
                        {x.notes && <span className="block">“{x.notes}”</span>}
                        {(x.primo || x.secondo) && <span className="block text-navy/70">{[x.primo, x.secondo].filter(Boolean).join(' + ')}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="card">
                <h3 className="text-lg font-bold">Per camera</h3>
                <table className="mt-2 w-full text-sm">
                  <thead><tr className="border-b border-navy/20 text-left"><th className="py-1">Camera</th><th>Ospite</th><th>Primo</th><th>Secondo</th></tr></thead>
                  <tbody>
                    {r.rows.map((x, i) => (
                      <tr key={i} className="border-b border-navy/10 align-top">
                        <td className="py-1.5 font-semibold">{x.room}</td>
                        <td>{x.person}</td>
                        {x.status === 'todo' && <td colSpan={2} className="font-medium text-red-700">NON HA ORDINATO</td>}
                        {x.status === 'non_mangia' && <td colSpan={2} className="text-navy/60">Non mangia</td>}
                        {x.status === 'compilato' && (<><td>{x.primo || '—'}</td><td>{x.secondo || '—'}</td></>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      ))}
    </>
  );
}
