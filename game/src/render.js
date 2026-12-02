// SUNSPROUT GARDEN — drawing only. Everything here is code: no images, no fonts beyond the
// system stack, no network. The 1280x720 playfield is scaled to fit the window and centred.
import { FIELD, GARDEN, GARDEN_W, GARDEN_H, PALETTE, FONT, CROPS, CROP_ORDER,
  SEASONS, DAYS_PER_SEASON, SEED_CARD, seedCardRect, SIDEBAR, WELL, CAN_GAUGE, END_BUTTON,
  CAN_CAPACITY, SCREEN_START, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER } from './config.js';

const TAU = Math.PI * 2;

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, dpr: 1 };
  const fontCache = new Map();

  function font(size, weight = '400') {
    const key = weight + size;
    let f = fontCache.get(key);
    if (!f) { f = `${weight} ${size}px ${FONT}`; fontCache.set(key, f); }
    return f;
  }

  function text(value, x, y, size, color, align = 'left', weight = '400', baseline = 'alphabetic') {
    ctx.font = font(size, weight);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(value, x, y);
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(window.innerWidth * dpr);
    const h = Math.round(window.innerHeight * dpr);
    canvas.width = w;
    canvas.height = h;
    view.dpr = dpr;
    view.scale = Math.min(w / FIELD.width, h / FIELD.height);
    view.x = (w - FIELD.width * view.scale) / 2;
    view.y = (h - FIELD.height * view.scale) / 2;
  }

  function toField(sx, sy) {
    return { x: (sx * view.dpr - view.x) / view.scale, y: (sy * view.dpr - view.y) / view.scale };
  }

  // ---- particles (pollen / leaves drifting with the season) -----------
  const particles = [];
  let particleClock = 0;

  function seedParticles() {
    particles.length = 0;
    for (let i = 0; i < 26; i++) {
      particles.push({
        x: Math.random() * FIELD.width,
        y: Math.random() * 560,
        r: 1.6 + Math.random() * 2.6,
        speed: 10 + Math.random() * 22,
        drift: 12 + Math.random() * 26,
        phase: Math.random() * TAU,
        leaf: Math.random() < 0.45,
        spin: Math.random() * TAU,
      });
    }
  }
  seedParticles();

  function updateParticles(dt, season) {
    particleClock += dt;
    for (const p of particles) {
      p.y += p.speed * dt;
      p.x += Math.sin(particleClock * 1.3 + p.phase) * p.drift * dt;
      p.spin += dt * 2;
      if (p.y > 600) { p.y = -10; p.x = Math.random() * FIELD.width; }
      if (p.x < -10) p.x = FIELD.width + 10;
      if (p.x > FIELD.width + 10) p.x = -10;
    }
  }

  function drawParticles(season) {
    const leafColor = season.key === 'gugur' ? '#d98a45' : season.key === 'panas' ? '#f0d68a' : '#dff2c0';
    for (const p of particles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      ctx.globalAlpha = 0.5;
      if (p.leaf) {
        ctx.fillStyle = leafColor;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 1.5, p.r * 0.7, 0, 0, TAU);
        ctx.fill();
      } else {
        ctx.fillStyle = '#fffbe8';
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 0.7, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // ---- background ------------------------------------------------------

  function drawSky(season) {
    const g = ctx.createLinearGradient(0, 0, 0, 520);
    g.addColorStop(0, season.skyTop);
    g.addColorStop(1, season.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // sun
    ctx.save();
    ctx.globalAlpha = 0.85;
    const sx = 1140, sy = 76;
    const sg = ctx.createRadialGradient(sx, sy, 6, sx, sy, 78);
    sg.addColorStop(0, season.sun);
    sg.addColorStop(1, 'rgba(255,245,190,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(sx, sy, 78, 0, TAU); ctx.fill();
    ctx.fillStyle = season.sun;
    ctx.beginPath(); ctx.arc(sx, sy, 30, 0, TAU); ctx.fill();
    ctx.restore();

    // clouds — soft overlapping circles, fixed positions
    drawCloud(210, 78, 1.0, 'rgba(255,255,255,0.72)');
    drawCloud(690, 58, 0.72, 'rgba(255,255,255,0.6)');
    drawCloud(1000, 120, 0.55, 'rgba(255,255,255,0.5)');
  }

  function drawCloud(x, y, s, color) {
    ctx.fillStyle = color;
    const blobs = [[0, 0, 24], [26, 6, 18], [-26, 7, 16], [10, -12, 17], [-12, -8, 15], [48, 12, 13]];
    for (const [dx, dy, r] of blobs) {
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
      ctx.fill();
    }
  }

  function drawHills(season) {
    // far hills
    ctx.fillStyle = season.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 470);
    ctx.bezierCurveTo(180, 380, 380, 440, 560, 402);
    ctx.bezierCurveTo(760, 360, 940, 440, 1280, 386);
    ctx.lineTo(1280, 560); ctx.lineTo(0, 560);
    ctx.closePath(); ctx.fill();

    // near hills / treeline
    ctx.fillStyle = season.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.bezierCurveTo(240, 468, 420, 516, 640, 486);
    ctx.bezierCurveTo(880, 452, 1060, 512, 1280, 474);
    ctx.lineTo(1280, 600); ctx.lineTo(0, 600);
    ctx.closePath(); ctx.fill();

    // little trees on the ridge
    for (let i = 0; i < 14; i++) {
      const tx = 30 + i * 92 + ((i * 37) % 30);
      const ty = 486 + ((i * 53) % 26);
      drawTree(tx, ty, 0.7 + ((i * 17) % 5) / 10, season);
    }
  }

  function drawTree(x, y, s, season) {
    ctx.fillStyle = '#5a3f26';
    ctx.fillRect(x - 3 * s, y - 10 * s, 6 * s, 16 * s);
    const leafy = season.key === 'gugur' ? '#c8813e' : season.key === 'panas' ? '#6f9c46' : '#4f9a4a';
    const leafyLight = season.key === 'gugur' ? '#e0a25c' : season.key === 'panas' ? '#8cbb5c' : '#6cbb5e';
    ctx.fillStyle = leafy;
    ctx.beginPath(); ctx.arc(x, y - 22 * s, 18 * s, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x - 14 * s, y - 14 * s, 12 * s, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 14 * s, y - 14 * s, 12 * s, 0, TAU); ctx.fill();
    ctx.fillStyle = leafyLight;
    ctx.beginPath(); ctx.arc(x - 5 * s, y - 28 * s, 9 * s, 0, TAU); ctx.fill();
  }

  function drawGround(season) {
    // grass band
    const g = ctx.createLinearGradient(0, 520, 0, FIELD.height);
    g.addColorStop(0, season.grass);
    g.addColorStop(1, PALETTE.grassDark);
    ctx.fillStyle = g;
    ctx.fillRect(0, 520, FIELD.width, FIELD.height - 520);

    // grass tufts, deterministic
    ctx.strokeStyle = 'rgba(30,60,28,0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 90; i++) {
      const x = (i * 157) % FIELD.width;
      const y = 528 + ((i * 61) % 180);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 3, y - 7);
      ctx.moveTo(x + 5, y);
      ctx.lineTo(x + 5, y - 9);
      ctx.stroke();
    }
  }

  // ---- garden bed ------------------------------------------------------

  function drawGardenBed(season, hoverPlot) {
    // wooden frame (drop shadow)
    ctx.save();
    ctx.shadowColor = PALETTE.shadow;
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = PALETTE.woodDark;
    roundRect(ctx, GARDEN.x - 20, GARDEN.y - 20, GARDEN_W + 40, GARDEN_H + 40, 18);
    ctx.fill();
    ctx.restore();

    // frame planks
    const fg = ctx.createLinearGradient(0, GARDEN.y - 20, 0, GARDEN.y + 6);
    fg.addColorStop(0, PALETTE.woodLight);
    fg.addColorStop(1, PALETTE.wood);
    ctx.fillStyle = fg;
    roundRect(ctx, GARDEN.x - 20, GARDEN.y - 20, GARDEN_W + 40, GARDEN_H + 40, 18);
    ctx.fill();
    // inner lip (dark) then the soil field
    ctx.fillStyle = PALETTE.soilDark;
    roundRect(ctx, GARDEN.x - 6, GARDEN.y - 6, GARDEN_W + 12, GARDEN_H + 12, 10);
    ctx.fill();

    ctx.fillStyle = '#7a5230';
    roundRect(ctx, GARDEN.x - 4, GARDEN.y - 4, GARDEN_W + 8, GARDEN_H + 8, 8);
    ctx.fill();

    // plank grain lines on the frame
    ctx.strokeStyle = 'rgba(60,36,16,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const y = GARDEN.y - 15 + i * 4;
      ctx.beginPath(); ctx.moveTo(GARDEN.x - 12, y); ctx.lineTo(GARDEN.x + 40, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(GARDEN.x + GARDEN_W - 40, y); ctx.lineTo(GARDEN.x + GARDEN_W + 12, y); ctx.stroke();
    }

    // plots
    for (const p of state0Plots) {
      drawPlot(p, hoverPlot && hoverPlot.index === p.index, season);
    }
  }

  // the renderer needs the plots; main sets this once per frame
  let state0Plots = [];

  function drawPlot(p, hovered, season) {
    const x = p.x, y = p.y, w = p.w, h = p.h;

    // soil base with wetness tint
    const wet = Math.min(1, p.water / 100);
    const dry = 1 - wet;
    ctx.save();
    roundRect(ctx, x, y, w, h, 10);
    ctx.clip();

    // soil gradient
    const sg = ctx.createLinearGradient(x, y, x, y + h);
    sg.addColorStop(0, mix('#a87549', '#5b3a20', wet * 0.55));
    sg.addColorStop(1, mix('#7d5230', '#41280f', wet * 0.55));
    ctx.fillStyle = sg;
    ctx.fillRect(x, y, w, h);

    // tilled rows
    ctx.strokeStyle = 'rgba(40,24,10,0.30)';
    ctx.lineWidth = 3;
    for (let r = 1; r <= 3; r++) {
      const ry = y + (h / 4) * r;
      ctx.beginPath();
      ctx.moveTo(x + 12, ry);
      ctx.bezierCurveTo(x + w * 0.35, ry - 4, x + w * 0.65, ry + 4, x + w - 12, ry);
      ctx.stroke();
    }
    // clods
    ctx.fillStyle = 'rgba(50,30,14,0.22)';
    for (let i = 0; i < 10; i++) {
      const cx = x + 16 + ((i * 71 + p.index * 29) % (w - 32));
      const cy = y + 14 + ((i * 53 + p.index * 17) % (h - 28));
      ctx.beginPath(); ctx.ellipse(cx, cy, 5 + (i % 3), 3, 0.4, 0, TAU); ctx.fill();
    }
    // dry cracks when very dry
    if (p.water < 18) {
      ctx.strokeStyle = 'rgba(30,18,8,0.5)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const cx = x + 30 + i * 44;
        ctx.beginPath();
        ctx.moveTo(cx, y + 30);
        ctx.lineTo(cx + 8, y + 48);
        ctx.lineTo(cx + 2, y + 66);
        ctx.stroke();
      }
    }

    // crop art
    if (p.crop) drawCrop(p, p.crop, season);
    // weeds and pests sit on top of the soil / crop base
    if (p.weed) drawWeeds(p);
    if (p.pest) drawPests(p);

    // death veil
    if (p.crop && p.crop.dead) {
      ctx.fillStyle = 'rgba(40,26,12,0.42)';
      ctx.fillRect(x, y, w, h);
    }

    // water glisten when freshly watered
    if (wet > 0.55) {
      ctx.fillStyle = `rgba(120,180,200,${(wet - 0.5) * 0.12})`;
      ctx.fillRect(x, y, w, h);
    }

    ctx.restore();

    // soil rim
    ctx.strokeStyle = 'rgba(48,30,14,0.55)';
    ctx.lineWidth = 3;
    roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 10);
    ctx.stroke();

    // hover highlight
    if (hovered) {
      ctx.strokeStyle = 'rgba(255,244,200,0.9)';
      ctx.lineWidth = 4;
      roundRect(ctx, x + 1, y + 1, w - 2, h - 2, 10);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,248,214,0.07)';
      roundRect(ctx, x, y, w, h, 10);
      ctx.fill();
    }

    // flash ring on action
    if (p.flash > 0) {
      ctx.strokeStyle = `rgba(255,250,220,${p.flash * 0.9})`;
      ctx.lineWidth = 6;
      roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 9);
      ctx.stroke();
    }

    // status chip: dry / mature / dead reason
    const label = plotStatus(p);
    if (label) {
      const padX = 8;
      ctx.font = font(13, '700');
      const tw = ctx.measureText(label.text).width;
      const bw = tw + padX * 2;
      const bx = x + w - bw - 8;
      const by = y + 8;
      ctx.fillStyle = label.bg;
      roundRect(ctx, bx, by, bw, 22, 11);
      ctx.fill();
      text(label.text, bx + bw / 2, by + 15, 13, label.fg, 'center', '700', 'alphabetic');
    }
  }

  function plotStatus(p) {
    if (p.crop && p.crop.dead) {
      return { text: p.crop.reason.split(' ')[0] + '…', bg: 'rgba(150,40,30,0.9)', fg: '#ffe9e2' };
    }
    if (p.crop && p.crop.stage >= 3) {
      return { text: 'Siap panen', bg: 'rgba(70,120,40,0.92)', fg: '#f3ffe0' };
    }
    if (p.pest) return { text: 'Hama', bg: 'rgba(92,60,112,0.92)', fg: '#f0e0ff' };
    if (p.weed) return { text: 'Gulma', bg: 'rgba(60,110,40,0.92)', fg: '#e6ffd8' };
    if (p.water < 18) return { text: 'Kering', bg: 'rgba(150,100,40,0.9)', fg: '#fff1d8' };
    return null;
  }

  // ---- crop art --------------------------------------------------------

  function drawCrop(p, crop, season) {
    const cx = p.x + p.w / 2;
    const base = p.y + p.h - 26; // ground line inside the plot
    const def = CROPS[crop.type];
    const sw = Math.sin(stateTime * 1.6 + p.index * 0.7) * 0.02; // gentle sway

    if (crop.stage === 0) {
      // seed: a small mound with a half-buried seed and a hairline crack
      ctx.fillStyle = 'rgba(58,36,18,0.85)';
      ctx.beginPath(); ctx.ellipse(cx, base + 4, 30, 12, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e8d9b6';
      ctx.beginPath(); ctx.ellipse(cx + 2, base - 2, 7, 9, 0.3, 0, TAU); ctx.fill();
      ctx.fillStyle = '#b9a77e';
      ctx.beginPath(); ctx.ellipse(cx - 1, base - 4, 2.6, 4, 0.3, 0, TAU); ctx.fill();
      // tiny nub just breaking the soil
      ctx.strokeStyle = def.leaf;
      ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + 6, base - 6); ctx.lineTo(cx + 8, base - 14); ctx.stroke();
      return;
    }

    if (crop.stage === 1) {
      // sprout: a short stem with two seed leaves
      ctx.save();
      ctx.translate(cx, base);
      ctx.rotate(sw);
      ctx.strokeStyle = def.leaf;
      ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-2, -18, 0, -30); ctx.stroke();
      ctx.fillStyle = def.leafLight;
      leafShape(-4, -26, 20, 12, -0.5);
      leafShape(4, -30, 20, 12, 0.5);
      ctx.fillStyle = def.leaf;
      ctx.beginPath(); ctx.arc(0, -32, 4, 0, TAU); ctx.fill();
      ctx.restore();
      return;
    }

    // stage 2 (growing) and 3 (mature)
    const mature = crop.stage >= 3;
    ctx.save();
    ctx.translate(cx, base);
    ctx.rotate(sw);

    if (crop.type === 'lobak') drawLobak(def, mature);
    else if (crop.type === 'tomat') drawTomat(def, mature);
    else drawLabu(def, mature);

    ctx.restore();
  }

  function leafShape(x, y, len, wid, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -wid, len, 0);
    ctx.quadraticCurveTo(len * 0.5, wid, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  function drawLobak(def, mature) {
    // leaves fan
    const n = mature ? 6 : 5;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.42;
      ctx.save();
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = i % 2 === 0 ? def.leaf : def.leafLight;
      ctx.beginPath();
      ctx.ellipse(0, -26, 8, mature ? 30 : 22, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    // root shoulder peeking above the soil
    if (mature) {
      ctx.fillStyle = def.fruit;
      ctx.beginPath(); ctx.ellipse(0, 2, 17, 13, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = def.fruitLight;
      ctx.beginPath(); ctx.ellipse(-4, -2, 7, 5, -0.3, 0, TAU); ctx.fill();
      // striations
      ctx.strokeStyle = 'rgba(150,40,60,0.45)';
      ctx.lineWidth = 1.6;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(i * 7, 4); ctx.lineTo(i * 9, 12); ctx.stroke();
      }
    } else {
      ctx.fillStyle = 'rgba(90,60,30,0.5)';
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 6, 0, 0, TAU); ctx.fill();
    }
  }

  function drawTomat(def, mature) {
    // vine / stake
    ctx.strokeStyle = '#8a6a44';
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -62); ctx.stroke();
    // bush
    ctx.fillStyle = def.leaf;
    ctx.beginPath(); ctx.arc(-16, -26, 18, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(16, -22, 17, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -44, 20, 0, TAU); ctx.fill();
    ctx.fillStyle = def.leafLight;
    ctx.beginPath(); ctx.arc(-8, -38, 12, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(16, -30, 9, 0, TAU); ctx.fill();
    // tomatoes
    const spots = mature
      ? [[-18, -14, 9], [8, -22, 10], [22, -8, 8], [-4, -4, 7]]
      : [[-16, -12, 5], [10, -18, 5]];
    for (const [tx, ty, tr] of spots) {
      ctx.fillStyle = mature ? def.fruit : '#8cbf5a';
      ctx.beginPath(); ctx.arc(tx, ty, tr, 0, TAU); ctx.fill();
      if (mature) {
        ctx.fillStyle = def.fruitLight;
        ctx.beginPath(); ctx.arc(tx - tr * 0.35, ty - tr * 0.35, tr * 0.36, 0, TAU); ctx.fill();
      }
      // calyx
      ctx.fillStyle = def.leaf;
      ctx.beginPath(); ctx.ellipse(tx, ty - tr * 0.85, tr * 0.6, tr * 0.3, 0, 0, TAU); ctx.fill();
    }
  }

  function drawLabu(def, mature) {
    // big leaves on a low vine
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-24, -4); ctx.quadraticCurveTo(-26, -26, -12, -34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, -2); ctx.quadraticCurveTo(28, -22, 16, -32); ctx.stroke();
    for (const [lx, ly, lr] of [[-26, -30, 17], [24, -28, 16], [0, -44, 15]]) {
      ctx.fillStyle = def.leaf;
      ctx.beginPath(); ctx.arc(lx, ly, lr, 0, TAU); ctx.fill();
      ctx.fillStyle = def.leafLight;
      ctx.beginPath(); ctx.arc(lx - lr * 0.25, ly - lr * 0.3, lr * 0.6, 0, TAU); ctx.fill();
    }
    // the pumpkin
    const size = mature ? 1 : 0.62;
    const py = -8;
    const pw = 30 * size, ph = 25 * size;
    ctx.fillStyle = mature ? def.fruit : '#9fbf5e';
    ctx.beginPath(); ctx.ellipse(0, py, pw, ph, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-pw * 0.55, py + 2, pw * 0.6, ph * 0.9, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(pw * 0.55, py + 2, pw * 0.6, ph * 0.9, 0, 0, TAU); ctx.fill();
    // ribs
    ctx.strokeStyle = mature ? 'rgba(180,100,20,0.55)' : 'rgba(90,120,40,0.5)';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(i * pw * 0.5, py, pw * 0.16, ph * 0.96, 0, 0, TAU);
      ctx.stroke();
    }
    // highlight
    if (mature) {
      ctx.fillStyle = def.fruitLight;
      ctx.beginPath(); ctx.ellipse(-pw * 0.35, py - ph * 0.4, pw * 0.28, ph * 0.22, -0.4, 0, TAU); ctx.fill();
    }
    // stem
    ctx.fillStyle = '#6d7a36';
    ctx.fillRect(-4, py - ph - 8, 8, 12);
  }

  function drawWeeds(p) {
    const cx = p.x + p.w / 2;
    const base = p.y + p.h - 20;
    for (let i = 0; i < 3; i++) {
      const wx = cx - 40 + i * 40 + ((p.index * 13 + i * 7) % 12);
      const hh = 20 + ((i * 11 + p.index * 5) % 14);
      ctx.strokeStyle = i % 2 ? PALETTE.weed : PALETTE.weedDark;
      ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(wx, base);
      ctx.quadraticCurveTo(wx - 8, base - hh * 0.6, wx - 5, base - hh);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx, base);
      ctx.quadraticCurveTo(wx + 8, base - hh * 0.5, wx + 6, base - hh * 0.9);
      ctx.stroke();
      ctx.fillStyle = PALETTE.weed;
      ctx.beginPath(); ctx.arc(wx - 6, base - hh, 3.5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(wx + 7, base - hh * 0.9, 3, 0, TAU); ctx.fill();
    }
  }

  function drawPests(p) {
    // three little beetles crawling near the crop
    const cx = p.x + p.w / 2;
    const base = p.y + p.h - 40;
    for (let i = 0; i < 3; i++) {
      const px = cx - 22 + i * 22 + Math.sin(stateTime * 2 + i + p.index) * 4;
      const py = base + (i % 2) * 16;
      ctx.fillStyle = PALETTE.pest;
      ctx.beginPath(); ctx.ellipse(px, py, 8, 6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = PALETTE.pestLight;
      ctx.beginPath(); ctx.ellipse(px - 2, py - 2, 3, 2.4, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = PALETTE.pest;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(px - 5, py - 5); ctx.lineTo(px - 8, py - 9); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px + 5, py - 5); ctx.lineTo(px + 8, py - 9); ctx.stroke();
    }
  }

  // ---- HUD -------------------------------------------------------------

  function drawTopBar(state) {
    // wood panel across the top
    ctx.save();
    ctx.shadowColor = PALETTE.shadow;
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = PALETTE.woodDark;
    roundRect(ctx, 20, 14, FIELD.width - 40, 84, 16);
    ctx.fill();
    ctx.restore();
    const g = ctx.createLinearGradient(0, 14, 0, 98);
    g.addColorStop(0, PALETTE.woodLight);
    g.addColorStop(1, PALETTE.wood);
    ctx.fillStyle = g;
    roundRect(ctx, 20, 14, FIELD.width - 40, 84, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,36,16,0.5)';
    ctx.lineWidth = 2;
    roundRect(ctx, 20, 14, FIELD.width - 40, 84, 16);
    ctx.stroke();

    // ---- coins (top-left)
    drawCoin(64, 56, 22);
    text(formatNum(state.coins), 96, 68, 34, '#fff6dd', 'left', '800');
    text('KOIN', 98, 88, 12, '#e8d2a8', 'left', '700');
    // best / harvest count beneath
    text(`Panen: ${state.harvestTotal}`, 96, 44, 12, '#efdcb8', 'left', '600');

    // ---- season calendar (centre)
    const season = seasonOfState(state);
    const calX = FIELD.width / 2;
    // season emblem
    drawSeasonEmblem(calX - 172, 56, season);
    text(season.name.toUpperCase(), calX - 140, 52, 24, '#fff6dd', 'left', '800');
    text(`Musim ${seasonIndex(state) + 1} / 3`, calX - 138, 74, 12, '#e6cf9f', 'left', '600');
    // day dots
    const dotStart = calX + 6;
    for (let d = 1; d <= DAYS_PER_SEASON; d++) {
      const dx = dotStart + (d - 1) * 22;
      const passed = d < dayInSeasonState(state);
      const current = d === dayInSeasonState(state);
      ctx.beginPath(); ctx.arc(dx, 58, current ? 9 : 7, 0, TAU);
      ctx.fillStyle = current ? '#ffe08a' : passed ? '#caa25a' : 'rgba(255,246,220,0.18)';
      ctx.fill();
      if (current) {
        ctx.strokeStyle = '#fff6dd'; ctx.lineWidth = 2.5; ctx.stroke();
      }
    }
    text(`Hari ${dayInSeasonState(state)} dari ${DAYS_PER_SEASON}`, dotStart, 84, 12, '#e6cf9f', 'left', '600');

    // ---- day number / total (right side, before instructions)
    const rightX = FIELD.width - 44;
    text(`Hari ${state.day}`, rightX, 54, 26, '#fff6dd', 'right', '800');
    text(`dari ${TOTAL_DAYS_SHOWN}`, rightX, 76, 12, '#e6cf9f', 'right', '600');
  }

  const TOTAL_DAYS_SHOWN = 30;

  function drawSeasonEmblem(x, y, season) {
    ctx.save();
    ctx.translate(x, y);
    if (season.key === 'semi') {
      ctx.fillStyle = '#8fd06a';
      leafShape(-10, 4, 26, 13, -0.4);
      ctx.fillStyle = '#6cbb52';
      leafShape(10, -6, 24, 12, 0.5);
      ctx.fillStyle = '#ffe28a';
      ctx.beginPath(); ctx.arc(0, 6, 6, 0, TAU); ctx.fill();
    } else if (season.key === 'panas') {
      ctx.fillStyle = '#ffd45e';
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#ffd45e'; ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 15, Math.sin(a) * 15);
        ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#e58f3c';
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i / 5) * TAU;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 9, Math.sin(a) * 9, 8, 5.5, a, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(-2, 8, 4, 12);
    }
    ctx.restore();
  }

  function drawCoin(x, y, r) {
    if (r <= 1) return;
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r);
    g.addColorStop(0, '#ffe9a0');
    g.addColorStop(1, '#d9a52a');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#b5831f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r - 1, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#b5831f';
    ctx.font = font(r * 0.95, '800');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('S', x, y + 1);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
  }

  // ---- sidebar: seeds + basket ----------------------------------------

  function drawSidebar(state, hoverUi) {
    // panel
    ctx.save();
    ctx.shadowColor = PALETTE.shadow;
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = 'rgba(30,42,24,0.92)';
    roundRect(ctx, SIDEBAR.x, SIDEBAR.y, SIDEBAR.w, SIDEBAR.h, 16);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, SIDEBAR.x, SIDEBAR.y, SIDEBAR.w, SIDEBAR.h, 16);
    ctx.stroke();

    text('BENIH & KERANJANG', SIDEBAR.x + 16, SIDEBAR.y + 30, 15, '#d5e6bb', 'left', '800');

    // seed cards
    for (let i = 0; i < CROP_ORDER.length; i++) {
      const key = CROP_ORDER[i];
      drawSeedCard(key, i, state, hoverUi);
    }

    // basket divider
    const by = SIDEBAR.y + 316;
    ctx.strokeStyle = 'rgba(140,180,110,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(SIDEBAR.x + 16, by - 10); ctx.lineTo(SIDEBAR.x + SIDEBAR.w - 16, by - 10); ctx.stroke();
    text('HASIL PANEN', SIDEBAR.x + 16, by + 12, 14, '#d5e6bb', 'left', '800');

    let rowY = by + 26;
    for (const key of CROP_ORDER) {
      const def = CROPS[key];
      // swatch
      ctx.fillStyle = def.fruit;
      roundRect(ctx, SIDEBAR.x + 16, rowY, 26, 26, 7);
      ctx.fill();
      ctx.fillStyle = def.fruitLight;
      ctx.beginPath(); ctx.arc(SIDEBAR.x + 24, rowY + 8, 4, 0, TAU); ctx.fill();
      text(def.name, SIDEBAR.x + 52, rowY + 18, 15, '#eef6de', 'left', '600');
      // count pill
      const count = state.basket[key];
      ctx.fillStyle = count > 0 ? 'rgba(120,170,70,0.9)' : 'rgba(255,255,255,0.10)';
      roundRect(ctx, SIDEBAR.x + SIDEBAR.w - 58, rowY + 1, 42, 24, 12);
      ctx.fill();
      text('×' + count, SIDEBAR.x + SIDEBAR.w - 37, rowY + 18, 14, count > 0 ? '#f4ffe4' : '#9fae8e', 'center', '700');
      rowY += 34;
    }

    // controls hint box
    const hb = rowY + 12;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    roundRect(ctx, SIDEBAR.x + 12, hb, SIDEBAR.w - 24, SIDEBAR.h - (hb - SIDEBAR.y) - 12, 10);
    ctx.fill();
    const lines = [
      'Klik bedeng: tanam / siram / panen',
      'Klik kanan / 1-2-3: pilih benih',
      'Spasi: siram semua   Enter: akhiri hari',
    ];
    lines.forEach((line, i) => text(line, SIDEBAR.x + 22, hb + 22 + i * 19, 11.5, '#c3d4ae', 'left', '500'));
  }

  function drawSeedCard(key, i, state, hoverUi) {
    const def = CROPS[key];
    const r = seedCardRect(i);
    const selected = state.selected === key;
    const affordable = state.coins >= def.seedCost;
    const hoverCard = hoverUi && hoverUi.type === 'card' && hoverUi.index === i;
    const hoverBuy = hoverUi && hoverUi.type === 'buy' && hoverUi.index === i;

    ctx.fillStyle = selected ? 'rgba(120,170,80,0.28)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = selected ? '#a6d97a' : hoverCard ? 'rgba(200,230,160,0.5)' : 'rgba(255,255,255,0.10)';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.stroke();

    // seed icon
    ctx.fillStyle = 'rgba(30,40,22,0.7)';
    roundRect(ctx, r.x + 12, r.y + 14, 46, 46, 10);
    ctx.fill();
    const ix = r.x + 35, iy = r.y + 37;
    // tiny crop emblem
    ctx.fillStyle = def.leaf;
    ctx.beginPath(); ctx.ellipse(ix - 5, iy - 6, 9, 5, -0.6, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(ix + 5, iy - 4, 9, 5, 0.6, 0, TAU); ctx.fill();
    ctx.fillStyle = def.fruit;
    ctx.beginPath(); ctx.arc(ix, iy + 8, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = def.fruitLight;
    ctx.beginPath(); ctx.arc(ix - 2.5, iy + 5, 2.6, 0, TAU); ctx.fill();

    text(def.name, r.x + 68, r.y + 28, 17, selected ? '#f4ffe6' : '#e9f3dc', 'left', '800');
    text(def.blurb, r.x + 68, r.y + 46, 11.5, '#a9bd92', 'left', '500');

    // stock
    ctx.fillStyle = 'rgba(20,28,16,0.55)';
    roundRect(ctx, r.x + 68, r.y + 56, 46, 22, 8);
    ctx.fill();
    text('×' + state.seeds[key], r.x + 91, r.y + 72, 14, state.seeds[key] > 0 ? '#f6ffe8' : '#d98a7a', 'center', '800');

    // buy pill
    const b = buyButtonRectSafe(i);
    ctx.fillStyle = hoverBuy && affordable ? '#e8b95a' : affordable ? 'rgba(242,193,78,0.9)' : 'rgba(120,110,80,0.5)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 9);
    ctx.fill();
    text('Beli ' + def.seedCost, b.x + b.w / 2, b.y + 17, 12.5, affordable ? '#3a2a10' : '#c9c1a8', 'center', '800');
    drawCoin(b.x + 12, b.y + 25, 0); // no-op placeholder to keep layout code simple
  }

  // avoid importing config twice inside the draw functions above
  function buyButtonRectSafe(i) {
    const r = seedCardRect(i);
    return { x: r.x + 156, y: r.y + 52, w: 92, h: 30 };
  }

  // ---- well, can gauge, end-day button --------------------------------

  function drawWell(state, hoverUi) {
    const { x, y, r } = WELL;
    const hover = hoverUi && hoverUi.type === 'well';
    // stone ring
    ctx.save();
    ctx.shadowColor = PALETTE.shadow;
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = hover ? '#9aa0a6' : '#8a9096';
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.82, 0, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#6f757b';
    ctx.beginPath(); ctx.ellipse(x, y + 6, r - 4, r * 0.72, 0, 0, TAU); ctx.fill();
    // water
    const wg = ctx.createRadialGradient(x - 8, y, 4, x, y + 6, r - 10);
    wg.addColorStop(0, '#8ed3e8');
    wg.addColorStop(1, '#2f7fa0');
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.ellipse(x, y + 6, r - 12, r * 0.58, 0, 0, TAU); ctx.fill();
    // ripple
    const rp = (stateTime * 0.5) % 1;
    ctx.strokeStyle = `rgba(220,245,255,${0.4 * (1 - rp)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y + 6, (r - 12) * rp, (r * 0.58) * rp, 0, 0, TAU); ctx.stroke();
    // stones around
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      ctx.fillStyle = i % 2 ? '#9aa0a6' : '#7f858b';
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r * 0.78) + 2, 7, 5, a, 0, TAU);
      ctx.fill();
    }
    text('SUMUR', x, y + r * 0.72 + 22, 12, '#f1ecd8', 'center', '800');
    text('klik: isi kaleng', x, y + r * 0.72 + 38, 10.5, '#d5cdb0', 'center', '500');
  }

  function drawCanGauge(state) {
    const { x, y, w, h } = CAN_GAUGE;
    // label
    text('AIR KALENG', x, y - 16, 12, '#e9f0d6', 'left', '800');
    // body
    ctx.fillStyle = 'rgba(20,30,20,0.65)';
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,200,170,0.4)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.stroke();
    const frac = state.can / CAN_CAPACITY;
    if (frac > 0) {
      const iw = Math.max(h, (w - 6) * frac);
      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, '#9fe0f2');
      g.addColorStop(1, '#3b93b8');
      ctx.fillStyle = g;
      roundRect(ctx, x + 3, y + 3, iw, h - 6, (h - 6) / 2);
      ctx.fill();
    }
    // droplet ticks
    text(`${state.can} / ${CAN_CAPACITY}`, x + w - 12, y + h / 2 + 1, 15, '#eaf6ff', 'right', '800', 'middle');
  }

  function drawEndButton(state, hoverUi) {
    const { x, y, w, h } = END_BUTTON;
    const hover = hoverUi && hoverUi.type === 'end';
    ctx.save();
    ctx.shadowColor = PALETTE.shadow;
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, hover ? '#8fc46a' : '#79ad57');
    g.addColorStop(1, hover ? '#5f9443' : '#4f7f38');
    ctx.fillStyle = g;
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 14);
    ctx.stroke();
    // moon icon
    ctx.fillStyle = '#f7f3d8';
    ctx.beginPath();
    ctx.arc(x + 38, y + h / 2, 15, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#6aa24c';
    ctx.beginPath();
    ctx.arc(x + 45, y + h / 2 - 4, 13, 0, TAU);
    ctx.fill();
    text('AKHIRI HARI', x + 66, y + 28, 17, '#fbfff0', 'left', '800');
    text('Enter', x + 66, y + 47, 12, '#dff0c8', 'left', '600');
  }

  // ---- toasts ----------------------------------------------------------

  function drawToasts(state) {
    const baseY = 590;
    let i = 0;
    for (const t of state.toasts) {
      const alpha = Math.min(1, t.life);
      ctx.globalAlpha = alpha;
      ctx.font = font(14, '700');
      const tw = ctx.measureText(t.text).width;
      const bw = tw + 34;
      const bx = GARDEN.x + GARDEN_W / 2 - bw / 2;
      const by = baseY - i * 32;
      ctx.fillStyle = 'rgba(28,40,22,0.88)';
      roundRect(ctx, bx, by, bw, 26, 13);
      ctx.fill();
      ctx.strokeStyle = 'rgba(180,220,140,0.4)';
      ctx.lineWidth = 1.5;
      roundRect(ctx, bx, by, bw, 26, 13);
      ctx.stroke();
      text(t.text, bx + bw / 2, by + 17, 14, '#eef8dc', 'center', '700');
      ctx.globalAlpha = 1;
      i++;
      if (i >= 4) break;
    }
    ctx.globalAlpha = 1;
  }

  // ---- watering can cursor --------------------------------------------

  function drawCursor(state, pointer, hoverPlot) {
    if (!pointer.inside) return;
    const x = pointer.x, y = pointer.y;

    // small ground marker on the hovered plot
    if (hoverPlot) {
      ctx.strokeStyle = 'rgba(255,250,220,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, 16, 7, 0, 0, TAU);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(x, y);
    if (pointer.down) ctx.scale(0.94, 0.94);

    // shadow
    ctx.fillStyle = 'rgba(20,26,12,0.22)';
    ctx.beginPath(); ctx.ellipse(8, 24, 20, 7, 0, 0, TAU); ctx.fill();

    // can body (galvanised green), tilted so the spout points left-down
    ctx.save();
    ctx.rotate(-0.18);
    // body
    const bg = ctx.createLinearGradient(0, -10, 0, 24);
    bg.addColorStop(0, '#9fc4a4');
    bg.addColorStop(1, '#5c8a6b');
    ctx.fillStyle = bg;
    roundRect(ctx, -6, -8, 34, 30, 8);
    ctx.fill();
    ctx.strokeStyle = '#3f6049';
    ctx.lineWidth = 2;
    roundRect(ctx, -6, -8, 34, 30, 8);
    ctx.stroke();
    // top handle
    ctx.strokeStyle = '#3f6049';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(11, -8, 9, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    // spout
    ctx.beginPath();
    ctx.moveTo(-5, 4);
    ctx.lineTo(-30, -10);
    ctx.lineTo(-26, -16);
    ctx.lineTo(-2, -2);
    ctx.closePath();
    ctx.fillStyle = '#6f9a78';
    ctx.fill();
    ctx.strokeStyle = '#3f6049';
    ctx.stroke();
    // rose (sprinkler head)
    ctx.fillStyle = '#c9a24a';
    ctx.beginPath(); ctx.ellipse(-30, -13, 6, 8, 0.5, 0, TAU); ctx.fill();
    // water level line
    ctx.fillStyle = 'rgba(150,220,240,0.35)';
    roundRect(ctx, -3, 8, 28, 11, 4);
    ctx.fill();
    ctx.restore();

    // droplets when hovering a plot
    if (hoverPlot) {
      const t = stateTime * 4;
      for (let i = 0; i < 3; i++) {
        const dy = ((t + i * 0.9) % 1.6);
        ctx.fillStyle = `rgba(140,215,240,${0.8 - dy * 0.4})`;
        ctx.beginPath();
        ctx.ellipse(-26 + i * 4, -18 + dy * 26, 2.4, 4, 0, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();

    // pointer dot
    ctx.fillStyle = 'rgba(255,255,240,0.85)';
    ctx.beginPath(); ctx.arc(x, y, 2.4, 0, TAU); ctx.fill();
  }

  // ---- overlays --------------------------------------------------------

  function drawStartPanel(state, hoverUi) {
    ctx.fillStyle = 'rgba(20,26,14,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    const pw = 660, ph = 372;
    const px = (FIELD.width - pw) / 2;
    const py = 178;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = 'rgba(38,52,30,0.96)';
    roundRect(ctx, px, py, pw, ph, 22);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#7f9f5e';
    ctx.lineWidth = 3;
    roundRect(ctx, px, py, pw, ph, 22);
    ctx.stroke();

    // little sun emblem
    drawSun(px + pw / 2, py + 48);

    text('SUNSPROUT', FIELD.width / 2, py + 108, 52, '#f6f1d6', 'center', '800');
    text('GARDEN', FIELD.width / 2, py + 152, 30, '#c9e29c', 'center', '800');
    text('Kebun kecil, tiga musim, satu panen besar.', FIELD.width / 2, py + 182, 15, '#cfdcbb', 'center', '500');

    // start button
    const bw = 300, bh = 58, bx = FIELD.width / 2 - bw / 2, by = py + ph - 138;
    const hover = hoverUi && hoverUi.type === 'start';
    const g = ctx.createLinearGradient(0, by, 0, by + bh);
    g.addColorStop(0, hover ? '#9fd070' : '#86b95c');
    g.addColorStop(1, hover ? '#6da546' : '#578739');
    ctx.fillStyle = g;
    roundRect(ctx, bx, by, bw, bh, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    roundRect(ctx, bx, by, bw, bh, 14);
    ctx.stroke();
    text('MULAI BERKEBUN', FIELD.width / 2, by + 36, 20, '#fffff0', 'center', '800');
    text('klik atau tekan Enter', FIELD.width / 2, by + 78, 12.5, '#d3e3bd', 'center', '500');

    text('Klik bedeng untuk menanam · Spasi menyiram · Enter mengakhiri hari · P jeda · R mulai ulang',
      FIELD.width / 2, py + ph - 26, 11.5, '#a9bd90', 'center', '500');
  }

  function drawSun(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#ffd766';
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ffd766'; ctx.lineWidth = 4;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + stateTime * 0.15;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 26, Math.sin(a) * 26);
      ctx.lineTo(Math.cos(a) * 34, Math.sin(a) * 34);
      ctx.stroke();
    }
    ctx.fillStyle = '#8dbb52';
    ctx.beginPath(); ctx.ellipse(-26, 16, 12, 6, -0.5, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawPausePanel() {
    ctx.fillStyle = 'rgba(16,22,12,0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const pw = 420, ph = 180;
    const px = (FIELD.width - pw) / 2, py = (FIELD.height - ph) / 2 - 20;
    ctx.fillStyle = 'rgba(38,52,30,0.97)';
    roundRect(ctx, px, py, pw, ph, 18);
    ctx.fill();
    ctx.strokeStyle = '#7f9f5e'; ctx.lineWidth = 2.5;
    roundRect(ctx, px, py, pw, ph, 18);
    ctx.stroke();
    text('JEDA', FIELD.width / 2, py + 66, 34, '#f6f1d6', 'center', '800');
    text('Kebun menunggu. Tekan P atau Esc untuk lanjut.', FIELD.width / 2, py + 100, 13.5, '#cfdcbb', 'center', '500');
    text('R: mulai ulang', FIELD.width / 2, py + 138, 13, '#a9bd90', 'center', '600');
  }

  function drawOverPanel(state, hoverUi) {
    ctx.fillStyle = 'rgba(16,22,12,0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    const pw = 620, ph = 440;
    const px = (FIELD.width - pw) / 2, py = 140;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = 'rgba(36,50,28,0.97)';
    roundRect(ctx, px, py, pw, ph, 22);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#8fae6a';
    ctx.lineWidth = 3;
    roundRect(ctx, px, py, pw, ph, 22);
    ctx.stroke();

    text('MUSIM GUGUR BERAKHIR', FIELD.width / 2, py + 58, 30, '#f4efd3', 'center', '800');
    text('Panen musim ini sudah selesai. Ini hasil kebunmu.', FIELD.width / 2, py + 84, 13.5, '#c8d7b2', 'center', '500');

    // big coin result
    drawCoin(px + 130, py + 152, 30);
    text(formatNum(state.coins), px + 176, py + 168, 48, '#ffe9a8', 'left', '800');
    text('KOIN AKHIR', px + 178, py + 190, 12, '#cbb98a', 'left', '700');

    // total harvest
    text(String(state.harvestTotal), px + pw - 130, py + 168, 48, '#e7f6cf', 'right', '800');
    text('TOTAL PANEN', px + pw - 130, py + 190, 12, '#b6c8a0', 'right', '700');

    // basket breakdown
    const by = py + 224;
    ctx.strokeStyle = 'rgba(150,190,120,0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(px + 40, by); ctx.lineTo(px + pw - 40, by); ctx.stroke();
    for (let i = 0; i < CROP_ORDER.length; i++) {
      const key = CROP_ORDER[i];
      const def = CROPS[key];
      const cx = px + 40 + i * ((pw - 80) / 3);
      ctx.fillStyle = def.fruit;
      ctx.beginPath(); ctx.arc(cx + 14, by + 30, 12, 0, TAU); ctx.fill();
      ctx.fillStyle = def.fruitLight;
      ctx.beginPath(); ctx.arc(cx + 10, by + 26, 4, 0, TAU); ctx.fill();
      text(def.name, cx + 34, by + 27, 14, '#e6efd6', 'left', '600');
      text('×' + state.basket[key], cx + 34, by + 45, 13, '#a9bd90', 'left', '700');
    }

    // restart button
    const bw = 300, bh = 56, bx = FIELD.width / 2 - bw / 2, bry = py + ph - 92;
    const hover = hoverUi && (hoverUi.type === 'restart' || hoverUi.type === 'anywhere');
    const g = ctx.createLinearGradient(0, bry, 0, bry + bh);
    g.addColorStop(0, hover ? '#9fd070' : '#86b95c');
    g.addColorStop(1, hover ? '#6da546' : '#578739');
    ctx.fillStyle = g;
    roundRect(ctx, bx, bry, bw, bh, 14);
    ctx.fill();
    text('MAIN LAGI', FIELD.width / 2, bry + 36, 20, '#fffff0', 'center', '800');
    text('tekan R atau klik', FIELD.width / 2, bry + 90, 12, '#c8d7b2', 'center', '500');
  }

  // ---- helpers ---------------------------------------------------------

  function seasonOfState(state) {
    const s = Math.min(SEASONS.length - 1, Math.floor((state.day - 1) / DAYS_PER_SEASON));
    return SEASONS[s];
  }
  function seasonIndex(state) {
    return Math.min(SEASONS.length - 1, Math.floor((state.day - 1) / DAYS_PER_SEASON));
  }
  function dayInSeasonState(state) {
    return ((state.day - 1) % DAYS_PER_SEASON) + 1;
  }

  function formatNum(n) {
    return String(Math.round(n));
  }

  function mix(a, b, t) {
    const pa = hexToRgb(a), pb = hexToRgb(b);
    const r = Math.round(pa[0] + (pb[0] - pa[0]) * t);
    const g = Math.round(pa[1] + (pb[1] - pa[1]) * t);
    const bl = Math.round(pa[2] + (pb[2] - pa[2]) * t);
    return `rgb(${r},${g},${bl})`;
  }
  function hexToRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  // ---- master draw -----------------------------------------------------

  let stateTime = 0;

  function draw(state, pointer, hover, dt) {
    stateTime = state.time;
    state0Plots = state.plots;
    if (dt) updateParticles(dt, seasonOfState(state));

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    const season = seasonOfState(state);
    drawSky(season);
    drawHills(season);
    drawGround(season);

    // hugs the garden: the bed is the star
    drawGardenBed(season, hover.plot);

    drawToasts(state);
    drawWell(state, hover.ui);
    drawCanGauge(state);
    drawEndButton(state, hover.ui);
    drawSidebar(state, hover.ui);
    drawTopBar(state);
    drawParticles(season);

    if (state.screen === SCREEN_START) {
      drawStartPanel(state, hover.ui);
      if (pointer.inside) drawCursor(state, pointer, null);
      return;
    }
    if (state.screen !== SCREEN_OVER && pointer.inside) drawCursor(state, pointer, hover.plot);
    if (state.screen === SCREEN_PAUSED) drawPausePanel();
    if (state.screen === SCREEN_OVER) drawOverPanel(state, hover.ui);
  }

  resize();
  window.addEventListener('resize', resize);

  return { draw, resize, toField, get view() { return view; } };
}