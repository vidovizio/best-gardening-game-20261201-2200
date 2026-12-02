// SUNSPROUT GARDEN — world simulation: plots, crops, water, weeds, pests, day/season, coins, inventory.
// Pure logic, no drawing, no browser APIs. All state mutations are explicit functions.

import { CROPS, CROP_ORDER, DAYS_PER_SEASON, SEASON_COUNT, TOTAL_DAYS, SEASONS,
  GARDEN, START_COINS, START_SEEDS, CAN_CAPACITY, WATER_PER_USE, WATER_GAIN,
  DRY_LIMIT, WEED_LIMIT, PEST_LIMIT, SCREEN_START, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER } from './config.js';

export const EVT = {
  PLANT: 1, WATER: 2, HARVEST: 4, BUY: 8, SELECT: 16,
  ERROR: 32, DAY_END: 64, SEASON_CHANGE: 128, GAME_OVER: 256,
  DIE_DRY: 512, DIE_WEED: 1024, DIE_PEST: 2048,
};

function makePlot(index, col, row) {
  const x = GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX);
  const y = GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY);
  return {
    index, col, row,
    x, y, w: GARDEN.plotW, h: GARDEN.plotH,
    crop: null,           // { type, growth, stage, dead, reason } or null
    water: 30,            // 0..100 soil moisture
    weed: false, weedAge: 0,
    pest: false, pestAge: 0,
    dryDays: 0,           // consecutive nights with very low water
    flash: 0,             // visual feedback timer
  };
}

export function createWorld(random) {
  // build plots array
  const plots = [];
  for (let r = 0; r < GARDEN.rows; r++) {
    for (let c = 0; c < GARDEN.cols; c++) {
      plots.push(makePlot(plots.length, c, r));
    }
  }

  const state = {
    // identity / screen
    screen: SCREEN_START,
    // economy
    coins: START_COINS,
    seeds: { lobak: START_SEEDS.lobak, tomat: START_SEEDS.tomat, labu: START_SEEDS.labu },
    basket: { lobak: 0, tomat: 0, labu: 0 },
    harvestTotal: 0,
    selected: 'lobak',
    // water
    can: CAN_CAPACITY,
    // time
    day: 1,
    time: 0,          // seconds since day start (for animations)
    // plots
    plots,
    // floating messages for the HUD / toast area
    toasts: [],
  };

  // ---- helpers ---------------------------------------------------------

  function seasonOf(day) {
    const s = Math.min(SEASON_COUNT - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
    return s;
  }

  function dayInSeason(day) {
    return ((day - 1) % DAYS_PER_SEASON) + 1;
  }

  function currentSeason() {
    return SEASONS[seasonOf(state.day)];
  }

  function recomputeStage(crop) {
    const def = CROPS[crop.type];
    const t = crop.growth / def.growDays;
    if (t >= 1) crop.stage = 3;
    else if (t >= 0.6) crop.stage = 2;
    else if (t > 0) crop.stage = 1;
    else crop.stage = 0;
  }

  function addToast(text) {
    state.toasts.unshift({ text, life: 2.2 });
    if (state.toasts.length > 4) state.toasts.pop();
  }

  // ---- actions ---------------------------------------------------------

  // select seed type (does not buy)
  function selectSeed(type) {
    if (CROPS[type]) {
      state.selected = type;
      return { events: EVT.SELECT, msg: `Dipilih: ${CROPS[type].name}` };
    }
    return { events: EVT.ERROR, msg: 'Benih tidak dikenal' };
  }

  // buy one seed of type
  function buySeed(type) {
    const def = CROPS[type];
    if (!def) return { events: EVT.ERROR, msg: 'Benih tidak dikenal' };
    if (state.coins < def.seedCost) {
      return { events: EVT.ERROR, msg: `Koin tidak cukup (${def.seedCost} koin)` };
    }
    state.coins -= def.seedCost;
    state.seeds[type]++;
    addToast(`Beli 1 ${def.name} (${def.seedCost} koin)`);
    return { events: EVT.BUY, msg: `Beli 1 ${def.name}` };
  }

  // plant selected seed on a plot
  function plant(plot) {
    if (plot.crop) return { events: EVT.ERROR, msg: 'Bedeng sudah terisi' };
    const type = state.selected;
    const def = CROPS[type];
    if (state.seeds[type] <= 0) {
      return { events: EVT.ERROR, msg: `Benih ${def.name} habis — beli dulu` };
    }
    state.seeds[type]--;
    plot.crop = { type, growth: 0, stage: 0, dead: false, reason: '' };
    plot.weed = false; plot.weedAge = 0;
    plot.pest = false; plot.pestAge = 0;
    plot.dryDays = 0;
    plot.flash = 0.3;
    addToast(`${def.name} ditanam`);
    return { events: EVT.PLANT, msg: `Ditanam: ${def.name}`, plot };
  }

  // water a single plot
  function waterPlot(plot) {
    if (plot.crop && plot.crop.dead) {
      return { events: EVT.ERROR, msg: 'Tanaman mati — bersihkan dulu' };
    }
    if (state.can < WATER_PER_USE) {
      return { events: EVT.ERROR, msg: 'Air habis — isi di sumur' };
    }
    if (plot.water >= 92) {
      return { events: EVT.ERROR, msg: 'Tanah sudah basah' };
    }
    state.can -= WATER_PER_USE;
    plot.water = Math.min(100, plot.water + WATER_GAIN);
    plot.dryDays = 0;
    plot.flash = 0.25;
    return { events: EVT.WATER, msg: 'Disiram', plot };
  }

  // water all plots that need water (Space key)
  function waterAll() {
    let used = 0;
    for (const p of state.plots) {
      if (state.can < WATER_PER_USE) break;
      if (p.water < 85) {
        state.can -= WATER_PER_USE;
        p.water = Math.min(100, p.water + WATER_GAIN);
        p.dryDays = 0;
        p.flash = 0.2;
        used++;
      }
    }
    if (used === 0) return { events: EVT.ERROR, msg: 'Semua bedeng basah / air habis' };
    addToast(`Siram ${used} bedeng`);
    return { events: EVT.WATER, msg: `Siram ${used} bedeng` };
  }

  // harvest a mature crop
  function harvest(plot) {
    const crop = plot.crop;
    if (!crop || crop.dead) return { events: EVT.ERROR, msg: 'Tidak ada yang bisa dipanen' };
    if (crop.stage < 3) return { events: EVT.ERROR, msg: 'Belum matang' };
    const def = CROPS[crop.type];
    const gain = def.sell;
    state.coins += gain;
    state.basket[crop.type]++;
    state.harvestTotal++;
    addToast(`Panen ${def.name} +${gain} koin`);
    plot.crop = null;
    plot.weed = false; plot.pest = false; plot.dryDays = 0;
    plot.flash = 0.35;
    return { events: EVT.HARVEST, msg: `Panen ${def.name}`, plot, gain };
  }

  // refill watering can at the well
  function refillCan() {
    if (state.can >= CAN_CAPACITY) return { events: EVT.ERROR, msg: 'Kaleng sudah penuh' };
    state.can = CAN_CAPACITY;
    addToast('Air diisi penuh');
    return { events: EVT.WATER, msg: 'Air diisi penuh' };
  }

  // click a plot: priority pest > weed > harvest > plant > water
  function clickPlot(plot) {
    // 1. pest takes priority
    if (plot.pest) {
      plot.pest = false; plot.pestAge = 0;
      addToast('Hama diusir');
      return { events: EVT.WATER, msg: 'Hama diusir', plot };
    }
    // 2. weed
    if (plot.weed) {
      plot.weed = false; plot.weedAge = 0;
      addToast('Gulma dicabut');
      return { events: EVT.WATER, msg: 'Gulma dicabut', plot };
    }
    // 3. dead crop: clear
    if (plot.crop && plot.crop.dead) {
      plot.crop = null;
      plot.weed = false; plot.pest = false; plot.dryDays = 0;
      addToast('Tanaman mati dibersihkan');
      return { events: EVT.WATER, msg: 'Tanaman mati dibersihkan', plot };
    }
    // 4. mature crop: harvest
    if (plot.crop && plot.crop.stage >= 3 && !plot.crop.dead) {
      return harvest(plot);
    }
    // 5. empty: plant selected seed
    if (!plot.crop) {
      return plant(plot);
    }
    // 6. growing crop: water it
    return waterPlot(plot);
  }

  // ---- day / night cycle ----------------------------------------------

  function endDay() {
    const events = EVT.DAY_END;
    const seasonBefore = seasonOf(state.day);
    const s = currentSeason();

    // process each plot overnight
    for (const p of state.plots) {
      if (p.crop && !p.crop.dead) {
        // growth check
        const need = CROPS[p.crop.type].waterNeed;
        const hasWater = p.water >= need;

        if (p.weed) {
          p.weedAge++;
          if (p.weedAge >= WEED_LIMIT) {
            p.crop.dead = true; p.crop.reason = 'Gulma menutupi tanaman';
            addToast(`Lobak mati — ${p.crop.reason}`);
          }
        } else if (p.pest) {
          p.pestAge++;
          if (p.pestAge >= PEST_LIMIT) {
            p.crop.dead = true; p.crop.reason = 'Hama memakan daun';
            addToast(`Labu mati — ${p.crop.reason}`);
          }
        } else if (hasWater) {
          // grow
          p.crop.growth = Math.min(CROPS[p.crop.type].growDays, p.crop.growth + 1);
          recomputeStage(p.crop);
          if (p.crop.stage === 3) {
            addToast(`${CROPS[p.crop.type].name} siap panen!`);
          }
        } else {
          // not enough water
          p.dryDays++;
          if (p.dryDays >= DRY_LIMIT) {
            p.crop.dead = true; p.crop.reason = 'Tanah kering terlalu lama';
            addToast(`${CROPS[p.crop.type].name} mati — ${p.crop.reason}`);
          }
        }
        // watered sufficiently resets dry counter
        if (p.water >= 40) p.dryDays = 0;
      }

      // evaporation
      p.water = Math.max(0, p.water - s.evap);

      // spawn new weeds / pests on living, non-mature crops
      if (p.crop && !p.crop.dead && p.crop.stage < 3) {
        if (!p.weed && random() < s.weed) {
          p.weed = true; p.weedAge = 0;
        }
        if (!p.pest && random() < s.pest) {
          p.pest = true; p.pestAge = 0;
        }
      }
    }

    // advance day
    state.day++;
    state.time = 0;

    // season change?
    const seasonAfter = seasonOf(state.day);
    let extra = 0;
    if (seasonAfter !== seasonBefore) {
      extra = EVT.SEASON_CHANGE;
      addToast(`Musim berganti ke ${SEASONS[seasonAfter].name}`);
    }

    // game over after Autumn day 10
    if (state.day > TOTAL_DAYS) {
      state.screen = SCREEN_OVER;
      addToast('Musim Gugur berakhir — permainan selesai');
      return { events: events | extra | EVT.GAME_OVER, msg: 'Game over' };
    }

    addToast(`Hari ${dayInSeason(state.day)} / ${SEASONS[seasonAfter].name}`);
    return { events: events | extra, msg: `Hari ${state.day}` };
  }

  // ---- UI / utility ---------------------------------------------------

  function getPlotAt(x, y) {
    for (const p of state.plots) {
      if (x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h) return p;
    }
    return null;
  }

  function seedCardIndexAt(x, y) {
    for (let i = 0; i < CROP_ORDER.length; i++) {
      const r = seedCardRect(i);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
    }
    return -1;
  }

  function buyButtonRect(cardIdx) {
    const r = seedCardRect(cardIdx);
    // pill on the right side of the card
    return { x: r.x + 166, y: r.y + 46, w: 82, h: 36 };
  }

  function hitWell(x, y) {
    const dx = x - WELL.x, dy = y - WELL.y;
    return dx * dx + dy * dy <= WELL.r * WELL.r;
  }

  function hitEndButton(x, y) {
    return x >= END_BUTTON.x && x < END_BUTTON.x + END_BUTTON.w &&
           y >= END_BUTTON.y && y < END_BUTTON.y + END_BUTTON.h;
  }

  // ---- update loop for animations ------------------------------------

  function update(dt) {
    state.time += dt;
    // decay toasts
    for (const t of state.toasts) t.life -= dt;
    while (state.toasts.length && state.toasts[state.toasts.length - 1].life <= 0) state.toasts.pop();
    // decay plot flashes
    for (const p of state.plots) if (p.flash > 0) p.flash = Math.max(0, p.flash - dt * 3);
  }

  // ---- demo garden for the title screen -------------------------------

  function showcase(seed) {
    // a pretty pre-grown garden for the start screen
    state.day = 8;
    const r = random || Math.random;
    for (const p of state.plots) {
      if (r() < 0.7) {
        const type = CROP_ORDER[Math.floor(r() * CROP_ORDER.length)];
        const def = CROPS[type];
        p.crop = { type, growth: Math.floor(r() * (def.growDays + 1)), stage: 0, dead: false, reason: '' };
        recomputeStage(p.crop);
        p.water = 40 + Math.floor(r() * 40);
        if (r() < 0.15) { p.weed = true; p.weedAge = Math.floor(r() * 2); }
        if (r() < 0.08) { p.pest = true; p.pestAge = Math.floor(r() * 1); }
      } else {
        p.water = 20 + Math.floor(r() * 30);
      }
    }
    state.seeds = { lobak: 4, tomat: 2, labu: 1 };
    state.coins = 38;
    state.basket = { lobak: 2, tomat: 1, labu: 0 };
    state.harvestTotal = 3;
    state.can = 8;
    state.selected = 'tomat';
    state.screen = SCREEN_START;
    state.time = 0;
    state.toasts = [];
  }

  // ---- reset for a new game ------------------------------------------

  function reset() {
    state.screen = SCREEN_PLAY;
    state.coins = START_COINS;
    state.seeds = { ...START_SEEDS };
    state.basket = { lobak: 0, tomat: 0, labu: 0 };
    state.harvestTotal = 0;
    state.day = 1;
    state.time = 0;
    state.can = CAN_CAPACITY;
    state.selected = 'lobak';
    state.toasts = [];
    for (const p of state.plots) {
      p.crop = null;
      p.water = 30;
      p.weed = false; p.weedAge = 0;
      p.pest = false; p.pestAge = 0;
      p.dryDays = 0;
      p.flash = 0;
    }
    addToast('Musim Semi dimulai — selamat berkebun!');
  }

  // ---- export ---------------------------------------------------------

  return {
    state,
    reset,
    showcase,
    update,
    selectSeed,
    buySeed,
    clickPlot,
    waterAll,
    refillCan,
    endDay,
    getPlotAt,
    seedCardIndexAt,
    buyButtonRect,
    hitWell,
    hitEndButton,
    currentSeason,
    seasonOf,
    dayInSeason,
  };
}