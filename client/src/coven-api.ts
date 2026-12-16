import { call } from './api.ts';

export type Holiday = { date: string; name: string; kind: 'sabbat' | 'esbat' | 'pagan' | 'federal' | 'military' | 'observance'; note: string };
export type Reading = { id: string; name: string; role: 'warlord' | 'witch'; sun: string | null; glyph: string; headline: string; aspect: string; energy: string; focus: string; caution: string; mantra: string; lucky: string; note?: string };
export type OmenSummary = {
  day: string;
  weekday: { name: string; planet: string; glyph: string; colors: string[]; good: string };
  moon: { name: string; glyph: string; illumination: number; sign: string; waxing: boolean };
  rating: 'strong' | 'steady' | 'careful' | 'rest';
  flags: string[]; voidOfCourse: boolean; mercuryRetrograde: boolean;
  goodFor: string[]; avoid: string[];
  today: { name: string; kind: Holiday['kind'] }[];
  next: { name: string; kind: Holiday['kind']; date: string } | null;
  spirit?: SpiritBrief;
  readings: Pick<Reading, 'id' | 'name' | 'role' | 'sun' | 'glyph' | 'headline' | 'energy'>[];
  restock: number;
};
export type SourceRef = { id: string; text: string };
export type Spirit = {
  planet: string;
  spirit: { name: string; tradition: string; domain: string; link: 'day-name' | 'classical' | 'thematic'; linkNote: string; sources: SourceRef[] };
  others: { name: string; tradition: string; link: string }[];
  element: { key: 'earth' | 'air' | 'fire' | 'water' | 'spirit'; because: string; name: string; sigil: string; direction: string; colors: string[]; tool: string; signs: string[]; quality: string; herbs: string[]; stones: string[]; practice: string; note: string; sources: SourceRef[] };
  tradition: { id: string; name: string; where: string; line: string; caveat: string; sources: SourceRef[] };
  deity: { name: string; tradition: string; domain: string; note: string; sources: SourceRef[] };
  day: { colors: string[]; crystals: string[]; herbs: string[]; intent: string; sources: SourceRef[] };
};
export type SpiritBrief = { deity: string; deityTradition: string; name: string; tradition: string; element: string; elementKey: 'earth' | 'air' | 'fire' | 'water' | 'spirit'; sigil: string; planet: string; traditionName: string };
export type Wheel = { at: string; sun: number; moon: number; planets: { name: string; lon: number; retro: boolean }[] };
export type Omens = {
  day: string; today: string; zone: string;
  wheel: Wheel; spirit: Spirit;
  place: { name: string; lat: number; lon: number; elevation: number };
  good: {
    day: string;
    weekday: { day: string; planet: string; glyph: string; colors: string[]; good: string; herbs: string; crystals: string; candle: string; avoid: string; daddy: string; littleone: string };
    moon: { phaseAngle: number; illumination: number; name: string; glyph: string; waxing: boolean; sign: string; degree: number; next: { newMoon: string; fullMoon: string; firstQuarter: string; lastQuarter: string } };
    phase: { name: string; glyph: string; start: string; avoid: string; witch: string; warlord: string };
    moonSignGood: string;
    voc: { isVoid: boolean; lastAspect: string | null; until: string; moonSign: string; nextSign: string };
    mercury: { retrograde: boolean; from: string; to: string };
    holidays: Holiday[]; flags: string[]; goodFor: string[]; avoid: string[]; daddyMission: string; littleoneRite: string;
    rating: OmenSummary['rating'];
  };
  readings: Reading[];
  upcoming: Holiday[];
  times: { sunrise: string | null; sunset: string | null; moonrise: string | null; moonset: string | null };
  tonight: { at: string; planets: { name: string; alt: number; az: number }[]; dark: boolean };
};
export type SkyObject = { id: string; name: string; kind: 'star' | 'planet' | 'moon' | 'sun'; az: number; alt: number; mag: number };
export type Sky = { at: string; place: Omens['place']; darkSky: boolean; light: 'day' | 'twilight' | 'night'; objects: SkyObject[]; constellations: { name: string; lines: [string, string][] }[] };
export type ApoItem = { id: string; name: string; note: string | null; qty: string | null; low: boolean };
export type Apothecary = { sections: { section: string; items: ApoItem[] }[]; low: number; total: number; source?: 'skylight'; readAt?: string | null };

const post = <T,>(path: string, body: unknown) => call<T>(path, { method: 'POST', body: JSON.stringify(body) });
export const covenApi = {
  omens: (day?: string) => call<Omens>('/api/m/coven/omens' + (day ? '?day=' + encodeURIComponent(day) : '')),
  holidays: (from: string, to: string) => call<{ from: string; to: string; holidays: Holiday[] }>('/api/m/coven/holidays?from=' + from + '&to=' + to),
  sky: (at?: string) => call<Sky>('/api/m/coven/sky' + (at ? '?at=' + encodeURIComponent(at) : '')),
  apothecary: () => call<Apothecary>('/api/m/coven/apothecary'),
  addItem: (item: { section: string; name: string; note?: string; qty?: string }) => post<Apothecary>('/api/m/coven/apothecary', item),
  setLow: (id: string, low: boolean) => post<Apothecary>('/api/m/coven/apothecary/' + encodeURIComponent(id) + '/low', { low }),
  removeItem: (id: string) => call<Apothecary>('/api/m/coven/apothecary/' + encodeURIComponent(id), { method: 'DELETE' }),
};
