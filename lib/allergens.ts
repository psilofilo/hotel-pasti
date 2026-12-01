// I 14 allergeni del Regolamento UE 1169/2011
export const ALLERGENS: { key: string; it: string; en: string; de: string; fr: string }[] = [
  { key: 'gluten', it: 'Glutine', en: 'Gluten', de: 'Gluten', fr: 'Gluten' },
  { key: 'crustaceans', it: 'Crostacei', en: 'Crustaceans', de: 'Krebstiere', fr: 'Crustacés' },
  { key: 'eggs', it: 'Uova', en: 'Eggs', de: 'Eier', fr: 'Œufs' },
  { key: 'fish', it: 'Pesce', en: 'Fish', de: 'Fisch', fr: 'Poisson' },
  { key: 'peanuts', it: 'Arachidi', en: 'Peanuts', de: 'Erdnüsse', fr: 'Arachides' },
  { key: 'soy', it: 'Soia', en: 'Soy', de: 'Soja', fr: 'Soja' },
  { key: 'milk', it: 'Latte/lattosio', en: 'Milk/lactose', de: 'Milch/Laktose', fr: 'Lait/lactose' },
  { key: 'nuts', it: 'Frutta a guscio', en: 'Tree nuts', de: 'Schalenfrüchte', fr: 'Fruits à coque' },
  { key: 'celery', it: 'Sedano', en: 'Celery', de: 'Sellerie', fr: 'Céleri' },
  { key: 'mustard', it: 'Senape', en: 'Mustard', de: 'Senf', fr: 'Moutarde' },
  { key: 'sesame', it: 'Sesamo', en: 'Sesame', de: 'Sesam', fr: 'Sésame' },
  { key: 'sulphites', it: 'Solfiti', en: 'Sulphites', de: 'Sulfite', fr: 'Sulfites' },
  { key: 'lupin', it: 'Lupini', en: 'Lupin', de: 'Lupinen', fr: 'Lupin' },
  { key: 'molluscs', it: 'Molluschi', en: 'Molluscs', de: 'Weichtiere', fr: 'Mollusques' },
];
export const ALLERGEN_KEYS = ALLERGENS.map((a) => a.key);
export function allergenLabels(lang: string): Record<string, string> {
  return Object.fromEntries(ALLERGENS.map((a) => [a.key, (a as any)[lang] || a.it]));
}
