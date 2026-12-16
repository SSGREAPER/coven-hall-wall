/**
 * GOOD DAYS: what each day is good for, from the planetary ruler of the weekday, the Moon's phase and sign,
 * void-of-course Moon and Mercury retrograde. All computed locally.
 */
import * as A from 'astronomy-engine';
import { startOfDay } from '../calendar/time.ts';
import { DAY_LORE, MOON_SIGN_GOOD, PHASE_LORE, type DayLore } from './lore.ts';
import { holidaysOfYear, type Holiday } from './holidays.ts';
import { moonInfo, phaseIndex, retroOf, voidOfCourse } from './sky.ts';

export type GoodDay = {
  day: string;
  weekday: DayLore;
  moon: ReturnType<typeof moonInfo>;
  phase: (typeof PHASE_LORE)[number];
  moonSignGood: string;
  voc: ReturnType<typeof voidOfCourse>;
  mercury: ReturnType<typeof retroOf>;
  holidays: Holiday[];
  flags: string[];
  goodFor: string[];
  avoid: string[];
  daddyMission: string;
  littleoneRite: string;
  rating: 'strong' | 'steady' | 'careful' | 'rest';
};

/** 'at' is the instant to read the sky at: now for today, local noon for any other day. */
export function goodDay(day: string, zone: string, at: Date): GoodDay {
  const wd = new Date(day + 'T12:00:00Z').getUTCDay();
  const weekday = DAY_LORE[wd]!;
  const moon = moonInfo(at);
  const phase = PHASE_LORE[phaseIndex(moon.phaseAngle)]!;
  const voc = voidOfCourse(at);
  const mercury = retroOf(A.Body.Mercury, at);
  const holidays = holidaysOfYear(+day.slice(0, 4), zone).filter((h) => h.date === day);
  const flags: string[] = [];
  if (voc.isVoid) flags.push('Void-of-course Moon until ' + new Date(voc.until).toISOString());
  if (mercury.retrograde) flags.push('Mercury retrograde');
  const goodFor = [weekday.good, phase.start, MOON_SIGN_GOOD[moon.sign]];
  const avoid = [weekday.avoid, phase.avoid];
  if (voc.isVoid) avoid.push('Starting new ventures, signing, buying big, or casting new workings (the Moon is void of course): rest, meditate, finish old tasks.');
  if (mercury.retrograde) avoid.push('Signing contracts, buying electronics, launching comms: Mercury is retrograde. Back up, review, reconnect, revisit.');
  const rating = voc.isVoid ? 'rest' : mercury.retrograde ? 'careful' : (wd === 2 || wd === 4 || phase.name === 'First Quarter' || phase.name === 'Full Moon') ? 'strong' : 'steady';
  return { day, weekday, moon, phase, moonSignGood: MOON_SIGN_GOOD[moon.sign], voc, mercury, holidays, flags, goodFor, avoid, daddyMission: weekday.daddy + ' ' + phase.warlord, littleoneRite: weekday.littleone + ' ' + phase.witch, rating };
}

export const noonOf = (day: string, zone: string) => new Date(startOfDay(day, zone) + 12 * 3600e3);
