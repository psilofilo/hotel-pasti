'use client';
import { useState, useTransition } from 'react';
import { translateFormAction } from '@/app/admin/actions';

export default function TranslateButton() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  function run(e: React.MouseEvent<HTMLButtonElement>) {
    const form = e.currentTarget.form!;
    const get = (n: string) => form.elements.namedItem(n) as HTMLInputElement | HTMLTextAreaElement;
    const name = get('name_it').value.trim();
    if (!name) { setMsg({ ok: false, text: 'Scrivi prima il nome in italiano.' }); return; }
    const desc = get('desc_it').value;
    setMsg(null);
    start(async () => {
      const r = await translateFormAction(name, desc);
      if (!r.ok) {
        setMsg({ ok: false, text: r.error === 'no_key' ? 'Manca la chiave ANTHROPIC_API_KEY su Vercel.' : 'Traduzione non riuscita, riprova.' });
        return;
      }
      const t: any = r.r;
      for (const l of ['en', 'de', 'fr']) {
        get('name_' + l).value = t['name_' + l] || '';
        get('desc_' + l).value = t['desc_' + l] || '';
      }
      form.querySelectorAll<HTMLInputElement>('input[name="allergens"]').forEach((b) => {
        if (t.allergens.includes(b.value)) b.checked = true; // solo suggerimenti: non toglie nulla
      });
      setMsg({ ok: true, text: 'Fatto. Controlla le traduzioni e SOPRATTUTTO gli allergeni spuntati (sono solo un suggerimento) prima di salvare.' });
    });
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="btn-sun" disabled={pending} onClick={run}>
        {pending ? 'Traduzione in corso…' : '✨ Traduci con AI (EN, DE, FR) e suggerisci allergeni'}
      </button>
      {msg && <span className={`text-sm font-medium ${msg.ok ? 'text-green-800' : 'text-red-700'}`}>{msg.text}</span>}
    </div>
  );
}
