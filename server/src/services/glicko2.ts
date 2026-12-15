export interface Glicko2Rating {
  rating: number;
  rd: number;
  volatility: number;
}

const GLICKO2_SCALE = 173.7178;
const TAU = 0.5;
const EPSILON = 0.000001;

function g(phi: number): number {
  return 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI));
}

function E(mu: number, muJ: number, phiJ: number): number {
  return 1 / (1 + Math.exp(-g(phiJ) * (mu - muJ)));
}

function updateSingle(
  player: Glicko2Rating,
  opponent: Glicko2Rating,
  score: number,
): Glicko2Rating {
  const mu = (player.rating - 1500) / GLICKO2_SCALE;
  const phi = player.rd / GLICKO2_SCALE;
  const sigma = player.volatility;

  const muJ = (opponent.rating - 1500) / GLICKO2_SCALE;
  const phiJ = opponent.rd / GLICKO2_SCALE;

  const gPhiJ = g(phiJ);
  const eVal = E(mu, muJ, phiJ);

  const v = 1 / (gPhiJ * gPhiJ * eVal * (1 - eVal));
  const delta = v * gPhiJ * (score - eVal);

  const a = Math.log(sigma * sigma);
  const f = (x: number): number => {
    const expX = Math.exp(x);
    const d2 = delta * delta;
    const phi2 = phi * phi;
    const num1 = expX * (d2 - phi2 - v - expX);
    const den1 = 2 * Math.pow(phi2 + v + expX, 2);
    return num1 / den1 - (x - a) / (TAU * TAU);
  };

  let A = a;
  let B: number;
  if (delta * delta > phi * phi + v) {
    B = Math.log(delta * delta - phi * phi - v);
  } else {
    let k = 1;
    while (f(a - k * TAU) < 0) {
      k += 1;
    }
    B = a - k * TAU;
  }

  let fA = f(A);
  let fB = f(B);
  while (Math.abs(B - A) > EPSILON) {
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);
    if (fC * fB <= 0) {
      A = B;
      fA = fB;
    } else {
      fA /= 2;
    }
    B = C;
    fB = fC;
  }

  const nextSigma = Math.exp(A / 2);
  const phiStar = Math.sqrt(phi * phi + nextSigma * nextSigma);
  const nextPhi = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  const nextMu = mu + nextPhi * nextPhi * gPhiJ * (score - eVal);

  return {
    rating: Math.round((nextMu * GLICKO2_SCALE + 1500) * 100) / 100,
    rd: Math.max(30, Math.round(nextPhi * GLICKO2_SCALE * 100) / 100),
    volatility: Math.round(nextSigma * 1000000) / 1000000,
  };
}

export function updateGlicko2Pair(
  white: Glicko2Rating,
  black: Glicko2Rating,
  result: '1-0' | '0-1' | '1/2-1/2',
): { white: Glicko2Rating; black: Glicko2Rating } {
  const whiteScore = result === '1-0' ? 1 : result === '0-1' ? 0 : 0.5;
  const blackScore = 1 - whiteScore;

  return {
    white: updateSingle(white, black, whiteScore),
    black: updateSingle(black, white, blackScore),
  };
}
