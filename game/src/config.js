// Tunables for SPLICE!: rounds, clock, attempts, scoring, keys.
export const ROUNDS = 10;
export const TIME_LIMIT_SEC = 150;
export const ATTEMPTS_PER_ROUND = 3;
export const HINT_COST = 10;
export const MIN_SPLICE_LEN = 4;
export const MIN_PART_LEN = 2;
export const LONG_WORD_LEN = 8;
export const LONG_WORD_BONUS = 30;
/** A weld cut strictly inside both words (not just glued end to end) pays extra. */
export const HIDDEN_WELD_BONUS = 40;
export const STREAK_BONUS_PER = 10;
export const STREAK_BONUS_CAP = 50;
export const TIME_BONUS_PER_SEC = 2;
export const BEST_KEY = 'splice-best-score-v1';

/** Points for a valid splice of `len` letters with the current `streak`. */
export function pointsFor(len, streak) {
  let points = 10 * len;
  if (len >= LONG_WORD_LEN) points += LONG_WORD_BONUS;
  points += Math.min(STREAK_BONUS_PER * streak, STREAK_BONUS_CAP);
  return points;
}
