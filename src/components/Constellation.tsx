import { lines, stars } from "@/config/constellation";

const W = 520;
const H = 240;

/** The letters EM as stars, drawn from the points in config/constellation.ts. */
export function Constellation({ className }: { className?: string }) {
  const at = (i: number) => [stars[i][0] * W, stars[i][1] * H] as const;
  return (
    <svg viewBox={`-20 -20 ${W + 40} ${H + 40}`} className={className} role="img" aria-label="Stars connected into the letters E and M">
      <defs>
        <radialGradient id="star-glow">
          <stop offset="0%" stopColor="#f6c667" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#f6c667" stopOpacity="0" />
        </radialGradient>
      </defs>
      {lines.map(([a, b]) => {
        const [x1, y1] = at(a);
        const [x2, y2] = at(b);
        return <line key={`${a}-${b}`} {...{ x1, y1, x2, y2 }} stroke="#f6c667" strokeOpacity="0.45" strokeWidth="1.5" />;
      })}
      {stars.map((_, i) => {
        const [cx, cy] = at(i);
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r="18" fill="url(#star-glow)" />
            <circle cx={cx} cy={cy} r={i % 3 === 0 ? 5 : 3.6} fill="#fff3d4" />
          </g>
        );
      })}
    </svg>
  );
}
