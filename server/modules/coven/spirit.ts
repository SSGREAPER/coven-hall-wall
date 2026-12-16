/**
 * Spirit of the day, the element of the day and the tradition spotlight, from the researched local JSON
 * (lore-spirit.json, every entry carries source ids). Nothing here is random and nothing is fetched.
 *   - Planetary ruler: the classical weekday ruler (Cafe Astrology / Agrippa).
 *   - Element of the day: the element of the Moon's zodiac sign (classical sign elements), so it is computed, not invented.
 *   - Spirit of the day: one of the weekday's spirits, rotating weekly. 'link' says how firm the tie is.
 *   - Tradition spotlight: one of twelve traditions by day of year.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ELEMENT, type Sign } from './lore.ts';

type Lore = ReturnType<typeof load>;
const load = () => JSON.parse(readFileSync(join(import.meta.dir, 'lore-spirit.json'), 'utf8')) as {
  sources: Record<string, string>;
  elements: Record<string, { name: string; sigil: string; direction: string; colors: string[]; tool: string; signs: string[]; quality: string; herbs: string[]; stones: string[]; practice: string; note: string; src: string[] }>;
  weekdays: Record<string, { planet: string; spirits: { name: string; tradition: string; domain: string; link: 'day-name' | 'classical' | 'thematic'; src: string[] }[] }>;
  traditions: { id: string; name: string; where: string; line: string; caveat: string; src: string[] }[];
};
let cache: Lore | null = null;
const lore = () => (cache ??= load());

const LINK_LABEL = { 'day-name': 'the weekday is named for this god', classical: 'ancient writers equated this god with the planet', thematic: 'a modern fit by domain, not an ancient equation' } as const;

export function spiritOfDay(day: string, moonSign: Sign) {
  const L = lore();
  const d = new Date(day + 'T12:00:00Z');
  const wd = d.getUTCDay();
  const dayNo = Math.floor(d.getTime() / 864e5);
  const w = L.weekdays[String(wd)]!;
  const weekNo = Math.floor((dayNo + 4) / 7); // weeks starting Sunday (1970-01-01 was a Thursday)
  const s = w.spirits[weekNo % w.spirits.length]!;
  const el = L.elements[ELEMENT[moonSign]]!;
  const tr = L.traditions[((dayNo % L.traditions.length) + L.traditions.length) % L.traditions.length]!;
  const cite = (ids: string[]) => ids.map((id) => ({ id, text: L.sources[id] ?? id }));
  return {
    planet: w.planet,
    spirit: { ...s, linkNote: LINK_LABEL[s.link], sources: cite(s.src) },
    others: w.spirits.filter((x) => x !== s).map((x) => ({ name: x.name, tradition: x.tradition, link: x.link })),
    element: { key: ELEMENT[moonSign], because: 'the Moon is in ' + moonSign, ...el, sources: cite(el.src) },
    tradition: { ...tr, sources: cite(tr.src) },
  };
}

/** The short form for the wall card. */
export function spiritBrief(day: string, moonSign: Sign) {
  const s = spiritOfDay(day, moonSign);
  return { name: s.spirit.name, tradition: s.spirit.tradition, element: s.element.name, elementKey: s.element.key, sigil: s.element.sigil, planet: s.planet, traditionName: s.tradition.name };
}
