'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { translateBatchAction } from '@/app/admin/actions';

export default function TranslateAll({ ids }: { ids: string[] }) {
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [msg, setMsg] = useState('');
  const router = useRouter();
  if (ids.length === 0) return <p className="text-sm text-green-800">✓ Tutti i piatti hanno le traduzioni.</p>;

  async function run() {
    setRunning(true); setMsg(''); setProgress(0);
    for (let i = 0; i < ids.length; i += 8) {
      const r = await translateBatchAction(ids.slice(i, i + 8));
      if (!r.ok) {
        setMsg(r.error === 'no_key' ? 'Manca la chiave ANTHROPIC_API_KEY su Vercel.' : 'Errore durante la traduzione. Puoi riprovare: riparte dai piatti rimasti.');
        setRunning(false); router.refresh(); return;
      }
      setProgress(Math.min(ids.length, i + 8));
    }
    setRunning(false);
    setMsg('Traduzioni completate. Controlla i piatti "da verificare".');
    router.refresh();
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="btn-sun" disabled={running} onClick={run}>
        {running ? `Traduzione… ${progress}/${ids.length}` : `✨ Traduci con AI ${ids.length} piatti senza traduzione`}
      </button>
      {msg && <span className="text-sm font-medium">{msg}</span>}
    </div>
  );
}
