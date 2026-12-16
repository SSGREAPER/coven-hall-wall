import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SIGNS, type Sign } from './lore.ts';
import { DEFAULT_PLACE, type Place } from './sky.ts';
import type { PersonSign } from './horoscope.ts';

export type CovenConfig = { place: Place; people: PersonSign[] };

const DEFAULT_PEOPLE: PersonSign[] = [
  { id: 'daddy', name: 'Daddy', sun: 'Aquarius', role: 'warlord' },
  { id: 'littleone', name: 'Little One', sun: null, role: 'witch' },
];

/** data/coven.config.json (or BURROW_COVEN_CONFIG): the place and the Sun signs. Re-read on every call, so edits apply live. */
export function covenConfig(): CovenConfig {
  const path = process.env.BURROW_COVEN_CONFIG?.trim() || join(import.meta.dir, '../../../data/coven.config.json');
  try {
    if (!existsSync(path)) return { place: DEFAULT_PLACE, people: DEFAULT_PEOPLE };
    const raw = JSON.parse(readFileSync(path, 'utf8')) as { place?: Partial<Place>; people?: Partial<PersonSign>[] };
    const place: Place = {
      name: String(raw.place?.name ?? DEFAULT_PLACE.name),
      lat: Number.isFinite(raw.place?.lat) ? Number(raw.place!.lat) : DEFAULT_PLACE.lat,
      lon: Number.isFinite(raw.place?.lon) ? Number(raw.place!.lon) : DEFAULT_PLACE.lon,
      elevation: Number.isFinite(raw.place?.elevation) ? Number(raw.place!.elevation) : DEFAULT_PLACE.elevation,
    };
    const people = (raw.people ?? DEFAULT_PEOPLE).map((p, i): PersonSign => {
      const sun = SIGNS.find((s) => s.toLowerCase() === String(p.sun ?? '').toLowerCase()) as Sign | undefined;
      return { id: String(p.id ?? 'p' + i), name: String(p.name ?? 'Friend'), sun: sun ?? null, role: p.role === 'witch' ? 'witch' : 'warlord' };
    });
    return { place, people };
  } catch {
    return { place: DEFAULT_PLACE, people: DEFAULT_PEOPLE };
  }
}
