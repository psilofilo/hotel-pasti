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

  const [weather, { data: events }, { data: open }, { data: todayMeals }] = await Promise.all([
    getWeather(),
    db().from('events').select('*').lte('date_from', stay.check_out)
      .or(`date_to.gte.${from},and(date_to.is.null,date_from.gte.${from})`).order('date_from').limit(12),
    db().from('meals').select('closes_at').lte('opens_at', new Date().toISOString())
      .gte('closes_at', new Date().toISOString()).order('closes_at').limit(1),
    db().from('meals').select('id,meal_type').eq('meal_date', today),
  ]);
  const mealIds = (todayMeals || []).map((m: any) => m.id);
  const { data: todayOrders } = mealIds.length
    ? await db().from('orders').select('meal_id,status,order_items(qty,dishes(*))').eq('stay_id', stay.id).in('meal_id', mealIds)
    : { data: [] };
  const todayList = [...(todayMeals || [])].sort((a: any, b: any) => (a.meal_type === 'pranzo' ? -1 : 1) - (b.meal_type === 'pranzo' ? -1 : 1));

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

      {todayList.length > 0 && (
        <section className="card space-y-4">
          <h2 className="text-xl font-bold">{t.today_menu}</h2>
          {todayList.map((m: any) => {
            const o: any = (todayOrders || []).find((x: any) => x.meal_id === m.id);
            const items: any[] = (o?.order_items || []).filter((i: any) => i.dishes);
            return (
              <div key={m.id} className="rounded-xl bg-foam p-3">
                <p className="font-display text-lg font-bold">{m.meal_type === 'pranzo' ? t.lunch : t.dinner}</p>
                {!o && <p className="text-navy/70">{t.no_order_today}</p>}
                {o && o.status === 'non_mangia' && <p className="text-navy/70">{t.status_skip}</p>}
                {o && o.status === 'compilato' && (['primo', 'secondo'] as const).map((c) => {
                  const list = items.filter((i) => i.dishes.course === c);
                  if (!list.length) return null;
                  return (
                    <div key={c} className="mt-2">
                      <p className="text-sm font-semibold text-navy/70">{c === 'primo' ? t.first : t.second}</p>
                      <ul className="space-y-0.5">
                        {list.map((i, k) => (
                          <li key={k}>
                            <b>{i.qty}×</b> {pick(i.dishes, 'name', lang)}
                            {i.dishes.fixed && <span className="chip ml-2">{t.variation}</span>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </section>
      )}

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
            <article key={ev.id} className="card overflow-hidden">
              {ev.image_url && <img src={ev.image_url} alt="" loading="lazy" className="-mx-4 -mt-4 mb-3 h-44 w-[calc(100%+2rem)] max-w-none object-cover sm:-mx-5 sm:-mt-5 sm:w-[calc(100%+2.5rem)]" />}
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
