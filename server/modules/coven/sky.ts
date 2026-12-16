/**
 * SKY: everything astronomical, computed locally with astronomy-engine (MIT). No network, no keys.
 */
import * as A from 'astronomy-engine';
import { SIGNS, PHASE_LORE, type Sign } from './lore.ts';

export type Place = { name: string; lat: number; lon: number; elevation: number };
export const DEFAULT_PLACE: Place = { name: 'Post Falls, ID', lat: 47.718, lon: -116.951, elevation: 650 };

const norm360 = (x: number) => ((x % 360) + 360) % 360;
const sgn180 = (x: number) => { const y = norm360(x); return y > 180 ? y - 360 : y; };
export const signOfLon = (lon: number): Sign => SIGNS[Math.floor(norm360(lon) / 30)]!;
export const degInSign = (lon: number) => norm360(lon) % 30;

const memo = new Map<string, unknown>();
function cached<T>(key: string, make: () => T): T {
  if (memo.has(key)) return memo.get(key) as T;
  const v = make();
  if (memo.size > 400) memo.clear();
  memo.set(key, v);
  return v;
}

export const moonLon = (t: Date) => A.EclipticGeoMoon(t).lon;
export const sunLon = (t: Date) => A.SunPosition(t).elon;
const PLANETS = [A.Body.Sun, A.Body.Mercury, A.Body.Venus, A.Body.Mars, A.Body.Jupiter, A.Body.Saturn] as const;
export function bodyLon(body: A.Body, t: Date): number {
  if (body === A.Body.Moon) return moonLon(t);
  if (body === A.Body.Sun) return sunLon(t);
  return A.Ecliptic(A.GeoVector(body, t, true)).elon;
}

export type MoonInfo = {
  phaseAngle: number; illumination: number; name: string; glyph: string; waxing: boolean;
  sign: Sign; degree: number; lon: number;
  next: { newMoon: string; fullMoon: string; firstQuarter: string; lastQuarter: string };
};
/** 0 New · 1 Waxing Crescent · 2 First Quarter · 3 Waxing Gibbous · 4 Full · 5 Waning Gibbous · 6 Last Quarter · 7 Waning Crescent. The four principal phases get about a day either side of the exact moment. */
export function phaseIndex(angle: number): number {
  const a = norm360(angle);
  for (let k = 0; k < 4; k++) { const d = Math.abs(sgn180(a - k * 90)); if (d <= 12) return k * 2; }
  return Math.floor(a / 90) * 2 + 1;
}
export function moonInfo(at: Date): MoonInfo {
  const angle = A.MoonPhase(at);
  const lon = moonLon(at);
  const lore = PHASE_LORE[phaseIndex(angle)]!;
  const iso = (t: A.AstroTime | null) => (t ? t.date.toISOString() : '');
  return {
    phaseAngle: angle,
    illumination: A.Illumination(A.Body.Moon, at).phase_fraction,
    name: lore.name, glyph: lore.glyph, waxing: angle < 180,
    sign: signOfLon(lon), degree: Math.floor(degInSign(lon)), lon,
    next: {
      newMoon: iso(A.SearchMoonPhase(0, at, 40)), fullMoon: iso(A.SearchMoonPhase(180, at, 40)),
      firstQuarter: iso(A.SearchMoonPhase(90, at, 40)), lastQuarter: iso(A.SearchMoonPhase(270, at, 40)),
    },
  };
}

/** Full and new moons in a calendar year (UTC instants). */
export function moonPhasesOfYear(year: number): { kind: 'full' | 'new'; at: Date }[] {
  return cached('mp' + year, () => {
    const out: { kind: 'full' | 'new'; at: Date }[] = [];
    for (const [kind, deg] of [['full', 180], ['new', 0]] as const) {
      let t: A.AstroTime | null = A.SearchMoonPhase(deg, new Date(Date.UTC(year - 1, 11, 20)), 40);
      while (t && t.date.getUTCFullYear() <= year + 0) {
        if (t.date.getUTCFullYear() === year || t.date.getUTCMonth() === 11 || t.date.getUTCMonth() === 0) out.push({ kind, at: t.date });
        t = A.SearchMoonPhase(deg, new Date(t.date.getTime() + 20 * 864e5), 40);
        if (t && t.date.getUTCFullYear() > year + 1) break;
      }
    }
    return out.filter((m) => m.at.getUTCFullYear() >= year - 1 && m.at.getUTCFullYear() <= year + 1).sort((a, b) => +a.at - +b.at);
  });
}

export function seasonsOf(year: number) {
  return cached('se' + year, () => { const s = A.Seasons(year); return { ostara: s.mar_equinox.date, litha: s.jun_solstice.date, mabon: s.sep_equinox.date, yule: s.dec_solstice.date }; });
}

export type Voc = { isVoid: boolean; since: string | null; until: string; moonSign: Sign; nextSign: Sign; lastAspect: string | null };
/** Void-of-course Moon: from the Moon's last major (Ptolemaic) aspect to the Sun or a classical planet until it changes sign. */
export function voidOfCourse(at: Date): Voc {
  const key = 'voc' + Math.floor(at.getTime() / 600000);
  return cached(key, () => {
    const STEP = 30 * 60e3, now = at.getTime();
    const sign0 = Math.floor(moonLon(at) / 30);
    let end = now; while (Math.floor(moonLon(new Date(end)) / 30) === sign0 && end < now + 4 * 864e5) end += STEP;
    let start = now; while (Math.floor(moonLon(new Date(start)) / 30) === sign0 && start > now - 4 * 864e5) start -= STEP;
    const ASPECTS = [0, 60, 90, 120, 180];
    let last: number | null = null;
    let prev: number[] | null = null; let prevT = start;
    for (let t = start; t <= end; t += STEP) {
      const m = moonLon(new Date(t));
      const cur: number[] = [];
      for (const b of PLANETS) for (const a of ASPECTS) cur.push(sgn180(m - bodyLon(b, new Date(t)) - a));
      if (prev) cur.forEach((d, i) => { const p = prev![i]!; if (Math.abs(d) < 20 && Math.abs(p) < 20 && Math.sign(d) !== Math.sign(p)) { const f = Math.abs(p) / (Math.abs(p) + Math.abs(d) || 1); last = prevT + f * STEP; } });
      prev = cur; prevT = t;
    }
    const lastAt = last as number | null;
    const isVoid = lastAt !== null && now >= lastAt && now < end;
    return { isVoid, since: lastAt ? new Date(lastAt).toISOString() : null, lastAspect: lastAt ? new Date(lastAt).toISOString() : null, until: new Date(end).toISOString(), moonSign: SIGNS[sign0]!, nextSign: SIGNS[(sign0 + 1) % 12]! };
  });
}

export type Retro = { retrograde: boolean; from: string; to: string };
const dLon = (b: A.Body, t: number) => sgn180(bodyLon(b, new Date(t + 3600e3)) - bodyLon(b, new Date(t)));
/** Whether a planet is retrograde at 'at', and the window (station to station) it is in or next enters. */
export function retroOf(body: A.Body, at: Date): Retro {
  return cached('rx' + body + Math.floor(at.getTime() / 864e5), () => {
    const DAY = 864e5, now = at.getTime();
    const retroNow = dLon(body, now) < 0;
    const findFlip = (from: number, dir: 1 | -1, want: boolean): number => {
      let t = from; for (let i = 0; i < 420; i++) { t += dir * DAY; if ((dLon(body, t) < 0) === want) { let lo = t - dir * DAY, hi = t; for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (((dLon(body, mid) < 0) === want) === (dir === 1)) hi = mid; else lo = mid; } return hi; } }
      return from;
    };
    if (retroNow) {
      const s = findFlip(now, -1, false); const e = findFlip(now, 1, false);
      return { retrograde: true, from: new Date(s).toISOString(), to: new Date(e).toISOString() };
    }
    const s = findFlip(now, 1, true); const e = findFlip(s + DAY, 1, false);
    return { retrograde: false, from: new Date(s).toISOString(), to: new Date(e).toISOString() };
  });
}

export const observerOf = (p: Place) => new A.Observer(p.lat, p.lon, p.elevation);

export function sunMoonTimes(p: Place, from: Date) {
  const o = observerOf(p);
  const f = (b: A.Body, d: 1 | -1) => A.SearchRiseSet(b, o, d, from, 1.2)?.date.toISOString() ?? null;
  return { sunrise: f(A.Body.Sun, 1), sunset: f(A.Body.Sun, -1), moonrise: f(A.Body.Moon, 1), moonset: f(A.Body.Moon, -1) };
}

type StarDef = { id: string; name: string; ra: number; dec: number; mag: number };
export const STARS: StarDef[] = [
  ['sirius','Sirius',6.752,-16.716,-1.46],['arcturus','Arcturus',14.261,19.182,-0.05],['vega','Vega',18.616,38.784,0.03],['capella','Capella',5.278,45.998,0.08],
  ['rigel','Rigel',5.242,-8.202,0.13],['procyon','Procyon',7.655,5.225,0.34],['betelgeuse','Betelgeuse',5.919,7.407,0.5],['altair','Altair',19.846,8.868,0.76],
  ['aldebaran','Aldebaran',4.599,16.509,0.85],['antares','Antares',16.49,-26.432,1.06],['spica','Spica',13.42,-11.161,0.98],['pollux','Pollux',7.755,28.026,1.14],
  ['fomalhaut','Fomalhaut',22.961,-29.622,1.16],['deneb','Deneb',20.69,45.28,1.25],['regulus','Regulus',10.139,11.967,1.35],['castor','Castor',7.577,31.888,1.58],
  ['bellatrix','Bellatrix',5.419,6.35,1.64],['elnath','Elnath',5.438,28.608,1.65],['alnilam','Alnilam',5.603,-1.202,1.69],['alnitak','Alnitak',5.679,-1.943,1.74],
  ['mintaka','Mintaka',5.533,-0.299,2.23],['saiph','Saiph',5.796,-9.67,2.06],['meissa','Meissa',5.585,9.934,3.4],
  ['dubhe','Dubhe',11.062,61.751,1.79],['merak','Merak',11.031,56.382,2.37],['phecda','Phecda',11.897,53.695,2.44],['megrez','Megrez',12.257,57.033,3.31],
  ['alioth','Alioth',12.9,55.96,1.77],['mizar','Mizar',13.399,54.925,2.04],['alkaid','Alkaid',13.792,49.313,1.86],['polaris','Polaris',2.53,89.264,1.98],
  ['kochab','Kochab',14.845,74.156,2.08],['pherkad','Pherkad',15.345,71.834,3.0],
  ['schedar','Schedar',0.675,56.537,2.24],['caph','Caph',0.153,59.15,2.27],['gcas','Navi',0.945,60.717,2.47],['ruchbah','Ruchbah',1.43,60.235,2.68],['segin','Segin',1.907,63.67,3.37],
  ['sadr','Sadr',20.37,40.257,2.23],['gienah','Gienah',20.77,33.97,2.46],['dcyg','Fawaris',19.75,45.131,2.87],['albireo','Albireo',19.512,27.96,3.18],
  ['sheliak','Sheliak',18.835,33.363,3.5],['sulafat','Sulafat',18.982,32.69,3.25],['dlyr','Delta Lyr',18.908,36.899,4.2],['zlyr','Zeta Lyr',18.746,37.605,4.3],
  ['denebola','Denebola',11.818,14.572,2.14],['algieba','Algieba',10.333,19.842,2.28],['zosma','Zosma',11.235,20.524,2.56],['etaleo','Eta Leo',10.122,16.763,3.5],
  ['zleo','Adhafera',10.278,23.417,3.4],['muleo','Rasalas',9.879,26.007,3.9],['eleo','Ras Elased',9.764,23.774,3.0],
  ['alpheratz','Alpheratz',0.14,29.091,2.06],['scheat','Scheat',23.063,28.083,2.42],['markab','Markab',23.079,15.205,2.49],['algenib','Algenib',0.22,15.184,2.83],
  ['mirach','Mirach',1.162,35.621,2.05],['almach','Almach',2.065,42.33,2.1],['hamal','Hamal',2.12,23.462,2.0],
  ['menkalinan','Menkalinan',5.992,44.947,1.9],['alhena','Alhena',6.629,16.399,1.93],['mebsuta','Mebsuta',6.732,25.131,3.0],['tejat','Tejat',6.383,22.514,2.9],
  ['rasalhague','Rasalhague',17.582,12.56,2.08],['eltanin','Eltanin',17.943,51.489,2.2],['rastaban','Rastaban',17.507,52.301,2.8],
  ['mirfak','Mirfak',3.405,49.861,1.8],['algol','Algol',3.136,40.956,2.1],['alcyone','Pleiades',3.79,24.105,2.87],
  ['ztau','Tianguan',5.627,21.143,3.0],['hyadum','Hyadum',4.33,15.627,3.6],['etau','Ain',4.477,19.18,3.5],
  ['izar','Izar',14.75,27.074,2.7],['nekkar','Nekkar',15.032,40.39,3.5],['seginus','Seginus',14.535,38.308,3.0],['muphrid','Muphrid',13.911,18.398,2.7],
  ['alphecca','Alphecca',15.578,26.715,2.2],
].map(([id, name, ra, dec, mag]) => ({ id, name, ra, dec, mag }) as StarDef);

/** Simplified constellation stick figures (pairs of star ids). */
export const CONSTELLATIONS: { name: string; lines: [string, string][] }[] = [
  { name: 'Orion', lines: [['meissa','betelgeuse'],['meissa','bellatrix'],['betelgeuse','alnitak'],['bellatrix','mintaka'],['alnitak','alnilam'],['alnilam','mintaka'],['alnitak','saiph'],['mintaka','rigel']] },
  { name: 'Big Dipper', lines: [['dubhe','merak'],['merak','phecda'],['phecda','megrez'],['megrez','dubhe'],['megrez','alioth'],['alioth','mizar'],['mizar','alkaid']] },
  { name: 'Little Dipper', lines: [['polaris','kochab'],['kochab','pherkad']] },
  { name: 'Cassiopeia', lines: [['caph','schedar'],['schedar','gcas'],['gcas','ruchbah'],['ruchbah','segin']] },
  { name: 'Cygnus', lines: [['deneb','sadr'],['sadr','albireo'],['dcyg','sadr'],['sadr','gienah']] },
  { name: 'Lyra', lines: [['vega','zlyr'],['zlyr','dlyr'],['dlyr','sulafat'],['sulafat','sheliak'],['sheliak','zlyr']] },
  { name: 'Leo', lines: [['regulus','etaleo'],['etaleo','algieba'],['algieba','zleo'],['zleo','muleo'],['muleo','eleo'],['eleo','regulus'],['algieba','zosma'],['zosma','denebola'],['regulus','denebola']] },
  { name: 'Gemini', lines: [['castor','mebsuta'],['mebsuta','tejat'],['pollux','alhena']] },
  { name: 'Taurus', lines: [['aldebaran','hyadum'],['hyadum','etau'],['aldebaran','ztau'],['aldebaran','elnath']] },
  { name: 'Pegasus', lines: [['alpheratz','scheat'],['scheat','markab'],['markab','algenib'],['algenib','alpheratz'],['alpheratz','mirach'],['mirach','almach']] },
  { name: 'Auriga', lines: [['capella','menkalinan'],['menkalinan','elnath']] },
  { name: 'Boötes', lines: [['arcturus','izar'],['izar','nekkar'],['nekkar','seginus'],['seginus','arcturus'],['arcturus','muphrid']] },
  { name: 'Summer Triangle', lines: [['vega','altair'],['altair','deneb'],['deneb','vega']] },
];

export type SkyObject = { id: string; name: string; kind: 'star' | 'planet' | 'moon' | 'sun'; az: number; alt: number; mag: number };
export function skyAt(p: Place, at: Date) {
  const o = observerOf(p);
  const objs: SkyObject[] = [];
  const horizon = (ra: number, dec: number) => { const h = A.Horizon(at, o, ra, dec, 'normal'); return { az: h.azimuth, alt: h.altitude }; };
  for (const s of STARS) { const h = horizon(s.ra, s.dec); objs.push({ id: s.id, name: s.name, kind: 'star', mag: s.mag, ...h }); }
  const bodies: [A.Body, string, SkyObject['kind'], number][] = [
    [A.Body.Sun, 'Sun', 'sun', -26], [A.Body.Moon, 'Moon', 'moon', -12], [A.Body.Mercury, 'Mercury', 'planet', 0], [A.Body.Venus, 'Venus', 'planet', -4],
    [A.Body.Mars, 'Mars', 'planet', 0.5], [A.Body.Jupiter, 'Jupiter', 'planet', -2], [A.Body.Saturn, 'Saturn', 'planet', 0.8],
  ];
  for (const [b, name, kind, mag] of bodies) { const eq = A.Equator(b, at, o, true, true); const h = horizon(eq.ra, eq.dec); objs.push({ id: name.toLowerCase(), name, kind, mag, ...h }); }
  const sun = objs.find((x) => x.id === 'sun')!;
  const dark = sun.alt < -6;
  const twilight = sun.alt < 0 ? (sun.alt < -12 ? 'night' : 'twilight') : 'day';
  return { at: at.toISOString(), place: p, darkSky: dark, light: twilight, objects: objs.filter((x) => x.alt > -2 || x.kind === 'sun'), constellations: CONSTELLATIONS };
}

/** The planets worth stepping outside for around 9 pm: above the horizon and the Sun well down. */
export function tonightPlanets(p: Place, evening: Date) {
  const sky = skyAt(p, evening);
  return { at: sky.at, planets: sky.objects.filter((x) => x.kind === 'planet' && x.alt > 5).map((x) => ({ name: x.name, alt: Math.round(x.alt), az: Math.round(x.az) })), dark: sky.darkSky };
}

/** Ecliptic longitudes for the zodiac wheel: the Sun, the Moon and the five visible planets, with retrograde flags. */
export function wheelAt(t: Date) {
  const bodies: [string, A.Body][] = [['Mercury', A.Body.Mercury], ['Venus', A.Body.Venus], ['Mars', A.Body.Mars], ['Jupiter', A.Body.Jupiter], ['Saturn', A.Body.Saturn]];
  return {
    at: t.toISOString(),
    sun: norm360(sunLon(t)), moon: norm360(moonLon(t)),
    planets: bodies.map(([name, b]) => ({ name, lon: norm360(bodyLon(b, t)), retro: retroOf(b, t).retrograde })),
  };
}
