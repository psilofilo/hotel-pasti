import { requireStaff } from '@/lib/session';
import { buildReport } from '@/lib/report';
import { allergenLabels } from '@/lib/allergens';

export const dynamic = 'force-dynamic';

const q = (v: any) => '"' + String(v ?? '').replace(/"/g, '""') + '"';

export async function GET(req: Request) {
  await requireStaff(false);
  const url = new URL(req.url);
  const date = url.searchParams.get('date') || '';
  const type = url.searchParams.get('type') === 'ordini' ? 'ordini' : 'totali';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return new Response('Data non valida', { status: 400 });
  const labels = allergenLabels('it');
  const report = await buildReport(date);
  const lines: string[][] = [];
  if (type === 'totali') {
    lines.push(['Pasto', 'Portata', 'Piatto', 'Porzioni', 'Alternativa']);
    for (const r of report) for (const t of r.totals) lines.push([r.type, t.course, t.name, String(t.count), t.fixed ? 'si' : 'no']);
  } else {
    lines.push(['Pasto', 'Camera', 'Ospite', 'Stato', 'Primo', 'Secondo', 'Allergeni', 'Note']);
    for (const r of report) for (const x of r.rows)
      lines.push([r.type, x.room, x.person, x.status, x.primo, x.secondo, x.allergens.map((a) => labels[a]).join(', '), x.notes]);
  }
  const body = '\uFEFF' + lines.map((l) => l.map(q).join(';')).join('\r\n');
  return new Response(body, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${type}-${date}.csv"`,
    },
  });
}
