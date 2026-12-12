import type { JSX } from 'react';
import type { PieceRenderObject } from 'react-chessboard';

type PieceColor = 'w' | 'b';

function StauntonDefs({ id, color }: { id: string; color: PieceColor }) {
  const isWhite = color === 'w';
  return (
    <defs>
      {/* Cylindrical turned-wood / ivory horizontal shading with rim & bounce light */}
      <linearGradient id={`${id}-cyl`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={isWhite ? '#d7c39e' : '#141619'} />
        <stop offset="18%" stopColor={isWhite ? '#fffdf8' : '#555b63'} />
        <stop offset="48%" stopColor={isWhite ? '#f3e7cf' : '#2d3137'} />
        <stop offset="82%" stopColor={isWhite ? '#bfa47a' : '#101215'} />
        <stop offset="100%" stopColor={isWhite ? '#d8c5a2' : '#262a30'} />
      </linearGradient>

      {/* Stepped pedestal base gradient */}
      <linearGradient id={`${id}-base`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={isWhite ? '#bfa47a' : '#0c0d10'} />
        <stop offset="22%" stopColor={isWhite ? '#fffaf0' : '#4a5058'} />
        <stop offset="55%" stopColor={isWhite ? '#e6d6b8' : '#24272c'} />
        <stop offset="85%" stopColor={isWhite ? '#a68b60' : '#0a0b0d'} />
        <stop offset="100%" stopColor={isWhite ? '#ccb690' : '#1f2227'} />
      </linearGradient>

      {/* 3D Spherical / domed top gradient */}
      <radialGradient id={`${id}-sphere`} cx="32%" cy="28%" r="68%">
        <stop offset="0%" stopColor={isWhite ? '#ffffff' : '#7b828c'} />
        <stop offset="38%" stopColor={isWhite ? '#f5ebd6' : '#373b42'} />
        <stop offset="78%" stopColor={isWhite ? '#c4aa7f' : '#16181c'} />
        <stop offset="100%" stopColor={isWhite ? '#9c8258' : '#090a0c'} />
      </radialGradient>

      {/* Ground contact shadow */}
      <radialGradient id={`${id}-shadow`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(0,0,0,0.48)" />
        <stop offset="70%" stopColor="rgba(0,0,0,0.22)" />
        <stop offset="100%" stopColor="rgba(0,0,0,0)" />
      </radialGradient>
    </defs>
  );
}

function SteppedBase({ id, stroke, y = 84 }: { id: string; stroke: string; y?: number }) {
  return (
    <g>
      <ellipse cx="50" cy={y + 6} rx="31" ry="7" fill={`url(#${id}-shadow)`} />
      {/* Bottom plinth */}
      <path
        d={`M21 ${y} C21 ${y - 4}, 79 ${y - 4}, 79 ${y} L78 ${y + 5} C78 ${y + 9}, 22 ${y + 9}, 22 ${y + 5} Z`}
        fill={`url(#${id}-base)`}
        stroke={stroke}
        strokeWidth="1.7"
      />
      {/* Upper torus ring */}
      <path
        d={`M25 ${y - 5} C25 ${y - 9}, 75 ${y - 9}, 75 ${y - 5} L76 ${y - 1} C76 ${y + 2}, 24 ${y + 2}, 24 ${y - 1} Z`}
        fill={`url(#${id}-base)`}
        stroke={stroke}
        strokeWidth="1.6"
      />
      {/* Rim highlight */}
      <path
        d={`M28 ${y - 6} Q50 ${y - 3.5} 72 ${y - 6}`}
        fill="none"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </g>
  );
}

function makePawn(color: PieceColor): JSX.Element {
  const id = `p3d-${color}`;
  const stroke = color === 'w' ? '#705836' : '#060708';
  const shine = color === 'w' ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.26)';
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <StauntonDefs id={id} color={color} />
      <SteppedBase id={id} stroke={stroke} />
      {/* Concave Staunton stem */}
      <path
        d="M31 76 C37 66, 41 56, 42 46 L58 46 C59 56, 63 66, 69 76 C60 79, 40 79, 31 76 Z"
        fill={`url(#${id}-cyl)`}
        stroke={stroke}
        strokeWidth="1.7"
      />
      {/* Double collar */}
      <ellipse
        cx="50"
        cy="45"
        rx="13.5"
        ry="4.2"
        fill={`url(#${id}-base)`}
        stroke={stroke}
        strokeWidth="1.6"
      />
      {/* Spherical head */}
      <circle
        cx="50"
        cy="30.5"
        r="12.5"
        fill={`url(#${id}-sphere)`}
        stroke={stroke}
        strokeWidth="1.7"
      />
      <ellipse cx="45" cy="25" rx="4.2" ry="2.5" transform="rotate(-28 45 25)" fill={shine} />
    </svg>
  );
}

function makeRook(color: PieceColor): JSX.Element {
  const id = `r3d-${color}`;
  const stroke = color === 'w' ? '#705836' : '#060708';
  const recess = color === 'w' ? '#a68a5c' : '#090a0c';
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <StauntonDefs id={id} color={color} />
      <SteppedBase id={id} stroke={stroke} />
      {/* Tapered tower */}
      <path
        d="M32 76 L36 39 L64 39 L68 76 C59 79, 41 79, 32 76 Z"
        fill={`url(#${id}-cyl)`}
        stroke={stroke}
        strokeWidth="1.7"
      />
      {/* Corbel collar */}
      <path
        d="M31 39 L35 43 L65 43 L69 39 Z"
        fill={`url(#${id}-base)`}
        stroke={stroke}
        strokeWidth="1.5"
      />
      {/* Recessed inner turret */}
      <rect x="33" y="24" width="34" height="10" fill={recess} />
      {/* Battlements */}
      <path
        d="M28 39 L28 20 L37 20 L37 28 L45 28 L45 20 L55 20 L55 28 L63 28 L63 20 L72 20 L72 39 Z"
        fill={`url(#${id}-cyl)`}
        stroke={stroke}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <line x1="30" y1="36.5" x2="70" y2="36.5" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
    </svg>
  );
}

function makeBishop(color: PieceColor): JSX.Element {
  const id = `b3d-${color}`;
  const stroke = color === 'w' ? '#705836' : '#060708';
  const slit = color === 'w' ? '#705836' : '#d4a039';
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <StauntonDefs id={id} color={color} />
      <SteppedBase id={id} stroke={stroke} />
      {/* Stem */}
      <path
        d="M32 76 C37 66, 40 58, 41 50 L59 50 C60 58, 63 66, 68 76 C59 79, 41 79, 32 76 Z"
        fill={`url(#${id}-cyl)`}
        stroke={stroke}
        strokeWidth="1.7"
      />
      {/* Collar */}
      <ellipse
        cx="50"
        cy="49.5"
        rx="13"
        ry="3.8"
        fill={`url(#${id}-base)`}
        stroke={stroke}
        strokeWidth="1.5"
      />
      {/* Mitre */}
      <path
        d="M50 19 C37 28, 36 42, 41 49 L59 49 C64 42, 63 28, 50 19 Z"
        fill={`url(#${id}-sphere)`}
        stroke={stroke}
        strokeWidth="1.7"
      />
      {/* Finial */}
      <circle
        cx="50"
        cy="15.5"
        r="4.2"
        fill={`url(#${id}-sphere)`}
        stroke={stroke}
        strokeWidth="1.5"
      />
      {/* Mitre cleft */}
      <path d="M44.5 31.5 L55.5 39.5" stroke={slit} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function makeKnight(color: PieceColor): JSX.Element {
  const id = `n3d-${color}`;
  const stroke = color === 'w' ? '#705836' : '#060708';
  const eye = color === 'w' ? '#24272c' : '#f1e8d6';
  const detail = color === 'w' ? 'rgba(112,88,54,0.55)' : 'rgba(255,255,255,0.22)';
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <StauntonDefs id={id} color={color} />
      <SteppedBase id={id} stroke={stroke} />
      {/* Sculpted Staunton horse head & arched neck */}
      <path
        d="M32 76 C34 62, 40 53, 46 47 C38 49, 29 52, 26 46 C24 41, 29 34, 37 28 L39 17 L46 22 L51 16 L54 22 C65 25, 72 36, 71 54 C71 63, 69 70, 68 76 C59 79, 41 79, 32 76 Z"
        fill={`url(#${id}-cyl)`}
        stroke={stroke}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* Cheek & mane contour lines */}
      <path
        d="M55 26 C62 32, 65 44, 63 62"
        fill="none"
        stroke={detail}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M30 43 C34 40, 39 39, 44 41"
        fill="none"
        stroke={detail}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="40.5" cy="31.5" r="2.2" fill={eye} />
      <circle cx="29.5" cy="44" r="1.4" fill={stroke} />
    </svg>
  );
}

function makeQueen(color: PieceColor): JSX.Element {
  const id = `q3d-${color}`;
  const stroke = color === 'w' ? '#705836' : '#060708';
  const inner = color === 'w' ? '#b3986b' : '#121417';
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <StauntonDefs id={id} color={color} />
      <SteppedBase id={id} stroke={stroke} />
      {/* Inner crown depth */}
      <path d="M27 36 L50 28 L73 36 L68 52 L32 52 Z" fill={inner} />
      {/* Royal body */}
      <path
        d="M31 76 L24 34 L38 47 L50 28 L62 47 L76 34 L69 76 C59 79, 41 79, 31 76 Z"
        fill={`url(#${id}-cyl)`}
        stroke={stroke}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* Waist ring */}
      <ellipse
        cx="50"
        cy="54"
        rx="14"
        ry="3.6"
        fill={`url(#${id}-base)`}
        stroke={stroke}
        strokeWidth="1.5"
      />
      {/* Coronet pearls */}
      {[
        [23, 30],
        [36.5, 24.5],
        [50, 21.5],
        [63.5, 24.5],
        [77, 30],
      ].map(([cx, cy], i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r="3.8"
          fill={`url(#${id}-sphere)`}
          stroke={stroke}
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}

function makeKing(color: PieceColor): JSX.Element {
  const id = `k3d-${color}`;
  const stroke = color === 'w' ? '#705836' : '#060708';
  const cross = color === 'w' ? '#c9932f' : '#e0ac45';
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <StauntonDefs id={id} color={color} />
      <SteppedBase id={id} stroke={stroke} />
      {/* Crown cross */}
      <path d="M50 10 V25 M43 16.5 H57" stroke={cross} strokeWidth="4.2" strokeLinecap="round" />
      <path d="M50 10 V25 M43 16.5 H57" stroke={stroke} strokeWidth="1" strokeLinecap="round" />
      {/* Royal lobed crown & stem */}
      <path
        d="M31 76 C28 60, 25 44, 34 37 C40 32, 46 36, 50 41 C54 36, 60 32, 66 37 C75 44, 72 60, 69 76 C59 79, 41 79, 31 76 Z"
        fill={`url(#${id}-cyl)`}
        stroke={stroke}
        strokeWidth="1.7"
      />
      {/* Center mitre dome */}
      <ellipse
        cx="50"
        cy="32"
        rx="10.5"
        ry="6.2"
        fill={`url(#${id}-sphere)`}
        stroke={stroke}
        strokeWidth="1.6"
      />
      {/* Waist band */}
      <ellipse
        cx="50"
        cy="54"
        rx="15.5"
        ry="3.8"
        fill={`url(#${id}-base)`}
        stroke={stroke}
        strokeWidth="1.5"
      />
    </svg>
  );
}

export const pieces3d: PieceRenderObject = {
  wP: () => makePawn('w'),
  bP: () => makePawn('b'),
  wR: () => makeRook('w'),
  bR: () => makeRook('b'),
  wN: () => makeKnight('w'),
  bN: () => makeKnight('b'),
  wB: () => makeBishop('w'),
  bB: () => makeBishop('b'),
  wQ: () => makeQueen('w'),
  bQ: () => makeQueen('b'),
  wK: () => makeKing('w'),
  bK: () => makeKing('b'),
};
