import { requireStaff } from '@/lib/session';
import { buildReport, fmtItems } from '@/lib/report';
import { allergenLabels } from '@/lib/allergens';

export const dynamic = 'force-dynamic';

const q = (v: any) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
const STATUS: Record<string, string> = { todo: 'NON HA ORDINATO', compilato: 'ordinato', non_mangia: 'non mangia' };

export async function GET(req: Request) {
  await requireStaff(false);
  const url = new URL(req.url);
  const date = url.searchParams.get('date') || '';
  const meal = url.searchParams.get('meal');
  const type = url.searchParams.get('type') === 'ordini' ? 'ordini' : 'totali';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || (meal !== 'pranzo' && meal !== 'cena')) {
    return new Response('Parametri non validi', { status: 400 });
  }
  const labels = allergenLabels('it');
  const r = (await buildReport(date)).find((x) => x.type === meal)!;
  const lines: string[][] = [];
  if (type === 'totali') {
    lines.push(['Data', 'Pasto', 'Portata', 'Piatto', 'Porzioni', 'Alternativa']);
    for (const t of r.totals) lines.push([date, meal, t.course, t.name, String(t.count), t.fixed ? 'si' : 'no']);
  } else {
    lines.push(['Data', 'Pasto', 'Camera', 'Persone', 'Stato', 'Primi', 'Secondi', 'Allergie e note']);
    for (const x of r.rows) {
      const allergies = x.allergic.map((a) => `${a.name}: ${[...a.allergens.map((k) => labels[k]), a.notes].filter(Boolean).join(', ')}`).join(' | ');
      lines.push([date, meal, x.room, String(x.guests), STATUS[x.status], fmtItems(x.primi), fmtItems(x.secondi), allergies]);
    }
  }
  const body = '\uFEFF' + lines.map((l) => l.map(q).join(';')).join('\r\n');
  return new Response(body, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${type}-${meal}-${date}.csv"`,
    },
  });
}
