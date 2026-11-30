'use client';
import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { saveOrderAction } from '@/app/actions';

export type D = { id: string; name: string; desc: string; allergens: string[] };
export type P = { id: string; name: string; allergens: string[] };
export type Init = { status: 'compilato' | 'non_mangia' | null; primo: string | null; secondo: string | null };

type Props = {
  mealId: string;
  state: 'upcoming' | 'open' | 'closed';
  closesAt: string;
  opensAtLabel: string;
  persons: P[];
  primi: D[]; altPrimi: D[]; secondi: D[]; altSecondi: D[];
  initial: Record<string, Init>;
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

function Option({ d, selected, disabled, person, labels, onClick }: {
  d: D; selected: boolean; disabled: boolean; person: P; labels: Record<string, string>; onClick: () => void;
}) {
  return (
    <button
      type="button" disabled={disabled} aria-pressed={selected} onClick={onClick}
      className={`w-full rounded-xl p-3 text-left ring-1 transition ${
        selected ? 'bg-navy text-white ring-navy' : 'bg-white ring-navy/20 hover:bg-navy/5'
      } disabled:cursor-default`}
    >
      <span className="block font-semibold">{d.name}</span>
      {d.desc && <span className={`block text-sm ${selected ? 'text-white/80' : 'text-navy/70'}`}>{d.desc}</span>}
      {d.allergens.length > 0 && (
        <span className="mt-1 flex flex-wrap gap-1">
          {d.allergens.map((a) =>
            person.allergens.includes(a)
              ? <span key={a} className="chip-warn">⚠ {labels[a]}</span>
              : <span key={a} className={`chip ${selected ? 'bg-white/20 text-white' : ''}`}>{labels[a]}</span>,
          )}
        </span>
      )}
    </button>
  );
}

function PersonOrder({ person, mealId, state, primi, altPrimi, secondi, altSecondi, init, t, labels }: {
  person: P; mealId: string; state: Props['state']; primi: D[]; altPrimi: D[]; secondi: D[]; altSecondi: D[];
  init: Init; t: Record<string, string>; labels: Record<string, string>;
}) {
  const [primo, setPrimo] = useState<string | null>(init.primo);
  const [secondo, setSecondo] = useState<string | null>(init.secondo);
  const [status, setStatus] = useState<Init['status']>(init.status);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const readOnly = state !== 'open';
  const skipped = status === 'non_mangia' && !primo && !secondo;

  const all = [...primi, ...altPrimi, ...secondi, ...altSecondi];
  const warnings = [primo, secondo].filter(Boolean).flatMap((id) => {
    const d = all.find((x) => x.id === id);
    return d ? d.allergens.filter((a) => person.allergens.includes(a)).map((a) => `${d.name}: ${labels[a]}`) : [];
  });

  function save(skip: boolean) {
    setMsg(null);
    start(async () => {
      const r = await saveOrderAction(person.id, mealId, skip, skip ? null : primo, skip ? null : secondo);
      if (r.ok) {
        if (skip) { setPrimo(null); setSecondo(null); }
        setStatus(skip ? 'non_mangia' : 'compilato');
        setMsg({ ok: true, text: t.saved });
        router.refresh();
      } else setMsg({ ok: false, text: t[r.error || 'err_generic'] || t.err_generic });
    });
  }
  const pickCourse = (cur: string | null, set: (v: string | null) => void, id: string) => {
    if (readOnly) return;
    set(cur === id ? null : id);
    setMsg(null);
    if (status === 'non_mangia') setStatus(null);
  };

  const course = (title: string, day: D[], alt: D[], cur: string | null, set: (v: string | null) => void) => (
    <div className="mt-4">
      <h4 className="font-display text-lg font-bold">{title}</h4>
      <div className="mt-2 space-y-2">
        {day.map((d) => <Option key={d.id} d={d} person={person} labels={labels} selected={cur === d.id} disabled={readOnly} onClick={() => pickCourse(cur, set, d.id)} />)}
      </div>
      <p className="mb-2 mt-3 text-sm font-semibold text-navy/70">{t.always}</p>
      <div className="grid gap-2 sm:grid-cols-3">
        {alt.map((d) => <Option key={d.id} d={d} person={person} labels={labels} selected={cur === d.id} disabled={readOnly} onClick={() => pickCourse(cur, set, d.id)} />)}
      </div>
    </div>
  );

  const badge = status === 'compilato' ? ['bg-green-100 text-green-800', t.status_done]
    : skipped ? ['bg-navy/10', t.status_skip] : ['bg-sun/40', t.status_todo];

  return (
    <div className="card">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xl font-bold">{person.name}</h3>
        <span className={`chip font-semibold ${badge[0]}`}>{badge[1]}</span>
      </div>
      {course(t.first, primi, altPrimi, primo, setPrimo)}
      {course(t.second, secondi, altSecondi, secondo, setSecondo)}
      {warnings.length > 0 && (
        <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">⚠ {t.warn_allergen}: {warnings.join(' · ')}</p>
      )}
      {!readOnly && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" className="btn-primary" disabled={pending} onClick={() => save(false)}>
            {pending ? t.saving : t.save}
          </button>
          <button type="button" className="btn-ghost" disabled={pending} onClick={() => save(true)}>{t.skip_meal}</button>
          {msg && <span className={`text-sm font-semibold ${msg.ok ? 'text-green-700' : 'text-red-700'}`}>{msg.ok ? '✓ ' : ''}{msg.text}</span>}
        </div>
      )}
    </div>
  );
}

export default function OrderForm(p: Props) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {p.state === 'open' && <Countdown closesAt={p.closesAt} label={p.t.closes_in} />}
        {p.state === 'upcoming' && <span className="chip">{p.t.not_open} · {p.t.opens_at} {p.opensAtLabel}</span>}
        {p.state === 'closed' && <span className="chip">{p.t.closed}</span>}
      </div>
      {p.persons.map((person) => (
        <PersonOrder
          key={person.id} person={person} mealId={p.mealId} state={p.state}
          primi={p.primi} altPrimi={p.altPrimi} secondi={p.secondi} altSecondi={p.altSecondi}
          init={p.initial[person.id] || { status: null, primo: null, secondo: null }} t={p.t} labels={p.labels}
        />
      ))}
    </div>
  );
}
