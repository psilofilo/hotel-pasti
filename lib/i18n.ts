import { cookies, headers } from 'next/headers';

export type Lang = 'it' | 'en' | 'de' | 'fr';
export const LANGS: Lang[] = ['it', 'en', 'de', 'fr'];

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
  events: 'Eventi a Cesenatico', no_events: 'Nessun evento in programma durante il vostro soggiorno.',
  open_until: 'Gli ordini sono aperti fino alle', go_order: 'Scegliete i piatti',
  orders_info: 'Potete scegliere i piatti dalle 18:00 alle 22:00 del giorno prima.',
  lunch: 'Pranzo', dinner: 'Cena', first: 'Primi', second: 'Secondi',
  of_the_day: 'Piatti del giorno', always: 'Non vi convince nulla? Variazioni sempre disponibili',
  skip_meal: 'Non mangiamo', save: 'Salva', save_order: 'Salva ordine', saved: 'Salvato', saving: 'Salvataggio…',
  status_todo: 'Da compilare', status_done: 'Compilato', status_skip: 'Non mangiate',
  closes_in: 'Chiude tra', opens_at: 'Si apre alle', closed: 'Ordini chiusi', not_open: 'Non ancora aperti',
  allergies_title: 'Allergie e intolleranze',
  allergies_hint: 'Indicate le allergie e le intolleranze presenti in camera: la cucina le vedrà.',
  other_notes: 'Altre intolleranze o note', warn_allergen: 'Attenzione, in camera c\'è chi è allergico a',
  no_meals: 'Al momento non ci sono pasti da ordinare.', err_closed: 'Gli ordini per questo pasto sono chiusi.',
  err_generic: 'Qualcosa è andato storto. Riprova.', err_empty: 'Scegliete almeno un piatto oppure premete "Non mangiamo".',
  none: 'Nessuno', portions: 'porzioni', people_room: 'Persone in camera', err_too_many: 'Per ogni portata il totale non può superare il numero di persone in camera.', today_menu: 'Il vostro menu di oggi', no_order_today: 'Nessun ordine registrato', variation: 'variazione', guests_label: 'persone', qty_hint: 'Scegliete le porzioni: per i primi e per i secondi il totale (variazioni comprese) non può superare le persone in camera.',
};
const en: typeof it = {
  login_title: 'Sign in', login_sub: 'Enter your room number and the PIN you received at the reception.',
  room: 'Room', pin: 'PIN', enter: 'Enter', bad_login: 'Wrong room or PIN.',
  too_many: 'Too many attempts. Please try again in a few minutes.', logout: 'Sign out', home: 'Home', order: 'Order your meals',
  welcome: 'Welcome', weather: 'Weather in Cesenatico', now: 'Now', rain: 'rain',
  events: 'Events in Cesenatico', no_events: 'No events scheduled during your stay.',
  open_until: 'Orders are open until', go_order: 'Choose your dishes',
  orders_info: 'You can choose your dishes from 6 pm to 10 pm on the day before.',
  lunch: 'Lunch', dinner: 'Dinner', first: 'First courses', second: 'Second courses',
  of_the_day: 'Dishes of the day', always: 'Nothing for you? Always available alternatives',
  skip_meal: "We won't eat", save: 'Save', save_order: 'Save order', saved: 'Saved', saving: 'Saving…',
  status_todo: 'To do', status_done: 'Done', status_skip: "You won't eat",
  closes_in: 'Closes in', opens_at: 'Opens at', closed: 'Orders closed', not_open: 'Not open yet',
  allergies_title: 'Allergies and intolerances',
  allergies_hint: 'Tell us about allergies and intolerances in the room: the kitchen will see them.',
  other_notes: 'Other intolerances or notes', warn_allergen: 'Warning, someone in your room is allergic to',
  no_meals: 'There are no meals to order right now.', err_closed: 'Orders for this meal are closed.',
  err_generic: 'Something went wrong. Please try again.', err_empty: 'Choose at least one dish or press "We won\'t eat".',
  none: 'None', portions: 'portions', people_room: 'People in the room', err_too_many: 'For each course the total cannot exceed the number of people in the room.', today_menu: 'Your menu for today', no_order_today: 'No order registered', variation: 'variation', guests_label: 'people', qty_hint: 'Choose portions: for first and for second courses the total (variations included) cannot exceed the people in the room.',
};
const de: typeof it = {
  login_title: 'Anmelden', login_sub: 'Geben Sie Ihre Zimmernummer und die PIN von der Rezeption ein.',
  room: 'Zimmer', pin: 'PIN', enter: 'Weiter', bad_login: 'Zimmer oder PIN falsch.',
  too_many: 'Zu viele Versuche. Bitte in einigen Minuten erneut versuchen.', logout: 'Abmelden', home: 'Start', order: 'Mahlzeiten wählen',
  welcome: 'Willkommen', weather: 'Wetter in Cesenatico', now: 'Jetzt', rain: 'Regen',
  events: 'Veranstaltungen in Cesenatico', no_events: 'Während Ihres Aufenthalts sind keine Veranstaltungen geplant.',
  open_until: 'Bestellungen sind geöffnet bis', go_order: 'Gerichte auswählen',
  orders_info: 'Sie können Ihre Gerichte am Vortag von 18:00 bis 22:00 Uhr auswählen.',
  lunch: 'Mittagessen', dinner: 'Abendessen', first: 'Erste Gänge', second: 'Zweite Gänge',
  of_the_day: 'Gerichte des Tages', always: 'Nichts dabei? Immer verfügbare Alternativen',
  skip_meal: 'Wir essen nicht', save: 'Speichern', save_order: 'Bestellung speichern', saved: 'Gespeichert', saving: 'Speichern…',
  status_todo: 'Offen', status_done: 'Erledigt', status_skip: 'Sie essen nicht',
  closes_in: 'Schließt in', opens_at: 'Öffnet um', closed: 'Bestellung geschlossen', not_open: 'Noch nicht geöffnet',
  allergies_title: 'Allergien und Unverträglichkeiten',
  allergies_hint: 'Teilen Sie uns Allergien und Unverträglichkeiten im Zimmer mit: die Küche sieht sie.',
  other_notes: 'Weitere Unverträglichkeiten oder Hinweise', warn_allergen: 'Achtung, jemand im Zimmer ist allergisch gegen',
  no_meals: 'Derzeit gibt es keine Mahlzeiten zu bestellen.', err_closed: 'Die Bestellung für diese Mahlzeit ist geschlossen.',
  err_generic: 'Etwas ist schiefgelaufen. Bitte erneut versuchen.', err_empty: 'Wählen Sie mindestens ein Gericht oder drücken Sie "Wir essen nicht".',
  none: 'Keines', portions: 'Portionen', people_room: 'Personen im Zimmer', err_too_many: 'Pro Gang darf die Summe die Anzahl der Personen im Zimmer nicht überschreiten.', today_menu: 'Ihr Menü für heute', no_order_today: 'Keine Bestellung vorhanden', variation: 'Variante', guests_label: 'Personen', qty_hint: 'Wählen Sie die Portionen: pro Gang darf die Summe (Varianten inbegriffen) die Personen im Zimmer nicht überschreiten.',
};
const fr: typeof it = {
  login_title: 'Connexion', login_sub: 'Saisissez votre numéro de chambre et le code PIN reçu à la réception.',
  room: 'Chambre', pin: 'PIN', enter: 'Entrer', bad_login: 'Chambre ou PIN incorrect.',
  too_many: 'Trop de tentatives. Réessayez dans quelques minutes.', logout: 'Quitter', home: 'Accueil', order: 'Choisir les repas',
  welcome: 'Bienvenue', weather: 'La météo à Cesenatico', now: 'Maintenant', rain: 'pluie',
  events: 'Événements à Cesenatico', no_events: 'Aucun événement prévu pendant votre séjour.',
  open_until: 'Les commandes sont ouvertes jusqu\'à', go_order: 'Choisissez vos plats',
  orders_info: 'Vous pouvez choisir vos plats de 18h00 à 22h00 la veille.',
  lunch: 'Déjeuner', dinner: 'Dîner', first: 'Premiers plats', second: 'Seconds plats',
  of_the_day: 'Plats du jour', always: 'Rien ne vous convient ? Alternatives toujours disponibles',
  skip_meal: 'Nous ne mangeons pas', save: 'Enregistrer', save_order: 'Enregistrer la commande', saved: 'Enregistré', saving: 'Enregistrement…',
  status_todo: 'À remplir', status_done: 'Rempli', status_skip: 'Vous ne mangez pas',
  closes_in: 'Ferme dans', opens_at: 'Ouvre à', closed: 'Commandes fermées', not_open: 'Pas encore ouvert',
  allergies_title: 'Allergies et intolérances',
  allergies_hint: 'Indiquez les allergies et intolérances présentes dans la chambre : la cuisine les verra.',
  other_notes: 'Autres intolérances ou remarques', warn_allergen: 'Attention, quelqu\'un dans la chambre est allergique à',
  no_meals: 'Aucun repas à commander pour le moment.', err_closed: 'Les commandes pour ce repas sont fermées.',
  err_generic: 'Une erreur est survenue. Veuillez réessayer.', err_empty: 'Choisissez au moins un plat ou appuyez sur « Nous ne mangeons pas ».',
  none: 'Aucun', portions: 'portions', people_room: 'Personnes dans la chambre', err_too_many: 'Pour chaque plat, le total ne peut pas dépasser le nombre de personnes dans la chambre.', today_menu: 'Votre menu d\'aujourd\'hui', no_order_today: 'Aucune commande enregistrée', variation: 'variante', guests_label: 'personnes', qty_hint: 'Choisissez les portions : pour chaque plat, le total (variantes incluses) ne peut pas dépasser les personnes dans la chambre.',
};

export type Dict = typeof it;
export const DICTS: Record<Lang, Dict> = { it, en, de, fr };
export function dictFor(lang: Lang): Dict { return DICTS[lang]; }
