import type { OmenSummary } from '../../coven-api.ts';
import { MoonDisc } from '../../MoonDisc.tsx';
import { ElementSigil } from '../../coven-art.tsx';

const RATING: Record<OmenSummary['rating'], string> = { strong: 'strong day', steady: 'steady day', careful: 'go carefully', rest: 'rest day' };
const fmt = (day: string) => new Date(day + 'T12:00:00Z').toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });

/**
 * OMENS on the home board (where the Remembrall's verse card used to sit): the Moon, the day's planetary
 * ruler and what it is good for, a void-of-course / Mercury warning when one is on, today's holiday and the next.
 */
export function OmenCard({ omen }: { omen: OmenSummary | null | undefined }) {
  return (
    <section className="wall-card wall-verse wall-omen" data-wall-card="verse" data-rating={omen?.rating ?? 'steady'} aria-label="Omens">
      <h2 className="wall-label">Omens {omen ? <em>{omen.weekday.glyph} {omen.weekday.name} · {RATING[omen.rating]}</em> : null}</h2>
      {omen ? (
        <>
          <div className="wall-omen-moon">
            <span className="wall-omen-glyph"><MoonDisc fraction={omen.moon.illumination / 100} waxing={omen.moon.waxing} size={72} /></span>
            <p><b>{omen.moon.name}</b> · {omen.moon.illumination}% lit<br />Moon in {omen.moon.sign}</p>
          </div>
          <p className="wall-omen-good">{omen.goodFor[0]}</p>
          {omen.spirit ? <p className="wall-omen-spirit"><ElementSigil element={omen.spirit.elementKey} size={22} /><span><b>{omen.spirit.name}</b> · {omen.spirit.element} day</span></p> : null}
          {omen.flags.length ? <p className="wall-omen-flag">{omen.voidOfCourse ? 'Void-of-course Moon: rest, start nothing new.' : null} {omen.mercuryRetrograde ? 'Mercury retrograde: review, back up, re-read.' : null}</p> : null}
          <p className="wall-omen-next">{omen.today.length ? <b>{omen.today.map((h) => h.name).join(' · ')}</b> : omen.next ? <>Next: <b>{omen.next.name}</b> · {fmt(omen.next.date)}</> : null}</p>
        </>
      ) : <p className="wall-v wall-v-none">The sky is not on the wall</p>}
    </section>
  );
}
