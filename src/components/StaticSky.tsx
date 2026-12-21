import { seededRandom } from "@/lib/random";

/**
 * The background everyone sees first: plain SVG stars, no JavaScript.
 * It stays if the browser can't show 3D.
 */

const COLORS = ["#ffffff", "#ffffff", "#dfe7ff", "#ffe4ad"];

export function StaticSky() {
  const random = seededRandom(486);
  const stars = Array.from({ length: 150 }, (_, i) => ({
    x: (random() * 100).toFixed(2) + "%",
    y: (random() * 100).toFixed(2) + "%",
    // Cubing makes most stars tiny and a few of them bright.
    r: (0.5 + random() ** 3 * 1.5).toFixed(2),
    opacity: (0.25 + random() * 0.6).toFixed(2),
    color: COLORS[Math.floor(random() * COLORS.length)],
    phone: i < 70,
  }));

  return (
    <svg className="size-full">
      {stars.map((s, i) => (
        <circle
          key={i}
          cx={s.x}
          cy={s.y}
          r={s.r}
          fill={s.color}
          opacity={s.opacity}
          className={s.phone ? undefined : "hidden sm:block"}
        />
      ))}
    </svg>
  );
}
