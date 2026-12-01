import { db } from './supabase';

export type Item = { name: string; qty: number };
export type Row = {
  room: string; guests: number; people: string[];
  allergic: { name: string; allergens: string[]; notes: string }[];
  status: 'todo' | 'compilato' | 'non_mangia'; primi: Item[]; secondi: Item[];
};
export type Total = { course: 'primo' | 'secondo'; name: string; count: number; fixed: boolean; allergens: string[] };
export type MealReport = {
  type: 'pranzo' | 'cena'; meal: any | null; rows: Row[]; totals: Total[];
  counts: { compilato: number; non_mangia: number; todo: number };
  portions: { primi: number; secondi: number };
};

export const fmtItems = (items: Item[]) => items.map((i) => `${i.qty}× ${i.name}`).join(', ');
const natural = (a: string, b: string) => a.localeCompare(b, 'it', { numeric: true });

export async function buildReport(date: string): Promise<MealReport[]> {
  const sb = db();
  const [{ data: meals }, { data: stays }, { data: dishes }] = await Promise.all([
    sb.from('meals').select('*').eq('meal_date', date),
    sb.from('stays').select('id,room,persons(id,name,allergens,notes)').lte('check_in', date).gte('check_out', date),
    sb.from('dishes').select('*'),
  ]);
  const dmap = new Map<string, any>((dishes || []).map((d: any) => [d.id, d]));
  const ids = (meals || []).map((m: any) => m.id);
  const { data: orders } = ids.length
    ? await sb.from('orders').select('stay_id,meal_id,status,order_items(dish_id,course,qty)').in('meal_id', ids)
    : { data: [] };
  const rooms = [...(stays || [])].sort((a: any, b: any) => natural(a.room, b.room));

  return (['pranzo', 'cena'] as const).map((type) => {
    const meal = (meals || []).find((m: any) => m.meal_type === type) || null;
    const counts = { compilato: 0, non_mangia: 0, todo: 0 };
    const portions = { primi: 0, secondi: 0 };
    const tot = new Map<string, Total>();
    const rows: Row[] = [];
    if (meal) {
      for (const s of rooms) {
        const o = (orders || []).find((x: any) => x.meal_id === meal.id && x.stay_id === s.id);
        const status = (o ? o.status : 'todo') as Row['status'];
        counts[status]++;
        const primi: Item[] = [], secondi: Item[] = [];
        for (const it of o?.order_items || []) {
          const d = dmap.get(it.dish_id);
          const name = d?.name_it || '?';
          (it.course === 'primo' ? primi : secondi).push({ name, qty: it.qty });
          if (it.course === 'primo') portions.primi += it.qty; else portions.secondi += it.qty;
          const cur = tot.get(it.dish_id) || { course: it.course, name, count: 0, fixed: !!d?.fixed, allergens: d?.allergens || [] };
          cur.count += it.qty;
          tot.set(it.dish_id, cur);
        }
        rows.push({
          room: s.room, guests: s.persons.length, people: s.persons.map((p: any) => p.name),
          allergic: s.persons.filter((p: any) => (p.allergens || []).length || p.notes)
            .map((p: any) => ({ name: p.name, allergens: p.allergens || [], notes: p.notes || '' })),
          status, primi, secondi,
        });
      }
    }
    const totals = [...tot.values()].sort((a, b) =>
      a.course === b.course ? Number(a.fixed) - Number(b.fixed) || b.count - a.count : a.course === 'primo' ? -1 : 1);
    return { type, meal, rows, totals, counts, portions };
  });
}
