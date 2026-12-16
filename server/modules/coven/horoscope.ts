/**
 * HOROSCOPE: a daily reading composed locally from the real Moon, weekday ruler and Mercury,
 * set against the person's Sun sign. No outside source, no prediction claims: it is a ritual prompt.
 */
import { ELEMENT, MODALITY, SIGNS, SIGN_GLYPH, SIGN_RULER, type Sign } from './lore.ts';
import type { GoodDay } from './goodday.ts';

export type PersonSign = { id: string; name: string; sun: Sign | null; role: 'warlord' | 'witch' };
export type Reading = {
  id: string; name: string; role: PersonSign['role']; sun: Sign | null; glyph: string; headline: string;
  aspect: string; energy: string; focus: string; caution: string; mantra: string; lucky: string; note?: string;
};

const ASPECT_NAMES: Record<number, string> = { 0: 'conjunct', 1: 'sextile', 2: 'square', 3: 'trine', 4: 'sextile', 5: 'quincunx', 6: 'opposite', 7: 'quincunx', 8: 'sextile', 9: 'square', 10: 'trine', 11: 'sextile' };
const ENERGY: Record<string, { warlord: string[]; witch: string[] }> = {
  conjunct: {
    warlord: ['The Moon is in your sign. Everything lands at full volume today, so aim it. Keep promises small and keep every one.', 'Moon in your sign. Your mood sets the room. Lead on purpose and let the quiet ones talk first.'],
    witch: ['The Moon is home in your sign and you feel it in your chest. Trust the first thing you notice. Small promises only.', 'Moon in your sign: you are the brightest thing in the room tonight. Light the candle you have been saving.'],
  },
  trine: {
    warlord: ['Easy current. What you start moves on its own, so start the thing you have been putting off. Say yes to the good offer.', 'People meet you halfway today. Ask for the favor, send the message, close the loop.'],
    witch: ['The Moon flows with your element and the day is kind. Make something. Say yes to the soft offers.', 'An easy tide. Brew the tea, start the spell, call the friend. It all carries.'],
  },
  sextile: {
    warlord: ['A door is open a hand-width. One call or one short talk pushes it wide. Make the call.', 'Small effort pays back today. Pick the one text you owe and send it.'],
    witch: ['A friendly opening. A short talk or a small kindness turns into something. Reach out first.', 'The day leans toward you. Gather a little, ask a little, and see what answers.'],
  },
  square: {
    warlord: ['The Moon pushes against your sign. Pressure, not danger. Do the one hard thing first and skip the fights you do not need.', 'Friction today, and it is training. Take the obstacle in front of you and ignore the ones behind.'],
    witch: ['The Moon is at an edge with your sign, so everything feels a little sharp. Be gentle with the first hour and firm with the second.', 'Some resistance today. Salt the thresholds, do one hard task, then rest. You do not have to win every argument.'],
  },
  opposite: {
    warlord: ['The Moon sits across from your sign. You will see what people need before they say it. Listen first. The compromise is the win.', 'Someone mirrors you today. Hear them out. The answer is usually in the other chair.'],
    witch: ['The Moon sits across from your sign and you read people like cards. Balance beats force. Listen, then answer.', 'A mirror day. Someone shows you a piece of yourself. Take it kindly.'],
  },
  quincunx: {
    warlord: ['Awkward angle. The plan does not fit the day. Adjust it instead of forcing it, cut the list to the essentials, keep moving.', 'Nothing lines up clean today. Trim the list, pick the one objective, let the rest wait.'],
    witch: ['Nothing fits neatly today. Trim the list to three things and let the rest wait for a better moon.', 'An awkward angle. Bend with it. Tea, a short walk, one task you can finish.'],
  },
};
const MANTRA: Record<string, string> = {
  fire: 'I act with purpose and burn only what has to burn.', earth: 'I build slowly, and what I build holds.',
  air: 'I think clearly and say it plainly.', water: 'I feel it fully and let it move through.',
};
const MOD_FOCUS: Record<string, string> = { cardinal: 'Start the thing you keep circling.', fixed: 'Hold the line and finish what you promised.', mutable: 'Adjust the plan and tie off the loose ends.' };

function hash(s: string): number { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

export function reading(p: PersonSign, g: GoodDay): Reading {
  const lucky = g.weekday.colors.join(' & ') + ' · ' + g.weekday.crystals.split(',')[0];
  if (!p.sun) {
    return { id: p.id, name: p.name, role: p.role, sun: null, glyph: '☽', headline: 'Moon in ' + g.moon.sign + ' · ' + g.moon.name,
      aspect: 'sign not set', energy: p.name + "'s Sun sign is not set yet. Add it to data/coven.config.json and a personal reading opens here. Until then, the Moon is in " + g.moon.sign + ', which suits ' + g.moonSignGood + '.',
      focus: p.role === 'warlord' ? g.daddyMission : g.littleoneRite, caution: g.avoid[g.avoid.length - 1] ?? '', mantra: 'I read the sky and choose my own path.', lucky, note: 'Sun sign not set. Add it in data/coven.config.json.' };
  }
  const si = SIGNS.indexOf(p.sun), mi = SIGNS.indexOf(g.moon.sign);
  const aspect = ASPECT_NAMES[(mi - si + 12) % 12]!;
  const pool = ENERGY[aspect]![p.role === 'warlord' ? 'warlord' : 'witch'];
  const energy = pool[hash(p.id + g.day) % pool.length]!;
  const caution = g.voc.isVoid ? 'The Moon is void of course: do not start anything new until it changes sign.'
    : g.mercury.retrograde ? 'Mercury is retrograde: re-read before you sign, back up before you update, and hold off on big purchases.'
    : g.weekday.avoid;
  const focus = (p.role === 'warlord' ? g.daddyMission : g.littleoneRite) + ' ' + MOD_FOCUS[MODALITY[p.sun]]!;
  return {
    id: p.id, name: p.name, role: p.role, sun: p.sun, glyph: SIGN_GLYPH[p.sun], headline: p.sun + ' · Moon in ' + g.moon.sign + ' (' + aspect + ')',
    aspect, energy, focus, caution, mantra: MANTRA[ELEMENT[p.sun]]! + ' (' + p.sun + ', ruled by ' + SIGN_RULER[p.sun] + ')', lucky,
  };
}
