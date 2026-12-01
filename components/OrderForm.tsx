'use client';
import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { saveOrderAction } from '@/app/actions';

export type D = { id: string; name: string; desc: string; allergens: string[] };
export type Init = { status: 'compilato' | 'non_mangia' | null; qty: Record<string, number> };

type Props = {
  mealId: string;
  state: 'upcoming' | 'open' | 'closed';
  closesAt: string;
  opensAtLabel: string;
  guests: number;
  allergens: string[];
  primi: D[]; altPrimi: D[]; secondi: D[]; altSecondi: D[];
  initial: Init;
  t: Record<string, string>;
  labels: Record<string, string>;
};

function Countdown({ closesAt, label }: { closesAt: string; label: string }) {
  const [left, setLeft] = useState('');
  useEffect(() => {
    const tick = () => {
      const ms = new Date(closesAt).getTime() - Date.now();
      if (ms <= 0) { setLeft('0m'); return; }
      const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
      setLeft(h > 0 ? `${h}h ${m}m` : `${m}m`);
    };
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, [closesAt]);
  return <span className="chip bg-sun/40 font-semibold">{label} {left}</span>;
}

function Dish({ d, qty, readOnly, canAdd, allergens, labels, onChange }: {
  d: D; qty: number; readOnly: boolean; canAdd: boolean; allergens: string[]; labels: Record<string, string>; onChange: (n: number) => void;
}) {
  const sel = qty > 0;
  const roomAllergens = new Set(allergens);
  return (
    <div className={`flex items-center justify-between gap-3 rounded-xl p-3 ring-1 ${sel ? 'bg-navy text-white ring-navy' : 'bg-white ring-navy/20'}`}>
      <div className="min-w-0">
        <p className="font-semibold">{d.name}</p>
        {d.desc && <p className={`text-sm ${sel ? 'text-white/80' : 'text-navy/70'}`}>{d.desc}</p>}
        {d.allergens.length > 0 && (
          <span className="mt-1 flex flex-wrap gap-1">
            {d.allergens.map((a) =>
              roomAllergens.has(a)
                ? <span key={a} className="chip-warn">⚠ {labels[a]}</span>
                : <span key={a} className={`chip ${sel ? 'bg-white/20 text-white' : ''}`}>{labels[a]}</span>,
            )}
          </span>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {!readOnly && (
          <button type="button" aria-label="−" disabled={qty === 0} onClick={() => onChange(qty - 1)}
            className={`h-10 w-10 rounded-full text-xl font-bold ring-1 disabled:opacity-30 ${sel ? 'bg-white/10 ring-white/40' : 'bg-white ring-navy/30'}`}>−</button>
        )}
        <span className="w-8 text-center text-xl font-bold" aria-live="polite">{qty}</span>
        {!readOnly && (
          <button type="button" aria-label="+" disabled={!canAdd} onClick={() => onChange(qty + 1)}
            className={`h-10 w-10 rounded-full text-xl font-bold ring-1 ${sel ? 'bg-white text-navy ring-white' : 'bg-navy text-white ring-navy'}`}>+</button>
        )}
      </div>
    </div>
  );
}

export default function OrderForm(p: Props) {
  const [qty, setQty] = useState<Record<string, number>>(p.initial.qty);
  const [status, setStatus] = useState<Init['status']>(p.initial.status);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const t = p.t;
  const readOnly = p.state !== 'open';

  const all = [...p.primi, ...p.altPrimi, ...p.secondi, ...p.altSecondi];
  const sum = (list: D[]) => list.reduce((n, d) => n + (qty[d.id] || 0), 0);
  const nPrimi = sum([...p.primi, ...p.altPrimi]);
  const nSecondi = sum([...p.secondi, ...p.altSecondi]);

  const warnings = all.filter((d) => (qty[d.id] || 0) > 0).flatMap((d) =>
    d.allergens.filter((a) => p.allergens.includes(a)).map((a) => `${d.name}: ${p.labels[a]}`));
  const canAddPrimo = nPrimi < p.guests;
  const canAddSecondo = nSecondi < p.guests;

  function change(id: string, n: number) {
    setQty((q) => ({ ...q, [id]: Math.max(0, Math.min(20, n)) }));
    setMsg(null);
    if (status === 'non_mangia') setStatus(null);
  }
  function save(skip: boolean) {
    setMsg(null);
    const items = skip ? [] : Object.entries(qty).filter(([, n]) => n > 0).map(([dishId, n]) => ({ dishId, qty: n }));
    start(async () => {
      const r = await saveOrderAction(p.mealId, skip, items);
      if (r.ok) {
        if (skip) setQty({});
        setStatus(skip ? 'non_mangia' : 'compilato');
        setMsg({ ok: true, text: t.saved });
        router.refresh();
      } else setMsg({ ok: false, text: t[r.error || 'err_generic'] || t.err_generic });
    });
  }

  const course = (title: string, day: D[], alt: D[], used: number, canAdd: boolean) => (
    <div className="mt-5">
      <h4 className="flex items-baseline justify-between font-display text-xl font-bold">
        {title}
        <span className={`text-base ${used >= p.guests ? 'text-green-700' : 'text-navy/70'}`}>{used} / {p.guests}</span>
      </h4>
      <div className="mt-2 space-y-2">
        {day.map((d) => <Dish key={d.id} d={d} qty={qty[d.id] || 0} readOnly={readOnly} canAdd={canAdd} allergens={p.allergens} labels={p.labels} onChange={(n) => change(d.id, n)} />)}
      </div>
      <p className="mb-2 mt-3 text-sm font-semibold text-navy/70">{t.always}</p>
      <div className="space-y-2">
        {alt.map((d) => <Dish key={d.id} d={d} qty={qty[d.id] || 0} readOnly={readOnly} canAdd={canAdd} allergens={p.allergens} labels={p.labels} onChange={(n) => change(d.id, n)} />)}
      </div>
    </div>
  );

  const skipped = status === 'non_mangia' && nPrimi + nSecondi === 0;
  const badge = status === 'compilato' ? ['bg-green-100 text-green-800', t.status_done]
    : skipped ? ['bg-navy/10', t.status_skip] : ['bg-sun/40', t.status_todo];

  return (
    <div className="card">
      <div className="flex flex-wrap items-center gap-2">
        {p.state === 'open' && <Countdown closesAt={p.closesAt} label={t.closes_in} />}
        {p.state === 'upcoming' && <span className="chip">{t.not_open} · {t.opens_at} {p.opensAtLabel}</span>}
        {p.state === 'closed' && <span className="chip">{t.closed}</span>}
        <span className={`chip font-semibold ${badge[0]}`}>{badge[1]}</span>
        <span className="chip">{t.people_room}: {p.guests}</span>
      </div>
      {p.state === 'open' && <p className="mt-2 text-sm text-navy/70">{t.qty_hint}</p>}
      {course(t.first, p.primi, p.altPrimi, nPrimi, canAddPrimo)}
      {course(t.second, p.secondi, p.altSecondi, nSecondi, canAddSecondo)}
      {warnings.length > 0 && (
        <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">⚠ {t.warn_allergen}: {warnings.join(' · ')}</p>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-navy/10 pt-4">
        <p className="mr-auto font-semibold">{t.first}: {nPrimi} · {t.second}: {nSecondi}</p>
        {!readOnly && (
          <>
            <button type="button" className="btn-primary" disabled={pending} onClick={() => save(false)}>{pending ? t.saving : t.save_order}</button>
            <button type="button" className="btn-ghost" disabled={pending} onClick={() => save(true)}>{t.skip_meal}</button>
          </>
        )}
        {msg && <span className={`w-full text-sm font-semibold ${msg.ok ? 'text-green-700' : 'text-red-700'}`}>{msg.ok ? '✓ ' : ''}{msg.text}</span>}
      </div>
    </div>
  );
}
