import { redirect } from 'next/navigation';
import { requireStaff } from '@/lib/session';

export default async function AdminHome() {
  await requireStaff();
  redirect('/admin/stays');
}
