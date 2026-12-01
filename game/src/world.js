// Wrenhollow Garden — the world: beds, plots, crops, soil, seasons, shop, feats.
// Pure rules, no canvas and no DOM: render.js draws this state, main.js drives it.
// A plot is one square of soil. A crop grows one stage per growth-day when its soil
// is wet enough, it is not choked by weeds or aphids, and the season allows it.

import { CROPS, CROP_BY_ID, FEATS, SEASONS, SEASON_DAYS, SEASON_GOALS, UPGRADES, WEATHERS, WEED_CHANCE, PEST_CHANCE, GROW_MOISTURE, MOISTURE_NIGHT_LOSS, WATER_PER_POUR, FERTILISER_DAYS } from './config.js';
import { createRandom } from './random.js';

/** The three beds every garden starts with, plus the unlockable fourth. */
export const BED_DEFS = [
  { id: 'sunny', name: 'Sunny Patch', x: 268, y: 150, cols: 4, rows: 3, locked: false },
  { id: 'herb', name: 'Herb Corner', x: 268, y: 430, cols: 3, rows: 3, locked: false },
  { id: 'orchard', name: 'Orchard Row', x: 700, y: 430, cols: 4, rows: 2, locked: false },
  { id: 'hollow', name: 'Secret Hollow', x: 700, y: 150, cols: 3, rows: 3, locked: true },
];
export const PLOT = 70; // plot square size, px
export const GAP = 8;  // gap between plots, px

export function seasonOf(day) {
  return SEASONS[Math.min(3, Math.floor((day - 1) / SEASON_DAYS))];
}
export function dayInSeason(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}
export function cropGrowsHere(crop, day, hasGreenhouse) {
  if (hasGreenhouse) return true;
  const season = seasonOf(day);
  if (crop.seasons.includes(season)) return true;
  if (season === 'Winter' && crop.hardy) return true;
  return false;
}

/** A fresh garden: coins, a starter seed pouch, empty tilled plots, day 1 of Spring. */
export function createWorld(seed) {
  const rng = createRandom(seed);
  const plots = [];
  for (const bed of BED_DEFS) {
    for (let r = 0; r < bed.rows; r += 1) {
      for (let c = 0; c < bed.cols; c += 1) {
        plots.push({
          bed: bed.id, col: c, row: r,
          x: bed.x + c * (PLOT + GAP), y: bed.y + r * (PLOT + GAP),
          crop: null, stage: 0, growth: 0, moisture: 40,
          weed: false, pest: false, fertilised: 0, dead: false, tilled: true,
        });
      }
    }
  }
  return {
    seed, rng,
    day: 1, timeOfDay: 0, // 0 = morning .. 1 = dusk
    weather: WEATHERS[Math.floor(rng() * 2)], // day 1: sun or cloud, never rain
    coins: 60,
    seeds: { lettuce: 4, carrot: 3, basil: 3, pea: 2 },
    harvest: {},
    compost: 1, // bags of fertiliser on hand
    tool: 'can',
    selectedSeed: 'lettuce',
    canWater: 100, // watering-can tank, 0..100
    upgrades: {},
    plots,
    harvestedTotal: 0, harvestedToday: 0, earnedToday: 0, spentTotal: 0,
    wateredTotal: 0, compostMade: 0, moonHarvested: false,
    coinsEarnedBySeason: {},
    harvestedBySeason: {}, harvestedPumpkins: 0, harvestedHardy: 0,
    feats: [], featLog: [],
    goalDone: {}, goalProgress: 0,
    toasts: [], log: [],
    over: false, score: 0, best: 0,
    fx: null, // transient action effect, e.g. { kind: 'water', plot, ttl }
    floaters: [], // rising pickup texts, e.g. { x, y, text, ttl }
    // Decorative flowers, placed once so they sit still frame to frame.
    decor: Array.from({ length: 26 }, (_, i) => ({ x: 255 + rng() * 750, y: 70 + rng() * 640, i })),
  };
}

export function bedPlots(world, bedId) {
  return world.plots.filter((p) => p.bed === bedId);
}
export function bedUnlocked(world, bedId) {
  const def = BED_DEFS.find((b) => b.id === bedId);
  return !def.locked || !!world.upgrades.hollow;
}
export function plotAt(world, x, y) {
  for (const p of world.plots) {
    if (!bedUnlocked(world, p.bed)) continue;
    if (x >= p.x && x < p.x + PLOT && y >= p.y && y < p.y + PLOT) return p;
  }
  return null;
}
export function canWaterPerPour(world) {
  let pour = WATER_PER_POUR;
  if (world.upgrades.can2) pour += 25;
  if (world.upgrades.can3) pour += 25;
  return pour;
}
export function seedCount(world, cropId) {
  return world.seeds[cropId] ?? 0;
}

/** Plant the selected seed on an empty tilled plot. Returns a message or null. */
export function plant(world, plot) {
  if (!plot || plot.crop || plot.dead || !plot.tilled) return null;
  const crop = CROP_BY_ID[world.selectedSeed];
  if (!crop) return 'Pick a seed first';
  if (seedCount(world, crop.id) <= 0) return `No ${crop.name} seeds left — buy more at the shop`;
  if (!cropGrowsHere(crop, world.day, !!world.upgrades.greenhouse)) {
    return `${crop.name} will not grow in ${seasonOf(world.day)} — try the Glasshouse`;
  }
  world.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.stage = 0;
  plot.growth = 0;
  plot.weed = false;
  plot.pest = false;
  return `${crop.name} planted`;
}

/** Pour water on a plot; the can empties and refills at the well. */
export function water(world, plot) {
  if (!plot || !plot.tilled) return null;
  if (world.canWater < 10) return 'The can is empty — click the well to refill';
  const pour = Math.min(canWaterPerPour(world), world.canWater);
  world.canWater -= pour;
  plot.moisture = Math.min(100, plot.moisture + pour);
  world.wateredTotal += 1;
  world.fx = { kind: 'water', plot, ttl: 0.9 };
  checkFeats(world);
  return `Watered (+${Math.round(pour)} moisture)`;
}

/** Pull a weed, harvest a ripe crop, or clear a dead one — the hand's work. */
export function useHand(world, plot) {
  if (!plot || !plot.tilled) return null;
  if (plot.weed) {
    plot.weed = false;
    world.compost += 1; // weeds go on the compost heap
    world.compostMade += 1;
    checkFeats(world);
    return 'Weed pulled → compost heap';
  }
  if (plot.crop) {
    const crop = CROP_BY_ID[plot.crop];
    if (plot.stage >= crop.stages - 1) return harvest(world, plot);
    return `${crop.name} is still growing (stage ${plot.stage + 1}/${crop.stages})`;
  }
  if (plot.dead) {
    plot.dead = false;
    world.compost += 1;
    world.compostMade += 1;
    checkFeats(world);
    return 'Cleared to compost';
  }
  return 'Nothing to do here';
}

export function harvest(world, plot) {
  const crop = CROP_BY_ID[plot.crop];
  const amount = crop.yield;
  world.harvest[crop.id] = (world.harvest[crop.id] ?? 0) + amount;
  world.harvestedTotal += amount;
  world.harvestedToday += amount;
  const season = seasonOf(world.day);
  world.harvestedBySeason[season] = (world.harvestedBySeason[season] ?? 0) + amount;
  if (crop.id === 'pumpkin') world.harvestedPumpkins += amount;
  if (crop.hardy) world.harvestedHardy += amount;
  if (crop.id === 'moonflower') world.moonHarvested = true;
  plot.crop = null; plot.stage = 0; plot.growth = 0; plot.pest = false;
  plot.moisture = Math.max(20, plot.moisture - 10);
  world.floaters.push({ x: plot.x + PLOT / 2, y: plot.y, text: `+${amount} ${crop.name}`, ttl: 1.6 });
  checkGoal(world);
  checkFeats(world);
  return `Harvested ${amount} ${crop.name}`;
}

/** Sell everything in the harvest basket at the market stall. */
export function sellHarvest(world) {
  let total = 0;
  let count = 0;
  for (const [id, n] of Object.entries(world.harvest)) {
    if (n <= 0) continue;
    total += n * CROP_BY_ID[id].price;
    count += n;
    world.harvest[id] = 0;
  }
  if (count === 0) return 'The harvest basket is empty';
  world.coins += total;
  world.earnedToday += total;
  const season = seasonOf(world.day);
  world.coinsEarnedBySeason[season] = (world.coinsEarnedBySeason[season] ?? 0) + total;
  checkGoal(world);
  checkFeats(world);
  return `Sold ${count} crops for ${total} coins`;
}

/** Feed a plot: twice the growth for three days. */
export function fertilise(world, plot) {
  if (!plot || !plot.crop) return 'Fertiliser needs a growing crop';
  if (world.compost <= 0) return 'No fertiliser — pull weeds or clear dead crops for compost';
  world.compost -= 1;
  plot.fertilised = FERTILISER_DAYS;
  return 'Fed — grows twice as fast for 3 days';
}

/** Clear aphids from an infested crop. */
export function spray(world, plot) {
  if (!plot || !plot.pest) return 'No aphids here';
  plot.pest = false;
  return 'Aphids cleared';
}

/** Till bare grass (opens a plot) or clear a dead crop. */
export function hoe(world, plot) {
  if (!plot) return null;
  if (plot.dead) { plot.dead = false; return 'Cleared'; }
  if (!plot.tilled) { plot.tilled = true; return 'Tilled — ready to plant'; }
  return 'Already tilled';
}

/** Buy seeds or an upgrade from the shop. Returns a message or null. */
export function buy(world, kind, id) {
  if (kind === 'seed') {
    const crop = CROP_BY_ID[id];
    if (world.coins < crop.seed) return `Need ${crop.seed} coins for ${crop.name} seeds`;
    world.coins -= crop.seed;
    world.spentTotal += crop.seed;
    world.seeds[id] = (world.seeds[id] ?? 0) + 1;
    checkFeats(world);
    return `Bought 1 ${crop.name} seed`;
  }
  const up = UPGRADES.find((u) => u.id === id);
  if (!up || world.upgrades[id]) return null;
  if (world.coins < up.cost) return `Need ${up.cost} coins for ${up.name}`;
  world.coins -= up.cost;
  world.spentTotal += up.cost;
  world.upgrades[id] = true;
  checkFeats(world);
  return `${up.name} installed`;
}

/** One overnight tick: growth, drying, weeds, pests, weather for the new day. */
export function endDay(world) {
  const season = seasonOf(world.day);
  const rain = world.weather.rain;
  for (const plot of world.plots) {
    if (!bedUnlocked(world, plot.bed) || !plot.tilled) continue;
    // Rain waters everything; soil dries by the day's weather.
    plot.moisture = Math.min(100, plot.moisture + rain);
    plot.moisture = Math.max(0, plot.moisture - MOISTURE_NIGHT_LOSS * world.weather.dry);
    if (plot.fertilised > 0) plot.fertilised -= 1;
    if (!plot.crop) {
      if (world.rng() < WEED_CHANCE) plot.weed = true;
      continue;
    }
    const crop = CROP_BY_ID[plot.crop];
    if (plot.weed) continue; // choked: no growth
    if (plot.pest) continue; // aphids stall growth
    const wet = plot.moisture >= GROW_MOISTURE;
    const inSeason = cropGrowsHere(crop, world.day, !!world.upgrades.greenhouse);
    if (!inSeason) {
      // Out of season outdoors: the crop withers unless it is hardy in Winter.
      if (!(season === 'Winter' && crop.hardy)) { plot.dead = true; plot.crop = null; continue; }
    }
    if (wet) {
      plot.growth += plot.fertilised > 0 ? 2 : 1;
      const perStage = crop.days / (crop.stages - 1);
      plot.stage = Math.min(crop.stages - 1, Math.floor(plot.growth / perStage));
    }
  }
  // Sprinkler waters the Sunny Patch every morning; ladybirds eat one infestation.
  if (world.upgrades.sprinkler) {
    for (const p of bedPlots(world, 'sunny')) p.moisture = Math.min(100, p.moisture + 50);
  }
  if (world.upgrades.ladybird) {
    const infested = world.plots.find((p) => p.pest);
    if (infested) infested.pest = false;
  }
  // New weeds and aphids for the new day.
  for (const plot of world.plots) {
    if (!bedUnlocked(world, plot.bed) || !plot.tilled) continue;
    if (world.rng() < WEED_CHANCE * 0.5 && !plot.weed) plot.weed = true;
    if (plot.crop && !plot.pest && world.rng() < PEST_CHANCE) {
      if (!(world.upgrades.scarecrow && world.rng() < 0.75)) plot.pest = true;
    }
  }
  world.day += 1;
  world.timeOfDay = 0;
  world.harvestedToday = 0;
  world.earnedToday = 0;
  // Tomorrow's weather: rain is rarer in Summer, common in Autumn.
  const roll = world.rng();
  const rainChance = seasonOf(world.day) === 'Autumn' ? 0.35 : seasonOf(world.day) === 'Summer' ? 0.12 : 0.25;
  world.weather = roll < rainChance ? WEATHERS[2] : roll < 0.55 ? WEATHERS[1] : WEATHERS[0];
  if (world.day > 40) {
    world.over = true;
    world.score = world.coins + world.harvestedTotal * 5 + world.feats.length * 25;
  }
  checkFeats(world);
  return world.weather;
}

/** The season's goal, and whether it is done. */
export function currentGoal(world) {
  const goal = SEASON_GOALS.find((g) => g.season === seasonOf(world.day));
  return goal;
}
export function goalProgress(world) {
  const goal = currentGoal(world);
  if (!goal) return 0;
  if (goal.kind === 'harvest') return Math.min(goal.target, world.harvestedBySeason[goal.season] ?? 0);
  if (goal.kind === 'coins') return Math.min(goal.target, world.coinsEarnedBySeason[goal.season] ?? 0);
  if (goal.kind === 'pumpkin') return Math.min(goal.target, world.harvestedPumpkins);
  if (goal.kind === 'hardy') return Math.min(goal.target, world.harvestedHardy);
  return 0;
}

export function checkGoal(world) {
  const goal = currentGoal(world);
  if (!goal || world.goalDone[goal.season]) return;
  if (goalProgress(world) >= goal.target) {
    world.goalDone[goal.season] = true;
    world.coins += goal.reward;
    world.toasts.push({ text: `Season goal done! +${goal.reward} coins`, ttl: 4 });
    world.log.push(`Goal ${goal.season}: ${goal.text} (+${goal.reward})`);
  }
}

/** Feats unlock from the counters the world already keeps. */
export function checkFeats(world) {
  const has = (id) => world.feats.includes(id);
  const unlock = (id) => {
    if (has(id)) return;
    world.feats.push(id);
    const feat = FEATS.find((f) => f.id === id);
    if (!feat) return;
    world.featLog.push(feat.name);
    world.toasts.push({ text: `Feat! ${feat.name}`, ttl: 4 });
    world.log.push(`Feat: ${feat.name}`);
  };
  const checks = [
    ['sprout', world.plots.some((p) => p.crop && p.stage >= 1)],
    ['harvest', world.harvestedTotal >= 1],
    ['ten', world.harvestedTotal >= 10],
    ['fifty', world.harvestedTotal >= 50],
    ['rich', world.earnedToday >= 100],
    ['water', world.wateredTotal >= 25],
    ['compost', world.compostMade >= 10],
    ['seasons', Object.keys(world.harvestedBySeason).length >= 4],
    ['pumpkin', world.harvestedPumpkins >= 5],
    ['moon', !!world.moonHarvested],
    ['spender', world.spentTotal >= 200],
    ['fullbeds', world.plots.filter((p) => bedUnlocked(world, p.bed) && p.tilled).every((p) => p.crop)],
    ['year', world.day >= 40],
    ['master', world.feats.length >= 13],
  ];
  for (const [id, cond] of checks) if (cond) unlock(id);
}
