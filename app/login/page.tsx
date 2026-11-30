import { loginGuest } from '../actions';
import { getLang, dictFor } from '@/lib/i18n';
import LangSwitcher from '@/components/LangSwitcher';

export const dynamic = 'force-dynamic';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  const t = dictFor(await getLang());
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 p-6">
      <div className="flex items-center justify-between">
        <p className="font-display text-xl font-bold">{process.env.HOTEL_NAME || 'Hotel'}</p>
        <LangSwitcher />
      </div>
      <div className="card">
        <h1 className="text-3xl font-bold">{t.login_title}</h1>
        <p className="mt-2 text-navy/70">{t.login_sub}</p>
        <form action={loginGuest} className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="room">{t.room}</label>
            <input id="room" name="room" required autoComplete="off" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="pin">{t.pin}</label>
            <input id="pin" name="pin" required inputMode="numeric" autoComplete="off" className="input" />
          </div>
          {e && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{e === 'many' ? t.too_many : t.bad_login}</p>}
          <button className="btn-primary w-full" type="submit">{t.enter}</button>
        </form>
      </div>
    </main>
  );
}
