import Link from 'next/link';
import { requireStaff } from '@/lib/session';
import { importMenuCsv } from '../actions';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const ERR: Record<string, string> = {
  '1': 'Scegli un file CSV.', '2': 'File troppo grande (massimo 3 MB).',
  '3': 'Intestazioni non riconosciute: servono le colonne portata e piatto.',
};

export default async function ImportPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff();
  const sp = await searchParams;
  return (
    <>
      <h1 className="text-3xl font-bold">Importa l'anagrafica dei piatti</h1>
      {sp.e && <p className="rounded-xl bg-red-50 p-3 text-red-800">{ERR[sp.e] || 'Errore.'}</p>}
      {sp.ok && (
        <p className="rounded-xl bg-green-50 p-3 text-green-900">
          Importazione completata: <b>{sp.new}</b> piatti nuovi, <b>{sp.known}</b> già presenti (non duplicati)
          {Number(sp.dup) > 0 && <>, <b>{sp.dup}</b> ripetuti nel file</>}
          {Number(sp.skipped) > 0 && <>, <b>{sp.skipped}</b> righe saltate</>}.{' '}
          <Link href="/admin/dishes" className="font-semibold underline">Vai ai piatti</Link> per tradurli e verificare gli allergeni.
        </p>
      )}
      <form action={importMenuCsv} className="card space-y-4">
        <div>
          <label className="label">File CSV (colonne: portata; piatto)</label>
          <input type="file" name="file" accept=".csv,text/csv" required className="input" />
        </div>
        <button className="btn-primary">Importa i piatti</button>
      </form>
      <section className="card space-y-2 text-sm">
        <h2 className="text-lg font-bold">Come funziona</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Serve solo a riempire l'archivio dei piatti che potete produrre: i menu dei singoli giorni li create poi dalla pagina Menu, scegliendo dall'archivio.</li>
          <li><b>portata</b>: primo o secondo. <b>piatto</b>: il nome in italiano. Altre colonne (data, pasto…) vengono ignorate.</li>
          <li>Lo stesso piatto ripetuto in più giorni viene registrato una volta sola, e i piatti già presenti non vengono duplicati.</li>
          <li>I piatti nuovi nascono con l'etichetta <b>allergeni da verificare</b>: controllateli voi prima di fidarvi.</li>
          <li>Poi, dalla pagina Piatti, il pulsante «Traduci con AI» li traduce in inglese, tedesco e francese.</li>
        </ul>
      </section>
    </>
  );
}
