'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updatePersonAction } from '@/app/actions';
import { ALLERGEN_KEYS } from '@/lib/allergens';

type Props = {
  person: { id: string; name: string; allergens: string[]; notes: string };
  labels: Record<string, string>;
  t: { save: string; saved: string; saving: string; other_notes: string };
};

export default function PersonAllergies({ person, labels, t }: Props) {
  const [sel, setSel] = useState<string[]>(person.allergens || []);
  const [notes, setNotes] = useState(person.notes || '');
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  function toggle(k: string) {
    setDone(false);
    setSel((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));
  }
  function save() {
    start(async () => {
      const r = await updatePersonAction(person.id, sel, notes);
      setDone(!!r.ok);
      router.refresh();
    });
  }
  return (
    <div className="rounded-xl bg-foam p-3">
      <p className="font-semibold">{person.name}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {ALLERGEN_KEYS.map((k) => (
          <button
            key={k} type="button" aria-pressed={sel.includes(k)} onClick={() => toggle(k)}
            className={`rounded-full px-3 py-1.5 text-sm ring-1 ${
              sel.includes(k) ? 'bg-red-600 text-white ring-red-600' : 'bg-white ring-navy/20 hover:bg-navy/5'
            }`}
          >
            {labels[k]}
          </button>
        ))}
      </div>
      <label className="label mt-3">{t.other_notes}</label>
      <textarea className="input" rows={2} value={notes} maxLength={500}
        onChange={(e) => { setNotes(e.target.value); setDone(false); }} />
      <div className="mt-2 flex items-center gap-3">
        <button type="button" className="btn-primary" disabled={pending} onClick={save}>
          {pending ? t.saving : t.save}
        </button>
        {done && <span className="text-sm font-semibold text-green-700">✓ {t.saved}</span>}
      </div>
    </div>
  );
}
