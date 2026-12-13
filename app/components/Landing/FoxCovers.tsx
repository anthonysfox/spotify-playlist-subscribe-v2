/**
 * Sample cover art for the landing page, drawn to match what the cover-art
 * pipeline (lib/playlists/cover-art.ts) asks the image model for: one stylized
 * fox as the focal point, a burnt-orange (#CC5500) accent, a scene that fits
 * the playlist's mood, and no text. Pure SVG, so no image assets ship.
 */

type Scene = "night-drive" | "morning-coffee" | "deep-focus";

/** A sitting fox seen from behind, built from flat facets like the logo. */
function Fox({
  x,
  y,
  s,
  body,
  shade,
  tip = "#fff4ea",
}: {
  x: number;
  y: number;
  s: number;
  body: string;
  shade: string;
  tip?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* tail */}
      <path d="M4 27 C18 33 34 24 32 7 C30 2 25 1 22 5 C24 15 17 21 4 19 Z" fill={body} />
      <path d="M4 27 C18 33 34 24 32 7 C31 18 22 25 6 23 Z" fill={shade} />
      <path d="M32 7 C30 2 25 1 22 5 C23 9 26 11 29 11 C31 10 32 9 32 7 Z" fill={tip} />
      {/* body */}
      <path d="M-8 28 C-11 18 -9 8 -4 2 L4 2 C9 8 11 18 8 28 Z" fill={body} />
      <path d="M0 2 L4 2 C9 8 11 18 8 28 L0 28 Z" fill={shade} />
      {/* head + ears */}
      <path d="M-6 3 L-8 -14 L-2 -5 L0 -6 L2 -5 L8 -14 L6 3 Z" fill={body} />
      <path d="M0 -6 L2 -5 L8 -14 L6 3 L0 3 Z" fill={shade} />
      <path d="M-7.2 -11 L-3 -5.2 L-5.8 -3 Z" fill="#1a1512" opacity="0.4" />
      <path d="M7.2 -11 L3 -5.2 L5.8 -3 Z" fill="#1a1512" opacity="0.4" />
    </g>
  );
}

export function FoxCover({
  scene,
  className = "",
}: {
  scene: Scene;
  className?: string;
}) {
  const id = `fc-${scene}`;

  if (scene === "night-drive") {
    return (
      <svg viewBox="0 0 100 100" className={className} role="img" aria-label="Sample cover art: a fox watching a neon sunset">
        <defs>
          <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#140b2e" />
            <stop offset="0.55" stopColor="#5b2a86" />
            <stop offset="0.8" stopColor="#cc5500" />
          </linearGradient>
          <linearGradient id={`${id}-sun`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffd08a" />
            <stop offset="1" stopColor="#cc5500" />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill={`url(#${id}-sky)`} />
        {[12, 22, 8, 30, 70, 84, 90, 62].map((sx, i) => (
          <circle key={i} cx={sx} cy={8 + ((i * 7) % 22)} r="0.6" fill="#fff" opacity="0.7" />
        ))}
        <circle cx="50" cy="66" r="20" fill={`url(#${id}-sun)`} />
        {[56, 61, 66, 71].map((yy) => (
          <rect key={yy} x="28" y={yy} width="44" height={1.2 + (yy - 56) / 12} fill="#3a1a5c" />
        ))}
        <path d="M0 72 L18 62 L30 70 L44 64 L56 70 L70 60 L84 68 L100 62 L100 76 L0 76 Z" fill="#2a1446" />
        <rect y="76" width="100" height="24" fill="#120a24" />
        {[-40, -20, 0, 20, 40].map((dx) => (
          <line key={dx} x1={50 + dx * 0.15} y1="76" x2={50 + dx * 1.6} y2="100" stroke="#cc5500" strokeWidth="0.5" opacity="0.6" />
        ))}
        {[80, 85, 92].map((yy) => (
          <line key={yy} x1="0" y1={yy} x2="100" y2={yy} stroke="#cc5500" strokeWidth="0.4" opacity="0.45" />
        ))}
        <Fox x={46} y={62} s={0.95} body="#1a0f24" shade="#2b1a3a" tip="#ff9a4d" />
      </svg>
    );
  }

  if (scene === "morning-coffee") {
    return (
      <svg viewBox="0 0 100 100" className={className} role="img" aria-label="Sample cover art: a fox on rolling hills at sunrise">
        <defs>
          <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fde8d0" />
            <stop offset="1" stopColor="#f6b98a" />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill={`url(#${id}-sky)`} />
        <circle cx="68" cy="38" r="16" fill="#f2a65a" />
        <circle cx="68" cy="38" r="11" fill="#ffd9a8" />
        <path d="M0 62 C20 52 40 58 56 60 C72 62 86 52 100 54 L100 100 L0 100 Z" fill="#f3c59a" />
        <path d="M0 74 C18 66 36 70 52 72 C70 74 84 66 100 70 L100 100 L0 100 Z" fill="#eaa877" />
        <path d="M0 86 C24 80 46 84 64 86 C80 88 90 84 100 84 L100 100 L0 100 Z" fill="#d98a55" />
        <Fox x={32} y={58} s={1.05} body="#cc5500" shade="#9c3f0c" />
      </svg>
    );
  }

  // deep-focus
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label="Sample cover art: a fox under the moon in low-poly mountains">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1a33" />
          <stop offset="1" stopColor="#1f3b63" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#${id}-sky)`} />
      <circle cx="74" cy="24" r="10" fill="#f4ecdf" />
      <circle cx="78" cy="21" r="9" fill="#14284a" opacity="0.9" />
      {[10, 24, 40, 56, 88, 18, 46].map((sx, i) => (
        <circle key={i} cx={sx} cy={10 + ((i * 11) % 30)} r="0.5" fill="#fff" opacity="0.8" />
      ))}
      <path d="M0 70 L22 40 L36 62 Z" fill="#2c4a78" />
      <path d="M22 40 L36 62 L44 70 L0 70 Z" fill="#223c64" />
      <path d="M30 70 L58 34 L78 66 Z" fill="#35588c" />
      <path d="M58 34 L78 66 L86 70 L30 70 Z" fill="#284774" />
      <path d="M64 70 L86 46 L100 64 L100 70 Z" fill="#2c4a78" />
      <path d="M58 34 L52 42 L56 41 L60 44 L63 40 Z" fill="#e8eef7" opacity="0.85" />
      <rect y="70" width="100" height="30" fill="#0f2240" />
      <path d="M0 70 L100 70 L100 76 L0 74 Z" fill="#cc5500" opacity="0.35" />
      <Fox x={46} y={50} s={1.05} body="#cc5500" shade="#a0441f" />
    </svg>
  );
}
