import type { OmenSummary } from '../../coven-api.ts';
import { MoonDisc } from '../../MoonDisc.tsx';
import { ElementSigil } from '../../coven-art.tsx';
import { useEffect, useState } from 'react';
import { quipFor, SceneArt } from '../../memes.tsx';

const RATING: Record<OmenSummary['rating'], string> = { strong: 'strong day', steady: 'steady day', careful: 'go carefully', rest: 'rest day' };
const fmt = (day: string) => new Date(day + 'T12:00:00Z').toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });

/**
 * OMENS on the home board (where the Remembrall's verse card used to sit): the Moon, the day's planetary
 * ruler and what it is good for, a void-of-course / Mercury warning when one is on, today's holiday and the next.
 */
const BEAT_MS = 12000;
/** Twenty-four seconds of omens, then a quip for Daddy, then one for Little One. */
function useBeat(): number {
  const [n, setN] = useState(0);
  useEffect(() => { const t = setInterval(() => setN((x) => x + 1), BEAT_MS); return () => clearInterval(t); }, []);
  return n;
}

export function OmenCard({ omen }: { omen: OmenSummary | null | undefined }) {
  const n = useBeat();
  const phase = n % 4;
  if (omen && phase >= 2) {
    const who = phase === 2 ? 'daddy' : 'littleone';
    const q = quipFor(who, omen.day, Math.floor(n / 4));
    return (
      <section className="wall-card wall-verse wall-omen wall-quip" data-wall-card="verse" data-who={who} aria-label="Quip">
        <h2 className="wall-label">{who === 'daddy' ? 'For Daddy' : 'For Little One'}</h2>
        <div className="wall-quip-body" key={n}>
          {q.scene ? <SceneArt scene={q.scene} /> : null}
          <p className="meme-setup">{q.setup}</p>
          <p className="meme-punch">{q.punch}</p>
        </div>
      </section>
    );
  }
  return (
    <section className="wall-card wall-verse wall-omen" data-wall-card="verse" data-rating={omen?.rating ?? 'steady'} aria-label="Omens">
      <h2 className="wall-label">Omens {omen ? <em>{omen.weekday.glyph} {omen.weekday.name} · {RATING[omen.rating]}</em> : null}</h2>
      {omen ? (
        <div className="wall-omen-body" key={n < 2 ? 0 : n}>
          <div className="wall-omen-moon">
            <span className="wall-omen-glyph"><MoonDisc fraction={omen.moon.illumination / 100} waxing={omen.moon.waxing} size={72} /></span>
            <p><b>{omen.moon.name}</b> · {omen.moon.illumination}% lit<br />Moon in {omen.moon.sign}</p>
          </div>
          <p className="wall-omen-good">{omen.goodFor[0]}</p>
          {omen.spirit ? <p className="wall-omen-spirit"><ElementSigil element={omen.spirit.elementKey} size={22} /><span><b>{omen.spirit.deity ?? omen.spirit.name}</b> · {omen.spirit.deityTradition ?? omen.spirit.tradition} · {omen.spirit.element} day</span></p> : null}
          {omen.flags.length ? <p className="wall-omen-flag">{omen.voidOfCourse ? 'Void-of-course Moon: rest, start nothing new.' : null} {omen.mercuryRetrograde ? 'Mercury retrograde: review, back up, re-read.' : null}</p> : null}
          <p className="wall-omen-next">{omen.today.length ? <b>{omen.today.map((h) => h.name).join(' · ')}</b> : omen.next ? <>Next: <b>{omen.next.name}</b> · {fmt(omen.next.date)}</> : null}</p>
        </div>
      ) : <p className="wall-v wall-v-none">The sky is not on the wall</p>}
    </section>
  );
}
