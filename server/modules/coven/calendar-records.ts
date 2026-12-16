/**
 * Holidays as calendar rows. Every surface's events pass through calendar/view.ts `eventsBetween`, so adding these
 * all-day rows there puts the sabbats, esbats, federal holidays and veteran/military days on the portal calendar,
 * the wall's day/week/month views and Today card. Set BURROW_COVEN_HOLIDAYS=off to hide them.
 */
import { shiftDay } from '../calendar/time.ts';
import { holidaysBetween, type HolidayKind } from './holidays.ts';

const MARK: Record<HolidayKind, string> = { sabbat: '☀', esbat: '☽', pagan: '✦', federal: '★', military: '⚔', observance: '·' };
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const short = (name: string) => name.replace(/\s*\((?!Full|Dark)[^)]*\)/, '').replace(/ \((Full Moon|Dark Moon) Esbat\)/, '');

export function holidayEventRecords(from: string, to: string, zone: string) {
  if (process.env.BURROW_COVEN_HOLIDAYS?.trim().toLowerCase() === 'off') return [];
  return holidaysBetween(from, to, zone).map((h) => ({
    id: 'holiday-' + h.date + '-' + slug(h.name),
    feed_id: 'family' as const,
    title: MARK[h.kind] + ' ' + short(h.name),
    location: h.note || null,
    all_day: 1,
    start_at: null,
    end_at: null,
    start_date: h.date,
    end_date: shiftDay(h.date, 1),
  }));
}
