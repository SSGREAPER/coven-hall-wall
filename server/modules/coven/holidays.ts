/**
 * ALMANAC: every holiday the Coven Hall shows on its calendar, computed locally.
 * Sabbats (solstices/equinoxes from astronomy-engine), esbats (real full and new moons), other witch and pagan
 * observances, US federal holidays, and veteran / military days.
 */
import { dayOf, shiftDay } from '../calendar/time.ts';
import { moonPhasesOfYear, seasonsOf } from './sky.ts';

export type HolidayKind = 'sabbat' | 'esbat' | 'pagan' | 'federal' | 'military' | 'observance';
export type Holiday = { date: string; name: string; kind: HolidayKind; note: string };

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (y: number, m: number, d: number) => y + '-' + pad(m) + '-' + pad(d);
/** Date of the nth weekday (0 = Sunday) of a month; n = -1 is the last one. */
function nthWeekday(y: number, m: number, wd: number, n: number): string {
  if (n > 0) { const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); return ymd(y, m, 1 + ((wd - first + 7) % 7) + (n - 1) * 7); }
  const last = new Date(Date.UTC(y, m, 0)); const lastDay = last.getUTCDate();
  return ymd(y, m, lastDay - ((last.getUTCDay() - wd + 7) % 7));
}
/** Western Easter (anonymous Gregorian algorithm). */
function easter(y: number): string {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return ymd(y, month, day);
}

const FULL_MOON_NAMES = ['Wolf', 'Snow', 'Worm', 'Pink', 'Flower', 'Strawberry', 'Buck', 'Sturgeon', 'Corn', "Hunter's", 'Beaver', 'Cold'];
const FULL_MOON_NOTE = [
  'Protection and loyalty; the pack howls at the cold.', 'Rest, hearth and quiet strength.', 'The soil wakes; renewal and cleansing.', 'First blooms; love and growth.',
  'Abundance and fertility.', 'Sweetness and ripening.', 'Strength and power at its peak.', 'Gratitude and the first harvest.',
  'Gathering the harvest and the reckoning.', 'The hunt, provisions and preparing for the dark.', 'Securing the home before the freeze.', 'The longest nights; reflection and rest.',
];

export function holidaysOfYear(year: number, zone: string): Holiday[] {
  const out: Holiday[] = [];
  const add = (date: string, name: string, kind: HolidayKind, note: string) => { out.push({ date, name, kind, note }); };
  const local = (d: Date) => dayOf(d.getTime(), zone);

  // — Sabbats (Wheel of the Year) —
  const s = seasonsOf(year);
  add(local(s.ostara), 'Ostara (Spring Equinox)', 'sabbat', 'Balance of light and dark; new beginnings, seeds and eggs.');
  add(local(s.litha), 'Litha (Summer Solstice)', 'sabbat', 'The longest day; the Sun at full strength. Bonfires and protection.');
  add(local(s.mabon), 'Mabon (Autumn Equinox)', 'sabbat', 'Second harvest; balance, gratitude and the turn toward dark.');
  add(local(s.yule), 'Yule (Winter Solstice)', 'sabbat', 'The longest night; the Sun is reborn. Evergreen, candle and rest.');
  add(ymd(year, 2, 2), 'Imbolc', 'sabbat', 'First stirrings of spring; Brigid, hearth fire and purification.');
  add(ymd(year, 5, 1), 'Beltane', 'sabbat', 'Fire and fertility; the bright half of the year opens.');
  add(ymd(year, 8, 1), 'Lughnasadh (Lammas)', 'sabbat', 'First grain harvest; craft, sacrifice and games.');
  add(ymd(year, 10, 31), 'Samhain', 'sabbat', 'The witch\'s new year; the veil is thin. Honour the dead.');

  // — Esbats: real full and new moons —
  const phases = moonPhasesOfYear(year).filter((m) => local(m.at).startsWith(String(year)));
  const fullsByMonth = new Map<string, number>();
  const fulls = phases.filter((m) => m.kind === 'full');
  const equinox = +s.mabon;
  const near = [...fulls].sort((a, b) => Math.abs(+a.at - equinox) - Math.abs(+b.at - equinox))[0];
  const harvest = near && Math.abs(+near.at - equinox) < 16 * 864e5 ? near : undefined;
  for (const m of phases) {
    const day = local(m.at); const mi = +day.slice(5, 7) - 1;
    if (m.kind === 'full') {
      const key = day.slice(0, 7); const n = (fullsByMonth.get(key) ?? 0) + 1; fullsByMonth.set(key, n);
      const blue = n === 2;
      const name = blue ? 'Blue Moon' : harvest && m === harvest ? 'Harvest Moon' : FULL_MOON_NAMES[mi] + ' Moon';
      add(day, name + ' (Full Moon Esbat)', 'esbat', blue ? 'A second full moon in one month: rare, potent magic.' : (FULL_MOON_NOTE[mi] ?? '') + ' Charge crystals, scry, give thanks, release.');
    } else add(day, 'New Moon (Dark Moon Esbat)', 'esbat', 'Seeds and intentions; the dark of the Moon. Begin in secret.');
  }

  // — Other witch / pagan observances —
  add(ymd(year, 2, 15), 'Lupercalia', 'pagan', 'Old Roman purification and fertility festival.');
  add(ymd(year, 4, 30), 'Walpurgis Night', 'pagan', 'Witches\' night before Beltane; bonfires and protection.');
  add(ymd(year, 6, 23), 'Midsummer Eve', 'pagan', 'Herb-gathering night; St John\'s Eve fires.');
  add(ymd(year, 11, 2), 'Day of the Dead', 'pagan', 'Ancestor altars and remembrance.');
  add(ymd(year, 11, 30), 'Hecate\'s Night', 'pagan', 'Crossroads night of Hecate; offerings, banishing and divination.');
  add(ymd(year, 12, 17), 'Saturnalia', 'pagan', 'Roman midwinter feast of Saturn; gifts, candles, role reversals.');
  add(ymd(year, 12, 24), 'Yule Eve / Mother Night', 'pagan', 'Vigil of the long night.');

  // — US federal holidays —
  add(ymd(year, 1, 1), "New Year's Day", 'federal', 'Federal holiday.');
  add(nthWeekday(year, 1, 1, 3), 'Martin Luther King Jr. Day', 'federal', 'Federal holiday.');
  add(nthWeekday(year, 2, 1, 3), "Washington's Birthday (Presidents Day)", 'federal', 'Federal holiday.');
  add(nthWeekday(year, 5, 1, -1), 'Memorial Day', 'federal', 'Federal holiday: honouring the fallen. Flags to half-staff until noon.');
  add(ymd(year, 6, 19), 'Juneteenth', 'federal', 'Federal holiday.');
  add(ymd(year, 7, 4), 'Independence Day', 'federal', 'Federal holiday.');
  add(nthWeekday(year, 9, 1, 1), 'Labor Day', 'federal', 'Federal holiday.');
  add(nthWeekday(year, 10, 1, 2), "Columbus Day / Indigenous Peoples' Day", 'federal', 'Federal holiday.');
  add(ymd(year, 11, 11), 'Veterans Day', 'federal', 'Federal holiday honouring all who served. Daddy\'s day.');
  add(nthWeekday(year, 11, 4, 4), 'Thanksgiving', 'federal', 'Federal holiday.');
  add(ymd(year, 12, 25), 'Christmas Day', 'federal', 'Federal holiday.');
  add(ymd(year, 2, 14), "Valentine's Day", 'observance', '');
  add(nthWeekday(year, 5, 0, 2), "Mother's Day", 'observance', '');
  add(nthWeekday(year, 6, 0, 3), "Father's Day", 'observance', '');
  add(ymd(year, 10, 31), 'Halloween', 'observance', 'The public face of Samhain.');
  add(easter(year), 'Easter Sunday (Eostre season)', 'observance', 'Spring renewal; eggs and hares are sacred to Eostre.');

  // — Veteran and military days —
  add(ymd(year, 3, 25), 'Medal of Honor Day', 'military', 'Honouring recipients of the Medal of Honor.');
  add(ymd(year, 3, 29), "Vietnam War Veterans Day", 'military', 'National Vietnam War Veterans Day.');
  add(nthWeekday(year, 5, 6, 3), 'Armed Forces Day', 'military', 'Honours everyone serving in the US Armed Forces (third Saturday of May).');
  add(shiftDay(nthWeekday(year, 5, 0, 2), -2), 'Military Spouse Appreciation Day', 'military', 'Friday before Mother\'s Day.');
  add(ymd(year, 6, 6), 'D-Day Anniversary', 'military', 'Normandy landings, 1944.');
  add(ymd(year, 6, 12), 'Women Veterans Day', 'military', 'Honours women who served.');
  add(ymd(year, 6, 14), 'US Army Birthday / Flag Day', 'military', 'The Army was founded June 14, 1775.');
  add(ymd(year, 7, 27), 'Korean War Veterans Armistice Day', 'military', 'National Korean War Veterans Armistice Day.');
  add(ymd(year, 8, 4), 'Coast Guard Birthday', 'military', 'Founded August 4, 1790.');
  add(ymd(year, 8, 7), 'Purple Heart Day', 'military', 'Honours the wounded and the fallen. Daddy is a Purple Heart recipient.');
  add(ymd(year, 9, 11), 'Patriot Day', 'military', 'Remembering September 11.');
  add(ymd(year, 9, 18), 'Air Force Birthday', 'military', 'Founded September 18, 1947.');
  add(nthWeekday(year, 9, 5, 3), 'National POW/MIA Recognition Day', 'military', 'Third Friday of September.');
  add(nthWeekday(year, 9, 0, -1), 'Gold Star Mother\'s & Family Day', 'military', 'Last Sunday of September.');
  add(ymd(year, 10, 13), 'Navy Birthday', 'military', 'Founded October 13, 1775.');
  add(ymd(year, 11, 10), 'Marine Corps Birthday', 'military', 'Founded November 10, 1775.');
  add(ymd(year, 12, 7), 'Pearl Harbor Remembrance Day', 'military', 'National Pearl Harbor Remembrance Day.');
  add(ymd(year, 12, 13), 'National Guard Birthday', 'military', 'Founded December 13, 1636.');
  add(ymd(year, 12, 20), 'Space Force Birthday', 'military', 'Established December 20, 2019.');
  add(nthWeekday(year, 12, 6, 2), 'Wreaths Across America Day', 'military', 'Second Saturday of December.');

  // de-duplicate by date + name
  const seen = new Set<string>();
  return out.filter((h) => { const k = h.date + '|' + h.name; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.kind.localeCompare(b.kind)));
}

/** Holidays in [from, to] (inclusive house days), across year boundaries. */
export function holidaysBetween(from: string, to: string, zone: string): Holiday[] {
  const y0 = +from.slice(0, 4), y1 = +to.slice(0, 4);
  const all: Holiday[] = [];
  for (let y = y0; y <= y1; y++) all.push(...holidaysOfYear(y, zone));
  return all.filter((h) => h.date >= from && h.date <= to);
}
