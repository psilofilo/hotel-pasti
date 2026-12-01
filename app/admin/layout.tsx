import Link from 'next/link';
import { getSession } from '@/lib/session';
import { logoutStaff } from './actions';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  const staff = s && s.role !== 'guest' ? s.role : null;
  const link = 'rounded-lg px-3 py-1.5 hover:bg-white/10';
  return (
    <div className="min-h-screen">
      {staff && (
        <header className="no-print bg-navy text-white">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
            <p className="font-display text-lg font-bold">{process.env.HOTEL_NAME || 'Hotel'} · Staff</p>
            <nav className="flex flex-wrap items-center gap-1 text-sm font-semibold">
              {staff === 'admin' && (
                <>
                  <Link href="/admin/stays" className={link}>Camere</Link>
                  <Link href="/admin/menu" className={link}>Menu</Link>
                  <Link href="/admin/dishes" className={link}>Piatti</Link>
                  <Link href="/admin/events" className={link}>Eventi</Link>
                  <Link href="/admin/import" className={link}>Importa</Link>
                </>
              )}
              <Link href="/admin/report" className={link}>Riepilogo cucina</Link>
              <form action={logoutStaff}><button className={link}>Esci</button></form>
            </nav>
          </div>
        </header>
      )}
      <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">{children}</main>
    </div>
  );
}
