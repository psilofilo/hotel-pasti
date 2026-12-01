import Link from 'next/link';
import { requireStaff } from '@/lib/session';
import { db } from '@/lib/supabase';
import { archiveDish } from '../actions';
import DishForm from '@/components/DishForm';

export const dynamic = 'force-dynamic';

export default async function Dishes({ searchParams }: { searchParams: Promise<{ ok?: string; e?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const { data } = await db().from('dishes').select('*').eq('active', true).order('course').order('name_it');
  const groups = [
    ['Primi', (data || []).filter((d: any) => d.course === 'primo')],
    ['Secondi', (data || []).filter((d: any) => d.course === 'secondo')],
  ] as const;
  return (
    <>
      <h1 className="text-3xl font-bold">Piatti</h1>
      {sp.ok && <p className="rounded-xl bg-green-50 p-3 text-green-800">Piatto salvato.</p>}
      {sp.e && <p className="rounded-xl bg-red-50 p-3 text-red-800">Il nome in italiano è obbligatorio.</p>}
      <DishForm />
      {groups.map(([title, list]) => (
        <section key={title} className="space-y-2">
          <h2 className="text-xl font-bold">{title}</h2>
          {list.length === 0 && <p className="text-navy/70">Nessun piatto.</p>}
          {list.map((d: any) => (
            <div key={d.id} className="card flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold">{d.name_it} {d.fixed && <span className="chip bg-sun/40">sempre disponibile</span>}</p>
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
        </section>
      ))}
      <p className="text-sm text-navy/60">Archiviare un piatto lo toglie dalle liste ma conserva lo storico degli ordini.</p>
    </>
  );
}
