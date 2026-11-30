import { setLang } from '@/app/actions';
import { getLang, LANGS } from '@/lib/i18n';

export default async function LangSwitcher({ light = false }: { light?: boolean }) {
  const cur = await getLang();
  return (
    <form action={setLang} className="flex gap-1">
      {LANGS.map((l) => (
        <button
          key={l} name="lang" value={l} type="submit"
          className={`rounded-lg px-2.5 py-1 text-sm font-semibold ${
            cur === l ? 'bg-sun text-navy' : light ? 'text-white/80 hover:bg-white/10' : 'text-navy/70 hover:bg-navy/10'
          }`}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </form>
  );
}
