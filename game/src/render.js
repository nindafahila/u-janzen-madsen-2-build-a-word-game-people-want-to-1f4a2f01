// Paints the game into the page's DOM: title screen, play screen and end screen.
// The play screen is built from letter tiles with clickable cuts between them, so
// the rules, the words and the feedback are all readable text in the screenshots.
import { ROUNDS, TIME_LIMIT_SEC } from './config.js';
import { PHASE_OVER, PHASE_PLAY, PHASE_TITLE, currentPair, currentWeld, secondsLeft } from './game.js';

const CUT_KEYS_A = ['1', '2', '3', '4', '5', '6', '7', '8'];
const CUT_KEYS_B = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U'];

/** Build one seed word's row: tiles with a cut button in every gap — before the
 * first letter, between letters, and after the last — so a cut can keep the
 * whole word or nothing of it. `selectedCut` -1 means no cut chosen yet. */
function wordRow(word, selectedCut, usedSide, onCut) {
  const row = document.createElement('div');
  row.className = 'word-row';
  const letters = word.split('');
  for (let pos = 0; pos <= letters.length; pos += 1) {
    const gap = document.createElement('button');
    gap.type = 'button';
    gap.className = 'cut' + (selectedCut === pos ? ' selected' : '');
    gap.textContent = '✂';
    gap.setAttribute('aria-label', `Cut ${usedSide === 'prefix' ? 'after' : 'before'} letter ${pos} of ${word}`);
    gap.addEventListener('click', () => onCut(pos));
    row.appendChild(gap);
    if (pos < letters.length) {
      const tile = document.createElement('span');
      tile.className = 'tile';
      const kept = usedSide === 'prefix' ? pos < selectedCut : pos >= selectedCut;
      if (selectedCut >= 0) tile.classList.add(kept ? 'kept' : 'cut-off');
      tile.textContent = letters[pos];
      row.appendChild(tile);
    }
  }
  return row;
}

export function createRenderer() {
  const titleScreen = document.getElementById('screen-title');
  const playScreen = document.getElementById('screen-play');
  const overScreen = document.getElementById('screen-over');
  const bestLine = document.getElementById('best-line');
  const roundLabel = document.getElementById('hud-round');
  const scoreLabel = document.getElementById('hud-score');
  const streakLabel = document.getElementById('hud-streak');
  const timeLabel = document.getElementById('hud-time');
  const timeFill = document.getElementById('time-fill');
  const wordABox = document.getElementById('word-a');
  const wordBBox = document.getElementById('word-b');
  const previewText = document.getElementById('preview-word');
  const previewNote = document.getElementById('preview-note');
  const messageLine = document.getElementById('message');
  const attemptsLine = document.getElementById('attempts');
  const hintButton = document.getElementById('btn-hint');
  const madeList = document.getElementById('words-made');
  const finalScore = document.getElementById('final-score');
  const finalStats = document.getElementById('final-stats');
  const finalWords = document.getElementById('final-words');

  let onCutA = () => {};
  let onCutB = () => {};

  function render(game, best) {
    titleScreen.hidden = game.phase !== PHASE_TITLE;
    playScreen.hidden = game.phase !== PHASE_PLAY;
    overScreen.hidden = game.phase !== PHASE_OVER;

    if (game.phase === PHASE_TITLE) {
      bestLine.textContent = best > 0 ? `Best score: ${best}` : 'No score yet — be the first to splice!';
      return;
    }
    if (game.phase === PHASE_OVER) {
      const accuracy = game.submits > 0 ? Math.round((100 * game.validSubmits) / game.submits) : 0;
      finalScore.textContent = String(game.score);
      finalStats.textContent =
        `${game.wordsMade.length} words welded · best word ${game.bestWord || '—'} · ` +
        `best streak x${game.bestStreak} · ${accuracy}% of submits scored · time bonus +${game.timeBonus}`;
      finalWords.innerHTML = '';
      game.wordsMade.forEach((entry) => {
        const chip = document.createElement('span');
        chip.className = 'made-chip';
        chip.textContent = `${entry.word} +${entry.points}`;
        finalWords.appendChild(chip);
      });
      if (game.wordsMade.length === 0) {
        const none = document.createElement('span');
        none.className = 'made-chip dim';
        none.textContent = 'No words welded — the book is patient. Try again!';
        finalWords.appendChild(none);
      }
      return;
    }

    // Play screen.
    const pair = currentPair(game);
    roundLabel.textContent = `Round ${game.roundIndex + 1}/${ROUNDS}`;
    scoreLabel.textContent = `Score ${game.score}`;
    streakLabel.textContent = game.streak >= 2 ? `🔥 Streak x${game.streak}` : 'Streak —';
    const seconds = secondsLeft(game);
    timeLabel.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    timeFill.style.width = `${(100 * game.timeLeftMs) / (TIME_LIMIT_SEC * 1000)}%`;
    timeFill.classList.toggle('low', seconds <= 15);

    wordABox.innerHTML = '';
    wordABox.appendChild(wordRow(pair.a, game.cutA, 'prefix', onCutA));
    wordBBox.innerHTML = '';
    wordBBox.appendChild(wordRow(pair.b, game.cutB, 'suffix', onCutB));

    const weld = currentWeld(game);
    if (weld) {
      const prefix = pair.a.slice(0, game.cutA);
      const suffix = pair.b.slice(game.cutB);
      previewText.innerHTML = '';
      const pre = document.createElement('span');
      pre.className = 'preview-part a';
      pre.textContent = prefix;
      const seam = document.createElement('span');
      seam.className = 'preview-seam';
      seam.textContent = '⚡';
      const suf = document.createElement('span');
      suf.className = 'preview-part b';
      suf.textContent = suffix;
      previewText.append(pre, seam, suf);
      previewNote.textContent = `${prefix.length + suffix.length} letters — press Enter to weld it.`;
    } else {
      previewText.textContent = '— ? —';
      previewNote.textContent = 'Cut both words: click a ✂ between letters (or keys 1–8 and Q–U).';
    }

    messageLine.textContent = game.message;
    messageLine.className = `message ${game.messageKind}`;
    attemptsLine.textContent = `Tries left: ${'●'.repeat(game.attemptsLeft)}${'○'.repeat(3 - game.attemptsLeft)}`;
    hintButton.disabled = game.hintUsed;
    hintButton.textContent = game.hintUsed
      ? (game.hintLetter ? `Hint used: starts with "${game.hintLetter}"` : 'Hint used')
      : 'Hint (−10) [H]';

    madeList.innerHTML = '';
    game.wordsMade.forEach((entry) => {
      const chip = document.createElement('span');
      chip.className = 'made-chip';
      chip.textContent = `${entry.word} +${entry.points}`;
      madeList.appendChild(chip);
    });
    if (game.wordsMade.length === 0) {
      const none = document.createElement('span');
      none.className = 'made-chip dim';
      none.textContent = 'Words you weld will collect here.';
      madeList.appendChild(none);
    }
  }

  return {
    render,
    onCut(callbacks) {
      onCutA = callbacks.a;
      onCutB = callbacks.b;
    },
    cutKeys: { a: CUT_KEYS_A, b: CUT_KEYS_B },
  };
}
