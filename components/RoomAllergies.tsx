'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateStayAllergiesAction } from '@/app/actions';
import { ALLERGEN_KEYS } from '@/lib/allergens';

type Props = {
  allergens: string[]; notes: string; labels: Record<string, string>;
  t: { save: string; saved: string; saving: string; other_notes: string };
};

export default function RoomAllergies({ allergens, notes, labels, t }: Props) {
  const [sel, setSel] = useState<string[]>(allergens || []);
  const [text, setText] = useState(notes || '');
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  const toggle = (k: string) => { setDone(false); setSel((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k])); };
  const save = () => start(async () => {
    const r = await updateStayAllergiesAction(sel, text);
    setDone(!!r.ok);
    router.refresh();
  });
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {ALLERGEN_KEYS.map((k) => (
          <button key={k} type="button" aria-pressed={sel.includes(k)} onClick={() => toggle(k)}
            className={`rounded-full px-3 py-1.5 text-sm ring-1 ${sel.includes(k) ? 'bg-red-600 text-white ring-red-600' : 'bg-white ring-navy/20 hover:bg-navy/5'}`}>
            {labels[k]}
          </button>
        ))}
      </div>
      <label className="label mt-3">{t.other_notes}</label>
      <textarea className="input" rows={2} value={text} maxLength={500} onChange={(e) => { setText(e.target.value); setDone(false); }} />
      <div className="mt-2 flex items-center gap-3">
        <button type="button" className="btn-primary" disabled={pending} onClick={save}>{pending ? t.saving : t.save}</button>
        {done && <span className="text-sm font-semibold text-green-700">✓ {t.saved}</span>}
      </div>
    </div>
  );
}
