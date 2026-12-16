/**
 * COVEN LORE: static correspondences used by the Almanac, Good Days and Horoscope.
 * Sources are cited in the README (Cafe Astrology, Black Witch Coven, Old Farmer's Almanac,
 * heraldry tinctures, Elder Futhark references). Traditional / modern-witchcraft correspondences,
 * offered as inspiration, not prediction.
 */

export const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'] as const;
export type Sign = (typeof SIGNS)[number];
export const SIGN_GLYPH: Record<Sign, string> = { Aries:'♈', Taurus:'♉', Gemini:'♊', Cancer:'♋', Leo:'♌', Virgo:'♍', Libra:'♎', Scorpio:'♏', Sagittarius:'♐', Capricorn:'♑', Aquarius:'♒', Pisces:'♓' };
export const ELEMENT: Record<Sign, 'fire' | 'earth' | 'air' | 'water'> = { Aries:'fire', Taurus:'earth', Gemini:'air', Cancer:'water', Leo:'fire', Virgo:'earth', Libra:'air', Scorpio:'water', Sagittarius:'fire', Capricorn:'earth', Aquarius:'air', Pisces:'water' };
export const MODALITY: Record<Sign, 'cardinal' | 'fixed' | 'mutable'> = { Aries:'cardinal', Taurus:'fixed', Gemini:'mutable', Cancer:'cardinal', Leo:'fixed', Virgo:'mutable', Libra:'cardinal', Scorpio:'fixed', Sagittarius:'mutable', Capricorn:'cardinal', Aquarius:'fixed', Pisces:'mutable' };
export const SIGN_RULER: Record<Sign, string> = { Aries:'Mars', Taurus:'Venus', Gemini:'Mercury', Cancer:'the Moon', Leo:'the Sun', Virgo:'Mercury', Libra:'Venus', Scorpio:'Mars & Pluto', Sagittarius:'Jupiter', Capricorn:'Saturn', Aquarius:'Saturn & Uranus', Pisces:'Jupiter & Neptune' };

/** What the Moon is good for while it passes through each sign. */
export const MOON_SIGN_GOOD: Record<Sign, string> = {
  Aries: 'starting things, courage, physical training, bold first moves',
  Taurus: 'building, money, cooking, gardening, comfort, grounding',
  Gemini: 'talking, writing, study, errands, messages, quick trades',
  Cancer: 'home, family, nurture, dream work, scrying, cleansing the hearth',
  Leo: 'leading, performing, creating, ceremony, confidence',
  Virgo: 'cleaning, organizing, herb work, health routines, maintenance of gear',
  Libra: 'balance, treaties, relationships, beauty, fair dealing',
  Scorpio: 'banishing, deep research, secrets, transformation, shadow work',
  Sagittarius: 'learning, travel, long-range planning, honest talk, the range',
  Capricorn: 'discipline, strategy, structure, business, commitments',
  Aquarius: 'community, innovation, tech, allies, breaking old patterns',
  Pisces: 'dreams, intuition, rest, mercy, music, spirit work',
};

export type MoonPhaseLore = { name: string; glyph: string; start: string; avoid: string; witch: string; warlord: string };
/** Eight phases, by the angle bands MoonPhase() reports. */
export const PHASE_LORE: MoonPhaseLore[] = [
  { name: 'New Moon', glyph: '🌑', start: 'Plant seeds, set intentions, begin the campaign, plan in secret.', avoid: 'Big public launches; forcing results before the seed has taken root.', witch: 'Dark-moon candle in black; write the intention in the grimoire.', warlord: 'Draft the operation order. Recon before movement.' },
  { name: 'Waxing Crescent', glyph: '🌒', start: 'Take the first small steps, gather supplies, attract and build.', avoid: 'Giving up early; banishing work (the Moon is growing).', witch: 'Green or white candle; charge a crystal to draw what you want.', warlord: 'Stage the gear, brief the team, take the first objective.' },
  { name: 'First Quarter', glyph: '🌓', start: 'Decide and act. Push through the obstacle; make the hard call.', avoid: 'Dithering; abandoning the plan at the first resistance.', witch: 'Red candle for courage; a protection sigil on the door.', warlord: 'Commit forces. Hold the line when it gets hard.' },
  { name: 'Waxing Gibbous', glyph: '🌔', start: 'Refine, adjust, build momentum, finish what is almost done.', avoid: 'Starting entirely new projects; overspending energy before the peak.', witch: 'Tend the herbs, polish the spell, prepare the full-moon rite.', warlord: 'After-action tweaks. Rehearse. Final inspection.' },
  { name: 'Full Moon', glyph: '🌕', start: 'Peak power: charge tools and crystals, scry, give thanks, celebrate, bring things to completion.', avoid: 'Rash arguments and emotional spending; the Moon magnifies feelings.', witch: 'Esbat. Moon-water, scrying mirror, release and gratitude.', warlord: 'Victory review. Honour the fallen and the team.' },
  { name: 'Waning Gibbous', glyph: '🌖', start: 'Share, teach, give back; follow up and gratitude.', avoid: 'Hoarding; beginning big new commitments.', witch: 'Teach a rite, share a tea, journal the lessons.', warlord: 'Debrief and pass the lessons to the team.' },
  { name: 'Last Quarter', glyph: '🌗', start: 'Release, forgive, cut cords, banish what no longer serves.', avoid: 'Clinging to old fights; starting things that need long growth.', witch: 'Banishing work: black candle, salt, burn the paper.', warlord: 'Clear the objective of the dead weight. Cut losses.' },
  { name: 'Waning Crescent', glyph: '🌘', start: 'Rest, cleanse, reflect, finish loose ends, recover.', avoid: 'Pushing hard; launching; burning the candle at both ends.', witch: 'Cleanse the space; smoke, bath, early sleep; dream journal.', warlord: 'Maintenance day. Clean weapons, rest, recover.' },
];

export type DayLore = { day: string; planet: string; glyph: string; colors: string[]; good: string; herbs: string; crystals: string; candle: string; avoid: string; daddy: string; littleone: string };
/** Index 0 = Sunday. Planetary rulers of the days (the old Chaldean-based week). */
export const DAY_LORE: DayLore[] = [
  { day: 'Sunday', planet: 'Sun', glyph: '☉', colors: ['gold', 'yellow'], good: 'success, vitality, leadership, health, clarity, honours', herbs: 'sunflower, saffron, rosemary, bay', crystals: 'citrine, sunstone, amber', candle: 'gold or yellow', avoid: 'Ego and burnout.', daddy: "Command day. Set the week's mission and lead from the front.", littleone: "Sun rite: open the curtains, light a gold candle, name the week's one goal." },
  { day: 'Monday', planet: 'Moon', glyph: '☽', colors: ['silver', 'white'], good: 'intuition, dreams, home, family, cleansing, psychic work', herbs: 'mugwort, jasmine, lemon balm', crystals: 'moonstone, selenite, clear quartz', candle: 'white or silver', avoid: 'Moodiness and big money gambles.', daddy: "Reset day. Check the gear, clear the desk, plan the week quietly.", littleone: "Moon day: dream journal, moon water, a quiet scry." },
  { day: 'Tuesday', planet: 'Mars', glyph: '♂', colors: ['red', 'black'], good: 'courage, strength, protection, discipline, justice, hard training', herbs: 'nettle, dragon\'s blood, basil, black pepper', crystals: 'bloodstone, garnet, red jasper', candle: 'red', avoid: 'Needless fights and rash words.', daddy: "War day. PT, range, and the hard task you have been dodging.", littleone: "Mars day: red candle, a protection sigil, and one clear boundary." },
  { day: 'Wednesday', planet: 'Mercury', glyph: '☿', colors: ['orange', 'purple'], good: 'communication, study, writing, contracts, travel, divination', herbs: 'lavender, mint, dill, marjoram', crystals: 'agate, fluorite, tiger\'s eye', candle: 'orange or purple', avoid: 'Gossip, and signing without reading.', daddy: "Comms day. Paperwork, calls, appointments, claims.", littleone: "Mercury day: a tarot spread, a handwritten letter, an hour with the grimoire." },
  { day: 'Thursday', planet: 'Jupiter', glyph: '♃', colors: ['blue', 'royal purple'], good: 'luck, abundance, growth, law, honour, generosity, teaching', herbs: 'sage, clove, cinnamon, hyssop', crystals: 'amethyst, lapis, sodalite', candle: 'blue or purple', avoid: 'Over-promising and excess.', daddy: "Expansion day. Ask for the thing: the raise, the intro, the yes.", littleone: "Jupiter day: a prosperity rite, then teach or learn something new." },
  { day: 'Friday', planet: 'Venus', glyph: '♀', colors: ['green', 'pink'], good: 'love, beauty, friendship, pleasure, harmony, art, attraction', herbs: 'rose, vervain, thyme, cardamom', crystals: 'rose quartz, emerald, malachite', candle: 'green or pink', avoid: 'Vanity and spending that stings later.', daddy: "Home-front day. Time with Little One, a gift, date night, no work talk.", littleone: "Venus day: rose bath, a love charm for the house, something beautiful for no reason." },
  { day: 'Saturday', planet: 'Saturn', glyph: '♄', colors: ['black', 'indigo'], good: 'banishing, binding, boundaries, endings, discipline, ancestors, structure', herbs: 'rue, cypress, comfrey, patchouli', crystals: 'obsidian, black tourmaline, hematite, jet', candle: 'black', avoid: 'Despair and rigidity.', daddy: "Inspection day. Maintenance, long plans, honor the dead, finish the chore list.", littleone: "Saturn day: banish and bind, salt the thresholds, tend the ancestor altar." },
];

