// Keyboard and mouse: clicks on the tiles' ✂ gaps and on the buttons, plus keys.
// 1–8 cut the first word after that many letters (8 keeps a whole 8-letter word);
// Q–U cut the second word so its suffix starts there (Q keeps the whole word,
// W drops its first letter, and so on); Enter welds, H hints, S skips, M mutes,
// R restarts, Esc quits to the title.
import { PHASE_OVER, PHASE_PLAY, PHASE_TITLE } from './game.js';

export function createInput(actions, renderer) {
  const keyA = renderer.cutKeys.a;
  const keyB = renderer.cutKeys.b;

  document.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toUpperCase();
    const phase = actions.phase();
    if (phase === PHASE_TITLE && (key === 'ENTER' || key === ' ')) {
      event.preventDefault();
      actions.start();
      return;
    }
    if (phase === PHASE_OVER && (key === 'R' || key === 'ENTER' || key === ' ')) {
      event.preventDefault();
      actions.restart();
      return;
    }
    if (phase !== PHASE_PLAY) return;
    const cutA = keyA.indexOf(key);
    if (cutA >= 0) {
      actions.cutA(cutA + 1);
      return;
    }
    const cutB = keyB.indexOf(key);
    if (cutB >= 0) {
      actions.cutB(cutB);
      return;
    }
    if (key === 'ENTER') actions.submit();
    else if (key === 'H') actions.hint();
    else if (key === 'S') actions.skip();
    else if (key === 'M') actions.mute();
    else if (key === 'ESCAPE') actions.quit();
  });

  document.getElementById('btn-start').addEventListener('click', () => actions.start());
  document.getElementById('btn-submit').addEventListener('click', () => actions.submit());
  document.getElementById('btn-hint').addEventListener('click', () => actions.hint());
  document.getElementById('btn-skip').addEventListener('click', () => actions.skip());
  document.getElementById('btn-again').addEventListener('click', () => actions.restart());
  document.getElementById('btn-menu').addEventListener('click', () => actions.quit());
  document.getElementById('btn-mute').addEventListener('click', () => actions.mute());
}
