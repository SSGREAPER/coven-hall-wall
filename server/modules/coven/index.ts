import { categoryOf } from './skylight.ts';
import { skylightCache, skylightReady } from './skylight.ts';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { audit } from '../../audit.ts';
import type { DB } from '../../db.ts';
import { badRequest, notFound } from '../../lib/http.ts';
import { now, rid } from '../../lib/ids.ts';
import { fileText } from '../../lib/restore.ts';
import type { BurrowModule, Ctx, ExportFile, PanelApiCtx, ViewCtx } from '../../module.ts';
import { dayOf, shiftDay, tz } from '../calendar/time.ts';
import { covenConfig } from './config.ts';
import { goodDay, noonOf } from './goodday.ts';
import { holidaysBetween } from './holidays.ts';
import { reading } from './horoscope.ts';
import { skyAt, sunMoonTimes, tonightPlanets, wheelAt } from './sky.ts';
import { spiritBrief, spiritOfDay } from './spirit.ts';

const SECTIONS = ['Herbs', 'Oils & Resins', 'Crystals', 'Teas', 'Candles'] as const;
type Row = { id: string; section: string; name: string; note: string | null; qty: string | null; low: number; created_at: string; updated_at: string };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
function readAt(day: string, zone: string, ms: number): Date { return dayOf(ms, zone) === day ? new Date(ms) : noonOf(day, zone); }

/** Everything the Moon & Stars, Horoscope and Almanac screens need for one house day. */
export function omens(dayArg: string | null, at = Date.now()) {
  const zone = tz();
  const today = dayOf(at, zone);
  const day = dayArg && DAY.test(dayArg) ? dayArg : today;
  const cfg = covenConfig();
  const when = readAt(day, zone, at);
  const g = goodDay(day, zone, when);
  const evening = new Date(noonOf(day, zone).getTime() + 9 * 3600e3);
  const upcoming = holidaysBetween(day, shiftDay(day, 75), zone);
  return {
    day, today, zone, place: cfg.place, good: g,
    readings: cfg.people.map((p) => reading(p, g)),
    upcoming, times: sunMoonTimes(cfg.place, noonOf(day, zone)), tonight: tonightPlanets(cfg.place, evening),
    wheel: wheelAt(when), spirit: spiritOfDay(day, g.moon.sign),
  };
}

/** The compact block the kitchen wall and the home widget carry. */
export function omenSummary(at = Date.now()) {
  const o = omens(null, at); const g = o.good;
  const next = o.upcoming.find((h) => h.date > o.day) ?? null;
  const here = o.upcoming.filter((h) => h.date === o.day);
  return {
    day: o.day,
    weekday: { name: g.weekday.day, planet: g.weekday.planet, glyph: g.weekday.glyph, colors: g.weekday.colors, good: g.weekday.good },
    moon: { name: g.moon.name, glyph: g.moon.glyph, illumination: Math.round(g.moon.illumination * 100), sign: g.moon.sign, waxing: g.moon.waxing },
    spirit: spiritBrief(o.day, g.moon.sign),
    rating: g.rating, flags: g.flags, voidOfCourse: g.voc.isVoid, mercuryRetrograde: g.mercury.retrograde,
    goodFor: g.goodFor.slice(0, 2), avoid: g.avoid.slice(-1),
    today: here.map((h) => ({ name: h.name, kind: h.kind })),
    next: next ? { name: next.name, kind: next.kind, date: next.date } : null,
    readings: o.readings.map((r) => ({ id: r.id, name: r.name, role: r.role, sun: r.sun, glyph: r.glyph, headline: r.headline, energy: r.energy })),
  };
}

/** Skylight lists shown in the Apothecary, by list id: the frame's Apothecary and Spell & Ritual Supplies. */
const SKY_APOTHECARY = ['8818492', '8818493'];

function skyApothecary() {
  if (!skylightReady()) return null;
  const lists = skylightCache().lists.filter((l) => SKY_APOTHECARY.includes(l.id));
  if (!lists.length) return null;
  const sections: { section: string; items: { id: string; name: string; note: string | null; qty: string | null; low: boolean }[] }[] = [];
  for (const l of lists) for (const it of l.items) {
    const name = lists.length > 1 && l.id !== SKY_APOTHECARY[0] ? l.label + (it.section ? ' \u00b7 ' + it.section : '') : (it.section ?? l.label);
    let s = sections.find((x) => x.section === name);
    if (!s) { s = { section: name, items: [] }; sections.push(s); }
    s.items.push({ id: 'sky-' + it.id, name: it.label, note: null, qty: null, low: /restock/i.test(it.section ?? '') });
  }
  const all = sections.flatMap((s) => s.items);
  return { sections, low: all.filter((i) => i.low).length, total: all.length, source: 'skylight' as const, readAt: skylightCache().fetchedAt };
}

/** Skylight chores as quests for the wall; null until Skylight has been read. */
function skyQuests() {
  if (!skylightReady()) return null;
  const c = skylightCache();
  return c.chores.map((q) => ({ id: q.id, title: q.title, done: q.status === 'complete' || q.status === 'completed', who: categoryOf(q.category)?.label ?? null, late: q.late }));
}

function apothecary(db: DB) {
  const sky = skyApothecary();
  if (sky) return sky;
  const rows = db.query<Row, []>('SELECT * FROM coven_apothecary ORDER BY section, name').all();
  return { sections: SECTIONS.map((s) => ({ section: s, items: rows.filter((r) => r.section === s).map((r) => ({ id: r.id, name: r.name, note: r.note, qty: r.qty, low: r.low === 1 })) })), low: rows.filter((r) => r.low === 1).length, total: rows.length };
}

const text = (v: unknown, max: number, what: string, required = false): string | null => {
  if (v === undefined || v === null || v === '') { if (required) throw badRequest(what + ' is required'); return null; }
  if (typeof v !== 'string') throw badRequest(what + ' must be text');
  const t = v.trim().replace(/\s+/g, ' ');
  if (!t && required) throw badRequest(what + ' is required');
  return t.slice(0, max) || null;
};

function exportCoven(db: DB): ExportFile[] {
  const rows = db.query<Row, []>('SELECT * FROM coven_apothecary ORDER BY section, name, id').all();
  if (rows.length === 0) return [];
  return [{ path: 'coven/apothecary.json', content: JSON.stringify(rows, null, 2) + '\n' }];
}

function restoreCoven(db: DB, files: readonly ExportFile[]): void {
  const raw = fileText(files, 'coven/apothecary.json');
  if (raw === undefined) return;
  const rows = JSON.parse(raw) as Row[];
  if (!Array.isArray(rows)) throw new Error('coven/apothecary.json is malformed');
  db.transaction(() => {
    db.query('DELETE FROM coven_apothecary').run();
    for (const r of rows) {
      if (!r || typeof r.id !== 'string' || typeof r.name !== 'string' || !(SECTIONS as readonly string[]).includes(r.section)) throw new Error('coven/apothecary.json has a malformed row');
      db.query('INSERT INTO coven_apothecary (id, section, name, note, qty, low, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .run(r.id, r.section, r.name, r.note ?? null, r.qty ?? null, r.low ? 1 : 0, String(r.created_at), String(r.updated_at));
    }
  }).immediate();
}

const dayParam = (ctx: Ctx) => ctx.url.searchParams.get('day');

import { startSkylight, acceptSkylightCache } from './skylight.ts';

export const coven: BurrowModule = {
  id: 'coven',
  start: () => startSkylight(),
  title: 'Moon & Stars',
  nav: { label: 'Moon & Stars', glyph: '🌙', href: '/coven', order: 62 },
  migrations: [{ name: 'coven/001_apothecary.sql', sql: readFileSync(join(import.meta.dir, 'schema.sql'), 'utf8') }],
  routes: [
    { method: 'GET', path: '/omens', scope: 'coven:read', handler: (ctx) => omens(dayParam(ctx)) },
    { method: 'GET', path: '/holidays', scope: 'coven:read', handler: (ctx) => {
      const zone = tz(); const from = ctx.url.searchParams.get('from') ?? dayOf(Date.now(), zone); const to = ctx.url.searchParams.get('to') ?? shiftDay(from, 60);
      if (!DAY.test(from) || !DAY.test(to)) throw badRequest('from and to must be YYYY-MM-DD');
      if (to < from || to > shiftDay(from, 800)) throw badRequest('ask for at most about two years');
      return { from, to, holidays: holidaysBetween(from, to, zone) };
    } },
    { method: 'GET', path: '/sky', scope: 'coven:read', handler: (ctx) => {
      const iso = ctx.url.searchParams.get('at'); const t = iso ? new Date(iso) : new Date();
      if (Number.isNaN(+t)) throw badRequest('at must be an ISO time');
      return skyAt(covenConfig().place, t);
    } },
    { method: 'POST', path: '/skylight-cache', scope: 'coven:write', admin: true, handler: async (ctx) => {
      const next = acceptSkylightCache(await ctx.body<unknown>());
      audit(ctx.db, ctx.actor, 'coven.skylight.push', 'skylight-cache', { events: next.events.length });
      return { ok: true, events: next.events.length, lists: next.lists.length, fetchedAt: next.fetchedAt };
    } },
    { method: 'GET', path: '/apothecary', scope: 'coven:read', handler: (ctx) => apothecary(ctx.db) },
    { method: 'POST', path: '/apothecary', scope: 'coven:write', handler: async (ctx) => {
      const b = (await ctx.body<Record<string, unknown>>()) ?? {};
      const section = text(b.section, 20, 'section', true)!;
      if (!(SECTIONS as readonly string[]).includes(section)) throw badRequest('section must be one of ' + SECTIONS.join(', '));
      const name = text(b.name, 80, 'name', true)!; const id = rid('apo'); const at = now();
      ctx.db.query('INSERT INTO coven_apothecary (id, section, name, note, qty, low, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .run(id, section, name, text(b.note, 160, 'note'), text(b.qty, 40, 'qty'), b.low ? 1 : 0, at, at);
      audit(ctx.db, ctx.actor, 'coven.apothecary.add', id, {});
      return apothecary(ctx.db);
    } },
    { method: 'POST', path: '/apothecary/:id/low', scope: 'coven:write', handler: async (ctx) => {
      const b = (await ctx.body<Record<string, unknown>>()) ?? {};
      const r = ctx.db.query('UPDATE coven_apothecary SET low = ?, updated_at = ? WHERE id = ?').run(b.low ? 1 : 0, now(), ctx.params.id!);
      if (!r.changes) throw notFound('no such apothecary item');
      audit(ctx.db, ctx.actor, 'coven.apothecary.low', ctx.params.id!, { low: !!b.low });
      return apothecary(ctx.db);
    } },
    { method: 'DELETE', path: '/apothecary/:id', scope: 'coven:write', handler: (ctx) => {
      const r = ctx.db.query('DELETE FROM coven_apothecary WHERE id = ?').run(ctx.params.id!);
      if (!r.changes) throw notFound('no such apothecary item');
      audit(ctx.db, ctx.actor, 'coven.apothecary.delete', ctx.params.id!, {});
      return apothecary(ctx.db);
    } },
  ],
  widget: (ctx: ViewCtx) => ({ ...omenSummary(ctx.today.getTime()), restock: apothecary(ctx.db).low }),
  panel: (ctx: ViewCtx) => ({ ...omenSummary(ctx.today.getTime()), restock: apothecary(ctx.db).low, quests: skyQuests() }),
  panelApi: (ctx: PanelApiCtx) => {
    if (ctx.method === 'GET' && ctx.subPath === '/state') return Response.json(omens(null));
    if (ctx.method === 'GET' && ctx.subPath === '/sky') return Response.json(skyAt(covenConfig().place, new Date()));
    if (ctx.method === 'GET' && ctx.subPath === '/apothecary') return Response.json(apothecary(ctx.db));
    return null;
  },
  exportContent: exportCoven,
  restore: restoreCoven,
};
