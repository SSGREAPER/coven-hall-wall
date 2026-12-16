import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { covenApi, type Apothecary, type Holiday, type Omens, type Reading, type Sky } from '../coven-api.ts';
import { Masthead } from '../ui.tsx';
import { MoonDisc } from '../MoonDisc.tsx';
import { Candle, ElementSigil, SealDivider, SkullKey, ZodiacWheel, nextSabbatByLon, type WheelMark } from '../coven-art.tsx';
import { MemeOfDay } from '../memes.tsx';

type Tab = 'moon' | 'horoscope' | 'apothecary' | 'chart' | 'almanac';
const TABS: [Tab, string][] = [['moon', 'Moon & Stars'], ['horoscope', 'Horoscope'], ['apothecary', 'Apothecary'], ['chart', 'Star Chart'], ['almanac', 'Almanac']];
export const KIND_LABEL: Record<Holiday['kind'], string> = { sabbat: 'Sabbat', esbat: 'Esbat', pagan: 'Old rite', federal: 'Federal', military: 'Veteran / military', observance: 'Observance' };

const fmtDay = (day: string) => new Date(day + 'T12:00:00Z').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
const fmtTime = (iso: string | null, zone = undefined as string | undefined) => (iso ? new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZone: zone }) : '—');
const fmtStamp = (iso: string, zone?: string) => new Date(iso).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: zone });
const shift = (day: string, n: number) => new Date(new Date(day + 'T12:00:00Z').getTime() + n * 864e5).toISOString().slice(0, 10);

export function Coven({ who }: { who?: string }) {
  const [tab, setTab] = useState<Tab>('moon');
  const [day, setDay] = useState<string | undefined>(undefined);
  const [omens, setOmens] = useState<Omens | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const load = useCallback(() => { covenApi.omens(day).then((o) => { setOmens(o); setProblem(null); }).catch((e: unknown) => setProblem(e instanceof Error ? e.message : 'The omens did not answer.')); }, [day]);
  useEffect(load, [load]);
  return (
    <main className="coven-page">
      <div className="coven-candles" aria-hidden="true"><Candle /><Candle /></div>
      <Masthead title={<>Moon <span className="drop">&amp; Stars</span></>} sub={omens ? omens.place.name + ' · ' + fmtDay(omens.day) : 'reading the sky'} />
      <nav className="coven-tabs" aria-label="Moon and Stars sections">
        {TABS.map(([id, label]) => <button key={id} type="button" className="coven-tab" aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}
      </nav>
      {problem ? <p role="alert" className="coven-problem">{problem}</p> : null}
      {!omens ? <p role="status">Reading the sky…</p> : null}
      {omens && tab === 'moon' ? <MoonTab o={omens} onDay={setDay} who={who} /> : null}
      {omens && tab === 'horoscope' ? <HoroscopeTab o={omens} /> : null}
      {tab === 'apothecary' ? <ApothecaryTab /> : null}
      {omens && tab === 'chart' ? <ChartTab o={omens} /> : null}
      {omens && tab === 'almanac' ? <AlmanacTab o={omens} /> : null}
    </main>
  );
}

function MoonTab({ o, onDay, who }: { o: Omens; onDay: (d: string) => void; who?: string }) {
  const g = o.good; const m = g.moon;
  const full = fmtStamp(m.next.fullMoon, o.zone), neu = fmtStamp(m.next.newMoon, o.zone);
  return (
    <>
      <div className="coven-daybar">
        <button type="button" onClick={() => onDay(shift(o.day, -1))} aria-label="Previous day">‹</button>
        <button type="button" onClick={() => onDay(o.today)} disabled={o.day === o.today}>Today</button>
        <button type="button" onClick={() => onDay(shift(o.day, 1))} aria-label="Next day">›</button>
      </div>
      <section className="card coven-moon" aria-label="The Moon">
        <div className="coven-moon-glyph"><MoonDisc fraction={m.illumination} waxing={m.waxing} size={104} /></div>
        <div>
          <h2 className="label">{g.phase.name} · {Math.round(m.illumination * 100)}% lit</h2>
          <p className="coven-big">Moon in {m.sign} {m.degree}°</p>
          <p className="coven-quiet">Next full moon {full} · next new moon {neu}</p>
          <p className="coven-quiet">Sun ↑ {fmtTime(o.times.sunrise, o.zone)} ↓ {fmtTime(o.times.sunset, o.zone)} · Moon ↑ {fmtTime(o.times.moonrise, o.zone)} ↓ {fmtTime(o.times.moonset, o.zone)}</p>
        </div>
      </section>
      <SpiritCard o={o} />
      <section className="card coven-good" data-rating={g.rating} aria-label="Good days">
        <h2 className="label">{g.weekday.day} · {g.weekday.glyph} {g.weekday.planet}'s day · {g.rating === 'strong' ? 'strong day' : g.rating === 'rest' ? 'rest day' : g.rating === 'careful' ? 'go carefully' : 'steady day'}</h2>
        {g.flags.length ? <ul className="coven-flags">{g.voc.isVoid ? <li>Void-of-course Moon until {fmtStamp(g.voc.until, o.zone)}</li> : null}{g.mercury.retrograde ? <li>Mercury retrograde until {fmtStamp(g.mercury.to, o.zone)}</li> : null}</ul> : null}
        {!g.voc.isVoid ? <p className="coven-quiet">Moon goes void of course {g.voc.lastAspect ? 'after ' + fmtStamp(g.voc.lastAspect, o.zone) : 'soon'} until it enters {g.voc.nextSign} at {fmtStamp(g.voc.until, o.zone)}.</p> : null}
        {!g.mercury.retrograde ? <p className="coven-quiet">Next Mercury retrograde starts {fmtStamp(g.mercury.from, o.zone)}.</p> : null}
        <div className="coven-cols">
          <div><h3>Good for</h3><ul>{g.goodFor.map((x) => <li key={x}>{x}</li>)}</ul></div>
          <div><h3>Go easy on</h3><ul>{g.avoid.map((x) => <li key={x}>{x}</li>)}</ul></div>
        </div>
        <p className="coven-quiet">Colours: {g.weekday.colors.join(', ')} · candle {g.weekday.candle} · herbs {g.weekday.herbs} · stones {g.weekday.crystals}</p>
        <div className="coven-cols">
          <div className="coven-person" data-who="daddy"><h3><SkullKey size={22} /> Daddy's mission</h3><p>{g.daddyMission}</p></div>
          <div className="coven-person" data-who="littleone"><h3><span className="coven-crescent" aria-hidden="true" /> Little One's rite</h3><p>{g.littleoneRite}</p></div>
        </div>
      </section>
      <section className="card" aria-label="Today and soon">
        <h2 className="label">Holidays &amp; observances</h2>
        {g.holidays.length ? <ul className="coven-hol">{g.holidays.map((h) => <HolidayRow key={h.name} h={h} />)}</ul> : <p className="coven-quiet">Nothing on the calendar today.</p>}
        <h3>Coming up</h3>
        <ul className="coven-hol">{o.upcoming.filter((h) => h.date > o.day).slice(0, 6).map((h) => <HolidayRow key={h.date + h.name} h={h} showDate />)}</ul>
      </section>
      <MemeOfDay day={o.day} person={who} />
      <section className="card" aria-label="Tonight's sky">
        <h2 className="label">Tonight's sky · 9 pm</h2>
        <p>{o.tonight.planets.length ? 'Planets up: ' + o.tonight.planets.map((p) => p.name + ' (' + p.alt + '° high)').join(', ') : 'No bright planets well above the horizon at 9 pm.'}</p>
      </section>
    </>
  );
}

function HolidayRow({ h, showDate }: { h: Holiday; showDate?: boolean }) {
  return <li className="coven-hol-row" data-kind={h.kind}><span className="coven-kind">{KIND_LABEL[h.kind]}</span><b>{h.name}</b>{showDate ? <em>{fmtDay(h.date)}</em> : null}{h.note ? <span className="coven-quiet"> {h.note}</span> : null}</li>;
}

function ReadingCard({ r }: { r: Reading }) {
  return (
    <section className="card coven-reading" data-who={r.id} aria-label={r.name + "'s reading"}>
      <h2 className="label">{r.role === 'warlord' ? <SkullKey size={20} /> : <span className="coven-crescent" aria-hidden="true" />} {r.name} · {r.sun ?? 'sign not set'} {r.glyph}</h2>
      <p className="coven-big">{r.headline}</p>
      <p>{r.energy}</p>
      <p><b>Focus.</b> {r.focus}</p>
      <p><b>Careful.</b> {r.caution}</p>
      <p className="coven-quiet">Lucky: {r.lucky}</p>
      <p className="coven-mantra">“{r.mantra}”</p>
      {r.note ? <p className="coven-quiet">{r.note}</p> : null}
    </section>
  );
}
function wheelMarks(o: Omens): WheelMark[] {
  return o.readings.map((r) => ({ sign: r.sun, label: r.name, tone: r.role === 'warlord' ? 'var(--daddy-tone, #a31212)' : 'var(--littleone-tone, #c4506f)' }));
}
function WheelCard({ o, title }: { o: Omens; title: string }) {
  const m = o.good.moon; const n = nextSabbatByLon(o.wheel.sun);
  const sabbat = o.upcoming.find((h) => h.kind === 'sabbat' && h.date > o.day);
  return (
    <section className="card coven-wheelcard" aria-label={title}>
      <h2 className="label">{title}</h2>
      <ZodiacWheel wheel={o.wheel} moon={{ fraction: m.illumination, waxing: m.waxing }} marks={wheelMarks(o)} />
      <p className="coven-quiet">Sun {Math.floor(o.wheel.sun % 30)}° {['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'][Math.floor(o.wheel.sun / 30)]} · Moon {m.degree}° {m.sign}{o.wheel.planets.some((p) => p.retro) ? ' · retrograde: ' + o.wheel.planets.filter((p) => p.retro).map((p) => p.name).join(', ') : ''}</p>
      <p className="coven-quiet">Next festival: <b>{sabbat ? sabbat.name + ', ' + fmtDay(sabbat.date) : n.name}</b>. The wheel is the real sky right now, drawn by ecliptic longitude.</p>
    </section>
  );
}

function SpiritCard({ o }: { o: Omens }) {
  const s = o.spirit; const el = s.element; const g = s.deity;
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const sources = [...g.sources, ...s.spirit.sources, ...s.day.sources, ...el.sources, ...s.tradition.sources].filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i);
  return (
    <section className="card coven-spirit" data-element={el.key} aria-label="Deity, day, element and tradition">
      <h2 className="label">Deity of the day</h2>
      <p className="coven-big">{g.name} <span className="coven-quiet">· {g.tradition}</span></p>
      <p>{cap(g.domain)}.</p>
      <p className="coven-quiet">{g.note}</p>
      <SealDivider />
      <h3>{s.planet}'s day</h3>
      <p>{cap(s.day.intent)}. {s.spirit.name} ({s.spirit.tradition}): {s.spirit.linkNote}.</p>
      <p className="coven-quiet">Colours {s.day.colors.join(', ')} · crystals {s.day.crystals.join(', ')} · herbs {s.day.herbs.join(', ')}</p>
      <SealDivider />
      <div className="coven-element">
        <ElementSigil element={el.key} size={52} />
        <div>
          <h3>Element of the day: {el.name}</h3>
          <p className="coven-quiet">{cap(el.because)}.</p>
          <p>{el.practice}</p>
          <p className="coven-quiet">{el.direction} · {el.colors.join(', ')}{el.herbs.length ? ' · herbs ' + el.herbs.join(', ') : ''} · stones {el.stones.join(', ')}</p>
        </div>
      </div>
      <SealDivider />
      <h3>Tradition spotlight: {s.tradition.name}</h3>
      <p>{s.tradition.line}</p>
      <p className="coven-quiet">{s.tradition.where}. {s.tradition.caveat}</p>
      <details className="coven-sources"><summary>Sources</summary>
        <p className="coven-quiet">Herbs follow Scott Cunningham. Stones are modern convention, not ancient. Weekday rulers are the classical planetary week.</p>
        <ul>{sources.map((x) => <li key={x.id}>{x.text}</li>)}</ul>
      </details>
    </section>
  );
}

function HoroscopeTab({ o }: { o: Omens }) {
  return (
    <>
      <WheelCard o={o} title="The wheel tonight" />
      <div className="coven-reads">{o.readings.map((r) => <ReadingCard key={r.id} r={r} />)}</div>
      <p className="coven-quiet">Written on this machine from today's real Moon, planetary day and Mercury, set against each Sun sign. Read it as a nudge for the day. Signs live in data/coven.config.json.</p>
    </>
  );
}

function ApothecaryTab() {
  const [apo, setApo] = useState<Apothecary | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [section, setSection] = useState('Herbs');
  const [name, setName] = useState(''); const [note, setNote] = useState(''); const [qty, setQty] = useState('');
  const run = (p: Promise<Apothecary>) => p.then((a) => { setApo(a); setProblem(null); }).catch((e: unknown) => setProblem(e instanceof Error ? e.message : 'The apothecary did not answer.'));
  useEffect(() => { void run(covenApi.apothecary()); }, []);
  const submit = (e: FormEvent) => { e.preventDefault(); if (!name.trim()) return; void run(covenApi.addItem({ section, name, note, qty })).then(() => { setName(''); setNote(''); setQty(''); }); };
  return (
    <>
      {problem ? <p role="alert" className="coven-problem">{problem}</p> : null}
      {apo ? <p className="coven-quiet">{apo.total} items · {apo.low} to restock</p> : <p role="status">Opening the cabinet…</p>}
      {apo?.source === 'skylight' ? <p className="coven-quiet">From the Skylight lists Apothecary and Spell &amp; Ritual Supplies. Change them on the frame; the hall reads them again every five minutes.</p> : null}
      {apo?.source === 'skylight' ? null : <form className="card coven-apo-add" onSubmit={submit}>
        <h2 className="label">Add to the cabinet</h2>
        <select value={section} onChange={(e) => setSection(e.target.value)} aria-label="Section">{['Herbs', 'Oils & Resins', 'Crystals', 'Teas', 'Candles'].map((s) => <option key={s}>{s}</option>)}</select>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name (e.g. Vervain)" aria-label="Name" />
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Used for…" aria-label="Note" />
        <input value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Amount" aria-label="Amount" />
        <button type="submit" className="primary">Add</button>
      </form>}
      {apo?.sections.map((s) => (
        <section className="card coven-apo" key={s.section} aria-label={s.section}>
          <h2 className="label">{s.section}</h2>
          {s.items.length === 0 ? <p className="coven-quiet">Empty.</p> : <ul>{s.items.map((i) => (
            <li key={i.id} data-low={i.low ? 'true' : 'false'}>
              <span><b>{i.name}</b>{i.qty ? <em> · {i.qty}</em> : null}{i.note ? <small> {i.note}</small> : null}</span>
              {apo.source === 'skylight' ? (i.low ? <em className="coven-quiet">Needs restock</em> : null) : <>
              <button type="button" aria-pressed={i.low} onClick={() => void run(covenApi.setLow(i.id, !i.low))}>{i.low ? 'Needs restock' : 'Stocked'}</button>
              <button type="button" aria-label={'Remove ' + i.name} onClick={() => void run(covenApi.removeItem(i.id))}>✕</button></>}
            </li>))}</ul>}
        </section>
      ))}
    </>
  );
}

export function StarChart({ sky, size = 520 }: { sky: Sky; size?: number }) {
  const c = size / 2, R = c - 26;
  const pos = (az: number, alt: number) => { const r = R * (90 - Math.max(alt, 0)) / 90; const a = az * Math.PI / 180; return { x: c - r * Math.sin(a), y: c - r * Math.cos(a) }; };
  const byId = useMemo(() => new Map(sky.objects.map((o) => [o.id, o])), [sky]);
  return (
    <svg className="coven-chart" viewBox={'0 0 ' + size + ' ' + size} role="img" aria-label={'Sky over ' + sky.place.name}>
      <defs><radialGradient id="cvsky" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor={sky.light === 'day' ? '#3a1a1c' : '#160708'} /><stop offset="100%" stopColor="#050203" /></radialGradient></defs>
      <circle cx={c} cy={c} r={R} fill="url(#cvsky)" stroke="var(--line)" strokeWidth="2" />
      {[30, 60].map((alt) => <circle key={alt} cx={c} cy={c} r={R * (90 - alt) / 90} fill="none" stroke="var(--line-soft)" strokeDasharray="2 5" />)}
      <line x1={c} y1={c - R} x2={c} y2={c + R} stroke="var(--line-soft)" strokeDasharray="2 5" /><line x1={c - R} y1={c} x2={c + R} y2={c} stroke="var(--line-soft)" strokeDasharray="2 5" />
      {([['N', 0], ['E', 90], ['S', 180], ['W', 270]] as const).map(([l, az]) => { const p = pos(az, -4); return <text key={l} x={p.x} y={p.y + 5} textAnchor="middle" className="coven-chart-dir">{l}</text>; })}
      {sky.constellations.flatMap((k) => k.lines.map(([a, b], i) => { const A = byId.get(a), B = byId.get(b); if (!A || !B || A.alt < 0 || B.alt < 0) return null; const p = pos(A.az, A.alt), q = pos(B.az, B.alt); return <line key={k.name + i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} className="coven-chart-line" />; }))}
      {sky.objects.filter((o) => o.alt > 0).map((o) => {
        const p = pos(o.az, o.alt);
        const r = o.kind === 'sun' ? 9 : o.kind === 'moon' ? 8 : o.kind === 'planet' ? 4.5 : Math.max(1.2, 3.6 - o.mag * 0.9);
        const named = o.kind !== 'star' || o.mag < 1.8;
        return <g key={o.id} data-kind={o.kind}><circle cx={p.x} cy={p.y} r={r} className={'coven-obj coven-obj-' + o.kind} />{named ? <text x={p.x + r + 3} y={p.y + 4} className="coven-chart-label">{o.name}</text> : null}</g>;
      })}
    </svg>
  );
}
function ChartTab({ o }: { o: Omens }) {
  const [hours, setHours] = useState(0);
  const [sky, setSky] = useState<Sky | null>(null);
  useEffect(() => { const t = new Date(Date.now() + hours * 3600e3).toISOString(); covenApi.sky(t).then(setSky).catch(() => setSky(null)); }, [hours]);
  return (
    <>
    <WheelCard o={o} title="The zodiac wheel" />
    <section className="card coven-chartcard" aria-label="Star chart">
      <h2 className="label">Star chart · {sky ? sky.place.name : '…'}</h2>
      {sky ? <StarChart sky={sky} /> : <p role="status">Charting…</p>}
      <label className="coven-slider">Time: {hours === 0 ? 'now' : (hours > 0 ? '+' : '') + hours + ' h'} {sky ? '(' + fmtStamp(sky.at) + ')' : ''}
        <input type="range" min={-12} max={24} step={1} value={hours} onChange={(e) => setHours(Number(e.target.value))} /></label>
      <p className="coven-quiet">Looking straight up: the centre is overhead, the rim is the horizon, east is on the left. Bright stars, planets, Sun and Moon are computed live; constellation figures are simplified.</p>
    </section>
    </>
  );
}

function AlmanacTab({ o }: { o: Omens }) {
  const [filter, setFilter] = useState<'all' | Holiday['kind']>('all');
  const [rows, setRows] = useState<Holiday[]>(o.upcoming);
  useEffect(() => { covenApi.holidays(o.today, shift(o.today, 370)).then((r) => setRows(r.holidays)).catch(() => undefined); }, [o.today]);
  const shown = rows.filter((h) => filter === 'all' || h.kind === filter);
  return (
    <section className="card" aria-label="Almanac">
      <h2 className="label">The Almanac · the next year</h2>
      <div className="coven-filters">{(['all', 'sabbat', 'esbat', 'pagan', 'federal', 'military', 'observance'] as const).map((k) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{k === 'all' ? 'All' : KIND_LABEL[k]}</button>)}</div>
      <ul className="coven-hol">{shown.map((h) => <HolidayRow key={h.date + h.name} h={h} showDate />)}</ul>
    </section>
  );
}
