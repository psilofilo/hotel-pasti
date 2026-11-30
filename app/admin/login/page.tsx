import { loginStaff } from '../actions';

export const dynamic = 'force-dynamic';

export default async function StaffLogin({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return (
    <div className="mx-auto mt-16 max-w-sm">
      <div className="card">
        <h1 className="text-2xl font-bold">Accesso personale</h1>
        <form action={loginStaff} className="mt-4 space-y-4">
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" name="password" type="password" required className="input" />
          </div>
          {e && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{e === 'many' ? 'Troppi tentativi, riprova tra qualche minuto.' : 'Password errata.'}</p>}
          <button className="btn-primary w-full">Entra</button>
        </form>
      </div>
    </div>
  );
}
