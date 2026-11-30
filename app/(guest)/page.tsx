import Link from 'next/link';
import { requireGuest } from '@/lib/session';
import { db } from '@/lib/supabase';
import { getLang, dictFor, pick } from '@/lib/i18n';
import { getWeather, wmo } from '@/lib/weather';
import { fmtDate, fmtTime, romeToday } from '@/lib/time';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const stay = await requireGuest();
  const lang = await getLang();
  const t = dictFor(lang);
  const today = romeToday();
  const from = stay.check_in > today ? stay.check_in : today;

  const [weather, { data: events }, { data: open }] = await Promise.all([
    getWeather(),
    db().from('events').select('*').lte('date_from', stay.check_out)
      .or(`date_to.gte.${from},and(date_to.is.null,date_from.gte.${from})`).order('date_from').limit(12),
    db().from('meals').select('closes_at').lte('opens_at', new Date().toISOString())
      .gte('closes_at', new Date().toISOString()).order('closes_at').limit(1),
  ]);

  return (
    <>
      <section>
        <h1 className="text-3xl font-bold">{t.welcome} · {t.room} {stay.room}</h1>
        <div className="card mt-4 flex flex-col gap-3 bg-navy text-white ring-0 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-xl font-bold">{t.order}</p>
            <p className="text-white/80">
              {open && open.length ? `${t.open_until} ${fmtTime(open[0].closes_at, lang)}` : t.orders_info}
            </p>
          </div>
          <Link href="/ordina" className="btn-sun">{t.go_order}</Link>
        </div>
      </section>

      {weather && (
        <section className="card">
          <h2 className="text-xl font-bold">{t.weather}</h2>
          <p className="mt-2 flex items-center gap-3 text-lg">
            <span className="text-4xl">{wmo(weather.code, lang).icon}</span>
            <span>{t.now}: <b>{weather.temp}°C</b>, {wmo(weather.code, lang).label}</span>
          </p>
          <div className="mt-4 grid grid-cols-5 gap-2 text-center text-sm">
            {weather.days.map((d) => (
              <div key={d.date} className="rounded-xl bg-foam p-2">
                <p className="font-semibold">{fmtDate(d.date, lang, { weekday: 'short' })}</p>
                <p className="text-2xl">{wmo(d.code, lang).icon}</p>
                <p><b>{d.tmax}°</b> <span className="text-navy/60">{d.tmin}°</span></p>
                <p className="text-xs text-navy/60">{d.rain}% {t.rain}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-xl font-bold">{t.events}</h2>
        {!events || !events.length ? (
          <p className="text-navy/70">{t.no_events}</p>
        ) : (
          events.map((ev: any) => (
            <article key={ev.id} className="card">
              <p className="text-sm font-semibold text-navy/70">
                {fmtDate(ev.date_from, lang, { day: 'numeric', month: 'long' })}
                {ev.date_to && ev.date_to !== ev.date_from ? ` – ${fmtDate(ev.date_to, lang, { day: 'numeric', month: 'long' })}` : ''}
                {ev.location ? ` · ${ev.location}` : ''}
              </p>
              <h3 className="text-lg font-bold">{pick(ev, 'title', lang)}</h3>
              {pick(ev, 'desc', lang) && <p className="mt-1 text-navy/80">{pick(ev, 'desc', lang)}</p>}
              {ev.url && <a href={ev.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold underline">Info</a>}
            </article>
          ))
        )}
      </section>
    </>
  );
}
