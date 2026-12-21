// Live fair-probability models. Pure functions: game state in, P(home wins) out.
// The oracle turns these into pm-AMM z (= Phi^-1(p)) and pushes them into the rollup.

export type Sport = "basketball" | "football" | "soccer" | "tennis";

export interface LiveState {
  sport: Sport;
  /** Home (or player 1) score: points, goals, or sets won for tennis. */
  home: number;
  away: number;
  /** Fraction of regulation left, 0..1 (ignored for tennis). */
  remaining: number;
  /** Pre-game P(home wins), from bookmaker odds or records. Defaults to 0.5. */
  prior?: number;
  /** ESPN win probability for home in 0..1 when the feed has one. */
  feedHomeWin?: number;
  /** Soccer red cards. */
  redHome?: number;
  redAway?: number;
  /** Tennis: games in the current set and sets needed to win (2 or 3). */
  gamesHome?: number;
  gamesAway?: number;
  setsToWin?: number;
  /** Soccer: expected minutes left after 90:00 (incl. extra time), and whether a goal already came after it. */
  addedLeft?: number;
  lateGoal?: boolean;
}

const SQRT2 = Math.SQRT2;

export function cdf(z: number): number {
  return 0.5 * erfc(-z / SQRT2);
}

/** Inverse normal CDF (Acklam), |err| < 1.2e-9. */
export function invCdf(p: number): number {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const q0 = Math.min(Math.max(p, 1e-12), 1 - 1e-12);
  const lo = 0.02425;
  if (q0 < lo) {
    const q = Math.sqrt(-2 * Math.log(q0));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (q0 > 1 - lo) return -invCdf(1 - q0);
  const q = q0 - 0.5;
  const r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

function erfc(x: number): number {
  // Numerical Recipes erfcc, |err| < 1.2e-7.
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const r =
    t *
    Math.exp(
      -z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))),
    );
  return x >= 0 ? r : 2 - r;
}

const clamp01 = (p: number) => Math.min(0.995, Math.max(0.005, p));

/** Points sports: final margin ~ Normal(lead + edge*rem, sigma^2*rem). */
function points(s: LiveState, sigma: number): number {
  const rem = Math.min(1, Math.max(0, s.remaining));
  const edge = invCdf(s.prior ?? 0.5) * sigma; // pre-game expected margin
  const mean = s.home - s.away + edge * rem;
  if (rem < 1e-4) return s.home > s.away ? 1 : s.home < s.away ? 0 : 0.5;
  return cdf(mean / (sigma * Math.sqrt(rem)));
}

function poissonPmf(k: number, l: number): number {
  let p = Math.exp(-l);
  for (let i = 1; i <= k; i++) p *= l / i;
  return p;
}

function soccerAt(s: LiveState, tilt: number, rem: number): number {
  const total = 2.7 * rem;
  let lh = (total / 2) * Math.exp(tilt);
  let la = (total / 2) * Math.exp(-tilt);
  lh *= Math.pow(0.7, s.redHome ?? 0) * Math.pow(1.25, s.redAway ?? 0);
  la *= Math.pow(0.7, s.redAway ?? 0) * Math.pow(1.25, s.redHome ?? 0);
  let p = 0;
  for (let i = 0; i <= 10; i++) {
    const pi = poissonPmf(i, lh);
    for (let j = 0; j <= 10; j++) if (s.home + i > s.away + j) p += pi * poissonPmf(j, la);
  }
  return p;
}

/** Goal-split tilt that makes a 0-0 kickoff match the pre-game P(home wins). */
function soccerTilt(prior: number): number {
  const kickoff: LiveState = { sport: "soccer", home: 0, away: 0, remaining: 1 };
  let lo = -2.5;
  let hi = 2.5;
  for (let k = 0; k < 30; k++) {
    const mid = (lo + hi) / 2;
    if (soccerAt(kickoff, mid, 1) < prior) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Soccer: remaining goals ~ Poisson, P(home wins outright; a draw is NO). */
function soccer(s: LiveState): number {
  const rem = Math.min(1, Math.max(0, s.remaining));
  return soccerAt(s, soccerTilt(s.prior ?? 0.45), rem);
}

/** Tennis: P(win match) from sets and the current set, each set ~ q. */
function tennis(s: LiveState): number {
  const need = s.setsToWin ?? 2;
  const q = Math.min(0.85, Math.max(0.15, 0.5 + (invCdf(s.prior ?? 0.5) * 0.2)));
  // Current set: game lead shifts it like a short points race of 6 games.
  const gd = (s.gamesHome ?? 0) - (s.gamesAway ?? 0);
  const played = (s.gamesHome ?? 0) + (s.gamesAway ?? 0);
  const left = Math.max(1, 12 - played);
  const cur = cdf((gd + invCdf(q) * 1.5 * (left / 12)) / Math.sqrt(left * 0.9));
  const memo = new Map<string, number>();
  const win = (a: number, b: number): number => {
    if (a >= need) return 1;
    if (b >= need) return 0;
    const k = `${a}:${b}`;
    const hit = memo.get(k);
    if (hit !== undefined) return hit;
    const v = q * win(a + 1, b) + (1 - q) * win(a, b + 1);
    memo.set(k, v);
    return v;
  };
  return cur * win(s.home + 1, s.away) + (1 - cur) * win(s.home, s.away + 1);
}

/** P(home wins). Uses the feed's own model when it has one, blended with ours. */
export function fairProbability(s: LiveState): number {
  let p: number;
  switch (s.sport) {
    case "basketball":
      p = points(s, 13);
      break;
    case "football":
      p = points(s, 13.5);
      break;
    case "soccer":
      p = soccer(s);
      break;
    case "tennis":
      p = tennis(s);
      break;
  }
  if (s.feedHomeWin !== undefined && Number.isFinite(s.feedHomeWin)) p = 0.75 * s.feedHomeWin + 0.25 * p;
  return clamp01(p);
}

/** Target z for the rollup: model fair value blended with where traders put the price. */
export function targetZ(fair: number, marketP: number, modelWeight = 0.7): number {
  const p = clamp01(modelWeight * fair + (1 - modelWeight) * marketP);
  return Math.max(-4, Math.min(4, invCdf(p)));
}

/** Season goals per game, to nudge the late-goal rate by league. */
const GOALS_PER_GAME: Record<string, number> = { "eng.1": 2.9, "esp.1": 2.6, "ita.1": 2.6, "ger.1": 3.1, "tur.1": 2.9, "uefa.champions": 3.0 };

/** Soccer: P(a goal after 90:00). Goals ~ Poisson at goals/95 per minute over the expected added minutes left. */
export function addedTimeProbability(s: LiveState, league?: string): number {
  if (s.lateGoal) return clamp01(1);
  const lambda = (GOALS_PER_GAME[league ?? ""] ?? 2.8) / 95;
  return clamp01(1 - Math.exp(-lambda * (s.addedLeft ?? 5)));
}
