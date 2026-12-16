import { useId } from 'react';
/** The Moon as an SVG disc in the house palette: bone-lit face, smoked-crimson shadow. fraction = lit share 0..1, waxing = lit on the right (northern sky). */
export function MoonDisc({ fraction, waxing, size = 96 }: { fraction: number; waxing: boolean; size?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const lit = 'mdlit' + uid, clip = 'mdclip' + uid;
  const r = size / 2 - 3, c = size / 2;
  // terminator: an ellipse whose x-radius shrinks to 0 at half-lit
  const k = Math.abs(1 - 2 * fraction) * r;
  const gibbous = fraction > 0.5;
  const litRight = waxing;
  // lit half-disc path, then the terminator ellipse either added (gibbous) or cut away (crescent)
  const half = litRight ? 'M ' + c + ' ' + (c - r) + ' A ' + r + ' ' + r + ' 0 0 1 ' + c + ' ' + (c + r) : 'M ' + c + ' ' + (c - r) + ' A ' + r + ' ' + r + ' 0 0 0 ' + c + ' ' + (c + r);
  const term = 'M ' + c + ' ' + (c - r) + ' A ' + k + ' ' + r + ' 0 0 ' + (litRight === gibbous ? 0 : 1) + ' ' + c + ' ' + (c + r);
  return (
    <svg className="moon-disc" width={size} height={size} viewBox={'0 0 ' + size + ' ' + size} role="img" aria-label={Math.round(fraction * 100) + '% lit'}>
      <defs>
        <radialGradient id={lit} cx="40%" cy="38%" r="75%"><stop offset="0%" stopColor="#f4ead6" /><stop offset="100%" stopColor="#c9b48a" /></radialGradient>
        <clipPath id={clip}><circle cx={c} cy={c} r={r} /></clipPath>
      </defs>
      <circle cx={c} cy={c} r={r} fill="#1b0809" stroke="#8b1a1a" strokeWidth="1.5" />
      <g clipPath={'url(#' + clip + ')'}>
        <path d={half + ' Z'} fill={'url(#' + lit + ')'} />
        {gibbous ? <path d={term + ' Z'} fill={'url(#' + lit + ')'} /> : <path d={term + ' Z'} fill="#1b0809" />}
        <circle cx={c - r * 0.25} cy={c - r * 0.2} r={r * 0.12} fill="#000" opacity=".10" /><circle cx={c + r * 0.28} cy={c + r * 0.3} r={r * 0.16} fill="#000" opacity=".08" />
      </g>
    </svg>
  );
}
