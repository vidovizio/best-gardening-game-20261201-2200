// SUNSPROUT GARDEN — every tuning number, crop definition and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

export const SCREEN_START = 'start';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

// ---- garden bed: 4 columns x 3 rows of plots
export const GARDEN = { x: 70, y: 124, cols: 4, rows: 3, plotW: 200, plotH: 136, gapX: 22, gapY: 18 };
export const GARDEN_W = GARDEN.cols * GARDEN.plotW + (GARDEN.cols - 1) * GARDEN.gapX;
export const GARDEN_H = GARDEN.rows * GARDEN.plotH + (GARDEN.rows - 1) * GARDEN.gapY;

export const SIDEBAR = { x: 962, y: 124, w: 288, h: 576 };

export const WELL = { x: 148, y: 642, r: 46 };
export const CAN_GAUGE = { x: 214, y: 622, w: 206, h: 40 };
export const END_BUTTON = { x: 700, y: 606, w: 240, h: 62 };

// seed cards in the sidebar: select by clicking the card, buy with the pill on its right
export const SEED_CARD = { x: 976, y: 172, w: 260, h: 92, gap: 10 };
export const seedCardRect = (i) => ({
  x: SEED_CARD.x,
  y: SEED_CARD.y + i * (SEED_CARD.h + SEED_CARD.gap),
  w: SEED_CARD.w,
  h: SEED_CARD.h,
});

// ---- crops
export const CROPS = {
  lobak: {
    key: 'lobak', name: 'Lobak', short: 'Lobak',
    seedCost: 5, growDays: 3, sell: 15, waterNeed: 20,
    fruit: '#e0576f', fruitLight: '#f28a9c', leaf: '#5aa845', leafLight: '#7ec763',
    blurb: 'cepat, murah',
  },
  tomat: {
    key: 'tomat', name: 'Tomat', short: 'Tomat',
    seedCost: 13, growDays: 5, sell: 42, waterNeed: 30,
    fruit: '#e0432c', fruitLight: '#f4735a', leaf: '#3f8f36', leafLight: '#63b451',
    blurb: 'sedang, seimbang',
  },
  labu: {
    key: 'labu', name: 'Labu', short: 'Labu',
    seedCost: 28, growDays: 8, sell: 105, waterNeed: 40,
    fruit: '#ee9426', fruitLight: '#f7bb5c', leaf: '#357a2c', leafLight: '#57a144',
    blurb: 'lama, mahal',
  },
};
export const CROP_ORDER = ['lobak', 'tomat', 'labu'];

// ---- seasons: three of ten days each; the end of Gugur ends the game
export const DAYS_PER_SEASON = 10;
export const SEASON_COUNT = 3;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT;
export const SEASONS = [
  {
    key: 'semi', name: 'Semi', skyTop: '#bfe8cf', skyBottom: '#eef7cf',
    hillFar: '#94c98c', hillNear: '#6cb268', grass: '#5fa85a',
    sun: '#fff3b8', evap: 14, weed: 0.15, pest: 0.08,
    haze: 'rgba(255,255,255,0.10)', accent: '#79bf6a',
  },
  {
    key: 'panas', name: 'Panas', skyTop: '#ffdf9b', skyBottom: '#ffe9b8',
    hillFar: '#c9c07a', hillNear: '#a8ab5c',
    sun: '#fff0a0', evap: 24, weed: 0.11, pest: 0.15,
    haze: 'rgba(255,196,80,0.14)', accent: '#e2a83c',
  },
  {
    key: 'gugur', name: 'Gugur', skyTop: '#f8d3a4', skyBottom: '#f6e2bd',
    hillFar: '#c99a63', hillNear: '#a8763f',
    grass: '#7a6a4a', evap: 11, weed: 0.21, pest: 0.07,
    sun: '#ffd98f', haze: 'rgba(214,140,70,0.13)', accent: '#c47a3c',
  },
];

export const START_COINS = 45;
export const START_SEEDS = { lobak: 5, tomat: 2, labu: 1 };
export const CAN_CAPACITY = 12;
export const WATER_PER_USE = 3;
export const WATER_GAIN = 55;
export const DRY_LIMIT = 2;   // nights below 12% water before a crop dies
export const WEED_LIMIT = 4;  // nights a weed may stand before a crop dies
export const PEST_LIMIT = 3;  // nights a pest may feed before a crop dies

export const PALETTE = {
  backdrop: '#20261a',
  soil: '#9a6a41', soilDark: '#6d4728', soilWet: '#54351f',
  wood: '#8a5c34', woodDark: '#5f3d20', woodLight: '#a97446',
  grass: '#5fa85a', grassDark: '#40763f',
  panel: '#26351f', panelLight: '#33462a', panelEdge: '#5c7a46',
  cream: '#f7eed7', muted: '#b9c6a4', gold: '#f2c14e', goldDark: '#c9962c',
  red: '#d8544a', shadow: 'rgba(24,30,16,0.35)',
  weed: '#4f9a3a', weedDark: '#37722a',
  pest: '#3d2b46', pestLight: '#5e4370',
  ink: '#241c12',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
