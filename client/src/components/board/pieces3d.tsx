import type { JSX } from 'react';
import type { PieceRenderObject } from 'react-chessboard';

type PieceColor = 'w' | 'b';

function PieceDefs({ idPrefix, color }: { idPrefix: string; color: PieceColor }) {
  const isWhite = color === 'w';
  return (
    <defs>
      <linearGradient id={`${idPrefix}-body`} x1="15%" y1="10%" x2="85%" y2="90%">
        <stop offset="0%" stopColor={isWhite ? '#fffdf8' : '#4a4e54'} />
        <stop offset="45%" stopColor={isWhite ? '#ede2cc' : '#2b2e33'} />
        <stop offset="100%" stopColor={isWhite ? '#bfa882' : '#111316'} />
      </linearGradient>
      <radialGradient id={`${idPrefix}-head`} cx="35%" cy="30%" r="65%">
        <stop offset="0%" stopColor={isWhite ? '#ffffff' : '#6c727a'} />
        <stop offset="55%" stopColor={isWhite ? '#eadcc2' : '#2c3036'} />
        <stop offset="100%" stopColor={isWhite ? '#b59d76' : '#0e1012'} />
      </radialGradient>
      <linearGradient id={`${idPrefix}-base`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={isWhite ? '#c9b38c' : '#181a1e'} />
        <stop offset="35%" stopColor={isWhite ? '#fffaf0' : '#464a50'} />
        <stop offset="70%" stopColor={isWhite ? '#e2d2b5' : '#25282c'} />
        <stop offset="100%" stopColor={isWhite ? '#a98e64' : '#0c0d0f'} />
      </linearGradient>
    </defs>
  );
}

function makePawn(color: PieceColor): JSX.Element {
  const id = `p3d-${color}`;
  const stroke = color === 'w' ? '#7a6342' : '#090a0c';
  const shine = color === 'w' ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.22)';

  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <PieceDefs idPrefix={id} color={color} />
      <ellipse cx="50" cy="88" rx="28" ry="6" fill="rgba(0,0,0,0.28)" />
      {/* Base */}
      <path
        d="M24 84 C24 76, 76 76, 76 84 L74 88 C74 91, 26 91, 26 88 Z"
        fill={`url(#${id}-base)`}
        stroke={stroke}
        strokeWidth="2"
      />
      {/* Pedestal */}
      <path
        d="M32 77 C36 66, 40 56, 42 46 L58 46 C60 56, 64 66, 68 77 Z"
        fill={`url(#${id}-body)`}
        stroke={stroke}
        strokeWidth="2"
      />
      {/* Collar */}
      <ellipse
        cx="50"
        cy="45"
        rx="13"
        ry="4.5"
        fill={`url(#${id}-base)`}
        stroke={stroke}
        strokeWidth="1.8"
      />
      {/* 3D Sphere Head */}
      <circle cx="50" cy="31" r="12.5" fill={`url(#${id}-head)`} stroke={stroke} strokeWidth="2" />
      <ellipse cx="45.5" cy="26" rx="4" ry="2.6" transform="rotate(-25 45.5 26)" fill={shine} />
    </svg>
  );
}

function makeRook(color: PieceColor): JSX.Element {
  const id = `r3d-${color}`;
  const stroke = color === 'w' ? '#7a6342' : '#090a0c';
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <PieceDefs idPrefix={id} color={color} />
      <ellipse cx="50" cy="88" rx="30" ry="6" fill="rgba(0,0,0,0.28)" />
      <path
        d="M22 84 C22 76, 78 76, 78 84 L75 88 C75 91, 25 91, 25 88 Z"
        fill={`url(#${id}-base)`}
        stroke={stroke}
        strokeWidth="2"
      />
      <path
        d="M32 77 L36 39 L64 39 L68 77 Z"
        fill={`url(#${id}-body)`}
        stroke={stroke}
        strokeWidth="2"
      />
      <path
        d="M28 39 L28 22 L37 22 L37 29 L45 29 L45 22 L55 22 L55 29 L63 29 L63 22 L72 22 L72 39 Z"
        fill={`url(#${id}-head)`}
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect
        x="33"
        y="38"
        width="34"
        height="5"
        rx="2"
        fill={`url(#${id}-base)`}
        stroke={stroke}
        strokeWidth="1.5"
      />
    </svg>
  );
}

function makeBishop(color: PieceColor): JSX.Element {
  const id = `b3d-${color}`;
  const stroke = color === 'w' ? '#7a6342' : '#090a0c';
  const slit = color === 'w' ? '#7a6342' : '#d4a039';
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <PieceDefs idPrefix={id} color={color} />
      <ellipse cx="50" cy="88" rx="29" ry="6" fill="rgba(0,0,0,0.28)" />
      <path
        d="M23 84 C23 76, 77 76, 77 84 L74 88 C74 91, 26 91, 26 88 Z"
        fill={`url(#${id}-base)`}
        stroke={stroke}
        strokeWidth="2"
      />
      <path
        d="M33 77 C36 66, 39 58, 41 50 L59 50 C61 58, 64 66, 67 77 Z"
        fill={`url(#${id}-body)`}
        stroke={stroke}
        strokeWidth="2"
      />
      <path
        d="M50 20 C38 28, 36 42, 41 50 L59 50 C64 42, 62 28, 50 20 Z"
        fill={`url(#${id}-head)`}
        stroke={stroke}
        strokeWidth="2"
      />
      <circle cx="50" cy="17" r="4.5" fill={`url(#${id}-head)`} stroke={stroke} strokeWidth="1.8" />
      <path d="M44 33 L56 41" stroke={slit} strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function makeKnight(color: PieceColor): JSX.Element {
  const id = `n3d-${color}`;
  const stroke = color === 'w' ? '#7a6342' : '#090a0c';
  const eye = color === 'w' ? '#2b2e33' : '#f1e8d6';
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <PieceDefs idPrefix={id} color={color} />
      <ellipse cx="50" cy="88" rx="30" ry="6" fill="rgba(0,0,0,0.28)" />
      <path
        d="M22 84 C22 76, 78 76, 78 84 L75 88 C75 91, 25 91, 25 88 Z"
        fill={`url(#${id}-base)`}
        stroke={stroke}
        strokeWidth="2"
      />
      <path
        d="M33 77 C35 64, 42 54, 46 47 C38 49, 30 51, 27 45 C25 40, 31 33, 39 27 L41 18 L49 23 C59 23, 69 32, 70 48 C71 60, 69 70, 68 77 Z"
        fill={`url(#${id}-body)`}
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="42" cy="33" r="2.3" fill={eye} />
    </svg>
  );
}

function makeQueen(color: PieceColor): JSX.Element {
  const id = `q3d-${color}`;
  const stroke = color === 'w' ? '#7a6342' : '#090a0c';
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <PieceDefs idPrefix={id} color={color} />
      <ellipse cx="50" cy="88" rx="31" ry="6" fill="rgba(0,0,0,0.28)" />
      <path
        d="M21 84 C21 76, 79 76, 79 84 L76 88 C76 91, 24 91, 24 88 Z"
        fill={`url(#${id}-base)`}
        stroke={stroke}
        strokeWidth="2"
      />
      <path
        d="M31 77 L24 34 L38 47 L50 28 L62 47 L76 34 L69 77 Z"
        fill={`url(#${id}-body)`}
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {[
        [24, 30],
        [37, 25],
        [50, 22],
        [63, 25],
        [76, 30],
      ].map(([cx, cy], i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r="3.8"
          fill={`url(#${id}-head)`}
          stroke={stroke}
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}

function makeKing(color: PieceColor): JSX.Element {
  const id = `k3d-${color}`;
  const stroke = color === 'w' ? '#7a6342' : '#090a0c';
  const cross = color === 'w' ? '#c9932f' : '#e0ac45';
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <PieceDefs idPrefix={id} color={color} />
      <ellipse cx="50" cy="88" rx="31" ry="6" fill="rgba(0,0,0,0.28)" />
      <path d="M50 11 V26 M43 18 H57" stroke={cross} strokeWidth="4" strokeLinecap="round" />
      <path
        d="M21 84 C21 76, 79 76, 79 84 L76 88 C76 91, 24 91, 24 88 Z"
        fill={`url(#${id}-base)`}
        stroke={stroke}
        strokeWidth="2"
      />
      <path
        d="M32 77 C28 61, 26 45, 34 38 C40 33, 46 37, 50 42 C54 37, 60 33, 66 38 C74 45, 72 61, 68 77 Z"
        fill={`url(#${id}-body)`}
        stroke={stroke}
        strokeWidth="2"
      />
      <ellipse
        cx="50"
        cy="33"
        rx="10"
        ry="6"
        fill={`url(#${id}-head)`}
        stroke={stroke}
        strokeWidth="1.8"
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
