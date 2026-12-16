/**
 * Skylight events as calendar rows, read from the local cache (see skylight.ts). Each row carries its Skylight
 * category label and colour so every calendar surface can paint it the way the frame does.
 */
import { skylightCache, skylightReady, type SkyCategory } from './skylight.ts';

export type SkyTag = { label: string; color: string };

const zoneDay = (iso: string, zone: string) => new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));

export function skylightTag(categories: string[]): SkyTag | null {
  const cats = skylightCache().categories;
  const found = categories.map((id) => cats.find((c) => c.id === id)).filter((c): c is SkyCategory => Boolean(c));
  if (!found.length) return null;
  // Prefer a named calendar label over a person when an event carries both.
  const named = found.find((c) => /calendar|holiday/i.test(c.label)) ?? found[0]!;
  return { label: found.map((c) => c.label).join(' · '), color: named.color };
}

export function skylightEventRecords(zone: string) {
  if (!skylightReady()) return null;
  return skylightCache().events.filter((e) => e.startsAt).map((e) => {
    const tag = skylightTag(e.categories);
    const labels = tag?.label ?? '';
    const feed = /daddy|war/i.test(labels) && !/little one/i.test(labels) ? 'work' : 'family';
    const base = { id: 'skylight-' + e.id, feed_id: feed as 'family' | 'work', title: e.title, location: e.location, sky: tag };
    if (e.allDay) {
      const start = e.startDate!;
      let end = e.endDate ?? start;
      if (end <= start) { const d = new Date(start + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); end = d.toISOString().slice(0, 10); }
      return { ...base, all_day: 1, start_at: null, end_at: null, start_date: start, end_date: end };
    }
    const s = Date.parse(e.startsAt), t = Date.parse(e.endsAt || e.startsAt);
    return { ...base, all_day: 0, start_at: s, end_at: Number.isFinite(t) && t > s ? t : s, start_date: zoneDay(e.startsAt, zone), end_date: null };
  });
}
