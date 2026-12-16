/**
 * Meme of the day. Every scene is drawn here in SVG and animated with CSS, so nothing is borrowed and nothing is fetched.
 * To add a free-licensed GIF: drop it in client/public/memes/, add an entry with { img: '/memes/name.gif', license: '...' }.
 */
import { useState, type ReactElement } from 'react';

type Side = 'witch' | 'warlord' | 'both';
type Scene = 'cat' | 'candle' | 'kettle' | 'alarm' | 'moon';
type Meme = { id: string; side: Side; scene?: Scene; img?: string; license?: string; setup: string; punch: string };

export const MEMES: Meme[] = [
  { id: 'cat-chalice', side: 'witch', scene: 'cat', setup: 'The familiar, 3 a.m.', punch: 'Holds eye contact. Pushes the chalice off the altar. Does not blink.' },
  { id: 'candle-quick', side: 'witch', scene: 'candle', setup: '"Just a quick ritual."', punch: 'The candle, four hours later: still going.' },
  { id: 'kettle-first', side: 'witch', scene: 'kettle', setup: 'Order of operations:', punch: 'Tea first. Magic second. Mercury can wait its turn.' },
  { id: 'moon-void', side: 'witch', scene: 'moon', setup: 'Moon is void of course.', punch: 'Plans: none. Vibes: immaculate. Nobody starts anything.' },
  { id: 'alarm-0500', side: 'warlord', scene: 'alarm', setup: '0500. The alarm goes off.', punch: 'Feet on the floor before the argument with the pillow starts.' },
  { id: 'motivation', side: 'warlord', scene: 'alarm', setup: 'Motivation called in sick.', punch: 'Discipline showed up, made coffee, and did the reps anyway.' },
  { id: 'recon', side: 'warlord', scene: 'moon', setup: 'Every plan is perfect until 2 a.m.', punch: 'Then it is snacks, adapt, improvise.' },
  { id: 'coffee-rule', side: 'both', scene: 'kettle', setup: 'One pot, two people, zero arguments.', punch: 'House rule: whoever is up first makes it. Whoever is up second says thank you.' },
  { id: 'two-altars', side: 'both', scene: 'candle', setup: 'His side of the room: a flag, a range bag, one lamp.', punch: 'Her side: candles, a deck of cards, a bowl of salt. Somehow it looks planned.' },
  { id: 'one-card', side: 'witch', scene: 'candle', setup: 'Pulled one card for clarity.', punch: 'Pulled six more. Clarity is still loading.' },
  { id: 'moon-jars', side: 'witch', scene: 'moon', setup: 'Full Moon tonight.', punch: 'Every jar in the house is on the windowsill. Including the pickles.' },
  { id: 'cat-deck', side: 'witch', scene: 'cat', setup: 'Shuffled the deck for a reading.', punch: 'The cat lay down on it. That is the reading.' },
  { id: 'herb-shelf', side: 'witch', scene: 'kettle', setup: 'Bought one jar of mugwort.', punch: 'The pantry is half herbs now and nobody can find the salt.' },
  { id: 'packing', side: 'warlord', scene: 'alarm', setup: 'Packed for two nights away.', punch: 'Three flashlights, a first-aid kit, a spare charger. One pair of socks.' },
  { id: 'door-seat', side: 'warlord', scene: 'moon', setup: 'Table for two, please.', punch: 'Back to the wall, eyes on the door, orders the same thing as last time.' },
  { id: 'eighteen-hundred', side: 'warlord', scene: 'alarm', setup: 'What time is dinner?', punch: 'He says 1800. She says six. Same dinner.' },
  { id: 'knees', side: 'warlord', scene: 'kettle', setup: 'Stood up from the couch.', punch: 'The knees made a noise. Nobody comments on the knees.' },
  { id: 'thermostat', side: 'both', scene: 'cat', setup: 'She sets it to 74. He sets it to 68.', punch: 'The cat sleeps on the vent and wins.' },
  { id: 'two-colors', side: 'both', scene: 'candle', setup: 'His candles are black. Hers are pink.', punch: 'The altar has both and it looks like it was always meant to.' },
  { id: 'retro-text', side: 'both', scene: 'moon', setup: 'Mercury retrograde.', punch: 'The phone: "Send it?" Everyone with a pulse: "Read it again."' },
];

export function SceneArt({ scene }: { scene: Scene }): ReactElement {
  switch (scene) {
    case 'cat': return (
      <svg className="meme-art" viewBox="0 0 220 120" aria-hidden="true">
        <rect className="m-shelf" x="10" y="96" width="200" height="8" rx="2" />
        <g className="m-chalice"><path d="M118 62 h22 l-4 18 a7 7 0 0 1 -14 0 z" /><path d="M129 80 v10 M121 90 h16" /></g>
        <g className="m-cat"><path d="M40 96 C38 70 52 56 72 58 C90 60 96 72 96 96 Z" /><circle cx="60" cy="52" r="14" /><path d="M50 42 l-3 -12 l11 7 M70 42 l3 -12 l-11 7" /><circle className="m-eye" cx="55" cy="51" r="2" /><circle className="m-eye" cx="65" cy="51" r="2" /><path className="m-tail" d="M96 92 C112 90 116 78 108 70" /><path className="m-paw" d="M88 78 L112 74" /></g>
      </svg>); 
    case 'candle': return (
      <svg className="meme-art" viewBox="0 0 220 120" aria-hidden="true">
        <path className="candle-flame" d="M110 10 C118 22 120 28 110 36 C100 28 102 22 110 10 Z" />
        <rect className="candle-body" x="100" y="36" width="20" height="60" rx="2" />
        <path className="candle-drip m-drip" d="M100 46 Q94 56 100 66 M120 52 Q126 64 120 76" /><rect className="candle-base" x="86" y="96" width="48" height="8" rx="2" />
        <circle className="m-clock" cx="170" cy="40" r="16" /><path className="m-hand" d="M170 40 V28" />
      </svg>); 
    case 'kettle': return (
      <svg className="meme-art" viewBox="0 0 220 120" aria-hidden="true">
        <path className="m-steam s1" d="M96 40 C88 30 104 24 96 12" /><path className="m-steam s2" d="M112 38 C104 28 120 20 112 8" /><path className="m-steam s3" d="M128 40 C120 30 136 24 128 14" />
        <path className="m-kettle" d="M78 100 C72 66 84 50 112 50 C140 50 152 66 146 100 Z" /><path className="m-kettle" d="M146 76 C166 76 170 62 156 56 M78 80 L62 66" /><path className="m-kettle" d="M100 50 C100 44 124 44 124 50" />
      </svg>); 
    case 'alarm': return (
      <svg className="meme-art" viewBox="0 0 220 120" aria-hidden="true">
        <g className="m-alarm"><circle cx="110" cy="64" r="32" /><path d="M110 64 V44 M110 64 L124 72" /><path d="M84 36 l-12 -10 M136 36 l12 -10" /><path d="M92 98 l-8 12 M128 98 l8 12" /></g>
        <path className="m-ring r1" d="M62 46 q-8 12 0 24" /><path className="m-ring r2" d="M158 46 q8 12 0 24" />
      </svg>); 
    default: return (
      <svg className="meme-art" viewBox="0 0 220 120" aria-hidden="true">
        <circle className="m-star" cx="40" cy="26" r="1.8" /><circle className="m-star" cx="186" cy="34" r="1.8" /><circle className="m-star" cx="156" cy="12" r="1.4" /><circle className="m-star" cx="70" cy="90" r="1.4" />
        <g className="m-moon"><circle cx="110" cy="62" r="34" /><path d="M96 54 q4 -6 10 -2 M118 74 q6 4 10 -2" /><path d="M96 78 q14 8 28 0" /></g>
      </svg>);
  }
}

/** Wall quips: Daddy gets the warlord lines, Little One the witch lines, both share the house ones. Same pick all day, then it moves on. */
export function quipFor(who: 'daddy' | 'littleone', day: string, turn = 0): Meme {
  const pool = MEMES.filter((m) => m.side === (who === 'daddy' ? 'warlord' : 'witch') || m.side === 'both');
  const dayNo = Math.floor(new Date(day + 'T12:00:00Z').getTime() / 864e5);
  return pool[(((dayNo * 3 + turn + (who === 'daddy' ? 0 : 5)) % pool.length) + pool.length) % pool.length]!;
}

/** One meme a day, matched to whoever is looking (Little One: witch + shared, Daddy: warlord + shared, anyone else: all). A tap shows the next one. */
export function MemeOfDay({ day, person }: { day: string; person?: string }) {
  const side: Side[] = person === 'littleone' ? ['witch', 'both'] : person === 'daddy' ? ['warlord', 'both'] : ['witch', 'warlord', 'both'];
  const pool = MEMES.filter((m) => side.includes(m.side));
  const dayNo = Math.floor(new Date(day + 'T12:00:00Z').getTime() / 864e5);
  const [bump, setBump] = useState(0);
  const m = pool[(dayNo + bump) % pool.length]!;
  return (
    <section className="card coven-meme" data-side={m.side} aria-label="Meme of the day">
      <h2 className="label">Meme of the day</h2>
      {m.img ? <img className="meme-art" src={m.img} alt="" /> : m.scene ? <SceneArt scene={m.scene} /> : null}
      <p className="meme-setup">{m.setup}</p>
      <p className="meme-punch">{m.punch}</p>
      <button type="button" className="coven-tab" onClick={() => setBump((b) => b + 1)}>One more</button>
    </section>
  );
}
