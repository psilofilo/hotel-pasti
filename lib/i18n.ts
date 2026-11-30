import { cookies, headers } from 'next/headers';

export type Lang = 'it' | 'en' | 'de';
export const LANGS: Lang[] = ['it', 'en', 'de'];

export async function getLang(): Promise<Lang> {
  const c = (await cookies()).get('lang')?.value as Lang | undefined;
  if (c && LANGS.includes(c)) return c;
  const al = (await headers()).get('accept-language') || '';
  for (const part of al.split(',')) {
    const code = part.trim().slice(0, 2).toLowerCase() as Lang;
    if (LANGS.includes(code)) return code;
  }
  return 'it';
}

/** Sceglie il campo nella lingua giusta, con ripiego sull'italiano */
export function pick(row: any, field: string, lang: Lang): string {
  return row?.[`${field}_${lang}`] || row?.[`${field}_it`] || '';
}

const it = {
  login_title: 'Accedi', login_sub: 'Inserisci il numero della camera e il PIN che ti hanno dato alla reception.',
  room: 'Camera', pin: 'PIN', enter: 'Entra', bad_login: 'Camera o PIN non corretti.',
  too_many: 'Troppi tentativi. Riprova tra qualche minuto.', logout: 'Esci', home: 'Home', order: 'Ordina i pasti',
  welcome: 'Benvenuti', weather: 'Il tempo a Cesenatico', now: 'Adesso', rain: 'pioggia',
  events: 'Eventi a Cesenatico', no_events: 'Nessun evento in programma durante il tuo soggiorno.',
  open_until: 'Gli ordini sono aperti fino alle', go_order: 'Scegli i tuoi piatti',
  orders_info: 'Puoi scegliere i piatti dalle 18:00 alle 22:00 del giorno prima.',
  lunch: 'Pranzo', dinner: 'Cena', first: 'Primo', second: 'Secondo',
  of_the_day: 'Piatti del giorno', always: 'Non ti convince nulla? Alternative sempre disponibili',
  skip_meal: 'Non mangio', save: 'Salva', saved: 'Salvato', saving: 'Salvataggio…',
  status_todo: 'Da compilare', status_done: 'Compilato', status_skip: 'Non mangi',
  closes_in: 'Chiude tra', opens_at: 'Si apre alle', closed: 'Ordini chiusi', not_open: 'Non ancora aperti',
  allergies_title: 'Allergie e intolleranze',
  allergies_hint: 'Seleziona le allergie e scrivi altre intolleranze: la cucina le vedrà.',
  other_notes: 'Altre intolleranze o note', warn_allergen: 'Attenzione, questo piatto contiene',
  no_meals: 'Al momento non ci sono pasti da ordinare.', err_closed: 'Gli ordini per questo pasto sono chiusi.',
  err_generic: 'Qualcosa è andato storto. Riprova.', err_empty: 'Scegli almeno un piatto oppure premi "Non mangio".',
  none: 'Nessuno', on: 'il',
};
const en: typeof it = {
  login_title: 'Sign in', login_sub: 'Enter your room number and the PIN you received at the reception.',
  room: 'Room', pin: 'PIN', enter: 'Enter', bad_login: 'Wrong room or PIN.',
  too_many: 'Too many attempts. Please try again in a few minutes.', logout: 'Sign out', home: 'Home', order: 'Order your meals',
  welcome: 'Welcome', weather: 'Weather in Cesenatico', now: 'Now', rain: 'rain',
  events: 'Events in Cesenatico', no_events: 'No events scheduled during your stay.',
  open_until: 'Orders are open until', go_order: 'Choose your dishes',
  orders_info: 'You can choose your dishes from 6 pm to 10 pm on the day before.',
  lunch: 'Lunch', dinner: 'Dinner', first: 'First course', second: 'Second course',
  of_the_day: 'Dishes of the day', always: 'Nothing for you? Always available alternatives',
  skip_meal: "I won't eat", save: 'Save', saved: 'Saved', saving: 'Saving…',
  status_todo: 'To do', status_done: 'Done', status_skip: "You won't eat",
  closes_in: 'Closes in', opens_at: 'Opens at', closed: 'Orders closed', not_open: 'Not open yet',
  allergies_title: 'Allergies and intolerances',
  allergies_hint: 'Select your allergies and write any other intolerance: the kitchen will see them.',
  other_notes: 'Other intolerances or notes', warn_allergen: 'Warning, this dish contains',
  no_meals: 'There are no meals to order right now.', err_closed: 'Orders for this meal are closed.',
  err_generic: 'Something went wrong. Please try again.', err_empty: 'Choose at least one dish or press "I won\'t eat".',
  none: 'None', on: 'on',
};
const de: typeof it = {
  login_title: 'Anmelden', login_sub: 'Geben Sie Ihre Zimmernummer und die PIN von der Rezeption ein.',
  room: 'Zimmer', pin: 'PIN', enter: 'Weiter', bad_login: 'Zimmer oder PIN falsch.',
  too_many: 'Zu viele Versuche. Bitte in einigen Minuten erneut versuchen.', logout: 'Abmelden', home: 'Start', order: 'Mahlzeiten wählen',
  welcome: 'Willkommen', weather: 'Wetter in Cesenatico', now: 'Jetzt', rain: 'Regen',
  events: 'Veranstaltungen in Cesenatico', no_events: 'Während Ihres Aufenthalts sind keine Veranstaltungen geplant.',
  open_until: 'Bestellungen sind geöffnet bis', go_order: 'Gerichte auswählen',
  orders_info: 'Sie können Ihre Gerichte am Vortag von 18:00 bis 22:00 Uhr auswählen.',
  lunch: 'Mittagessen', dinner: 'Abendessen', first: 'Erster Gang', second: 'Zweiter Gang',
  of_the_day: 'Gerichte des Tages', always: 'Nichts dabei? Immer verfügbare Alternativen',
  skip_meal: 'Ich esse nicht', save: 'Speichern', saved: 'Gespeichert', saving: 'Speichern…',
  status_todo: 'Offen', status_done: 'Erledigt', status_skip: 'Sie essen nicht',
  closes_in: 'Schließt in', opens_at: 'Öffnet um', closed: 'Bestellung geschlossen', not_open: 'Noch nicht geöffnet',
  allergies_title: 'Allergien und Unverträglichkeiten',
  allergies_hint: 'Wählen Sie Ihre Allergien und schreiben Sie weitere Unverträglichkeiten: die Küche sieht sie.',
  other_notes: 'Weitere Unverträglichkeiten oder Hinweise', warn_allergen: 'Achtung, dieses Gericht enthält',
  no_meals: 'Derzeit gibt es keine Mahlzeiten zu bestellen.', err_closed: 'Die Bestellung für diese Mahlzeit ist geschlossen.',
  err_generic: 'Etwas ist schiefgelaufen. Bitte erneut versuchen.', err_empty: 'Wählen Sie mindestens ein Gericht oder drücken Sie "Ich esse nicht".',
  none: 'Keines', on: 'am',
};

export type Dict = typeof it;
export const DICTS: Record<Lang, Dict> = { it, en, de };
export function dictFor(lang: Lang): Dict { return DICTS[lang]; }
