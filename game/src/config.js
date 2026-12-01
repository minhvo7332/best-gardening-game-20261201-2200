// Seedbound v2 — every tuning number, crop, season and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** One game day lasts this many real seconds of play. */
export const DAY_SECONDS = 9;
/** Days in a season; four seasons make one year. */
export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
/** Coins needed by the last Harvest Festival to win the year. */
export const WIN_COINS = 600;
/** Starting coins: enough for a first round of seeds. */
export const START_COINS = 60;

export const GRID = { cols: 10, rows: 5, x: 92, y: 148, plot: 104, gap: 6 };

/** 12 crops. grow = days from seed to ripe; price = coins when harvested. */
export const CROPS = [
  { id: 0, name: 'Tomato', short: 'Tom', seed: 4, price: 14, grow: 3, seasons: [0, 1], leaf: '#3f7d33', fruit: '#e23b2e', shape: 'vine' },
  { id: 1, name: 'Carrot', short: 'Car', seed: 3, price: 11, grow: 2, seasons: [0, 1, 2], leaf: '#4c9a3f', fruit: '#ef7d1a', shape: 'root' },
  { id: 2, name: 'Pumpkin', short: 'Pum', seed: 6, price: 22, grow: 4, seasons: [1, 2], leaf: '#2f6b2a', fruit: '#f08c0a', shape: 'mound' },
  { id: 3, name: 'Lettuce', short: 'Let', seed: 2, price: 8, grow: 2, seasons: [0, 2], leaf: '#7dc383', fruit: '#a8dba8', shape: 'leafy' },
  { id: 4, name: 'Corn', short: 'Cor', seed: 5, price: 18, grow: 4, seasons: [1], leaf: '#5da244', fruit: '#f6d743', shape: 'stalk' },
  { id: 5, name: 'Strawberry', short: 'Str', seed: 5, price: 19, grow: 3, seasons: [0, 1], leaf: '#3e8f3a', fruit: '#e8195b', shape: 'bush' },
  { id: 6, name: 'Sunflower', short: 'Sun', seed: 4, price: 15, grow: 3, seasons: [1], leaf: '#4c8a35', fruit: '#f7b500', shape: 'tall' },
  { id: 7, name: 'Bean', short: 'Bea', seed: 3, price: 12, grow: 3, seasons: [0, 1, 2], leaf: '#3d7a2e', fruit: '#7ec850', shape: 'vine' },
  { id: 8, name: 'Cabbage', short: 'Cab', seed: 3, price: 12, grow: 3, seasons: [2, 3], leaf: '#6fae6a', fruit: '#cfe8c0', shape: 'leafy' },
  { id: 9, name: 'Pepper', short: 'Pep', seed: 4, price: 16, grow: 3, seasons: [1, 2], leaf: '#35702c', fruit: '#d7263d', shape: 'bush' },
  { id: 10, name: 'Eggplant', short: 'Egg', seed: 5, price: 17, grow: 4, seasons: [1, 2], leaf: '#4a7d3c', fruit: '#5b2a86', shape: 'bush' },
  { id: 11, name: 'Watermelon', short: 'Wat', seed: 7, price: 26, grow: 5, seasons: [1], leaf: '#2e6b28', fruit: '#2fae4e', shape: 'mound' },
];

/** Tools, in belt order. Keys 1-6 select; Q/E cycle the seed. */
export const TOOLS = [
  { id: 'plant', name: 'Plant', key: '1', hint: 'Click a bare plot to sow' },
  { id: 'water', name: 'Water', key: '2', hint: 'Click a plot to water it' },
  { id: 'compost', name: 'Compost', key: '3', hint: 'Feed a crop: +growth, +health' },
  { id: 'prune', name: 'Prune', key: '4', hint: 'Clear aphids & slugs, revive wilt' },
  { id: 'scarecrow', name: 'Scarecrow', key: '5', hint: 'Plant a guard: crows keep away' },
  { id: 'harvest', name: 'Harvest', key: '6', hint: 'Click a ripe crop to pick it' },
];

export const PESTS = {
  crow: { name: 'Crow', damage: 34 },
  aphid: { name: 'Aphids', damage: 12 },
  slug: { name: 'Slug', damage: 18 },
};

/** Weather kinds, rolled once per day from the seeded RNG. */
export const WEATHER = ['sunny', 'cloudy', 'rainy', 'stormy'];

export const PALETTE = {
  Spring: { skyTop: '#8ec9ee', skyBot: '#dff3d8', sun: '#ffd94d', grass: '#79c25f', grassDark: '#5da844', soil: '#6b4a2f', soilWet: '#4e3421', fence: '#a9805a', panel: '#20301c' },
  Summer: { skyTop: '#5fb2ef', skyBot: '#ffe9a8', sun: '#ffcf2e', grass: '#5fb84a', grassDark: '#489636', soil: '#7a5233', soilWet: '#54371f', fence: '#a9805a', panel: '#20301c' },
  Autumn: { skyTop: '#e8a35c', skyBot: '#f6ddb0', sun: '#ff9d2e', grass: '#b39a3f', grassDark: '#8f7a2c', soil: '#6e4a2c', soilWet: '#4c3018', fence: '#9c7448', panel: '#2e2413' },
  Winter: { skyTop: '#a9c3d8', skyBot: '#e8eef2', sun: '#f2e6b8', grass: '#a8bfa4', grassDark: '#8aa386', soil: '#5d4630', soilWet: '#42301e', fence: '#8a6a4a', panel: '#1d2830' },
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'seedbound.best';
export const COINS_KEY = 'seedbound.coins';
