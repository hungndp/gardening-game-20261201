// Wrenhollow Garden — main: the game loop, screens, and every click and key.
// The game runs on a fixed 1280x800 logical field, scaled to the window. A day
// lasts DAY_SECONDS of real time, then the night tick runs; Space ends it early.
// ?shot=<name>&seed=<n> stages a screenshot scene instead of the title screen.

import { BEST_KEY, CROPS, DAY_SECONDS, TOOLS } from './config.js';
import { buy, checkFeats, createWorld, endDay, fertilise, hoe, plant, plotAt, sellHarvest, spray, useHand, water } from './world.js';
import { createInput, takeClick, takePressed } from './input.js';
import { drawGame, HIT, inRect, shopRows } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;

let world = createWorld(seed);
world.best = Number(localStorage.getItem(BEST_KEY) || '0') || 0;

const ui = {
  screen: 'title', // title | play | end
  shopOpen: false,
  helpOpen: false,
  message: '',
  messageTtl: 0,
  hover: null,
  shot: params.get('shot') || null,
};

const input = createInput(canvas);

function say(msg, seconds = 3) {
  ui.message = msg;
  ui.messageTtl = seconds;
  if (statusEl) statusEl.textContent = msg;
}

function resize() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  canvas.width = 1280;
  canvas.height = 800;
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(800 * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

/** Apply the tool in hand to a plot, with the right sound and message. */
function applyTool(plot) {
  let msg = null;
  if (world.tool === 'hand') msg = useHand(world, plot);
  else if (world.tool === 'can') msg = water(world, plot);
  else if (world.tool === 'seed') msg = plant(world, plot);
  else if (world.tool === 'fert') msg = fertilise(world, plot);
  else if (world.tool === 'spray') msg = spray(world, plot);
  else if (world.tool === 'hoe') msg = hoe(world, plot);
  if (msg) {
    say(msg);
    if (/Harvested/.test(msg)) sfx.harvest();
    else if (/Watered/.test(msg)) sfx.water();
    else if (/planted/.test(msg)) sfx.plant();
    else if (/No |Need |will not|empty|Nothing|still growing|needs/.test(msg)) sfx.error();
    else sfx.click();
  }
}

function endDayNow() {
  const weather = endDay(world);
  sfx.day();
  say(`Day ${world.day - 1} ends — tomorrow: ${weather.name.toLowerCase()}. ${weather.id === 'rain' ? 'Rain will water every plot.' : ''}`, 4);
  if (world.over) {
    world.score = world.coins + world.harvestedTotal * 5 + world.feats.length * 25;
    if (world.score > world.best) {
      world.best = world.score;
      try { localStorage.setItem(BEST_KEY, String(world.best)); } catch { /* private mode */ }
    }
    ui.screen = 'end';
  }
  checkFeats(world);
}

function handleClick(c) {
  const { x, y } = c;
  if (ui.screen === 'title') {
    if (inRect(x, y, HIT.titleStart)) { ui.screen = 'play'; sfx.click(); say('Plant a seed — pick one in the seed inventory, then click a plot'); }
    return;
  }
  if (ui.screen === 'end') {
    if (inRect(x, y, HIT.endAgain)) {
      world = createWorld(seed + Math.floor(Math.random() * 1000));
      world.best = Number(localStorage.getItem(BEST_KEY) || '0') || 0;
      ui.screen = 'play';
      say('A new year begins — Spring again');
    }
    return;
  }
  if (ui.helpOpen) { ui.helpOpen = false; return; }
  if (ui.shopOpen) {
    if (x < 290 || x > 990 || y < 90 || y > 710) { ui.shopOpen = false; return; }
    for (const row of shopRows()) {
      if (y >= row.y && y < row.y + row.h && x >= 310 && x <= 970) {
        const before = world.coins;
        const msg = buy(world, row.kind, row.id);
        if (msg) {
          say(msg);
          if (world.coins < before) sfx.coins(); else sfx.error();
        }
        return;
      }
    }
    return;
  }
  // Tool rail.
  for (let i = 0; i < TOOLS.length; i += 1) {
    const ty = 64 + 40 + i * 56;
    if (x >= 20 && x < 230 && y >= ty && y < ty + 46) {
      world.tool = TOOLS[i].id;
      sfx.click();
      say(`${TOOLS[i].name}: ${TOOLS[i].tip}`);
      return;
    }
  }
  // Well refills the can; compost heap shows the count.
  if (inRect(x, y, HIT.well)) {
    world.canWater = 100;
    sfx.water();
    say('Can refilled at the well');
    return;
  }
  if (inRect(x, y, HIT.compost)) { say(`Compost heap: ${world.compost} bag${world.compost === 1 ? '' : 's'} of fertiliser ready`); return; }
  // Right rail buttons.
  if (inRect(x, y, HIT.sell)) {
    const msg = sellHarvest(world);
    say(msg);
    if (/Sold/.test(msg)) sfx.coins(); else sfx.error();
    return;
  }
  if (inRect(x, y, HIT.shop)) { ui.shopOpen = true; sfx.click(); return; }
  if (inRect(x, y, HIT.help)) { ui.helpOpen = true; sfx.click(); return; }
  if (inRect(x, y, HIT.endDay)) { endDayNow(); return; }
  // Seed inventory: pick a seed (right rail rows, two columns of 7 — the same
  // geometry as the drawing in render.js).
  const owned = CROPS.filter((c) => (world.seeds[c.id] ?? 0) > 0);
  for (let i = 0; i < owned.length; i += 1) {
    const rx = 1020 + (i < 7 ? 0 : 120);
    const ry = 64 + 42 + (i % 7) * 21;
    if (x >= rx && x < rx + 112 && y >= ry && y < ry + 19) {
      world.selectedSeed = owned[i].id;
      world.tool = 'seed';
      sfx.click();
      say(`${owned[i].name} in hand — click an empty plot to plant`);
      return;
    }
  }
  // A plot in a bed.
  const plot = plotAt(world, x, y);
  if (plot) { applyTool(plot); return; }
}

function handleKeys(keys) {
  for (const key of keys) {
    if (key === 'escape') { ui.shopOpen = false; ui.helpOpen = false; continue; }
    if (ui.screen !== 'play') {
      if (key === 'enter' || key === ' ') { ui.screen = 'play'; }
      continue;
    }
    if (key >= '1' && key <= '6') {
      world.tool = TOOLS[Number(key) - 1].id;
      say(`${TOOLS[Number(key) - 1].name}: ${TOOLS[Number(key) - 1].tip}`);
    } else if (key === ' ') { endDayNow(); }
    else if (key === 's') { const msg = sellHarvest(world); say(msg); if (/Sold/.test(msg)) sfx.coins(); }
    else if (key === 'b') { ui.shopOpen = !ui.shopOpen; }
    else if (key === 'h') { ui.helpOpen = !ui.helpOpen; }
    else if (key === 'm') { setMuted(!isMuted()); say(isMuted() ? 'Sound off' : 'Sound on'); }
  }
}

/** Hover tracking for the plot readout and tool highlight. */
function updateHover() {
  const { mouseX: x, mouseY: y } = input;
  if (x < 0 || ui.screen !== 'play') { ui.hover = null; return; }
  const plot = plotAt(world, x, y);
  if (plot) { ui.hover = { kind: 'plot', plot }; return; }
  for (let i = 0; i < TOOLS.length; i += 1) {
    const ty = 64 + 40 + i * 56;
    if (x >= 20 && x < 230 && y >= ty && y < ty + 46) { ui.hover = { kind: 'tool', id: TOOLS[i].id }; return; }
  }
  ui.hover = null;
}

let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  const t = now / 1000;
  // Fixed-step day clock: the sun moves even while the player thinks.
  if (ui.screen === 'play' && !ui.shopOpen && !ui.helpOpen) {
    world.timeOfDay += dt / DAY_SECONDS;
    if (world.timeOfDay >= 1) endDayNow();
  }
  // Toasts age out; action effects and pickup texts age out too.
  for (const toast of world.toasts) toast.ttl -= dt;
  world.toasts = world.toasts.filter((toast) => toast.ttl > 0);
  if (world.fx) { world.fx.ttl -= dt; if (world.fx.ttl <= 0) world.fx = null; }
  for (const f of world.floaters) f.ttl -= dt;
  world.floaters = world.floaters.filter((f) => f.ttl > 0);
  if (ui.messageTtl > 0) { ui.messageTtl -= dt; if (ui.messageTtl <= 0) ui.message = ''; }
  const click = takeClick(input);
  if (click) handleClick(click);
  handleKeys(takePressed(input));
  updateHover();
  drawGame(ctx, world, ui, t);
  requestAnimationFrame(frame);
}

// Screenshot staging: ?shot=garden|planting|harvest|autumn stages a real played
// position, then the frame is taken as-is (no title screen, no fake overlays).
if (ui.shot) {
  const staged = stageShot(ui.shot, world);
  ui.screen = staged.screen;
  ui.message = staged.message;
  ui.shopOpen = staged.shopOpen;
  world.tool = staged.tool;
  world.selectedSeed = staged.selectedSeed;
  // Freeze the day clock so the staged frame is stable.
  world.timeOfDay = staged.timeOfDay;
  // Draw one frame immediately so a headless screenshot catches the scene.
  drawGame(ctx, world, ui, 2.5);
  // Keep animating (rain, sway) — the screenshot script waits, then shoots.
  requestAnimationFrame(frame);
} else {
  requestAnimationFrame(frame);
}
