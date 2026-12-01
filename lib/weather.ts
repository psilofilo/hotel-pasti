export type WeatherDay = { date: string; code: number; tmax: number; tmin: number; rain: number };
export type Weather = { temp: number; code: number; days: WeatherDay[] };

export async function getWeather(): Promise<Weather | null> {
  try {
    const url =
      'https://api.open-meteo.com/v1/forecast?latitude=44.1996&longitude=12.3961' +
      '&current=temperature_2m,weather_code' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      '&timezone=Europe%2FRome&forecast_days=5';
    const r = await fetch(url, { next: { revalidate: 1800 } });
    if (!r.ok) return null;
    const j = await r.json();
    return {
      temp: Math.round(j.current.temperature_2m),
      code: j.current.weather_code,
      days: j.daily.time.map((t: string, i: number) => ({
        date: t,
        code: j.daily.weather_code[i],
        tmax: Math.round(j.daily.temperature_2m_max[i]),
        tmin: Math.round(j.daily.temperature_2m_min[i]),
        rain: j.daily.precipitation_probability_max[i] ?? 0,
      })),
    };
  } catch {
    return null;
  }
}

const W = (icon: string, it: string, en: string, de: string, fr: string) => ({ icon, it, en, de, fr });
export function wmo(code: number, lang: string): { icon: string; label: string } {
  let x = W('☁️', 'Coperto', 'Overcast', 'Bedeckt', 'Couvert');
  if (code === 0) x = W('☀️', 'Sereno', 'Clear', 'Klar', 'Dégagé');
  else if (code <= 2) x = W('🌤️', 'Poco nuvoloso', 'Partly cloudy', 'Leicht bewölkt', 'Peu nuageux');
  else if (code === 3) x = W('☁️', 'Coperto', 'Overcast', 'Bedeckt', 'Couvert');
  else if (code <= 48) x = W('🌫️', 'Nebbia', 'Fog', 'Nebel', 'Brouillard');
  else if (code <= 57) x = W('🌦️', 'Pioggerella', 'Drizzle', 'Nieselregen', 'Bruine');
  else if (code <= 67) x = W('🌧️', 'Pioggia', 'Rain', 'Regen', 'Pluie');
  else if (code <= 77) x = W('❄️', 'Neve', 'Snow', 'Schnee', 'Neige');
  else if (code <= 82) x = W('🌦️', 'Rovesci', 'Showers', 'Schauer', 'Averses');
  else if (code <= 86) x = W('❄️', 'Nevischio', 'Snow showers', 'Schneeschauer', 'Averses de neige');
  else x = W('⛈️', 'Temporale', 'Thunderstorm', 'Gewitter', 'Orage');
  return { icon: x.icon, label: (x as any)[lang] || x.it };
}
