// The rules of SPLICE!, with no DOM in them: a state object plus the moves a player
// can make on it, so the same code drives the browser game, the screenshot scenes
// and a headless test. A round shows two seed words; the player picks a cut in each
// (a prefix of the first, a suffix of the second) and submits the weld. The weld
// scores only when the book holds it as a real word.
import {
  ATTEMPTS_PER_ROUND,
  HIDDEN_WELD_BONUS,
  HINT_COST,
  LONG_WORD_BONUS,
  LONG_WORD_LEN,
  MIN_PART_LEN,
  MIN_SPLICE_LEN,
  ROUNDS,
  TIME_LIMIT_SEC,
  pointsFor,
} from './config.js';
import { PAIRS, WORDS } from './words.js';
import { createRandom, shuffle } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_OVER = 'over';

/** The weld of a cut: the first `cutA` letters of A plus B from `cutB` on. */
export function weld(pair, cutA, cutB) {
  return pair.a.slice(0, cutA) + pair.b.slice(cutB);
}

/** Why a weld is refused, or null when it is a scoring word. Cuts run 0..len: 0
 * keeps nothing of that side, len keeps the whole word. A weld must take at
 * least 2 letters from each side, so gluing two whole words is allowed but a
 * one-letter stub is not. */
export function weldProblem(pair, cutA, cutB) {
  if (cutA < 0) return 'Pick a cut in the first word.';
  if (cutB < 0) return 'Pick a cut in the second word.';
  if (cutA < MIN_PART_LEN) return 'Use at least 2 letters from the first word.';
  if (pair.b.length - cutB < MIN_PART_LEN) return 'Use at least 2 letters from the second word.';
  const word = weld(pair, cutA, cutB);
  if (word.length < MIN_SPLICE_LEN) return `"${word}" is too short — use at least ${MIN_SPLICE_LEN} letters.`;
  if (word === pair.a || word === pair.b) return 'That is just one of the seed words — splice something new.';
  if (!WORDS.has(word)) return `"${word}" is not in the book — try another cut.`;
  return null;
}

/** True when the weld is cut strictly inside both words — a hidden weld. */
export function isHiddenWeld(pair, cutA, cutB) {
  return cutA < pair.a.length && cutB > 0;
}

/** A fresh game: `seed` deals the rounds, `nowMs` is the clock it starts on. */
export function createGame(seed, nowMs) {
  const random = createRandom(seed);
  const rounds = shuffle(PAIRS, random).slice(0, ROUNDS);
  return {
    phase: PHASE_TITLE,
    seed,
    rounds,
    roundIndex: 0,
    cutA: -1,
    cutB: -1,
    attemptsLeft: ATTEMPTS_PER_ROUND,
    hintUsed: false,
    hintLetter: '',
    score: 0,
    streak: 0,
    bestStreak: 0,
    wordsMade: [],
    bestWord: '',
    submits: 0,
    validSubmits: 0,
    timeLeftMs: TIME_LIMIT_SEC * 1000,
    startedAtMs: nowMs,
    lastTickMs: nowMs,
    timeBonus: 0,
    message: '',
    messageKind: '',
    lastGain: 0,
    lastWord: '',
  };
}

export function currentPair(game) {
  return game.rounds[game.roundIndex];
}

export function currentWeld(game) {
  if (game.cutA < 0 || game.cutB < 0) return '';
  return weld(currentPair(game), game.cutA, game.cutB);
}

export function startGame(game, nowMs) {
  game.phase = PHASE_PLAY;
  game.roundIndex = 0;
  game.cutA = -1;
  game.cutB = -1;
  game.attemptsLeft = ATTEMPTS_PER_ROUND;
  game.hintUsed = false;
  game.hintLetter = '';
  game.score = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.wordsMade = [];
  game.bestWord = '';
  game.submits = 0;
  game.validSubmits = 0;
  game.timeLeftMs = TIME_LIMIT_SEC * 1000;
  game.startedAtMs = nowMs;
  game.lastTickMs = nowMs;
  game.timeBonus = 0;
  game.message = 'Cut both words, then weld them into a real word.';
  game.messageKind = '';
  game.lastGain = 0;
  game.lastWord = '';
}

function nextRound(game) {
  game.roundIndex += 1;
  game.cutA = -1;
  game.cutB = -1;
  game.attemptsLeft = ATTEMPTS_PER_ROUND;
  game.hintUsed = false;
  game.hintLetter = '';
  // The feedback message is set by the caller after this, so a success or a
  // reveal survives the round change; only a quiet round gets the default line.
  if (game.roundIndex < ROUNDS) {
    game.message = 'New pair — find the weld.';
    game.messageKind = '';
  }
  if (game.roundIndex >= ROUNDS) finishGame(game);
}

function finishGame(game) {
  game.phase = PHASE_OVER;
  game.timeBonus = Math.floor(game.timeLeftMs / 1000) * 2;
  game.score += game.timeBonus;
}

/** Advance the clock to `nowMs`; ends the game when time runs out. */
export function tick(game, nowMs) {
  if (game.phase !== PHASE_PLAY) return;
  const elapsed = nowMs - game.lastTickMs;
  game.lastTickMs = nowMs;
  game.timeLeftMs = Math.max(0, game.timeLeftMs - elapsed);
  if (game.timeLeftMs <= 0) finishGame(game);
}

export function selectCutA(game, cut) {
  if (game.phase !== PHASE_PLAY) return;
  game.cutA = cut;
  game.message = '';
  game.messageKind = '';
}

export function selectCutB(game, cut) {
  if (game.phase !== PHASE_PLAY) return;
  game.cutB = cut;
  game.message = '';
  game.messageKind = '';
}

/** Submit the current weld. Returns 'valid' | 'invalid' | 'ignored'. */
export function submit(game) {
  if (game.phase !== PHASE_PLAY) return 'ignored';
  const pair = currentPair(game);
  const problem = weldProblem(pair, game.cutA, game.cutB);
  game.submits += 1;
  if (problem !== null) {
    game.attemptsLeft -= 1;
    game.streak = 0;
    if (game.attemptsLeft <= 0) {
      nextRound(game);
      game.message = `Out of tries — the book had ${pair.answers.join(' or ')}.`;
      game.messageKind = 'reveal';
    } else {
      game.message = problem;
      game.messageKind = 'bad';
    }
    return 'invalid';
  }
  const word = weld(pair, game.cutA, game.cutB);
  const hidden = isHiddenWeld(pair, game.cutA, game.cutB);
  const gain = pointsFor(word.length, game.streak) + (hidden ? HIDDEN_WELD_BONUS : 0);
  game.score += gain;
  game.lastGain = gain;
  game.lastWord = word;
  game.validSubmits += 1;
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  game.wordsMade.push({ word, points: gain, round: game.roundIndex + 1 });
  if (word.length > game.bestWord.length) game.bestWord = word;
  const longNote = word.length >= LONG_WORD_LEN ? ` Long word +${LONG_WORD_BONUS}!` : '';
  const hiddenNote = hidden ? ` Hidden weld +${HIDDEN_WELD_BONUS}!` : '';
  const streakNote = game.streak >= 2 ? ` Streak x${game.streak}!` : '';
  nextRound(game);
  game.message = `✓ ${word} — +${gain} points!${longNote}${hiddenNote}${streakNote}`;
  game.messageKind = 'good';
  return 'valid';
}

/** Spend points to reveal the first letter of one answer. Returns the letter or ''. */
export function useHint(game) {
  if (game.phase !== PHASE_PLAY || game.hintUsed) return '';
  const pair = currentPair(game);
  game.hintUsed = true;
  game.score = Math.max(0, game.score - HINT_COST);
  game.hintLetter = pair.answers[0][0];
  game.message = `Hint: one answer starts with "${game.hintLetter}". (−${HINT_COST} points)`;
  game.messageKind = 'hint';
  return game.hintLetter;
}

/** Skip the pair for no points. */
export function skipRound(game) {
  if (game.phase !== PHASE_PLAY) return;
  const pair = currentPair(game);
  game.streak = 0;
  nextRound(game);
  game.message = `Skipped — the book had ${pair.answers.join(' or ')}.`;
  game.messageKind = 'reveal';
}

/** Seconds left, whole. */
export function secondsLeft(game) {
  return Math.ceil(game.timeLeftMs / 1000);
}
