import { ALLERGEN_KEYS } from './allergens';

export type TIn = { id: string; name_it: string; desc_it?: string };
export type TOut = {
  id: string; name_en: string; name_de: string; name_fr: string;
  desc_en: string; desc_de: string; desc_fr: string; allergens: string[];
};

const SYSTEM = `You are a professional translator for the menu of a hotel restaurant on the Adriatic coast of Italy (Cesenatico).
You receive a JSON array of dishes: {"id","name_it","desc_it"}. Translate each into English, German and French.
Rules:
- Use natural, appetizing restaurant-menu language, not word-for-word translation.
- Keep Italian proper names and untranslatable specialties in Italian (e.g. "Amatriciana", "paccheri", "piadina", "ragù"), adding a short explanation in the target language only when a foreign guest would not understand the dish.
- If desc_it is empty, return empty strings for the descriptions.
- Also suggest which of the 14 EU allergens the dish probably contains, using ONLY these keys: ${ALLERGEN_KEYS.join(', ')}. Be conservative: if an ingredient is unclear, include the allergen (pasta, breading, risotto stock etc. imply gluten, celery, milk where usual). These are only suggestions that a human will verify.
Return ONLY a JSON array, no markdown and no comments, with one object per input dish:
{"id","name_en","name_de","name_fr","desc_en","desc_de","desc_fr","allergens":[...]}`;

export async function translateDishes(items: TIn[]): Promise<TOut[]> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error('NO_KEY');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
      max_tokens: 4096,
      system: SYSTEM,
      messages: [{ role: 'user', content: JSON.stringify(items.map((i) => ({ id: i.id, name_it: i.name_it, desc_it: i.desc_it || '' }))) }],
    }),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error('API_' + res.status);
  const j = await res.json();
  const text: string = (j.content || []).map((c: any) => c.text || '').join('');
  const m = text.match(/\[[\s\S]*\]/);
  if (!m) throw new Error('PARSE');
  const arr = JSON.parse(m[0]);
  const s = (v: any) => (typeof v === 'string' ? v.trim() : '');
  return arr.map((o: any) => ({
    id: String(o.id), name_en: s(o.name_en), name_de: s(o.name_de), name_fr: s(o.name_fr),
    desc_en: s(o.desc_en), desc_de: s(o.desc_de), desc_fr: s(o.desc_fr),
    allergens: Array.isArray(o.allergens) ? o.allergens.filter((a: any) => ALLERGEN_KEYS.includes(a)) : [],
  }));
}
