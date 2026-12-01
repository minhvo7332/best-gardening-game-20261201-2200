// Seedbound — all tuning constants: crops, seasons, tools, economy, layout.
// One job: numbers and names. No game logic lives here.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const COLS = 10;
export const ROWS = 5;
export const PLOT_COUNT = COLS * ROWS;

export const START_COINS = 60;
export const WIN_COINS = 600;
export const DAYS_PER_SEASON = 7;
export const YEAR_DAYS = 28;

export const FESTIVAL_DAYS = [7, 14, 21, 28];

// Layout (pixels). The gardener never walks below GARDENER_MAX_Y, so the
// avatar and its watering can always stay visible above the tool belt.
export const HUD_H = 66;
export const GARDEN = { x: 40, y: 88, plotW: 116, plotH: 76, gap: 6 };
export const BELT_Y = 552;
export const GARDENER_MAX_Y = 536;

// Twelve crops. days = watered days to ripen. fav = season indexes (0 Spring,
// 1 Summer, 2 Autumn, 3 Winter) that grow a day faster; a season two steps
// away from every favoured season grows a day slower. Sell is roughly
// 1.7-2.2x cost: a full 50-plot allotment tended every day earns about
// 1,000 coins over the year, so 600 by Winter's end is a real race, not a gift.
export const CROPS = [
  { name: 'Tomato',    short: 'Tom', shape: 'vine',  cost: 5, sell: 11, days: 3, fav: [1],       fruit: '#e33e2b', leaf: '#2f7d32' },
  { name: 'Carrot',    short: 'Car', shape: 'root',  cost: 4, sell: 8,  days: 2, fav: [0, 3],    fruit: '#f07f13', leaf: '#3d8b40' },
  { name: 'Pumpkin',   short: 'Pum', shape: 'mound', cost: 8, sell: 17, days: 5, fav: [2],       fruit: '#ef7d1a', leaf: '#2e7d32' },
  { name: 'Lettuce',   short: 'Let', shape: 'leafy', cost: 3, sell: 5,  days: 2, fav: [0],       fruit: '#8bc34a', leaf: '#558b2f' },
  { name: 'Corn',      short: 'Cor', shape: 'stalk', cost: 6, sell: 13, days: 4, fav: [1],       fruit: '#ffd23e', leaf: '#388e3c' },
  { name: 'Strawberry',short: 'Str', shape: 'bush',  cost: 6, sell: 14, days: 4, fav: [0],       fruit: '#e91e63', leaf: '#2e7d32' },
  { name: 'Sunflower', short: 'Sun', shape: 'tall',  cost: 5, sell: 10, days: 3, fav: [1],       fruit: '#ffc400', leaf: '#33691e' },
  { name: 'Bean',      short: 'Bea', shape: 'vine',  cost: 4, sell: 8,  days: 3, fav: [0, 1],    fruit: '#7cb342', leaf: '#2f7d32' },
  { name: 'Cabbage',   short: 'Cab', shape: 'leafy', cost: 5, sell: 10, days: 3, fav: [2, 3],    fruit: '#aed581', leaf: '#33691e' },
  { name: 'Pepper',    short: 'Pep', shape: 'bush',  cost: 6, sell: 13, days: 4, fav: [1],       fruit: '#c62828', leaf: '#2e7d32' },
  { name: 'Eggplant',  short: 'Egg', shape: 'bush',  cost: 7, sell: 15, days: 5, fav: [2],       fruit: '#6a1b9a', leaf: '#2e7d32' },
  { name: 'Watermelon',short: 'Wat', shape: 'mound', cost: 9, sell: 19, days: 6, fav: [1],       fruit: '#43a047', leaf: '#1b5e20' },
];

// Four seasons: palette + which crops they favour is read from CROPS above.
export const SEASONS = [
  { name: 'Spring', short: 'Sp', sky: '#bfe8c9', grass: '#79c468', soil: '#8a5a3b', accent: '#ff8fb3', hill: '#6db35e' },
  { name: 'Summer', short: 'Su', sky: '#ffe9a8', grass: '#5fb84e', soil: '#7a4e2e', accent: '#ffcf3f', hill: '#54a844' },
  { name: 'Autumn', short: 'Au', sky: '#f6c98f', grass: '#c98f3f', soil: '#6e4526', accent: '#e26a2c', hill: '#b57a35' },
  { name: 'Winter', short: 'Wi', sky: '#dfe9f2', grass: '#a9c4b8', soil: '#5d4632', accent: '#7fb3d5', hill: '#93b3a5' },
];

export const WEATHERS = ['sunny', 'cloudy', 'rainy', 'stormy'];

export const TOOLS = [
  { id: 'plant',     key: '1', label: 'Plant',     hint: 'sow seed' },
  { id: 'water',     key: '2', label: 'Water',     hint: 'water plot' },
  { id: 'compost',   key: '3', label: 'Compost',   hint: 'speed growth' },
  { id: 'prune',     key: '4', label: 'Prune',     hint: 'clear pests' },
  { id: 'scarecrow', key: '5', label: 'Scarecrow', hint: 'guard plot' },
  { id: 'harvest',   key: '6', label: 'Harvest',   hint: 'collect ripe' },
];

export const PEST_KINDS = ['crow', 'aphid', 'slug'];
