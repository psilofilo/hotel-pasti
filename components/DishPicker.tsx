'use client';
import { useState } from 'react';

type D = { id: string; name: string; review: boolean };

export default function DishPicker({ dishes, selected }: { dishes: D[]; selected: string[] }) {
  const [sel, setSel] = useState<Set<string>>(new Set(selected));
  const [q, setQ] = useState('');
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const norm = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const query = norm(q.trim());
  const chosen = dishes.filter((d) => sel.has(d.id));
  const others = dishes.filter((d) => !sel.has(d.id) && (!query || norm(d.name).includes(query)));
  const shown = others.slice(0, 40);

  const row = (d: D) => (
    <label key={d.id} className={`flex items-center gap-2 rounded-xl p-2.5 ring-1 ${sel.has(d.id) ? 'bg-sun/30 ring-sun' : 'bg-white ring-navy/20'}`}>
      <input type="checkbox" name="dish" value={d.id} checked={sel.has(d.id)} onChange={() => toggle(d.id)} className="h-5 w-5" />
      <span>{d.name}{d.review && <span className="chip-warn ml-2">allergeni da verificare</span>}</span>
    </label>
  );
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Selezionati: {chosen.length}</p>
      {chosen.length > 0 && <div className="grid gap-2 sm:grid-cols-2">{chosen.map(row)}</div>}
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca un piatto già inserito…" className="input" />
      <div className="grid gap-2 sm:grid-cols-2">{shown.map(row)}</div>
      {others.length > shown.length && <p className="text-sm text-navy/60">Altri {others.length - shown.length} piatti: usa la ricerca.</p>}
      {others.length === 0 && <p className="text-sm text-navy/60">Nessun altro piatto.</p>}
    </div>
  );
}
