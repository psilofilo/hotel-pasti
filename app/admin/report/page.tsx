import Link from 'next/link';
import { requireStaff } from '@/lib/session';
import { buildReport, fmtItems } from '@/lib/report';
import { allergenLabels } from '@/lib/allergens';
import { addDays, fmtDate, fmtTime, romeHour, romeToday, windowState } from '@/lib/time';
import PrintButton from '@/components/PrintButton';

export const dynamic = 'force-dynamic';

export default async function Report({ searchParams }: { searchParams: Promise<{ date?: string; meal?: string }> }) {
  await requireStaff(false);
  const sp = await searchParams;
  const today = romeToday();
  // Dalle 18 in poi mostra il giorno dopo (sono in corso gli ordini di domani)
  const def = romeHour() >= 18 ? addDays(today, 1) : today;
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : def;
  const only = sp.meal === 'pranzo' || sp.meal === 'cena' ? sp.meal : '';
  const report = (await buildReport(date)).filter((r) => !only || r.type === only);
  const labels = allergenLabels('it');
  const tab = (m: string, label: string) => (
    <Link href={`/admin/report?date=${date}${m ? `&meal=${m}` : ''}`}
      className={only === m ? 'btn-primary' : 'btn-ghost'}>{label}</Link>
  );

  return (
    <>
      <div className="no-print card space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link className="btn-ghost" href={`/admin/report?date=${addDays(date, -1)}${only ? `&meal=${only}` : ''}`}>←</Link>
          <form className="flex items-center gap-2">
            <input type="date" name="date" defaultValue={date} className="input" />
            {only && <input type="hidden" name="meal" value={only} />}
            <button className="btn-primary">Vai</button>
          </form>
          <Link className="btn-ghost" href={`/admin/report?date=${addDays(date, 1)}${only ? `&meal=${only}` : ''}`}>→</Link>
          <div className="flex gap-1">{tab('', 'Tutto')}{tab('pranzo', 'Solo pranzo')}{tab('cena', 'Solo cena')}</div>
          <PrintButton />
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          {(['pranzo', 'cena'] as const).map((m) => (
            <span key={m} className="flex gap-1">
              <a className="btn-ghost" href={`/api/report/csv?date=${date}&meal=${m}&type=totali`}>Excel {m}: totali</a>
              <a className="btn-ghost" href={`/api/report/csv?date=${date}&meal=${m}&type=ordini`}>Excel {m}: per camera</a>
            </span>
          ))}
        </div>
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
                <span className="ml-3">Camere: compilate <b>{r.counts.compilato}</b> · non mangiano <b>{r.counts.non_mangia}</b> · mancanti <b>{r.counts.todo}</b></span>
              </p>

              <div className="card">
                <h3 className="text-lg font-bold">Totale porzioni <span className="font-normal text-navy/70">(primi {r.portions.primi} · secondi {r.portions.secondi})</span></h3>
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

              {r.rows.some((x) => x.status !== 'non_mangia' && x.allergic.length) && (
                <div className="card ring-2 ring-red-300">
                  <h3 className="text-lg font-bold text-red-800">⚠ Allergie e intolleranze</h3>
                  <ul className="mt-2 space-y-2">
                    {r.rows.filter((x) => x.status !== 'non_mangia' && x.allergic.length).map((x, i) => (
                      <li key={i} className="text-sm">
                        <b>Camera {x.room}</b>{x.status === 'todo' && <span className="chip ml-2">non ha ancora ordinato</span>}
                        {x.allergic.map((a, j) => (
                          <span key={j} className="block">
                            {a.name}:
                            <span className="ml-2 inline-flex flex-wrap gap-1">{a.allergens.map((k) => <span key={k} className="chip-warn">{labels[k]}</span>)}</span>
                            {a.notes && <span className="ml-2">“{a.notes}”</span>}
                          </span>
                        ))}
                        {(x.primi.length > 0 || x.secondi.length > 0) && <span className="block text-navy/70">{fmtItems([...x.primi, ...x.secondi])}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="card">
                <h3 className="text-lg font-bold">Per camera</h3>
                <table className="mt-2 w-full text-sm">
                  <thead><tr className="border-b border-navy/20 text-left"><th className="py-1">Camera</th><th>Pers.</th><th>Primi</th><th>Secondi</th></tr></thead>
                  <tbody>
                    {r.rows.map((x, i) => (
                      <tr key={i} className="border-b border-navy/10 align-top">
                        <td className="py-1.5 font-semibold">{x.room}</td>
                        <td>{x.guests}</td>
                        {x.status === 'todo' && <td colSpan={2} className="font-medium text-red-700">NON HA ORDINATO</td>}
                        {x.status === 'non_mangia' && <td colSpan={2} className="text-navy/60">Non mangiano</td>}
                        {x.status === 'compilato' && (<><td>{fmtItems(x.primi) || '—'}</td><td>{fmtItems(x.secondi) || '—'}</td></>)}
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
