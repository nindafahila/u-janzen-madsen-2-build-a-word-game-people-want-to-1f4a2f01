// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh game, steered by a simple autopilot that always finds a
// valid weld (every pair is built around at least one), so the frame is what a
// real game looks like and the same seed always gives the same frame.
import { PHASE_OVER, PHASE_PLAY, currentPair, selectCutA, selectCutB, startGame, submit, weldProblem } from './game.js';

/** The first valid cut for a pair, scanning cuts in order (0 keeps a whole word). */
export function findValidCut(pair) {
  for (let cutA = 0; cutA <= pair.a.length; cutA += 1) {
    for (let cutB = 0; cutB <= pair.b.length; cutB += 1) {
      if (weldProblem(pair, cutA, cutB) === null) return { cutA, cutB };
    }
  }
  return null;
}

/** Play one round well: pick a valid weld and submit it. */
function playRoundWell(game) {
  const cut = findValidCut(currentPair(game));
  if (cut === null) return false;
  selectCutA(game, cut.cutA);
  selectCutB(game, cut.cutB);
  return submit(game) === 'valid';
}

/**
 * Set `game` to the named scene (start, play or end; any other name is start).
 * `nowMs` is the clock the staged game starts on.
 */
export function stageShot(name, game, nowMs) {
  if (name !== 'play' && name !== 'end') return;
  startGame(game, nowMs);
  if (name === 'play') {
    // Two welded rounds, then a third pair staged mid-thought: a valid weld is
    // already cut and previewed, and the last success still shows.
    playRoundWell(game);
    playRoundWell(game);
    const success = game.message;
    const cut = findValidCut(currentPair(game));
    if (cut !== null) {
      selectCutA(game, cut.cutA);
      selectCutB(game, cut.cutB);
    }
    game.message = success;
    game.messageKind = 'good';
    game.timeLeftMs = 103000;
    return;
  }
  // End: play every round well. Before the last round, set a realistic clock so
  // the time bonus on the end screen is one a real game could earn.
  while (game.phase === PHASE_PLAY && game.roundIndex < 9) {
    if (!playRoundWell(game)) break;
  }
  if (game.phase === PHASE_PLAY) {
    game.timeLeftMs = 47000;
    playRoundWell(game);
  }
  if (game.phase !== PHASE_OVER) {
    // Should not happen (every pair has a valid weld), but never stage a broken end.
    game.timeLeftMs = 47000;
    game.phase = PHASE_OVER;
    game.timeBonus = Math.floor(game.timeLeftMs / 1000) * 2;
    game.score += game.timeBonus;
  }
}
