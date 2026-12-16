/**
 * Coven Hall <- Skylight, read-only.
 *
 * Every 5 minutes the hall asks the frame for its calendar events, categories, chores, lists and meals, and keeps the
 * answer in var/skylight-cache.json (gitignored runtime state). Pages read that cache, so a Skylight outage shows the
 * last good copy rather than an empty wall. Only GET requests are ever sent to Skylight.
 *
 * The client is the one in /workspace/tools/skylight-mcp (dist/get-client.js). Credentials come from the environment
 * (SKYLIGHT_EMAIL / SKYLIGHT_PASSWORD) or its token store; nothing secret is written here.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export type SkyCategory = { id: string; label: string; color: string };
export type SkyEvent = {
  id: string; title: string; allDay: boolean; startsAt: string; endsAt: string;
  startDate: string | null; endDate: string | null; location: string | null; categories: string[];
};
export type SkyChore = { id: string; title: string; status: string; start: string | null; category: string | null; emoji: string | null; late: boolean };
export type SkyItem = { id: string; label: string; section: string | null; status: string };
export type SkyList = { id: string; label: string; color: string; grocery: boolean; items: SkyItem[] };
export type SkyMeal = { day: string; slot: string; dish: string };
export type SkyCache = {
  fetchedAt: string | null; lastError: string | null; lastTriedAt: string | null;
  categories: SkyCategory[]; events: SkyEvent[]; chores: SkyChore[]; lists: SkyList[]; meals: SkyMeal[];
};

const EMPTY: SkyCache = { fetchedAt: null, lastError: null, lastTriedAt: null, categories: [], events: [], chores: [], lists: [], meals: [] };
const EVERY_MS = 5 * 60_000;
const CLIENT_PATH = process.env.COVEN_SKYLIGHT_CLIENT ?? '/workspace/tools/skylight-mcp/dist/get-client.js';

export function cachePath(): string {
  const db = process.env.BURROW_DB ?? 'var/burrow.sqlite';
  return resolve(dirname(resolve(db)), 'skylight-cache.json');
}

let memo: SkyCache | null = null;
let memoAt = 0;

export function skylightCache(): SkyCache {
  const now = Date.now();
  if (memo && now - memoAt < 15_000) return memo;
  try { memo = { ...EMPTY, ...(JSON.parse(readFileSync(cachePath(), 'utf8')) as SkyCache) }; }
  catch { memo = memo ?? EMPTY; }
  memoAt = now;
  return memo;
}

/** True once at least one successful read is cached. */
export function skylightReady(): boolean {
  return Boolean(skylightCache().fetchedAt);
}

export function categoryOf(id: string | null | undefined): SkyCategory | undefined {
  return id ? skylightCache().categories.find((c) => c.id === id) : undefined;
}

type Json = Record<string, any>;
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

async function pull(): Promise<SkyCache> {
  const mod = await import(CLIENT_PATH);
  const client: Json = await mod.makeGetClient()();
  const frame = await client.resolveFrameId();
  const get = (path: string, query?: Record<string, string>) => client.request('GET', '/frames/' + frame + path, query ? { query } : {}) as Promise<Json>;
  const now = Date.now();
  const from = day(now - 45 * 86_400_000), to = day(now + 400 * 86_400_000);

  const cats = await get('/categories');
  const categories: SkyCategory[] = (cats.data ?? []).map((c: Json) => ({ id: String(c.id), label: String(c.attributes?.label ?? ''), color: String(c.attributes?.color ?? '#8b0000') }));

  const ev = await get('/calendar_events', { date_min: from, date_max: to, timezone: process.env.BURROW_TZ ?? 'America/Los_Angeles' });
  const events: SkyEvent[] = (ev.data ?? []).map((e: Json) => {
    const a = e.attributes ?? {};
    const rel = e.relationships?.categories?.data ?? e.relationships?.category?.data ?? [];
    const categories = (Array.isArray(rel) ? rel : [rel]).map((x: Json) => String(x?.id)).filter(Boolean);
    return {
      id: String(e.id), title: String(a.summary ?? '').trim() || 'Untitled', allDay: Boolean(a.all_day),
      startsAt: String(a.starts_at ?? ''), endsAt: String(a.ends_at ?? a.starts_at ?? ''),
      startDate: a.starts_at ? String(a.starts_at).slice(0, 10) : null,
      endDate: a.ends_at ? String(a.ends_at).slice(0, 10) : null,
      location: a.location ? String(a.location) : null, categories,
    };
  });

  const chores: SkyChore[] = [];
  const seen = new Set<string>();
  const takeChore = (c: Json, late: boolean) => {
    const a = c.attributes ?? {};
    const id = String(c.id);
    if (seen.has(id)) return;
    seen.add(id);
    const cat = c.relationships?.category?.data?.id;
    chores.push({ id, title: String(a.summary ?? ''), status: String(a.status ?? 'pending'), start: a.start ?? null, category: cat ? String(cat) : null, emoji: a.emoji_icon ?? null, late });
  };
  try {
    const all = await get('/chores/all');
    for (const [bucket, v] of Object.entries<Json>(all.chores ?? {})) for (const c of (v as Json).data ?? []) takeChore(c, bucket === 'late');
  } catch { /* chores are optional */ }

  const lists: SkyList[] = [];
  const ls = await get('/lists');
  for (const l of ls.data ?? []) {
    const d = await get('/lists/' + l.id);
    const items: SkyItem[] = (d.included ?? []).filter((x: Json) => x.type === 'list_item' && !x.attributes?.draft)
      .sort((a: Json, b: Json) => (a.attributes?.position ?? 0) - (b.attributes?.position ?? 0))
      .map((x: Json) => ({ id: String(x.id), label: String(x.attributes?.label ?? ''), section: x.attributes?.section ?? null, status: String(x.attributes?.status ?? 'pending') }));
    lists.push({ id: String(l.id), label: String(l.attributes?.label ?? ''), color: String(l.attributes?.color ?? ''), grocery: Boolean(l.attributes?.default_grocery_list), items });
  }

  const meals: SkyMeal[] = [];
  try {
    const s = await get('/meals/sittings', { date_min: day(now - 86_400_000), date_max: day(now + 8 * 86_400_000) });
    const inc: Json[] = s.included ?? [];
    for (const m of s.data ?? []) {
      const a = m.attributes ?? {};
      const recipeId = m.relationships?.meal_recipe?.data?.id;
      const recipe = inc.find((x) => x.type === 'meal_recipe' && String(x.id) === String(recipeId));
      const catId = m.relationships?.meal_category?.data?.id;
      const cat = inc.find((x) => x.type === 'meal_category' && String(x.id) === String(catId));
      const dish = String(a.summary ?? recipe?.attributes?.summary ?? '').trim();
      if (dish) meals.push({ day: String(a.date ?? a.instance_date ?? '').slice(0, 10), slot: String(cat?.attributes?.label ?? 'Dinner'), dish });
    }
  } catch { /* meals are optional */ }

  const at = new Date().toISOString();
  return { fetchedAt: at, lastError: null, lastTriedAt: at, categories, events, chores, lists, meals };
}

/**
 * A hall with no Skylight login of its own (the hosted copy) is fed by the box that has one: an admin posts the cache.
 * The shape is checked and size-capped; nothing the poster sends can reach Skylight, which this module only ever reads.
 */
export function acceptSkylightCache(body: unknown): SkyCache {
  const b = body as Partial<SkyCache> | null;
  const arr = (v: unknown, max: number) => Array.isArray(v) && v.length <= max;
  if (!b || typeof b !== 'object' || !arr(b.categories, 100) || !arr(b.events, 5000) || !arr(b.chores, 500) || !arr(b.lists, 50) || !arr(b.meals, 500)) throw new Error('that is not a Skylight cache');
  const next: SkyCache = { fetchedAt: typeof b.fetchedAt === 'string' ? b.fetchedAt : new Date().toISOString(), lastError: null, lastTriedAt: new Date().toISOString(), categories: b.categories!, events: b.events!, chores: b.chores!, lists: b.lists!, meals: b.meals! };
  const p = cachePath();
  if (!existsSync(dirname(p))) mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p + '.tmp', JSON.stringify(next));
  renameSync(p + '.tmp', p);
  memo = next; memoAt = Date.now();
  return next;
}

let running = false;
export async function syncSkylight(): Promise<void> {
  if (running) return;
  running = true;
  try {
    const next = await pull();
    const p = cachePath();
    if (!existsSync(dirname(p))) mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p + '.tmp', JSON.stringify(next));
    renameSync(p + '.tmp', p);
    memo = next; memoAt = Date.now();
    console.log(`Skylight read: ${next.events.length} events, ${next.chores.length} chores, ${next.lists.length} lists, ${next.meals.length} meals`);
  } catch (e) {
    const prev = skylightCache();
    const next = { ...prev, lastError: String((e as Error)?.message ?? e).slice(0, 200), lastTriedAt: new Date().toISOString() };
    try { writeFileSync(cachePath(), JSON.stringify(next)); } catch { /* ignore */ }
    memo = next; memoAt = Date.now();
    console.log('Skylight read failed; keeping the last copy:', next.lastError);
  } finally { running = false; }
}

export function startSkylight(): void {
  if (process.env.COVEN_SKYLIGHT === 'off') return;
  if (!existsSync(CLIENT_PATH)) { console.log('Skylight client not found; the hall keeps its own data.'); return; }
  void syncSkylight();
  setInterval(() => void syncSkylight(), EVERY_MS).unref?.();
}
