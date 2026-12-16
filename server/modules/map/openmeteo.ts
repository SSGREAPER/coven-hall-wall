/**
 * Real weather for the wall, free and keyless, from Open-Meteo (open-meteo.com, free for non-commercial use).
 * Used only while no Home Assistant weather entity is configured; the reading is cached for 20 minutes and refreshed in
 * the background, so a panel read never waits on the network. If the service cannot be reached the wall shows no weather.
 */
import type { WeatherView } from './weather.ts';
import { covenConfig } from '../coven/config.ts';
import { houseTimeZone } from '../calendar/time.ts';

const EVERY_MS = 20 * 60_000;
const RETRY_MS = 5 * 60_000;
const STALE_MS = 3 * 60 * 60_000;

let held: WeatherView | null = null;
let heldAt = 0;
let triedAt = 0;
let busy = false;

/** WMO weather code -> the Home Assistant condition words the wall already draws. */
export function conditionOf(code: number, day: boolean): string {
  if (code === 0) return day ? 'sunny' : 'clear-night';
  if (code === 1 || code === 2) return day ? 'partlycloudy' : 'clear-night';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 51 && code <= 57) || (code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return code === 65 || code === 82 ? 'pouring' : 'rainy';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snowy';
  if (code >= 95) return code >= 96 ? 'lightning-rainy' : 'lightning';
  return 'cloudy';
}

async function refresh(): Promise<void> {
  busy = true; triedAt = Date.now();
  try {
    const { lat, lon } = covenConfig().place;
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon
      + '&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min'
      + '&temperature_unit=fahrenheit&timezone=' + encodeURIComponent(houseTimeZone()) + '&forecast_days=7';
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error('open-meteo ' + res.status);
    const j = await res.json() as { current?: { time?: string; temperature_2m?: number; weather_code?: number; is_day?: number }; daily?: { time?: string[]; weather_code?: number[]; temperature_2m_max?: number[]; temperature_2m_min?: number[] } };
    const c = j.current, d = j.daily;
    if (!c || typeof c.temperature_2m !== 'number' || typeof c.weather_code !== 'number') throw new Error('open-meteo: no current reading');
    const forecast = (d?.time ?? []).map((day, i) => ({
      day, condition: conditionOf(d!.weather_code?.[i] ?? 3, true),
      high: typeof d!.temperature_2m_max?.[i] === 'number' ? Math.round(d!.temperature_2m_max![i]!) : null,
      low: typeof d!.temperature_2m_min?.[i] === 'number' ? Math.round(d!.temperature_2m_min![i]!) : null,
    }));
    held = { now: { condition: conditionOf(c.weather_code, c.is_day !== 0), temperature: Math.round(c.temperature_2m), unit: '°F', observed_at: new Date().toISOString(), stale: false }, forecast, forecast_at: new Date().toISOString() };
    heldAt = Date.now();
  } catch { /* keep what we hold; the stale check below decides */ }
  finally { busy = false; }
}

/** The wall's weather from Open-Meteo, or undefined while nothing has been read yet. */
export function openMeteoWeather(): WeatherView | undefined {
  const now = Date.now();
  if (!busy && now - heldAt > EVERY_MS && now - triedAt > (held ? EVERY_MS : RETRY_MS)) void refresh();
  if (!held || now - heldAt > STALE_MS) return undefined;
  return held;
}
