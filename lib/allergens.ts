// I 14 allergeni del Regolamento UE 1169/2011
export const ALLERGENS: { key: string; it: string; en: string; de: string }[] = [
  { key: 'gluten', it: 'Glutine', en: 'Gluten', de: 'Gluten' },
  { key: 'crustaceans', it: 'Crostacei', en: 'Crustaceans', de: 'Krebstiere' },
  { key: 'eggs', it: 'Uova', en: 'Eggs', de: 'Eier' },
  { key: 'fish', it: 'Pesce', en: 'Fish', de: 'Fisch' },
  { key: 'peanuts', it: 'Arachidi', en: 'Peanuts', de: 'Erdnüsse' },
  { key: 'soy', it: 'Soia', en: 'Soy', de: 'Soja' },
  { key: 'milk', it: 'Latte/lattosio', en: 'Milk/lactose', de: 'Milch/Laktose' },
  { key: 'nuts', it: 'Frutta a guscio', en: 'Tree nuts', de: 'Schalenfrüchte' },
  { key: 'celery', it: 'Sedano', en: 'Celery', de: 'Sellerie' },
  { key: 'mustard', it: 'Senape', en: 'Mustard', de: 'Senf' },
  { key: 'sesame', it: 'Sesamo', en: 'Sesame', de: 'Sesam' },
  { key: 'sulphites', it: 'Solfiti', en: 'Sulphites', de: 'Sulfite' },
  { key: 'lupin', it: 'Lupini', en: 'Lupin', de: 'Lupinen' },
  { key: 'molluscs', it: 'Molluschi', en: 'Molluscs', de: 'Weichtiere' },
];
export const ALLERGEN_KEYS = ALLERGENS.map((a) => a.key);
export function allergenLabels(lang: string): Record<string, string> {
  return Object.fromEntries(ALLERGENS.map((a) => [a.key, (a as any)[lang] || a.it]));
}
