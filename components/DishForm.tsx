import { ALLERGENS } from '@/lib/allergens';
import { saveDish } from '@/app/admin/actions';
import TranslateButton from './TranslateButton';

export default function DishForm({ dish }: { dish?: any }) {
  const d = dish || {};
  return (
    <form action={saveDish} className="card grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <h2 className="text-xl font-bold col-span-full">{dish ? 'Modifica piatto' : 'Nuovo piatto'}</h2>
      {dish && <input type="hidden" name="id" value={dish.id} />}
      <div>
        <label className="label">Portata</label>
        <select name="course" defaultValue={d.course || 'primo'} className="input">
          <option value="primo">Primo</option>
          <option value="secondo">Secondo</option>
        </select>
      </div>
      <label className="flex items-center gap-2 pt-6 text-sm font-medium sm:col-span-2">
        <input type="checkbox" name="fixed" defaultChecked={!!d.fixed} className="h-5 w-5" />
        Variazione sempre disponibile (non va inserita nel menu del giorno)
      </label>
      <div className="col-span-full"><TranslateButton /></div>
      {(['it', 'en', 'de', 'fr'] as const).map((l) => (
        <div key={l}>
          <label className="label">Nome ({l.toUpperCase()}){l === 'it' ? ' *' : ''}</label>
          <input name={`name_${l}`} defaultValue={d[`name_${l}`] || ''} required={l === 'it'} className="input" />
          <label className="label mt-2">Descrizione ({l.toUpperCase()})</label>
          <textarea name={`desc_${l}`} defaultValue={d[`desc_${l}`] || ''} rows={2} className="input" />
        </div>
      ))}
      <fieldset className="col-span-full">
        <legend className="label">Allergeni presenti</legend>
        <div className="flex flex-wrap gap-2">
          {ALLERGENS.map((a) => (
            <label key={a.key} className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm ring-1 ring-navy/20">
              <input type="checkbox" name="allergens" value={a.key} defaultChecked={(d.allergens || []).includes(a.key)} />
              {a.it}
            </label>
          ))}
        </div>
      </fieldset>
      <button className="btn-primary col-span-full">Salva piatto</button>
    </form>
  );
}
