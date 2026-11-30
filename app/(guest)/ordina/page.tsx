import { requireGuest } from '@/lib/session';
import { db } from '@/lib/supabase';
import { getLang, dictFor, pick } from '@/lib/i18n';
import { allergenLabels } from '@/lib/allergens';
import { addDays, fmtDate, fmtTime, romeToday, windowState } from '@/lib/time';
import OrderForm, { type D } from '@/components/OrderForm';
import PersonAllergies from '@/components/PersonAllergies';

export const dynamic = 'force-dynamic';

export default async function OrderPage() {
  const stay = await requireGuest();
  const lang = await getLang();
  const t = dictFor(lang);
  const labels = allergenLabels(lang);
  const today = romeToday();
  const sb = db();

  const { data: persons } = await sb.from('persons').select('id,name,allergens,notes').eq('stay_id', stay.id).order('name');
  const { data: meals } = await sb.from('meals').select('*')
    .gte('meal_date', today > stay.check_in ? today : stay.check_in)
    .lte('meal_date', addDays(today, 2)).lte('meal_date', stay.check_out)
    .order('meal_date');
  const mealList = (meals || []).sort((a: any, b: any) =>
    a.meal_date === b.meal_date ? (a.meal_type === 'pranzo' ? -1 : 1) : a.meal_date < b.meal_date ? -1 : 1);

  const mealIds = mealList.map((m: any) => m.id);
  const personIds = (persons || []).map((p: any) => p.id);
  const [{ data: md }, { data: fixed }, { data: orders }] = await Promise.all([
    mealIds.length ? sb.from('meal_dishes').select('meal_id,dishes(*)').in('meal_id', mealIds) : { data: [] },
    sb.from('dishes').select('*').eq('fixed', true).eq('active', true).order('name_it'),
    mealIds.length && personIds.length
      ? sb.from('orders').select('person_id,meal_id,status,order_items(dish_id,course)').in('meal_id', mealIds).in('person_id', personIds)
      : { data: [] },
  ]);

  const toD = (d: any): D => ({ id: d.id, name: pick(d, 'name', lang), desc: pick(d, 'desc', lang), allergens: d.allergens || [] });
  const altPrimi = (fixed || []).filter((d: any) => d.course === 'primo').map(toD);
  const altSecondi = (fixed || []).filter((d: any) => d.course === 'secondo').map(toD);

  return (
    <>
      <section className="card">
        <h2 className="text-xl font-bold">{t.allergies_title}</h2>
        <p className="mb-3 text-navy/70">{t.allergies_hint}</p>
        <div className="space-y-3">
          {(persons || []).map((p: any) => (
            <PersonAllergies key={p.id} person={p} labels={labels} t={t} />
          ))}
        </div>
      </section>

      {mealList.length === 0 && <p className="card">{t.no_meals}</p>}

      {mealList.map((m: any) => {
        const dishes = (md || []).filter((x: any) => x.meal_id === m.id).map((x: any) => x.dishes).filter((d: any) => d && d.active);
        const initial: Record<string, any> = {};
        (orders || []).filter((o: any) => o.meal_id === m.id).forEach((o: any) => {
          initial[o.person_id] = {
            status: o.status,
            primo: o.order_items.find((i: any) => i.course === 'primo')?.dish_id ?? null,
            secondo: o.order_items.find((i: any) => i.course === 'secondo')?.dish_id ?? null,
          };
        });
        return (
          <section key={m.id} className="space-y-3">
            <h2 className="text-2xl font-bold">
              {m.meal_type === 'pranzo' ? t.lunch : t.dinner}
              <span className="ml-2 text-base font-medium text-navy/70">{fmtDate(m.meal_date, lang)}</span>
            </h2>
            <OrderForm
              mealId={m.id} state={windowState(m.opens_at, m.closes_at)} closesAt={m.closes_at}
              opensAtLabel={fmtTime(m.opens_at, lang)}
              persons={(persons || []).map((p: any) => ({ id: p.id, name: p.name, allergens: p.allergens || [] }))}
              primi={dishes.filter((d: any) => d.course === 'primo').map(toD)}
              secondi={dishes.filter((d: any) => d.course === 'secondo').map(toD)}
              altPrimi={altPrimi} altSecondi={altSecondi} initial={initial} t={t} labels={labels}
            />
          </section>
        );
      })}
    </>
  );
}
