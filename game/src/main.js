// SUNSPROUT GARDEN — bootstrap, fixed-step loop, day/season flow, input wiring, sound cues and the
// staged screenshot hook. ?shot=start|play|season|end&seed=N stages that scene, paints it twice and
// sets window.__shotReady for the headless browser.
import { STEP, SCREEN_START, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER, CROP_ORDER } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVT } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function announce(message) {
  status.textContent = message;
}

// ---- screenshot scenes ------------------------------------------------
function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.pointer, scene.hover, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

// ---- the real game ----------------------------------------------------
function runGame() {
  const input = createInput(canvas, renderer.toField);
  let screen = SCREEN_START;
  let accumulator = 0;
  let last = performance.now();

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Musim Semi dimulai — selamat berkebun!');
  }

  function finishDay(res) {
    if (res.events & EVT.GAME_OVER) {
      screen = SCREEN_OVER;
      audio.play('over');
      announce('Musim Gugur berakhir — permainan selesai. Tekan R untuk main lagi.');
      return;
    }
    if (res.events & EVT.SEASON_CHANGE) audio.play('season');
    else audio.play('day');
    announce(res.msg);
  }

  function handleActions() {
    for (const action of input.takeActions()) {
      if (action === 'restart') {
        startGame();
        return;
      }
      if (screen === SCREEN_START || screen === SCREEN_OVER) {
        if (action === 'water' || action === 'endday' || action === 'pause') startGame();
        continue;
      }
      if (screen === SCREEN_PAUSED) {
        if (action === 'pause' || action === 'water' || action === 'endday') {
          screen = SCREEN_PLAY;
          announce('Lanjut berkebun!');
        }
        continue;
      }
      // SCREEN_PLAY
      if (action === 'pause') {
        screen = SCREEN_PAUSED;
        announce('Jeda. Tekan P atau Esc untuk lanjut.');
      } else if (action === 'water') {
        const res = world.waterAll();
        audio.play(res.events & EVT.WATER ? 'water' : 'error');
        announce(res.msg);
      } else if (action === 'endday') {
        finishDay(world.endDay());
      } else if (action.startsWith('seed:')) {
        const res = world.selectSeed(action.slice(5));
        audio.play(res.events & EVT.SELECT ? 'select' : 'error');
        announce(res.msg);
      }
    }
  }

  function handleClicks() {
    if (screen !== SCREEN_PLAY) {
      for (const click of input.takeClicks()) {
        if (screen === SCREEN_START && world.hitEndButton(click.x, click.y)) startGame();
        else if (screen === SCREEN_OVER) startGame();
      }
      return;
    }
    for (const click of input.takeClicks()) {
      if (world.hitWell(click.x, click.y)) {
        const res = world.refillCan();
        audio.play(res.events & EVT.WATER ? 'water' : 'error');
        announce(res.msg);
        continue;
      }
      if (world.hitEndButton(click.x, click.y)) {
        finishDay(world.endDay());
        continue;
      }
      const cardIdx = world.seedCardIndexAt(click.x, click.y);
      if (cardIdx >= 0) {
        const b = world.buyButtonRect(cardIdx);
        const onBuy = click.x >= b.x && click.x < b.x + b.w && click.y >= b.y && click.y < b.y + b.h;
        const type = CROP_ORDER[cardIdx];
        const res = onBuy ? world.buySeed(type) : world.selectSeed(type);
        audio.play(res.events & EVT.BUY ? 'buy' : res.events & EVT.SELECT ? 'select' : 'error');
        announce(res.msg);
        continue;
      }
      const plot = world.getPlotAt(click.x, click.y);
      if (plot) {
        const res = world.clickPlot(plot);
        const ev = res.events;
        if (ev & EVT.PLANT) audio.play('plant');
        else if (ev & EVT.HARVEST) audio.play('harvest');
        else if (ev & EVT.WATER) audio.play('water');
        else if (ev & EVT.ERROR) audio.play('error');
        announce(res.msg);
      }
    }
  }

  function hoverUiAt(x, y) {
    if (world.hitWell(x, y)) return { type: 'well' };
    if (world.hitEndButton(x, y)) return { type: 'end' };
    const cardIdx = world.seedCardIndexAt(x, y);
    if (cardIdx >= 0) {
      const b = world.buyButtonRect(cardIdx);
      if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return { type: 'buy', index: cardIdx };
      return { type: 'card', index: cardIdx };
    }
    return { type: 'none' };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClicks();
    if (screen === SCREEN_PLAY || screen === SCREEN_START || screen === SCREEN_OVER) {
      while (accumulator >= STEP) {
        world.update(STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const pointer = input.pointer;
    const hover = {
      plot: screen === SCREEN_PLAY ? world.getPlotAt(pointer.x, pointer.y) : null,
      ui: hoverUiAt(pointer.x, pointer.y),
    };
    renderer.draw(world.state, pointer, hover, STEP);
  }

  canvas.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  canvas.addEventListener('keydown', () => audio.unlock(), { once: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda (tab tidak aktif).');
    }
  });

  announce('SUNSPROUT GARDEN — klik MULAI BERKEBUN atau tekan Enter');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
