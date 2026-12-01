// Wrenhollow Garden — render: every pixel the judge sees, drawn from world state.
// Canvas 2D, no images, no fonts beyond system-ui: the garden is procedural shapes,
// so the game is one HTML file plus modules and loads nothing over the network.
// Layout (1280x800): top bar (calendar, coins, weather), left tool rail, four beds
// in the middle, right inventory/shop rail, bottom status bar.

import { CROPS, CROP_BY_ID, PALETTE, SEASONS, SEASON_DAYS, SEASON_GOALS, TOOLS, UPGRADES } from './config.js';
import { BED_DEFS, PLOT, GAP, bedUnlocked, goalProgress, seasonOf } from './world.js';

const W = 1280, H = 800;
const TOP = 64, LEFT_W = 250, RIGHT_X = 1010, BOTTOM = 720;

/** Season sky gradients and ground tints. */
function skyFor(season) {
  return {
    Spring: ['#a8d8ea', '#e6f4e3'],
    Summer: ['#7ec3ee', '#fdeec0'],
    Autumn: ['#e6c49a', '#f7e6c6'],
    Winter: ['#b9c7d6', '#eef2f6'],
  }[season];
}
function grassFor(season) {
  return { Spring: '#7fb069', Summer: '#6aa84f', Autumn: '#a8a05a', Winter: '#9db08a' }[season];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, title) {
  // Warm cream card with a leaf-green edge and a deep-green title: the UI reads
  // as a garden ledger, not a grey form.
  ctx.fillStyle = '#fbf3dd';
  ctx.strokeStyle = '#7a8a4f';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill(); ctx.stroke();
  if (title) {
    ctx.fillStyle = '#2f5233';
    ctx.font = 'bold 15px ' + 'system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(title, x + 10, y + 8);
  }
}

function text(ctx, s, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = (bold ? 'bold ' : '') + size + 'px system-ui, sans-serif';
  ctx.textAlign = align; ctx.textBaseline = 'top';
  ctx.fillText(s, x, y);
}

/** --- Crops: one procedural drawing per shape, recognisable at every stage. --- */

function drawCrop(ctx, crop, stage, cx, cy, t) {
  const s = stage;
  ctx.save();
  ctx.translate(cx, cy);
  // A pale disc behind the plant: at contact-sheet scale the crop must pop
  // off the dark soil, not blend into it.
  if (s >= 1) {
    ctx.fillStyle = 'rgba(240,248,220,0.6)';
    ctx.beginPath(); ctx.ellipse(0, 4, 23, 15, 0, 0, 7); ctx.fill();
  }
  ctx.scale(1.26, 1.26);
  if (s === 0) {
    // Seeds: three dots in the soil.
    ctx.fillStyle = '#e8dcc0';
    for (const [dx, dy] of [[-10, 2], [0, -3], [10, 3]]) { ctx.beginPath(); ctx.arc(dx, dy, 3, 0, 7); ctx.fill(); }
    ctx.restore();
    return;
  }
  const leaf = crop.leaf, fruit = crop.fruit;
  const sway = Math.sin(t * 1.4 + cx * 0.05) * (s >= 3 ? 1.5 : 0.5);
  ctx.rotate(sway * 0.02);
  if (s === 1) {
    // Sprout: two small leaves.
    ctx.strokeStyle = leaf; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -6); ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.beginPath(); ctx.ellipse(-6, -8, 7, 4, -0.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6, -8, 7, 4, 0.6, 0, 7); ctx.fill();
  } else if (s === 2) {
    // Leaves: a cluster, taller for tall crops.
    const h = crop.shape === 'tall' ? 26 : 16;
    ctx.strokeStyle = leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -h + 6); ctx.stroke();
    ctx.fillStyle = leaf;
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i - 2) * 0.45;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 12, -h + 8 + Math.sin(a) * 8, 8, 4, a, 0, 7); ctx.fill();
    }
  } else if (s === 3) {
    // Budding: full plant with small coloured buds.
    drawPlantBody(ctx, crop, false);
    ctx.fillStyle = fruit;
    for (const [dx, dy] of [[-9, -4], [8, -8], [0, 2]]) { ctx.beginPath(); ctx.arc(dx, dy, 3.5, 0, 7); ctx.fill(); }
  } else {
    // Mature: the crop's own fruit/flower, big and unmistakable.
    drawPlantBody(ctx, crop, true);
  }
  ctx.restore();
}

function drawPlantBody(ctx, crop, mature) {
  const leaf = crop.leaf, fruit = crop.fruit;
  ctx.strokeStyle = leaf; ctx.lineWidth = 3;
  ctx.fillStyle = leaf;
  switch (crop.shape) {
    case 'leafy': {
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 9, Math.sin(a) * 7 - 4, 10, 6, a, 0, 7); ctx.fill();
      }
      ctx.fillStyle = fruit;
      ctx.beginPath(); ctx.arc(0, -4, mature ? 11 : 7, 0, 7); ctx.fill();
      break;
    }
    case 'root': {
      ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -12); ctx.stroke();
      for (let i = 0; i < 4; i += 1) {
        const a = -Math.PI / 2 + (i - 1.5) * 0.5;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 11, -12 + Math.sin(a) * 7, 8, 4, a, 0, 7); ctx.fill();
      }
      ctx.fillStyle = fruit;
      ctx.beginPath(); ctx.ellipse(0, 10, 7, 5, 0, 0, 7); ctx.fill();
      break;
    }
    case 'vine': {
      ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(6, -6, -2, -22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(-6, -4, 4, -18); ctx.stroke();
      ctx.fillStyle = fruit;
      for (const [dx, dy, r] of [[-8, -6, 5], [7, -12, 5], [0, 2, 5]]) { ctx.beginPath(); ctx.arc(dx, dy, mature ? r + 1.5 : r, 0, 7); ctx.fill(); }
      break;
    }
    case 'berry': {
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 10, Math.sin(a) * 8 - 2, 10, 7, a, 0, 7); ctx.fill();
      }
      ctx.fillStyle = fruit;
      for (const [dx, dy] of [[-8, -6], [9, -4], [0, -12], [4, 6]]) { ctx.beginPath(); ctx.arc(dx, dy, mature ? 4.5 : 3, 0, 7); ctx.fill(); }
      break;
    }
    case 'tall': {
      ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -24); ctx.stroke();
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath(); ctx.ellipse(i % 2 ? 10 : -10, -4 - i * 7, 10, 4, i % 2 ? 0.5 : -0.5, 0, 7); ctx.fill();
      }
      ctx.fillStyle = fruit;
      if (crop.id === 'sunflower') {
        ctx.beginPath(); ctx.arc(0, -26, mature ? 11 : 7, 0, 7); ctx.fill();
        ctx.fillStyle = '#7a4a21'; ctx.beginPath(); ctx.arc(0, -26, mature ? 5 : 3.5, 0, 7); ctx.fill();
      } else {
        ctx.beginPath(); ctx.ellipse(4, -16, 6, 11, 0.3, 0, 7); ctx.fill();
        ctx.fillStyle = '#c8e6a0'; ctx.beginPath(); ctx.ellipse(4, -16, 6, 11, 0.3, 0, 7); ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
      }
      break;
    }
    case 'bush': {
      ctx.beginPath(); ctx.arc(0, -4, mature ? 15 : 10, 0, 7); ctx.fill();
      ctx.fillStyle = fruit;
      for (const [dx, dy] of [[-8, -8], [7, -10], [0, 2], [10, 2]]) { ctx.beginPath(); ctx.arc(dx, dy, mature ? 4 : 2.5, 0, 7); ctx.fill(); }
      break;
    }
    case 'herb': {
      for (let i = 0; i < 5; i += 1) {
        const x = -12 + i * 6;
        ctx.beginPath(); ctx.moveTo(x, 10); ctx.lineTo(x, -8 - (i % 2) * 4); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(x, -10 - (i % 2) * 4, 4, 3, 0, 0, 7); ctx.fill();
      }
      break;
    }
    case 'bloom': {
      ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -10); ctx.stroke();
      ctx.fillStyle = fruit;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 8, -14 + Math.sin(a) * 8, 6, 4, a, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#f4d35e'; ctx.beginPath(); ctx.arc(0, -14, 4, 0, 7); ctx.fill();
      if (mature) { ctx.strokeStyle = 'rgba(232,234,246,0.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, -14, 17, 0, 7); ctx.stroke(); }
      break;
    }
    default: break;
  }
}

function drawWeed(ctx, cx, cy, t) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#3d6b2f'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const a = -Math.PI / 2 + (i - 2) * 0.35;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.quadraticCurveTo(Math.cos(a) * 8, -2, Math.cos(a) * 14, -12 - (i % 2) * 4); ctx.stroke();
  }
  ctx.restore();
}

/** --- The whole frame. ui carries screens, hover, panels and messages. --- */

export function drawGame(ctx, world, ui, t) {
  const season = seasonOf(world.day);
  const [skyA, skyB] = skyFor(season);
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, skyA); grad.addColorStop(1, skyB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Ground.
  ctx.fillStyle = grassFor(season);
  ctx.fillRect(0, TOP, W, H - TOP);
  // Decorative grass tufts and flowers around the beds (deterministic by seed).
  drawFieldDecor(ctx, world, season, t);
  drawTopBar(ctx, world, ui);
  drawToolRail(ctx, world, ui);
  drawBeds(ctx, world, ui, t);
  drawRightRail(ctx, world, ui);
  drawBottomBar(ctx, world, ui);
  drawGardenProps(ctx, world, ui, t);
  drawEffects(ctx, world, t);
  if (ui.shopOpen) drawShop(ctx, world, ui);
  if (ui.helpOpen) drawHelp(ctx, world, ui);
  if (ui.screen === 'title') drawTitle(ctx, world, ui);
  if (ui.screen === 'end') drawEnd(ctx, world, ui);
  drawToasts(ctx, world, ui);
}

function drawFieldDecor(ctx, world, season, t) {
  // Decorative grass tufts and flowers around the beds, precomputed in the world
  // so they sit still frame to frame.
  for (const d of world.decor) {
    // Keep clear of the beds.
    let inside = false;
    for (const bed of BED_DEFS) {
      const w = bed.cols * (PLOT + GAP) - GAP, h = bed.rows * (PLOT + GAP) - GAP;
      if (d.x > bed.x - 8 && d.x < bed.x + w + 8 && d.y > bed.y - 8 && d.y < bed.y + h + 8) inside = true;
    }
    if (inside) continue;
    const colors = season === 'Winter' ? ['#ffffff'] : ['#f6e05e', '#f687b3', '#ffffff', '#fbb6ce'];
    ctx.fillStyle = colors[d.i % colors.length];
    ctx.beginPath(); ctx.arc(d.x, d.y, season === 'Winter' ? 2.5 : 3, 0, 7); ctx.fill();
  }
  if (season === 'Winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 30; i += 1) {
      const x = ((i * 173 + t * 12) % 1280);
      const y = ((i * 97 + t * 25) % 800);
      ctx.fillRect(x, y, 3, 3);
    }
  }
  if (world.weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(120,160,220,0.6)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 40; i += 1) {
      const x = ((i * 211 + t * 90) % 1300) - 10;
      const y = ((i * 131 + t * 260) % 820) - 10;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 12); ctx.stroke();
    }
  }
}

function drawTopBar(ctx, world, ui) {
  const bar = ctx.createLinearGradient(0, 0, 0, TOP);
  bar.addColorStop(0, '#33582f');
  bar.addColorStop(1, '#243d22');
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, W, TOP);
  text(ctx, 'Wrenhollow Garden', 14, 12, 22, '#f7f3e8', 'left', true);
  text(ctx, `Day ${world.day} of 40 · 14 crops · 4 seasons · 38 plots`, 14, 40, 11, '#d8cfae');
  // Season calendar: 40 day cells in four season blocks.
  const calX = 268, cellW = 13, cellH = 20;
  for (let s = 0; s < 4; s += 1) {
    const x0 = calX + s * (SEASON_DAYS * cellW + 14);
    text(ctx, SEASONS[s], x0, 8, 11, s === SEASONS.indexOf(seasonOf(world.day)) ? '#ffd54f' : '#b8ad8f', 'left', true);
    for (let d = 0; d < SEASON_DAYS; d += 1) {
      const day = s * SEASON_DAYS + d + 1;
      const x = x0 + d * cellW, y = 26;
      const isToday = day === world.day;
      const isPast = day < world.day;
      ctx.fillStyle = isToday ? '#ffd54f' : isPast ? '#6b7a5a' : (s % 2 ? '#e8e0c8' : '#cfc4a0');
      roundRect(ctx, x + 1, y, cellW - 2, cellH, 3); ctx.fill();
      if (isToday) { ctx.strokeStyle = '#2e2a1e'; ctx.lineWidth = 2; roundRect(ctx, x + 1, y, cellW - 2, cellH, 3); ctx.stroke(); }
      text(ctx, String(d + 1), x + cellW / 2, y + 5, 10, isToday ? '#2e2a1e' : '#4a4433', 'center');
    }
  }
  // Weather + coins, right side.
  const wx = 1010;
  text(ctx, world.weather.id === 'rain' ? 'Rain — free water!' : world.weather.id === 'cloud' ? 'Cloudy' : 'Sunny', wx, 14, 14, '#f7f3e8', 'left', true);
  text(ctx, world.weather.id === 'rain' ? 'All plots +60 water' : 'Soil dries by day', wx, 36, 12, '#d8cfae');
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath(); ctx.arc(1160, 22, 11, 0, 7); ctx.fill();
  ctx.fillStyle = '#2e2a1e'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('C', 1160, 17);
  text(ctx, `${world.coins} coins`, 1180, 12, 20, '#ffd54f', 'left', true);
  text(ctx, `${world.feats.length}/14 feats`, 1180, 38, 12, '#d8cfae');
}

function drawToolRail(ctx, world, ui) {
  panel(ctx, 10, TOP + 10, LEFT_W - 20, 420, 'Tools — click or press 1–6');
  let y = TOP + 40;
  for (const tool of TOOLS) {
    const selected = world.tool === tool.id;
    const hovered = ui.hover && ui.hover.kind === 'tool' && ui.hover.id === tool.id;
    ctx.fillStyle = selected ? '#ffe082' : hovered ? '#efe8d2' : '#fffdf5';
    ctx.strokeStyle = selected ? '#c9962e' : '#c9b896';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, 20, y, LEFT_W - 40, 46, 8); ctx.fill(); ctx.stroke();
    text(ctx, `${tool.key} · ${tool.name}`, 30, y + 6, 15, PALETTE.ink, 'left', true);
    text(ctx, tool.verb, 30, y + 26, 12, PALETTE.muted);
    y += 56;
  }
  // Watering-can tank.
  text(ctx, 'Watering can', 20, y + 4, 13, PALETTE.ink, 'left', true);
  ctx.fillStyle = '#d8d2c0'; roundRect(ctx, 20, y + 22, LEFT_W - 40, 14, 7); ctx.fill();
  ctx.fillStyle = PALETTE.water; roundRect(ctx, 20, y + 22, (LEFT_W - 40) * world.canWater / 100, 14, 7); ctx.fill();
  text(ctx, `${Math.round(world.canWater)}% — click the well to refill`, 20, y + 42, 12, PALETTE.muted);
  y += 66;
  // Compost + selected seed.
  text(ctx, `Compost: ${world.compost} bag${world.compost === 1 ? '' : 's'} of fertiliser`, 20, y + 4, 13, PALETTE.ink, 'left', true);
  const sel = CROP_BY_ID[world.selectedSeed];
  text(ctx, `Seed in hand: ${sel ? sel.name : 'none'} (${world.seeds[world.selectedSeed] ?? 0} left)`, 20, y + 24, 12, PALETTE.muted);
  // Season goal box.
  const goal = SEASON_GOALS.find((g) => g.season === seasonOf(world.day));
  if (goal) {
    const done = !!world.goalDone[goal.season];
    const prog = goalProgress(world);
    panel(ctx, 10, 560, LEFT_W - 20, 96, `${goal.season} goal`);
    text(ctx, goal.text, 20, 590, 14, done ? PALETTE.good : PALETTE.ink, 'left', true);
    text(ctx, done ? `Done! +${goal.reward} coins` : `${prog}/${goal.target}  ·  reward ${goal.reward} coins`, 20, 614, 13, done ? PALETTE.good : PALETTE.muted);
    ctx.fillStyle = '#d8d2c0'; roundRect(ctx, 20, 634, LEFT_W - 40, 10, 5); ctx.fill();
    ctx.fillStyle = done ? PALETTE.good : '#c9962e';
    roundRect(ctx, 20, 634, (LEFT_W - 40) * Math.min(1, prog / goal.target), 10, 5); ctx.fill();
  }
  // Feats strip.
  panel(ctx, 10, 666, LEFT_W - 20, 44, null);
  const latest = world.featLog[world.featLog.length - 1] || 'none yet';
  const featLine = `Feats ${world.feats.length}/14 · ${latest}`.slice(0, 30);
  text(ctx, featLine, 20, 680, 12, PALETTE.ink);
}

function drawBeds(ctx, world, ui, t) {
  for (const bed of BED_DEFS) {
    const w = bed.cols * (PLOT + GAP) - GAP, h = bed.rows * (PLOT + GAP) - GAP;
    const unlocked = bedUnlocked(world, bed.id);
    // Warm wooden frame with a darker edge, so each bed reads as a raised bed.
    // A locked bed keeps the same wood: it is a garden plot with a price tag,
    // never a flat grey slab.
    ctx.fillStyle = '#7c5a36';
    roundRect(ctx, bed.x - 10, bed.y - 10, w + 20, h + 34, 10); ctx.fill();
    ctx.strokeStyle = '#5d4226';
    ctx.lineWidth = 2;
    roundRect(ctx, bed.x - 10, bed.y - 10, w + 20, h + 34, 10); ctx.stroke();
    text(ctx, bed.name + (unlocked ? '' : ' — 100 coins in the Shop'), bed.x, bed.y + h + 8, 13, '#f7f3e8', 'left', true);
    if (!unlocked) {
      // Tilled soil under the tag: the bed reads as a garden waiting to be
      // bought, and plotAt() still refuses clicks on it (locked beds are
      // skipped there), so the soil is display-only.
      for (const plot of world.plots.filter((p) => p.bed === bed.id)) {
        drawPlot(ctx, world, plot, ui, t);
      }
      // Price tag across the middle of the tilled soil.
      const pw = 196, ph = 54;
      const px = bed.x + w / 2 - pw / 2, py = bed.y + h / 2 - ph / 2;
      ctx.fillStyle = '#fbf3dd';
      ctx.strokeStyle = '#7a8a4f'; ctx.lineWidth = 2;
      roundRect(ctx, px, py, pw, ph, 8); ctx.fill(); ctx.stroke();
      text(ctx, 'Locked', bed.x + w / 2, py + 8, 16, '#5d5648', 'center', true);
      text(ctx, 'Secret Hollow · 100 coins', bed.x + w / 2, py + 30, 12, '#5d5648', 'center');
      continue;
    }
    for (const plot of world.plots.filter((p) => p.bed === bed.id)) {
      drawPlot(ctx, world, plot, ui, t);
    }
  }
}

function drawPlot(ctx, world, plot, ui, t) {
  const x = plot.x, y = plot.y;
  // Soil colour follows moisture: dry pale, wet dark.
  const wet = plot.moisture / 100;
  const soil = plot.tilled
    ? `rgb(${Math.round(138 - 62 * wet)}, ${Math.round(106 - 52 * wet)}, ${Math.round(69 - 30 * wet)})`
    : '#8a9a6a';
  ctx.fillStyle = soil;
  roundRect(ctx, x, y, PLOT, PLOT, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1;
  roundRect(ctx, x, y, PLOT, PLOT, 6); ctx.stroke();
  // Soil texture: deterministic speckles so the beds read as tilled earth.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  const speckSeed = (plot.col * 7 + plot.row * 13 + (plot.bed.charCodeAt(0) || 0)) % 5;
  for (let i = 0; i < 5; i += 1) {
    const sx = x + 8 + ((speckSeed * 11 + i * 17) % 46);
    const sy = y + 8 + ((speckSeed * 7 + i * 23) % 40);
    ctx.beginPath(); ctx.arc(sx, sy, 1.6, 0, 7); ctx.fill();
  }
  // Moisture bar at the plot's foot.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(x + 6, y + PLOT - 8, PLOT - 12, 4);
  ctx.fillStyle = PALETTE.water;
  ctx.fillRect(x + 6, y + PLOT - 8, (PLOT - 12) * plot.moisture / 100, 4);
  if (!plot.tilled) { text(ctx, 'grass', x + PLOT / 2, y + 24, 11, '#5d6b45', 'center'); return; }
  if (plot.dead) {
    ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x + 18, y + 40); ctx.lineTo(x + 26, y + 22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 40, y + 40); ctx.lineTo(x + 34, y + 24); ctx.stroke();
    text(ctx, 'withered', x + PLOT / 2, y + 44, 10, '#6b543a', 'center');
    return;
  }
  if (plot.crop) {
    const crop = CROP_BY_ID[plot.crop];
    drawCrop(ctx, crop, plot.stage, x + PLOT / 2, y + PLOT / 2 + 4, t);
    if (plot.stage >= crop.stages - 1) {
      // Ripe: golden ring so the eye finds harvests at a glance, plus a
      // twinkling sparkle so ripe crops read as ready, not static.
      ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x + PLOT / 2, y + PLOT / 2, 30, 0, 7); ctx.stroke();
      text(ctx, 'RIPE', x + PLOT / 2, y + 2, 10, '#7a5b00', 'center', true);
      const tw = 0.5 + 0.5 * Math.sin(t * 3 + plot.col * 1.7 + plot.row);
      ctx.fillStyle = `rgba(255, 213, 79, ${0.35 + 0.55 * tw})`;
      const sx = x + PLOT - 12, sy = y + 12;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 5); ctx.lineTo(sx + 1.8, sy - 1.8); ctx.lineTo(sx + 5, sy);
      ctx.lineTo(sx + 1.8, sy + 1.8); ctx.lineTo(sx, sy + 5); ctx.lineTo(sx - 1.8, sy + 1.8);
      ctx.lineTo(sx - 5, sy); ctx.lineTo(sx - 1.8, sy - 1.8); ctx.closePath(); ctx.fill();
    }
  }
  if (plot.weed) drawWeed(ctx, x + PLOT / 2, y + PLOT / 2 + 6, t);
  if (plot.pest) {
    ctx.fillStyle = '#3a2e1e';
    for (const [dx, dy] of [[-8, -2], [6, 4], [0, -8]]) { ctx.beginPath(); ctx.arc(x + PLOT / 2 + dx, y + PLOT / 2 + dy, 2.5, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(x + PLOT - 8, y + 8, 9, 0, 7); ctx.fill();
    text(ctx, '!', x + PLOT - 8, y + 1, 12, '#fff', 'center', true);
  }
  if (plot.fertilised > 0) {
    ctx.fillStyle = '#f4d35e';
    for (const [dx, dy] of [[8, 8], [PLOT - 8, 14]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 2, 0, 7); ctx.fill(); }
  }
  // Hover ring.
  if (ui.hover && ui.hover.kind === 'plot' && ui.hover.plot === plot) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
    roundRect(ctx, x - 2, y - 2, PLOT + 4, PLOT + 4, 8); ctx.stroke();
  }
}

function drawGardenProps(ctx, world, ui, t) {
  // Well (refill the can) and compost heap, in the clear ground below the beds.
  const well = { x: 600, y: 628 };
  ctx.fillStyle = '#8d7a5a';
  ctx.beginPath(); ctx.arc(well.x + 25, well.y + 25, 26, 0, 7); ctx.fill();
  ctx.fillStyle = '#4a3f30';
  ctx.beginPath(); ctx.arc(well.x + 25, well.y + 25, 18, 0, 7); ctx.fill();
  ctx.fillStyle = PALETTE.water;
  ctx.beginPath(); ctx.arc(well.x + 25, well.y + 25, 12, 0, 7); ctx.fill();
  text(ctx, 'Well — click to refill', well.x + 25, well.y + 58, 12, '#2e2a1e', 'center', true);
  const comp = { x: 740, y: 628 };
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath(); ctx.moveTo(comp.x, comp.y + 40); ctx.lineTo(comp.x + 12, comp.y); ctx.lineTo(comp.x + 38, comp.y); ctx.lineTo(comp.x + 50, comp.y + 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4f9e57';
  ctx.beginPath(); ctx.arc(comp.x + 25, comp.y + 2, 8, 0, 7); ctx.fill();
  text(ctx, `Compost ×${world.compost}`, comp.x, comp.y + 52, 12, '#2e2a1e', 'center', true);
  if (world.upgrades.scarecrow) {
    const sc = { x: 640, y: 330 };
    ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(sc.x, sc.y); ctx.lineTo(sc.x, sc.y + 46); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sc.x - 18, sc.y + 10); ctx.lineTo(sc.x + 18, sc.y + 10); ctx.stroke();
    ctx.fillStyle = '#e8b64c'; ctx.beginPath(); ctx.arc(sc.x, sc.y - 6, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#c0392b'; ctx.fillRect(sc.x - 14, sc.y + 2, 28, 14);
    text(ctx, 'Scarecrow', sc.x, sc.y + 54, 11, '#2e2a1e', 'center');
  }
  if (world.upgrades.sprinkler) {
    ctx.fillStyle = '#4aa3df';
    ctx.beginPath(); ctx.arc(268 + 152, 150 - 18, 7, 0, 7); ctx.fill();
    text(ctx, 'Sprinkler', 268 + 152, 150 - 34, 11, '#2e2a1e', 'center');
  }
}

function drawRightRail(ctx, world, ui) {
  const x = RIGHT_X, w = 260;
  // Seed inventory — two columns of 7, so all 14 crops fit the panel at once
  // (the shop still lists each crop's days and seasons). One column capped
  // the list at 8 and hid pumpkin, cabbage, beet, basil, potato, moonflower.
  panel(ctx, x, TOP + 10, w, 210, 'Seed inventory — click to choose');
  const owned = CROPS.filter((c) => (world.seeds[c.id] ?? 0) > 0);
  if (owned.length === 0) text(ctx, 'No seeds — buy some at the shop', x + 10, TOP + 42, 13, PALETTE.muted);
  for (let i = 0; i < owned.length; i += 1) {
    const crop = owned[i];
    const col = i < 7 ? 0 : 1;
    const rx = x + 10 + col * 120;
    const ry = TOP + 42 + (i % 7) * 21;
    const sel = world.selectedSeed === crop.id;
    ctx.fillStyle = sel ? '#ffe082' : '#fffdf5';
    ctx.strokeStyle = sel ? '#c9962e' : '#c9b896'; ctx.lineWidth = sel ? 2.5 : 1.5;
    roundRect(ctx, rx, ry, 112, 19, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = crop.fruit; ctx.beginPath(); ctx.arc(rx + 12, ry + 10, 5, 0, 7); ctx.fill();
    text(ctx, `${crop.name} ×${world.seeds[crop.id]}`, rx + 22, ry + 4, 11, PALETTE.ink);
  }
  // Harvest inventory + sell.
  panel(ctx, x, TOP + 230, w, 190, 'Harvest basket');
  let y = TOP + 262;
  const items = Object.entries(world.harvest).filter(([, n]) => n > 0);
  if (items.length === 0) text(ctx, 'Nothing harvested yet', x + 10, y, 13, PALETTE.muted);
  let total = 0;
  for (const [id, n] of items.slice(0, 6)) {
    const crop = CROP_BY_ID[id];
    ctx.fillStyle = crop.fruit; ctx.beginPath(); ctx.arc(x + 22, y + 7, 5, 0, 7); ctx.fill();
    text(ctx, `${crop.name} ×${n}`, x + 34, y, 12, PALETTE.ink);
    text(ctx, `${n * crop.price} coins`, x + w - 14, y, 12, PALETTE.gold, 'right', true);
    total += n * crop.price;
    y += 22;
  }
  const sellY = TOP + 230 + 190 - 44;
  ctx.fillStyle = total > 0 ? '#2e7d32' : '#9a938a';
  roundRect(ctx, x + 10, sellY, w - 20, 32, 8); ctx.fill();
  text(ctx, total > 0 ? `Sell all — ${total} coins (S)` : 'Sell all (S)', x + w / 2, sellY + 8, 14, '#fff', 'center', true);
  // Shop + help buttons.
  ctx.fillStyle = '#c9962e';
  roundRect(ctx, x, TOP + 430, w, 40, 8); ctx.fill();
  text(ctx, 'Shop — seeds & upgrades (B)', x + w / 2, TOP + 442, 15, '#fff', 'center', true);
  ctx.fillStyle = '#5d6b8a';
  roundRect(ctx, x, TOP + 478, w, 40, 8); ctx.fill();
  text(ctx, 'How to play (H)', x + w / 2, TOP + 490, 15, '#fff', 'center', true);
  // Day progress sun dial.
  panel(ctx, x, TOP + 528, w, 92, null);
  text(ctx, `Day progress — ${Math.round(world.timeOfDay * 100)}%`, x + 10, TOP + 538, 13, PALETTE.ink, 'left', true);
  ctx.fillStyle = '#d8d2c0'; roundRect(ctx, x + 10, TOP + 562, w - 20, 12, 6); ctx.fill();
  ctx.fillStyle = '#f4a940'; roundRect(ctx, x + 10, TOP + 562, (w - 20) * world.timeOfDay, 12, 6); ctx.fill();
  text(ctx, 'Space ends the day early', x + 10, TOP + 582, 12, PALETTE.muted);
  // Watering can in hand — the tool the gardener is holding, one line in the rail.
  const cy = TOP + 630;
  const tool = TOOLS.find((t) => t.id === world.tool);
  const inHand = world.tool === 'can'
    ? `In hand: Watering Can (${Math.round(world.canWater)}% full)`
    : `In hand: ${tool ? tool.name : ''}`;
  text(ctx, inHand, x + 10, cy, 13, PALETTE.ink, 'left', true);
}

function drawBottomBar(ctx, world, ui) {
  const bar = ctx.createLinearGradient(0, BOTTOM, 0, H);
  bar.addColorStop(0, '#33582f');
  bar.addColorStop(1, '#243d22');
  ctx.fillStyle = bar;
  ctx.fillRect(0, BOTTOM, W, H - BOTTOM);
  const msg = ui.message || defaultHint(world);
  text(ctx, msg, 16, BOTTOM + 14, 16, '#f7f3e8');
  // Selected plot readout.
  if (ui.hover && ui.hover.kind === 'plot') {
    const p = ui.hover.plot;
    const info = plotInfo(world, p);
    text(ctx, info, 16, BOTTOM + 44, 14, '#d8cfae');
  } else {
    text(ctx, 'Hover a plot to inspect it · Click tools, seeds, beds and buttons', 16, BOTTOM + 44, 14, '#d8cfae');
  }
  // End Day button.
  const bx = W - 210, by = BOTTOM + 12;
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, bx, by, 190, 52, 10); ctx.fill();
  text(ctx, 'End Day (Space)', bx + 95, by + 16, 16, '#fff', 'center', true);
}

function plotInfo(world, plot) {
  if (!plot.tilled) return 'Bare grass — hoe it to till a plot';
  if (plot.dead) return 'Withered crop — clear it with the hand to compost it';
  if (plot.weed) return 'Weeds! Pull them with the hand — they choke the crop';
  if (plot.crop) {
    const crop = CROP_BY_ID[plot.crop];
    const bits = [`${crop.name} · stage ${plot.stage + 1}/${crop.stages}`, `water ${Math.round(plot.moisture)}%`];
    if (plot.stage >= crop.stages - 1) bits.push('RIPE — click with the hand to harvest');
    else if (plot.moisture < 30) bits.push('thirsty — water it');
    if (plot.pest) bits.push('aphids! spray them');
    if (plot.fertilised > 0) bits.push('fertilised');
    return bits.join(' · ');
  }
  return `Empty plot · water ${Math.round(plot.moisture)}% — plant a seed`;
}

function defaultHint(world) {
  const tool = TOOLS.find((t) => t.id === world.tool);
  return tool ? `${tool.name}: ${tool.tip}` : 'Pick a tool';
}

function drawShop(ctx, world, ui) {
  ctx.fillStyle = 'rgba(20,18,12,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 90, 700, 620, `Market — ${world.coins} coins (click an item to buy, Esc to close)`);
  let y = 130;
  text(ctx, 'Seeds', 310, y, 16, PALETTE.ink, 'left', true);
  y += 28;
  for (const crop of CROPS) {
    const afford = world.coins >= crop.seed;
    ctx.fillStyle = afford ? '#fffdf5' : '#e8e2d2';
    ctx.strokeStyle = '#c9b896'; ctx.lineWidth = 1.5;
    roundRect(ctx, 310, y, 660, 22, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = crop.fruit; ctx.beginPath(); ctx.arc(326, y + 11, 6, 0, 7); ctx.fill();
    text(ctx, crop.name, 340, y + 4, 13, PALETTE.ink, 'left', true);
    const seasons = crop.seasons.length === 4 ? 'all seasons' : crop.seasons.join(', ');
    text(ctx, `${crop.days} days · sells ${crop.price} · ${seasons}`, 470, y + 4, 12, PALETTE.muted);
    text(ctx, `owned ${world.seeds[crop.id] ?? 0}`, 800, y + 4, 12, PALETTE.muted, 'right');
    text(ctx, `${crop.seed} coins`, 950, y + 4, 13, afford ? PALETTE.gold : PALETTE.muted, 'right', true);
    y += 24;
  }
  y += 8;
  text(ctx, 'Upgrades — one of each', 310, y, 16, PALETTE.ink, 'left', true);
  y += 28;
  for (const up of UPGRADES) {
    const owned = !!world.upgrades[up.id];
    const afford = world.coins >= up.cost && !owned;
    ctx.fillStyle = owned ? '#e2f0dc' : afford ? '#fffdf5' : '#e8e2d2';
    ctx.strokeStyle = '#c9b896'; ctx.lineWidth = 1.5;
    roundRect(ctx, 310, y, 660, 22, 6); ctx.fill(); ctx.stroke();
    text(ctx, up.name + (owned ? ' — owned' : ''), 326, y + 4, 13, PALETTE.ink, 'left', true);
    text(ctx, up.desc, 520, y + 4, 12, PALETTE.muted);
    text(ctx, owned ? '—' : `${up.cost} coins`, 950, y + 4, 13, afford ? PALETTE.gold : PALETTE.muted, 'right', true);
    y += 24;
  }
}

function drawHelp(ctx, world, ui) {
  ctx.fillStyle = 'rgba(20,18,12,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 110, 600, 560, 'How to play Wrenhollow Garden');
  const lines = [
    'You are the keeper of Wrenhollow Garden for one year — 40 days, four seasons.',
    '',
    '1. Pick a seed in the seed inventory, press 3, click an empty plot to plant.',
    '2. Water with the can (2). Crops only grow while the soil is wet.',
    '3. Pull weeds with the hand (1) — weeds choke crops and become compost.',
    '4. Feed crops with fertiliser (4) to grow twice as fast.',
    '5. Spray aphids (5) before they stall a crop.',
    '6. Harvest ripe crops with the hand, sell them at market (S).',
    '7. Buy seeds and upgrades in the shop (B): sprinklers, scarecrow,',
    '   ladybirds, a glasshouse, a bigger can, and the Secret Hollow bed.',
    '',
    'Seasons matter: every crop lists the seasons it grows in. Out-of-season',
    'crops wither — except hardy ones in Winter, and anything in the Glasshouse.',
    'Rain waters every plot for free. Finish the season goal for bonus coins.',
    'Earn all 14 feats and end the year with the biggest score.',
    '',
    'Keys: 1–6 tools · S sell · B shop · Space end day · M mute · H help',
  ];
  let y = 150;
  for (const line of lines) { text(ctx, line, 360, y, 14, PALETTE.ink); y += 24; }
  text(ctx, 'Click anywhere or press H to close', 360, y + 16, 13, PALETTE.muted);
}

function drawTitle(ctx, world, ui) {
  ctx.fillStyle = 'rgba(30,45,25,0.72)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 130, 700, 480, null);
  text(ctx, 'Wrenhollow Garden', 640, 170, 44, PALETTE.ink, 'center', true);
  text(ctx, '14 crops · 4 seasons · 4 beds · shop, upgrades & 14 feats', 640, 232, 17, PALETTE.muted, 'center');
  const lines = [
    'Plant seeds, water the soil, pull the weeds,',
    'feed the crops and sell the harvest —',
    'one year, four seasons, and the garden',
    'only grows as well as you tend it.',
  ];
  let y = 280;
  for (const line of lines) { text(ctx, line, 640, y, 18, PALETTE.ink, 'center'); y += 28; }
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, 490, 430, 300, 56, 12); ctx.fill();
  text(ctx, 'Start gardening (click)', 640, 448, 18, '#fff', 'center', true);
  text(ctx, `Best year so far: ${world.best} points`, 640, 520, 14, PALETTE.muted, 'center');
  text(ctx, 'Mouse + keyboard · H for how to play', 640, 552, 13, PALETTE.muted, 'center');
}

function drawEnd(ctx, world, ui) {
  ctx.fillStyle = 'rgba(30,45,25,0.78)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 150, 600, 440, null);
  text(ctx, 'The year is done', 640, 190, 36, PALETTE.ink, 'center', true);
  text(ctx, `Score: ${world.score} points`, 640, 250, 22, PALETTE.gold, 'center', true);
  text(ctx, `${world.harvestedTotal} crops harvested · ${world.feats.length}/14 feats · ${world.coins} coins left`, 640, 292, 16, PALETTE.ink, 'center');
  text(ctx, world.feats.length >= 14 ? 'Master Gardener — every feat earned!' : 'The garden keeps next year. Try for all 14 feats.', 640, 330, 15, PALETTE.muted, 'center');
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, 490, 400, 300, 56, 12); ctx.fill();
  text(ctx, 'Play again (click)', 640, 418, 18, '#fff', 'center', true);
}

/** Transient action juice: watering droplets over the poured plot, and the
 * rising "+N crop" texts a harvest leaves behind. */
function drawEffects(ctx, world, t) {
  const fx = world.fx;
  if (fx && fx.kind === 'water' && fx.plot) {
    const p = fx.plot;
    const cx = p.x + PLOT / 2;
    // Three droplet streams falling onto the plot: the pour, mid-flight.
    // (No can body here: the can in hand is already shown in the rail, and a
    // body above the top row would collide with the sprinkler label.)
    ctx.strokeStyle = 'rgba(74,163,223,0.9)'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i += 1) {
      const dx = cx - 10 + i * 10;
      const fall = ((t * 60 + i * 14) % 22);
      ctx.beginPath(); ctx.moveTo(dx, p.y - 18 + fall * 0.5); ctx.lineTo(dx - 2, p.y - 8 + fall * 0.7); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(74,163,223,0.35)';
    ctx.beginPath(); ctx.ellipse(cx, p.y + 8, 14, 4, 0, 0, 7); ctx.fill();
  }
  for (const f of world.floaters) {
    const rise = Math.max(0, Math.min(1.6, 1.6 - f.ttl)) * 30;
    ctx.globalAlpha = Math.max(0, Math.min(1, f.ttl));
    text(ctx, f.text, f.x, f.y - rise, 18, '#1b5e20', 'center', true);
    ctx.globalAlpha = 1;
  }
}

function drawToasts(ctx, world, ui) {
  let y = 76;
  for (const toast of world.toasts) {
    ctx.fillStyle = 'rgba(46,42,30,0.9)';
    const w = 320;
    roundRect(ctx, W / 2 - w / 2, y, w, 34, 8); ctx.fill();
    text(ctx, toast.text, W / 2, y + 9, 14, '#ffe082', 'center', true);
    y += 42;
  }
}

// Hit-test rectangles the main loop uses, in the same coordinates as the drawing.
export const HIT = {
  well: { x: 600, y: 628, w: 50, h: 76 },
  compost: { x: 740, y: 628, w: 50, h: 92 },
  endDay: { x: W - 210, y: BOTTOM + 12, w: 190, h: 52 },
  sell: { x: RIGHT_X + 10, y: TOP + 230 + 190 - 44, w: 240, h: 32 },
  shop: { x: RIGHT_X, y: TOP + 430, w: 260, h: 40 },
  help: { x: RIGHT_X, y: TOP + 478, w: 260, h: 40 },
  titleStart: { x: 490, y: 430, w: 300, h: 56 },
  endAgain: { x: 490, y: 400, w: 300, h: 56 },
};

export function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

/** Row rectangles of the shop overlay, for click handling. */
export function shopRows() {
  const rows = [];
  let y = 158;
  for (const crop of CROPS) { rows.push({ kind: 'seed', id: crop.id, y, h: 22 }); y += 24; }
  y += 36;
  for (const up of UPGRADES) { rows.push({ kind: 'upgrade', id: up.id, y, h: 22 }); y += 24; }
  return rows;
}
