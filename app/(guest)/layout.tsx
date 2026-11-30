import Link from 'next/link';
import { logoutGuest } from '../actions';
import { getLang, dictFor } from '@/lib/i18n';
import LangSwitcher from '@/components/LangSwitcher';

export default async function GuestLayout({ children }: { children: React.ReactNode }) {
  const t = dictFor(await getLang());
  return (
    <div className="min-h-screen">
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="font-display text-lg font-bold">{process.env.HOTEL_NAME || 'Hotel'}</Link>
          <div className="flex items-center gap-2">
            <LangSwitcher light />
            <form action={logoutGuest}>
              <button className="rounded-lg px-2.5 py-1 text-sm text-white/80 hover:bg-white/10">{t.logout}</button>
            </form>
          </div>
        </div>
        <nav className="mx-auto flex max-w-3xl gap-1 px-4 pb-2 text-sm font-semibold">
          <Link href="/" className="rounded-lg px-3 py-1.5 hover:bg-white/10">{t.home}</Link>
          <Link href="/ordina" className="rounded-lg px-3 py-1.5 hover:bg-white/10">{t.order}</Link>
        </nav>
      </header>
      <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">{children}</main>
    </div>
  );
}
