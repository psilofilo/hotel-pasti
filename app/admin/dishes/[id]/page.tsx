import { requireStaff } from '@/lib/session';
import { db } from '@/lib/supabase';
import DishForm from '@/components/DishForm';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export default async function EditDish({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const { data } = await db().from('dishes').select('*').eq('id', id).maybeSingle();
  if (!data) return <p>Piatto non trovato.</p>;
  return <DishForm dish={data} />;
}
