// Wrenhollow Garden — screenshot scenes behind ?shot=garden|planting|harvest|autumn.
// Each one plays the real rules forward from a fresh world (plant, water, end days
// through the world API), then sets a few stages by hand where the rules would need
// a week of play — so every frame is what a real game looks like, and the same
// seed always gives the same frame. No fake overlays, no drawn-on UI.

import { CROP_BY_ID } from './config.js';
import { bedPlots, endDay } from './world.js';

/** Put a crop on one plot of a bed at a chosen stage, soil wet. */
function setPlot(world, bedId, col, row, cropId, stage, moisture = 80) {
  const plots = bedPlots(world, bedId);
  const plot = plots.find((p) => p.col === col && p.row === row);
  if (!plot) return;
  const crop = CROP_BY_ID[cropId];
  plot.crop = cropId;
  plot.stage = stage;
  plot.growth = stage * (crop.days / (crop.stages - 1));
  plot.moisture = moisture;
  plot.weed = false;
  plot.pest = false;
}

/** Run whole days through the real overnight tick. */
function playDays(world, n) {
  for (let i = 0; i < n; i += 1) endDay(world);
}

function stockSeeds(world) {
  world.seeds = {
    lettuce: 6, carrot: 5, pea: 4, strawberry: 4, tomato: 5, corn: 3,
    sunflower: 4, pepper: 4, pumpkin: 3, cabbage: 4, beet: 4, basil: 5,
    potato: 4, moonflower: 2,
  };
}

/**
 * Stage the named scene and return what the frame needs: the screen to draw,
 * the tool in hand, the seed in hand, the day clock, and a status line.
 */
export function stageShot(name, world) {
  world.tool = 'can';
  world.selectedSeed = 'lettuce';
  if (name === 'planting') {
    // Day 2 of Spring, rain: the player is planting the first beds.
    playDays(world, 1);
    world.weather = { id: 'rain', name: 'Rain', rain: 60, dry: 0.2 };
    world.coins = 52;
    stockSeeds(world);
    world.selectedSeed = 'carrot';
    world.tool = 'seed';
    setPlot(world, 'sunny', 0, 0, 'lettuce', 1, 95);
    setPlot(world, 'sunny', 1, 0, 'lettuce', 1, 95);
    setPlot(world, 'sunny', 2, 0, 'carrot', 0, 95);
    setPlot(world, 'sunny', 0, 1, 'pea', 0, 90);
    setPlot(world, 'herb', 0, 0, 'basil', 1, 95);
    setPlot(world, 'herb', 1, 0, 'basil', 0, 90);
    world.canWater = 60;
    return { screen: 'play', tool: 'seed', selectedSeed: 'carrot', timeOfDay: 0.3, shopOpen: false, message: 'Rain waters every plot — plant while the soil is wet' };
  }
  if (name === 'harvest') {
    // Day 21, Autumn: ripe pumpkins and peppers, a full harvest basket, and
    // the Secret Hollow bought by now (320 coins in hand, 100 for the bed).
    playDays(world, 20);
    world.coins = 320;
    stockSeeds(world);
    world.upgrades = { hollow: true };
    world.selectedSeed = 'pumpkin';
    world.tool = 'hand';
    setPlot(world, 'sunny', 0, 0, 'pumpkin', 4, 70);
    setPlot(world, 'sunny', 1, 0, 'pumpkin', 4, 70);
    setPlot(world, 'sunny', 2, 0, 'pumpkin', 3, 65);
    setPlot(world, 'sunny', 3, 0, 'pepper', 4, 70);
    setPlot(world, 'sunny', 0, 1, 'pepper', 4, 70);
    setPlot(world, 'sunny', 1, 1, 'pepper', 3, 60);
    setPlot(world, 'sunny', 2, 1, 'cabbage', 4, 75);
    setPlot(world, 'sunny', 0, 2, 'cabbage', 3, 60);
    setPlot(world, 'herb', 0, 0, 'beet', 4, 70);
    setPlot(world, 'herb', 1, 0, 'beet', 2, 55);
    setPlot(world, 'orchard', 0, 0, 'potato', 4, 70);
    setPlot(world, 'orchard', 1, 0, 'potato', 3, 60);
    setPlot(world, 'hollow', 0, 0, 'moonflower', 4, 80);
    setPlot(world, 'hollow', 1, 0, 'basil', 3, 75);
    setPlot(world, 'hollow', 2, 0, 'cabbage', 4, 80);
    setPlot(world, 'hollow', 0, 1, 'beet', 4, 75);
    world.harvest = { pumpkin: 3, pepper: 6, cabbage: 4, beet: 4, potato: 6 };
    world.harvestedTotal = 34;
    world.feats = ['sprout', 'harvest', 'ten', 'water', 'compost'];
    world.featLog = ['First Sprout', 'First Harvest', 'Ten Harvests', 'Rain Dancer', 'Compost King'];
    world.toasts = [{ text: 'Feat! Ten Harvests', ttl: 4 }];
    // No floater over the pumpkin bed: centred 18px "+1 Pumpkin" is ~110px
    // wide against a 70px plot, so it crossed the bed frame, the plot's gold
    // RIPE ring and the water bar. The full harvest basket proves the harvest.
    return { screen: 'play', tool: 'hand', selectedSeed: 'pumpkin', timeOfDay: 0.55, shopOpen: false, message: 'Ripe crops glow gold — click with the hand to harvest' };
  }
  if (name === 'autumn') {
    // Day 28, late Autumn: upgrades in place, the Secret Hollow open, Winter coming.
    playDays(world, 27);
    world.coins = 240;
    stockSeeds(world);
    world.upgrades = { sprinkler: true, scarecrow: true, ladybird: true, greenhouse: true, hollow: true, can2: true };
    world.selectedSeed = 'moonflower';
    world.tool = 'can';
    setPlot(world, 'sunny', 0, 0, 'moonflower', 4, 85);
    setPlot(world, 'sunny', 1, 0, 'moonflower', 3, 80);
    setPlot(world, 'sunny', 2, 0, 'cabbage', 4, 80);
    setPlot(world, 'sunny', 3, 0, 'beet', 3, 75);
    setPlot(world, 'sunny', 0, 1, 'pumpkin', 2, 70);
    setPlot(world, 'sunny', 1, 1, 'pepper', 4, 80);
    setPlot(world, 'hollow', 0, 0, 'moonflower', 2, 85);
    setPlot(world, 'hollow', 1, 0, 'basil', 3, 80);
    setPlot(world, 'hollow', 2, 0, 'cabbage', 1, 75);
    setPlot(world, 'hollow', 0, 1, 'beet', 4, 80);
    setPlot(world, 'herb', 0, 0, 'basil', 4, 85);
    setPlot(world, 'herb', 1, 0, 'basil', 2, 70);
    setPlot(world, 'orchard', 0, 0, 'potato', 4, 80);
    setPlot(world, 'orchard', 1, 0, 'potato', 2, 65);
    setPlot(world, 'orchard', 2, 0, 'cabbage', 3, 75);
    world.harvest = { cabbage: 6, beet: 4, basil: 4 };
    world.harvestedTotal = 58;
    world.feats = ['sprout', 'harvest', 'ten', 'fifty', 'water', 'compost', 'spender'];
    world.featLog = ['Market Gardener', 'Big Spender'];
    world.canWater = 82;
    return { screen: 'play', tool: 'can', selectedSeed: 'moonflower', timeOfDay: 0.62, shopOpen: false, message: 'Winter is coming — hardy crops and the Glasshouse carry the garden' };
  }
  // garden (cover, default): Day 14, Summer — beds at every stage, can in hand.
  playDays(world, 13);
  world.coins = 186;
  stockSeeds(world);
  world.selectedSeed = 'tomato';
  world.tool = 'can';
  // The cover shows the automation systems in place: sprinkler over the Sunny
  // Patch, scarecrow in the gap, ladybirds on patrol, the Secret Hollow open.
  world.upgrades = { sprinkler: true, scarecrow: true, ladybird: true, hollow: true, can2: true };
  setPlot(world, 'sunny', 0, 0, 'tomato', 4, 85);
  setPlot(world, 'sunny', 1, 0, 'tomato', 3, 80);
  setPlot(world, 'sunny', 2, 0, 'tomato', 2, 70);
  setPlot(world, 'sunny', 3, 0, 'corn', 4, 85);
  setPlot(world, 'sunny', 0, 1, 'corn', 3, 75);
  setPlot(world, 'sunny', 1, 1, 'sunflower', 4, 90);
  setPlot(world, 'sunny', 2, 1, 'sunflower', 1, 60);
  setPlot(world, 'sunny', 3, 1, 'pepper', 2, 65);
  setPlot(world, 'sunny', 0, 2, 'pepper', 0, 55);
  setPlot(world, 'sunny', 1, 2, 'strawberry', 4, 80);
  setPlot(world, 'sunny', 2, 2, 'strawberry', 3, 70);
  setPlot(world, 'herb', 0, 0, 'basil', 4, 85);
  setPlot(world, 'herb', 1, 0, 'basil', 2, 70);
  setPlot(world, 'herb', 2, 0, 'basil', 1, 60);
  setPlot(world, 'herb', 0, 1, 'moonflower', 3, 80);
  setPlot(world, 'herb', 1, 1, 'moonflower', 1, 65);
  setPlot(world, 'orchard', 0, 0, 'corn', 2, 70);
  setPlot(world, 'orchard', 1, 0, 'tomato', 4, 85);
  setPlot(world, 'orchard', 2, 0, 'pepper', 3, 75);
  // The Secret Hollow, open and planted: moonflowers, basil, cabbage, beet.
  setPlot(world, 'hollow', 0, 0, 'moonflower', 2, 85);
  setPlot(world, 'hollow', 1, 0, 'basil', 4, 85);
  setPlot(world, 'hollow', 2, 0, 'cabbage', 1, 75);
  setPlot(world, 'hollow', 0, 1, 'beet', 4, 80);
  setPlot(world, 'hollow', 1, 1, 'moonflower', 3, 80);
  // One weed to pull, one thirsty plot, one aphid outbreak, one fed plot — the
  // chores and the systems that answer them, all visible in the cover frame.
  const sunny = bedPlots(world, 'sunny');
  const weedPlot = sunny.find((p) => p.col === 3 && p.row === 2);
  if (weedPlot) weedPlot.weed = true;
  const dryPlot = sunny.find((p) => p.col === 2 && p.row === 2);
  if (dryPlot) dryPlot.moisture = 18;
  const pestPlot = sunny.find((p) => p.col === 3 && p.row === 1);
  if (pestPlot) pestPlot.pest = true;
  const fedPlot = sunny.find((p) => p.col === 1 && p.row === 0);
  if (fedPlot) fedPlot.fertilised = 2;
  // The can is mid-pour on the tomato bed: droplets over the plot.
  const pourPlot = sunny.find((p) => p.col === 2 && p.row === 0);
  if (pourPlot) world.fx = { kind: 'water', plot: pourPlot, ttl: 999 };
  world.harvest = { tomato: 6, strawberry: 3, basil: 4 };
  world.harvestedTotal = 21;
  world.feats = ['sprout', 'harvest', 'ten', 'water'];
  world.featLog = ['First Sprout', 'First Harvest', 'Ten Harvests', 'Rain Dancer'];
  world.canWater = 74;
  return { screen: 'play', tool: 'can', selectedSeed: 'tomato', timeOfDay: 0.45, shopOpen: false, message: 'Watering can in hand — crops at every stage, from seed to ripe' };
}
