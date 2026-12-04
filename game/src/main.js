// Boot: read the seed and the shot, wire input to the rules, and paint.
// ?seed=N fixes the dealt rounds. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY } from './config.js';
import { createGame, PHASE_OVER, PHASE_PLAY, PHASE_TITLE, secondsLeft, selectCutA, selectCutB, skipRound, startGame, submit, tick, useHint } from './game.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame(seed, performance.now());
const renderer = createRenderer();
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

let best = readBest();
let lastSecond = -1;
let muted = false;

const status = document.getElementById('status');
function announce(message) {
  status.textContent = message;
}

function paint() {
  renderer.render(game, best);
}

function endGame() {
  if (game.score > best) {
    best = game.score;
    saveBest(best);
  }
  sound.fanfare();
  announce(`Game over. Score ${game.score}. Best ${best}.`);
}

const actions = {
  phase: () => game.phase,
  start() {
    startGame(game, performance.now());
    lastSecond = -1;
    sound.click();
    announce('Playing. Cut both words, then weld them into a real word.');
    paint();
  },
  restart() {
    actions.start();
  },
  quit() {
    game.phase = PHASE_TITLE;
    announce('SPLICE! Press Enter or click Start to play.');
    paint();
  },
  cutA(cut) {
    selectCutA(game, cut);
    sound.click();
    paint();
  },
  cutB(cut) {
    selectCutB(game, cut);
    sound.click();
    paint();
  },
  submit() {
    const result = submit(game);
    if (result === 'valid') sound.good();
    else if (result === 'invalid') sound.bad();
    if (game.phase === PHASE_OVER) endGame();
    else announce(game.message);
    paint();
  },
  hint() {
    const letter = useHint(game);
    if (letter) sound.click();
    announce(game.message);
    paint();
  },
  skip() {
    skipRound(game);
    sound.click();
    if (game.phase === PHASE_OVER) endGame();
    else announce(game.message);
    paint();
  },
  mute() {
    muted = sound.toggleMute();
    document.getElementById('btn-mute').textContent = muted ? '🔇 Muted (M)' : '🔊 Sound (M)';
    paint();
  },
};

renderer.onCut({
  a: (cut) => actions.cutA(cut),
  b: (cut) => actions.cutB(cut),
});
createInput(actions, renderer);

function runShot(name) {
  stageShot(name, game, performance.now());
  let painted = 0;
  function paintShot() {
    paint();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintShot);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paintShot);
}

function runGame() {
  function frame(now) {
    requestAnimationFrame(frame);
    const wasPlaying = game.phase === PHASE_PLAY;
    tick(game, now);
    if (wasPlaying && game.phase === PHASE_OVER) endGame();
    if (game.phase === PHASE_PLAY) {
      const seconds = secondsLeft(game);
      if (seconds !== lastSecond) {
        lastSecond = seconds;
        if (seconds <= 10 && seconds > 0) sound.tick();
      }
    }
    paint();
  }
  announce('SPLICE! Cut two words and weld them into a new one. Press Enter to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
