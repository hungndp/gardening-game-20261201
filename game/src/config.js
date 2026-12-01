// Wrenhollow Garden — every tuning number, crop, season, tool and colour in one place.
// The playfield is a fixed 1280x800 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 800 };

/** A day lasts this long in real seconds before the sun sets on its own. */
export const DAY_SECONDS = 90;
/** Days in a season, seasons in a year. */
export const SEASON_DAYS = 10;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
/** How many days a year runs before the score screen. */
export const YEAR_DAYS = 40;

/** Soil moisture a crop needs to grow at all; below it the day is wasted. */
export const GROW_MOISTURE = 30;
/** Moisture lost per plot each night, and gained from one watering. */
export const MOISTURE_NIGHT_LOSS = 25;
export const WATER_PER_POUR = 45;
/** A fertilised plot grows twice as fast for this many days. */
export const FERTILISER_DAYS = 3;
/** Daily chance a bare or planted plot sprouts a weed / a crop catches aphids. */
export const WEED_CHANCE = 0.09;
export const PEST_CHANCE = 0.06;

/** Tools on the left rail, in key order. */
export const TOOLS = [
  { id: 'hand', key: '1', name: 'Hand', verb: 'Pull weeds & harvest', tip: 'Click a weed to pull it, a ripe crop to harvest it' },
  { id: 'can', key: '2', name: 'Watering Can', verb: 'Water a plot', tip: 'Click a plot to pour. Refills at the well — click the well' },
  { id: 'seed', key: '3', name: 'Seed Pouch', verb: 'Plant the chosen seed', tip: 'Pick a seed in the seed inventory, then click an empty tilled plot' },
  { id: 'fert', key: '4', name: 'Fertiliser', verb: 'Feed a plot (2x growth)', tip: 'Made from compost: weeds and spoiled crops become fertiliser' },
  { id: 'spray', key: '5', name: 'Pest Spray', verb: 'Clear aphids', tip: 'Click an infested crop to clear it before it stalls growth' },
  { id: 'hoe', key: '6', name: 'Hoe', verb: 'Till a plot / clear a bed', tip: 'Till bare grass to open a plot; till a dead crop to clear it' },
];

/**
 * The 14 crops. days = days to mature at full water; stages = visible growth stages
 * (seed, sprout, leaves, budding, mature); seasons = where it grows outdoors;
 * hardy = still grows (slowly) in Winter; yield = harvests per plot; price = sell coins.
 * sprout/leaf/fruit colours drive the procedural drawings, so every crop is recognisable
 * at every stage without any image file.
 */
export const CROPS = [
  { id: 'lettuce', name: 'Lettuce', days: 3, stages: 5, seasons: ['Spring'], seed: 4, price: 9, yield: 2, leaf: '#7dc383', fruit: '#a8e063', shape: 'leafy' },
  { id: 'carrot', name: 'Carrot', days: 4, stages: 5, seasons: ['Spring', 'Autumn'], seed: 5, price: 12, yield: 2, leaf: '#4f9e57', fruit: '#e8862e', shape: 'root' },
  { id: 'pea', name: 'Pea', days: 5, stages: 5, seasons: ['Spring'], seed: 6, price: 14, yield: 3, leaf: '#5aa864', fruit: '#7ed957', shape: 'vine' },
  { id: 'strawberry', name: 'Strawberry', days: 6, stages: 5, seasons: ['Spring', 'Summer'], seed: 10, price: 22, yield: 3, leaf: '#3f8f4f', fruit: '#e63946', shape: 'berry' },
  { id: 'tomato', name: 'Tomato', days: 6, stages: 5, seasons: ['Summer'], seed: 9, price: 24, yield: 3, leaf: '#3e7d44', fruit: '#d62828', shape: 'vine' },
  { id: 'corn', name: 'Corn', days: 7, stages: 5, seasons: ['Summer'], seed: 8, price: 26, yield: 2, leaf: '#6fae4e', fruit: '#f4d35e', shape: 'tall' },
  { id: 'sunflower', name: 'Sunflower', days: 5, stages: 5, seasons: ['Summer'], seed: 7, price: 18, yield: 1, leaf: '#5a9e4b', fruit: '#f2b705', shape: 'tall' },
  { id: 'pepper', name: 'Pepper', days: 6, stages: 5, seasons: ['Summer', 'Autumn'], seed: 9, price: 23, yield: 3, leaf: '#3f7d44', fruit: '#e07b39', shape: 'bush' },
  { id: 'pumpkin', name: 'Pumpkin', days: 8, stages: 5, seasons: ['Autumn'], seed: 12, price: 40, yield: 1, leaf: '#4d8a4f', fruit: '#e8722a', shape: 'vine' },
  { id: 'cabbage', name: 'Cabbage', days: 5, stages: 5, seasons: ['Autumn'], hardy: true, seed: 6, price: 16, yield: 2, leaf: '#8fbf7f', fruit: '#cfe8b8', shape: 'leafy' },
  { id: 'beet', name: 'Beet', days: 4, stages: 5, seasons: ['Autumn', 'Spring'], hardy: true, seed: 5, price: 13, yield: 2, leaf: '#7a4a8f', fruit: '#8e2f5c', shape: 'root' },
  { id: 'basil', name: 'Basil', days: 3, stages: 5, seasons: ['Spring', 'Summer', 'Autumn', 'Winter'], seed: 4, price: 10, yield: 2, leaf: '#2f7d32', fruit: '#66bb6a', shape: 'herb' },
  { id: 'potato', name: 'Potato', days: 5, stages: 5, seasons: ['Spring', 'Autumn'], hardy: true, seed: 6, price: 15, yield: 3, leaf: '#5d8a4a', fruit: '#d9a066', shape: 'root' },
  { id: 'moonflower', name: 'Moonflower', days: 7, stages: 5, seasons: ['Spring', 'Summer', 'Autumn', 'Winter'], seed: 15, price: 45, yield: 1, leaf: '#6a7fb5', fruit: '#e8eaf6', shape: 'bloom' },
];
export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

/** Shop upgrades: one purchase each (except the can, which has three marks). */
export const UPGRADES = [
  { id: 'can2', name: 'Copper Can', cost: 60, desc: '+25 water per pour, bigger tank' },
  { id: 'can3', name: 'Brass Can', cost: 140, desc: '+25 more water per pour' },
  { id: 'sprinkler', name: 'Sprinkler', cost: 120, desc: 'Waters the Sunny Patch every morning' },
  { id: 'scarecrow', name: 'Scarecrow', cost: 80, desc: 'Aphids stay away 3 days in 4' },
  { id: 'ladybird', name: 'Ladybird House', cost: 90, desc: 'Ladybirds clear one infested crop each morning' },
  { id: 'greenhouse', name: 'Glasshouse', cost: 200, desc: 'Any crop grows in any season' },
  { id: 'hollow', name: 'Secret Hollow', cost: 100, desc: 'Opens a fourth bed: 9 more plots' },
];

/** The season's goal: a target, a reward, and the season it belongs to. */
export const SEASON_GOALS = [
  { season: 'Spring', text: 'Harvest 8 crops', target: 8, reward: 40, kind: 'harvest' },
  { season: 'Summer', text: 'Earn 150 coins at market', target: 150, reward: 60, kind: 'coins' },
  { season: 'Autumn', text: 'Harvest 4 pumpkins', target: 4, reward: 70, kind: 'pumpkin' },
  { season: 'Winter', text: 'Harvest 6 hardy crops', target: 6, reward: 80, kind: 'hardy' },
];

/** Feats: id, name, and the counter that unlocks it. Checked after every action. */
export const FEATS = [
  { id: 'sprout', name: 'First Sprout', desc: 'A seed breaks the soil' },
  { id: 'harvest', name: 'First Harvest', desc: 'Pick your first ripe crop' },
  { id: 'ten', name: 'Ten Harvests', desc: 'Harvest 10 crops' },
  { id: 'fifty', name: 'Market Gardener', desc: 'Harvest 50 crops' },
  { id: 'rich', name: 'Market Day', desc: 'Earn 100 coins in one day' },
  { id: 'water', name: 'Rain Dancer', desc: 'Water 25 plots' },
  { id: 'compost', name: 'Compost King', desc: 'Make 10 bags of fertiliser' },
  { id: 'seasons', name: 'Four Seasons', desc: 'Harvest in every season' },
  { id: 'pumpkin', name: 'Pumpkin King', desc: 'Harvest 5 pumpkins' },
  { id: 'moon', name: 'Moon Gardener', desc: 'Harvest a moonflower' },
  { id: 'spender', name: 'Big Spender', desc: 'Spend 200 coins in the shop' },
  { id: 'fullbeds', name: 'Full Beds', desc: 'Every plot planted at once' },
  { id: 'year', name: 'Year Complete', desc: 'Reach Day 40, the end of the year' },
  { id: 'master', name: 'Master Gardener', desc: 'Earn every other feat' },
];

/** Weather per day: rain waters every plot, clouds slow drying, sun dries fastest. */
export const WEATHERS = [
  { id: 'sun', name: 'Sunny', rain: 0, dry: 1.0 },
  { id: 'cloud', name: 'Cloudy', rain: 0, dry: 0.6 },
  { id: 'rain', name: 'Rain', rain: 60, dry: 0.2 },
];

export const PALETTE = {
  skySpring: ['#bfe3f0', '#e8f6e9'],
  skySummer: ['#8ecdf0', '#fdf3c4'],
  skyAutumn: ['#e8c9a0', '#f6e3c8'],
  skyWinter: ['#cfd8e3', '#eef2f6'],
  grass: '#7fb069',
  grassDark: '#6a9a58',
  soil: '#6b4a2f',
  soilWet: '#4e3421',
  soilDry: '#8a6a45',
  bedWood: '#8d6e4a',
  panel: '#f7f3e8',
  panelEdge: '#c9b896',
  ink: '#2e2a1e',
  muted: '#7a7263',
  gold: '#c9962e',
  water: '#4aa3df',
  danger: '#c0392b',
  good: '#2e7d32',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best year score is kept between visits (this browser only). */
export const BEST_KEY = 'wrenhollow.best';
