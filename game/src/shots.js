// SUNSPROUT GARDEN — screenshot staging for make.fun judging.
// ?shot=start|play|season|end&seed=N stages that scene by running the real rules forward
// for a fixed number of steps, steered by a simple autopilot so the frame is what a
// short real game really looks like and the same seed always gives the same frame.
// Returns { pointer, hover } for the renderer.draw() signature.
import { STEP, SCREEN_START, SCREEN_PLAY, SCREEN_OVER } from './config.js';
import { EVT } from './world.js';

const START_SECONDS = 5;      // let the showcase garden sim for 5s
const PLAY_SECONDS = 22;      // mid-day action scene
const SEASON_SECONDS = 38;    // later season with mature crops
const END_LIMIT_SECONDS = 600; // hard cap

function simulate(seconds, world, autopilot) {
  for (let i = 0; i < seconds / STEP; i++) {
    if (world.update(STEP)) break; // world.update returns true if game over?
    if (autopilot && autopilot(world)) break;
  }
}

// autopilot for mid-day play scene: plant a few crops, water, advance a bit
function autopilotPlay(world, steps) {
  const state = world.state;
  let step = 0;
  function act() {
    if (step === 2) {
      world.selectSeed('lobak');
    }
    if (step === 4) {
      for (const p of state.plots) {
        if (!p.crop && step < 7) {
          world.clickPlot(p);
          step++;
        }
      }
    }
    if (step === 8) {
      world.selectSeed('tomat');
    }
    if (step === 10) {
      for (const p of state.plots) {
        if (!p.crop && step < 13) {
          world.clickPlot(p);
          step++;
        }
      }
    }
    if (step === 14) {
      world.selectSeed('labu');
    }
    if (step === 16) {
      for (const p of state.plots) {
        if (!p.crop && step < 18) {
          world.clickPlot(p);
          step++;
        }
      }
    }
    if (step === 20) {
      world.waterAll();
    }
    if (step === 22) {
      world.endDay();
    }
    step++;
  }
  return act;
}

// autopilot for season scene: advance several days to get mature crops
function autopilotSeason(world) {
  const state = world.state;
  let day = 0;
  return function() {
    if (day < 8) {
      world.waterAll();
      world.endDay();
      day++;
    }
  };
}

// autopilot for end scene: play to game over
function autopilotEnd(world) {
  const state = world.state;
  return function() {
    if (state.day <= 30) {
      if (state.day % 2 === 1) {
        world.waterAll();
      }
      world.endDay();
    }
  };
}

function makePointer(x, y) {
  return { x, y, inside: true };
}

function makeHover(plot, ui) {
  return { plot, ui };
}

export function stageShot(name, world) {
  world.reset();

  if (name === 'start') {
    world.showcase(1);
    return {
      pointer: makePointer(640, 360),
      hover: makeHover(null, { type: 'none' }),
    };
  }

  if (name === 'play') {
    let step = 0;
    const pilot = autopilotPlay(world, step);
    for (let i = 0; i < PLAY_SECONDS / STEP; i++) {
      world.update(STEP);
      if (step < 24) pilot();
      step++;
    }
    const plot = world.getPlotAt(150, 200);
    return {
      pointer: makePointer(150, 200),
      hover: makeHover(plot, { type: 'none' }),
    };
  }

  if (name === 'season') {
    let step = 0;
    const pilot = autopilotSeason(world);
    for (let i = 0; i < SEASON_SECONDS / STEP; i++) {
      world.update(STEP);
      if (step < 8) pilot();
      step++;
    }
    return {
      pointer: makePointer(820, 630),
      hover: makeHover(null, { type: 'end' }),
    };
  }

  if (name === 'end') {
    // Fast-forward through all days with minimal actions
    while (world.state.day <= 30 && world.state.screen !== SCREEN_OVER) {
      world.waterAll();
      const res = world.endDay();
      if (res.events & EVT.GAME_OVER) break;
    }
    return {
      pointer: makePointer(640, 360),
      hover: makeHover(null, { type: 'none' }),
    };
  }

  world.showcase(1);
  return {
    pointer: makePointer(640, 360),
    hover: makeHover(null, { type: 'none' }),
  };
}
