import { planets, planetsIn3D, type Planet, type PlanetId } from "@/config/planets";

type Props = {
  id: PlanetId;
  className?: string;
  /** Fade this drawing out once its 3D version is on screen. */
  replacedBy3D?: boolean;
};

/**
 * Planets drawn as plain SVG. They show before the 3D loads and stay as the
 * fallback when a browser can't run it. Colors come from config/planets.ts.
 */
export function PlanetArt({ id, className = "", replacedBy3D = false }: Props) {
  const planet: Planet = planets[id];
  const { colors, kind } = planet;
  const Details = { letters: Letters, embers: Embers, electrons: Electrons, satellites: Satellites }[kind];

  return (
    <svg viewBox="0 0 400 400" className={`${className} ${replacedBy3D && planetsIn3D.includes(id) ? "stand-in" : ""}`} aria-hidden overflow="visible">
      <defs>
        <radialGradient id={`${id}-glow`}>
          <stop offset="55%" stopColor={colors.glow} stopOpacity="0.38" />
          <stop offset="75%" stopColor={colors.glow} stopOpacity="0.1" />
          <stop offset="100%" stopColor={colors.glow} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-body`} cx="34%" cy="28%" r="78%">
          <stop offset="0%" stopColor={colors.light} />
          <stop offset="42%" stopColor={colors.base} />
          <stop offset="100%" stopColor={colors.dark} />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <circle cx="200" cy="200" r={R} />
        </clipPath>
      </defs>
      <circle cx="200" cy="200" r="195" fill={`url(#${id}-glow)`} />
      <Details id={id} planet={planet} />
    </svg>
  );
}

const R = 112;
type DetailProps = { id: PlanetId; planet: Planet };

function Body({ id, opacity = 1 }: { id: PlanetId; opacity?: number }) {
  return <circle cx="200" cy="200" r={R} fill={`url(#${id}-body)`} opacity={opacity} />;
}

/** Georgian Shades: a warm planet inside a ring of Georgian letters. */
function Letters({ id, planet }: DetailProps) {
  const { accent, light, dark } = planet.colors;
  // The ring is one ellipse in two halves: the back is drawn before the
  // planet and the front after it, so the planet sits inside the ring.
  const back = "M 14 200 A 186 50 0 0 1 386 200";
  const front = "M 14 200 A 186 50 0 0 0 386 200";
  const half = (path: string, name: string, letters: string, opacity: number) => (
    <g>
      <path id={`${id}-${name}`} d={path} fill="none" stroke={accent} strokeOpacity="0.14" strokeWidth="30" />
      <text fill={accent} opacity={opacity} fontSize="23" fontWeight="600" dominantBaseline="central" lang="ka">
        <textPath href={`#${id}-${name}`} startOffset="50%" textAnchor="middle" textLength="376" lengthAdjust="spacing">
          {letters}
        </textPath>
      </text>
    </g>
  );
  return (
    <g transform="rotate(-16 200 200)">
      {half(back, "back", "ჟრსტუფქღყშჩცძწჭხჯჰ", 0.5)}
      <Body id={id} />
      <g clipPath={`url(#${id}-clip)`} fill="none" strokeLinecap="round">
        <path d="M80 150 Q190 128 320 158" stroke={light} strokeOpacity="0.35" strokeWidth="16" />
        <path d="M80 182 Q210 200 320 180" stroke={dark} strokeOpacity="0.22" strokeWidth="11" />
        <path d="M100 262 Q210 284 310 252" stroke={dark} strokeOpacity="0.3" strokeWidth="20" />
      </g>
      {half(front, "front", "აბგდევზთიკლმნოპ", 1)}
    </g>
  );
}

/** Cooked: a dark crust with heat showing through the cracks. */
function Embers({ id, planet }: DetailProps) {
  const { accent, glow } = planet.colors;
  const cracks = [
    "M96 178 L128 190 L148 172 L182 186 L204 168 L238 180 L262 158 L312 168",
    "M148 172 L138 140 L158 116 L150 86",
    "M204 168 L214 132 L240 118 L246 88",
    "M182 186 L176 222 L196 246 L184 280 L198 316",
    "M196 246 L236 254 L256 236 L306 250",
    "M176 222 L140 236 L128 266 L108 268",
    "M262 158 L276 128 L300 122",
    "M236 254 L248 288 L240 308",
  ].join(" ");
  const sparks = [
    [92, 74, 2.6], [122, 50, 1.8], [286, 62, 3], [318, 98, 2], [336, 60, 1.5], [70, 116, 1.6], [250, 38, 1.8],
  ];
  return (
    <>
      <Body id={id} />
      <g clipPath={`url(#${id}-clip)`} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d={cracks} stroke={glow} strokeOpacity="0.22" strokeWidth="12" />
        <path d={cracks} stroke={glow} strokeWidth="3.4" />
        <path d={cracks} stroke={accent} strokeWidth="1.4" />
      </g>
      {sparks.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={accent} />
      ))}
    </>
  );
}

/** Periodic table: a glass ball with a nucleus and orbiting electrons. */
function Electrons({ id, planet }: DetailProps) {
  const { accent, light, base } = planet.colors;
  const orbits = [
    { turn: 20, x: 372, y: 200 },
    { turn: 80, x: 60, y: 167 },
    { turn: 140, x: 316, y: 158 },
  ];
  return (
    <>
      <Body id={id} opacity={0.42} />
      <circle cx="200" cy="200" r={R} fill="none" stroke={light} strokeOpacity="0.7" strokeWidth="2" />
      {[[192, 192], [211, 196], [198, 211]].map(([x, y], i) => (
        <circle key={x} cx={x} cy={y} r="13" fill={i === 1 ? accent : light} />
      ))}
      <path d="M118 168 A90 90 0 0 1 172 114" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="9" strokeLinecap="round" />
      {orbits.map((o) => (
        <g key={o.turn} transform={`rotate(${o.turn} 200 200)`}>
          <ellipse cx="200" cy="200" rx="172" ry="56" fill="none" stroke={base} strokeOpacity="0.65" strokeWidth="1.5" />
          <circle cx={o.x} cy={o.y} r="16" fill={accent} opacity="0.2" />
          <circle cx={o.x} cy={o.y} r="7" fill={accent} />
        </g>
      ))}
    </>
  );
}

/** ServiceLog: satellites travelling between glowing job sites. */
function Satellites({ id, planet }: DetailProps) {
  const { accent, light } = planet.colors;
  const sites = [[142, 160], [214, 134], [264, 186], [176, 226], [246, 254]];
  const satellite = (x: number, y: number, turn: number) => (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect x="-25" y="-5" width="15" height="10" rx="1.5" fill={light} />
      <rect x="10" y="-5" width="15" height="10" rx="1.5" fill={light} />
      <path d="M-10 0H10" stroke={light} strokeWidth="2" />
      <rect x="-7" y="-9" width="14" height="18" rx="3" fill="#f6f1e4" />
    </g>
  );
  return (
    <>
      <Body id={id} />
      <g fill="none" stroke={accent} strokeOpacity="0.75" strokeWidth="1.8" strokeDasharray="2 7" strokeLinecap="round">
        <path d="M142 160 Q176 116 214 134 Q256 140 264 186 Q276 230 246 254 Q200 268 176 226 Q142 206 142 160" />
        <path d="M142 160 Q70 150 74 96" />
        <path d="M264 186 Q340 170 342 122" />
        <path d="M246 254 Q300 300 296 326" />
      </g>
      {sites.map(([x, y]) => (
        <g key={x} fill={accent}>
          <circle cx={x} cy={y} r="13" opacity="0.22" />
          <circle cx={x} cy={y} r="5" />
        </g>
      ))}
      {satellite(74, 84, -24)}
      {satellite(342, 110, 28)}
      {satellite(296, 338, 12)}
    </>
  );
}
