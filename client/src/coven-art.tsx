/**
 * Etched ornament for the Coven Hall: the triple-moon header motif, the zodiac wheel, element sigils, candles,
 * skull-and-key and seal corners. All inline SVG, no network, no images from anywhere.
 */
import { useEffect, useState, type ReactElement } from 'react';
import { covenApi } from './coven-api.ts';
import { MoonDisc } from './MoonDisc.tsx';

const SIGN_NAMES = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const SIGN_GLYPHS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
const PLANET_GLYPH: Record<string, string> = { Mercury: '☿', Venus: '♀', Mars: '♂', Jupiter: '♃', Saturn: '♄' };
/** The eight festivals sit at fixed Sun longitudes: 0 Ostara, then every 45 degrees. */
const SABBATS: [number, string][] = [[0, 'Ostara'], [45, 'Beltane'], [90, 'Litha'], [135, 'Lughnasadh'], [180, 'Mabon'], [225, 'Samhain'], [270, 'Yule'], [315, 'Imbolc']];
const TEXT = '\uFE0E'; // ask for the text (not emoji) form of a symbol

/** The triple moon: waxing crescent, the Moon as it is tonight, waning crescent. */
export function TripleMoon({ fraction, waxing, size = 40, label }: { fraction: number; waxing: boolean; size?: number; label?: string }) {
  return (
    <svg className="triple-moon" width={size * 3} height={size} viewBox="0 0 120 40" role="img" aria-label={label ?? 'Triple moon, tonight ' + Math.round(fraction * 100) + '% lit'}>
      <path d="M26 5 A15 15 0 0 0 26 35 A9 15 0 0 1 26 5 Z" className="tm-cres" />
      <path d="M94 5 A15 15 0 0 1 94 35 A9 15 0 0 0 94 5 Z" className="tm-cres" />
      <g transform="translate(40 0)"><MoonDisc fraction={fraction} waxing={waxing} size={40} /></g>
      <path d="M2 20 H18 M102 20 H118" className="tm-rule" />
    </svg>
  );
}

export type WheelData = { sun: number; moon: number; planets: { name: string; lon: number; retro: boolean }[] };
export type WheelMark = { sign: string | null; label: string; tone: string };

const pt = (r: number, lon: number): [number, number] => { const th = ((180 - lon) * Math.PI) / 180; return [300 + r * Math.cos(th), 300 - r * Math.sin(th)]; };
const arc = (r0: number, r1: number, a: number, b: number) => {
  const [x0, y0] = pt(r1, a), [x1, y1] = pt(r1, b), [x2, y2] = pt(r0, b), [x3, y3] = pt(r0, a);
  return 'M' + x0 + ' ' + y0 + ' A' + r1 + ' ' + r1 + ' 0 0 0 ' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2 + ' A' + r0 + ' ' + r0 + ' 0 0 1 ' + x3 + ' ' + y3 + ' Z';
};
const inSign = (lon: number) => SIGN_NAMES[Math.floor((((lon % 360) + 360) % 360) / 30)]!;

/** The next festival the Sun has not reached yet, and how many degrees away it is. */
export function nextSabbatByLon(sun: number) {
  for (const [lon, name] of SABBATS) if (lon > sun) return { name, lon, deg: lon - sun };
  return { name: 'Ostara', lon: 360, deg: 360 - sun };
}

/**
 * The engraved zodiac wheel with the real sky on it: sign ring with 0-359 degree ticks, the eight festivals at their
 * Sun longitudes, and the Sun, Moon and visible planets where they are right now (ecliptic longitude, computed on the server).
 */
export function ZodiacWheel({ wheel, moon, marks = [], size = 520 }: { wheel: WheelData; moon: { fraction: number; waxing: boolean }; marks?: WheelMark[]; size?: number }) {
  const ticks: ReactElement[] = [];
  for (let d = 0; d < 360; d += 5) {
    const major = d % 30 === 0, ten = d % 10 === 0;
    const [x0, y0] = pt(major ? 215 : 270, d), [x1, y1] = pt(ten ? 284 : 278, d);
    ticks.push(<line key={'t' + d} x1={x0} y1={y0} x2={x1} y2={y1} className={major ? 'zw-div' : 'zw-tick'} />);
  }
  const next = nextSabbatByLon(wheel.sun);
  const placed: { name: string; lon: number; r: number; retro: boolean }[] = [];
  [...wheel.planets].sort((a, b) => a.lon - b.lon).forEach((p) => {
    let r = 112; for (const q of placed) if (Math.abs(q.lon - p.lon) < 11 && Math.abs(q.r - r) < 18) r -= 20;
    placed.push({ name: p.name, lon: p.lon, r, retro: p.retro });
  });
  const star: ReactElement[] = [];
  for (let i = 0; i < 12; i++) { const [a, b] = pt(150, i * 30), [c, d] = pt(150, ((i + 5) % 12) * 30); star.push(<line key={'s' + i} x1={a} y1={b} x2={c} y2={d} className="zw-fine" />); }
  const pent: ReactElement[] = [];
  for (let i = 0; i < 5; i++) { const [a, b] = pt(46, 90 + i * 72), [c, d] = pt(46, 90 + ((i + 2) % 5) * 72); pent.push(<line key={'p' + i} x1={a} y1={b} x2={c} y2={d} className="zw-seal" />); }
  const [sx, sy] = pt(156, wheel.sun), [mx, my] = pt(134, wheel.moon);
  const sunSign = inSign(wheel.sun), moonSign = inSign(wheel.moon);
  const desc = 'Zodiac wheel. Sun ' + Math.floor(wheel.sun % 30) + ' degrees ' + sunSign + '. Moon ' + Math.floor(wheel.moon % 30) + ' degrees ' + moonSign + '. Next festival ' + next.name + ' in ' + Math.round(next.deg) + ' degrees of the Sun.';
  return (
    <svg className="zodiac-wheel" width="100%" style={{ maxWidth: size }} viewBox="0 0 600 600" role="img" aria-label={desc}>
      {marks.map((m, i) => { const k = m.sign ? SIGN_NAMES.indexOf(m.sign) : -1; return k < 0 ? null : <path key={'w' + i} d={arc(215, 270, k * 30, k * 30 + 30)} className="zw-mark" style={{ fill: m.tone }} />; })}
      <circle cx="300" cy="300" r="292" className="zw-ring" /><circle cx="300" cy="300" r="286" className="zw-fine" />
      <circle cx="300" cy="300" r="270" className="zw-ring" /><circle cx="300" cy="300" r="215" className="zw-ring" /><circle cx="300" cy="300" r="203" className="zw-fine" />
      {ticks}
      {SIGN_GLYPHS.map((g, i) => { const [x, y] = pt(243, i * 30 + 15); return <text key={g} x={x} y={y} className={'zw-glyph' + (SIGN_NAMES[i] === sunSign ? ' zw-now' : '')} textAnchor="middle" dominantBaseline="central">{g + TEXT}</text>; })}
      {star}
      <circle cx="300" cy="300" r="150" className="zw-fine" /><circle cx="300" cy="300" r="60" className="zw-ring" /><circle cx="300" cy="300" r="52" className="zw-fine" />
      {pent}
      {SABBATS.map(([lon, name]) => {
        const [a, b] = pt(203, lon), [c, d] = pt(190, lon), [lx, ly] = pt(177, lon), isNext = name === next.name;
        return <g key={name} className={isNext ? 'zw-sabbat zw-next' : 'zw-sabbat'}><line x1={a} y1={b} x2={c} y2={d} /><circle cx={c} cy={d} r={isNext ? 4 : 2.5} /><text x={lx} y={ly} textAnchor="middle" dominantBaseline="central">{name}</text></g>;
      })}
      {placed.map((p) => { const [x, y] = pt(p.r, p.lon); return <g key={p.name} className="zw-planet"><title>{p.name + (p.retro ? ' (retrograde)' : '')}</title><circle cx={x} cy={y} r="10" /><text x={x} y={y} textAnchor="middle" dominantBaseline="central">{PLANET_GLYPH[p.name] + TEXT}</text>{p.retro ? <text x={x + 12} y={y - 11} className="zw-r">R</text> : null}</g>; })}
      <g className="zw-sun"><circle cx={sx} cy={sy} r="13" /><circle cx={sx} cy={sy} r="4" /><title>{'Sun ' + Math.floor(wheel.sun % 30) + '° ' + sunSign}</title></g>
      <g transform={'translate(' + (mx - 14) + ' ' + (my - 14) + ')'}><title>{'Moon ' + Math.floor(wheel.moon % 30) + '° ' + moonSign}</title><MoonDisc fraction={moon.fraction} waxing={moon.waxing} size={28} /></g>
    </svg>
  );
}

export type ElementKey = 'earth' | 'air' | 'fire' | 'water' | 'spirit';
/** Alchemical triangles: fire up, water down, air up with a bar, earth down with a bar; spirit as a ringed pentagram. */
export function ElementSigil({ element, size = 36 }: { element: ElementKey; size?: number }) {
  const up = element === 'fire' || element === 'air', bar = element === 'air' || element === 'earth';
  return (
    <svg className={'element-sigil el-' + element} width={size} height={size} viewBox="0 0 40 40" role="img" aria-label={element + ' sigil'}>
      {element === 'spirit' ? (
        <g><circle cx="20" cy="20" r="16" /><path d="M20 5 L29.4 31.9 L5.6 15.6 L34.4 15.6 L10.6 31.9 Z" /></g>
      ) : (
        <g>
          <path d={up ? 'M20 5 L36 33 H4 Z' : 'M4 7 H36 L20 35 Z'} />
          {bar ? <path d={up ? 'M10.5 24 H29.5' : 'M10.5 16 H29.5'} /> : null}
        </g>
      )}
    </svg>
  );
}

/** A taper candle with a small flame that flickers. Motion lives in coven.css and stops under reduced-motion. */
export function Candle({ size = 44 }: { size?: number }) {
  return (
    <svg className="candle" width={size * 0.5} height={size} viewBox="0 0 20 40" aria-hidden="true">
      <path className="candle-flame" d="M10 2 C14 8 15 11 10 15 C5 11 6 8 10 2 Z" />
      <rect className="candle-body" x="6" y="15" width="8" height="21" rx="1" />
      <path className="candle-drip" d="M6 20 Q4 24 6 27 M14 22 Q16 26 14 30" />
      <rect className="candle-base" x="3" y="36" width="14" height="3" rx="1" />
    </svg>
  );
}

/** Warlord accent: a skull with a key crossed behind it. */
export function SkullKey({ size = 28 }: { size?: number }) {
  return (
    <svg className="skull-key" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <g className="sk-key"><circle cx="31" cy="9" r="4" /><path d="M28 12 L8 34 M12 30 L9 27 M16 26 L13 23" /></g>
      <path className="sk-skull" d="M20 6 C12 6 8 12 8 18 C8 22 10 24 12 25 V30 H28 V25 C30 24 32 22 32 18 C32 12 28 6 20 6 Z" />
      <circle className="sk-eye" cx="16" cy="19" r="3" /><circle className="sk-eye" cx="24" cy="19" r="3" />
      <path className="sk-nose" d="M20 22 L18.5 26 H21.5 Z M16 30 V26 M20 30 V27 M24 30 V26" />
    </svg>
  );
}

/** A divider: etched rule, small pentacle seal in the middle. */
export function SealDivider() {
  return (
    <svg className="seal-divider" viewBox="0 0 300 20" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <path d="M0 10 H128 M172 10 H300" className="sd-rule" />
      <circle cx="150" cy="10" r="7.5" className="sd-ring" />
      <path d="M150 3.2 L155.4 14.9 L142.6 7.4 H157.4 L144.6 14.9 Z" className="sd-star" />
      <circle cx="136" cy="10" r="1.4" className="sd-dot" /><circle cx="164" cy="10" r="1.4" className="sd-dot" />
    </svg>
  );
}

type MoonNow = { fraction: number; waxing: boolean };
let moonCache: { at: number; value: MoonNow } | null = null;
let moonAsk: Promise<void> | null = null;
/** Tonight's Moon from the server (real ephemeris), cached for 20 minutes across every Masthead on the page. */
export function useMoon(): MoonNow | null {
  const [m, setM] = useState<MoonNow | null>(moonCache?.value ?? null);
  useEffect(() => {
    if (moonCache && Date.now() - moonCache.at < 20 * 60e3) { setM(moonCache.value); return; }
    moonAsk ??= covenApi.omens().then((o) => { moonCache = { at: Date.now(), value: { fraction: o.good.moon.illumination, waxing: o.good.moon.waxing } }; }).catch(() => undefined).finally(() => { moonAsk = null; });
    let live = true; void moonAsk.then(() => { if (live && moonCache) setM(moonCache.value); });
    return () => { live = false; };
  }, []);
  return m;
}

/** The header motif: the triple moon with tonight's real phase in the middle. */
export function MoonMark({ size = 22 }: { size?: number }) {
  const m = useMoon();
  if (!m) return <span className="moon-mark" style={{ height: size }} aria-hidden="true" />;
  return <span className="moon-mark"><TripleMoon fraction={m.fraction} waxing={m.waxing} size={size} /></span>;
}
