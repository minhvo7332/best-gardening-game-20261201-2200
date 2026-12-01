// The game's rules and state, with no drawing and no browser in it: a 10x5
// allotment of plots, 12 crops with growth stages, water, seasons, weather,
// three pest kinds, tools, coins and the Harvest Festival win/lose arc.
// step() advances one fixed step and returns what happened as bit flags, so
// the caller can react without the world knowing about screens or sound.
// Nothing here allocates after createWorld returns; all randomness comes
// from the seeded RNG, so the same seed plays the same year.
import { CROPS, DAY_SECONDS, DAYS_PER_SEASON, GRID, PESTS, SEASONS, START_COINS, WEATHER, WIN_COINS } from './config.js';

export const EVENT_HARVEST = 1;
export const EVENT_PEST = 2;
export const EVENT_DAY = 4;
export const EVENT_SEASON = 8;
export const EVENT_FESTIVAL = 16;
export const EVENT_OVER = 32;
export const EVENT_WILT = 64;

const PLOTS = GRID.cols * GRID.rows;
const FESTIVAL_BONUS = 2;

function plotXY(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return { x: GRID.x + col * (GRID.plot + GRID.gap), y: GRID.y + row * (GRID.plot + GRID.gap), w: GRID.plot, h: GRID.plot };
}

export function createWorld(random) {
  const plots = [];
  for (let i = 0; i < PLOTS; i += 1) {
    plots.push({ crop: -1, age: 0, water: 50, health: 100, pest: '', pestAge: 0, guard: false, wilted: false });
  }
  // Crows fly overhead; aphids and slugs live on plots. Pool allocated once.
  const crows = [];
  for (let i = 0; i < 4; i += 1) crows.push({ active: false, x: 0, y: 0, vx: 0, target: -1, pecking: 0 });
  // Harvest tally per crop, for the belt's harvest inventory.
  const harvestedByCrop = [];
  for (let i = 0; i < CROPS.length; i += 1) harvestedByCrop.push(0);
  const state = {
    plots, crows, harvestedByCrop,
    coins: START_COINS, harvested: 0, sold: 0,
    day: 1, season: 0, dayClock: 0, weather: 'sunny', weatherRoll: 0,
    gardener: { x: 640, y: 660, tx: 640, ty: 660, facing: 1, walking: false },
    tool: 'plant', seed: 0, hover: -1,
    festival: false, festivalDay: 0, won: false, over: false,
    log: [],
  };

  function seasonName() { return SEASONS[state.season]; }
  function seasonIndex() { return state.season; }
  function isFestivalDay() { return state.day % DAYS_PER_SEASON === 0; }
  function cropOf(plot) { return plot.crop >= 0 ? CROPS[plot.crop] : null; }
  function isRipe(plot) {
    const c = cropOf(plot);
    return c !== null && plot.age >= c.grow && !plot.wilted;
  }
  function growthRate(plot) {
    // Crops grow only when watered; out-of-season crops grow half speed;
    // winter halves everything; rain days water for free (see newDay).
    const c = cropOf(plot);
    if (!c) return 0;
    let rate = plot.water > 15 ? 1 : 0.25;
    if (!c.seasons.includes(state.season)) rate *= 0.5;
    if (state.season === 3) rate *= 0.5;
    if (state.weather === 'rainy') rate *= 1.2;
    return rate;
  }

  function reset() {
    for (const p of plots) { p.crop = -1; p.age = 0; p.water = 50; p.health = 100; p.pest = ''; p.pestAge = 0; p.guard = false; p.wilted = false; }
    for (const c of crows) { c.active = false; c.pecking = 0; }
    for (let i = 0; i < harvestedByCrop.length; i += 1) harvestedByCrop[i] = 0;
    state.coins = START_COINS; state.harvested = 0; state.sold = 0;
    state.day = 1; state.season = 0; state.dayClock = 0; state.weather = 'sunny';
    state.gardener.x = 640; state.gardener.y = 660; state.gardener.tx = 640; state.gardener.ty = 660;
    state.tool = 'plant'; state.seed = 0; state.hover = -1;
    state.festival = false; state.festivalDay = 0; state.won = false; state.over = false;
    state.log.length = 0;
    rollWeather();
  }

  function rollWeather() {
    const r = random();
    state.weather = r < 0.45 ? 'sunny' : r < 0.7 ? 'cloudy' : r < 0.9 ? 'rainy' : 'stormy';
    if (state.weather === 'rainy') for (const p of plots) p.water = Math.min(100, p.water + 35);
    if (state.weather === 'stormy') for (const p of plots) { p.water = Math.min(100, p.water + 50); if (p.crop >= 0 && random() < 0.2) p.health = Math.max(0, p.health - 15); }
  }

  function newDay() {
    state.day += 1;
    state.dayClock = 0;
    if (state.day > DAYS_PER_SEASON * 4) { endYear(); return EVENT_OVER; }
    const newSeason = Math.floor((state.day - 1) / DAYS_PER_SEASON);
    let events = EVENT_DAY;
    if (newSeason !== state.season) { state.season = newSeason; events |= EVENT_SEASON; }
    rollWeather();
    // Pests arrive with the new day: more of them as the year goes on.
    const pestChance = 0.35 + state.day * 0.012;
    for (const p of plots) {
      if (p.crop < 0 || p.pest) continue;
      const r = random();
      if (r < pestChance * 0.4) { p.pest = 'aphid'; p.pestAge = 0; }
      else if (r < pestChance * 0.6) { p.pest = 'slug'; p.pestAge = 0; }
    }
    if (random() < 0.3 + state.day * 0.01) spawnCrow();
    if (isFestivalDay()) { state.festival = true; state.festivalDay = state.day; events |= EVENT_FESTIVAL; }
    else state.festival = false;
    return events;
  }

  function spawnCrow() {
    for (const c of crows) {
      if (c.active) continue;
      // Pick a ripe (or nearly ripe) crop to raid; a guard nearby scares it off.
      let best = -1;
      for (let i = 0; i < PLOTS; i += 1) {
        const p = plots[i];
        if (p.crop < 0 || p.wilted) continue;
        if (guardNear(i)) continue;
        if (best === -1 || p.age > plots[best].age) best = i;
      }
      if (best === -1) return;
      c.active = true; c.target = best; c.pecking = 0;
      c.x = random() < 0.5 ? -40 : 1320; c.y = 60 + random() * 60;
      c.vx = c.x < 0 ? 140 : -140;
      return;
    }
  }

  function guardNear(index) {
    const col = index % GRID.cols, row = Math.floor(index / GRID.cols);
    for (let i = 0; i < PLOTS; i += 1) {
      if (!plots[i].guard) continue;
      const c2 = i % GRID.cols, r2 = Math.floor(i / GRID.cols);
      if (Math.abs(c2 - col) <= 1 && Math.abs(r2 - row) <= 1) return true;
    }
    return false;
  }

  function endYear() {
    state.over = true;
    state.won = state.coins >= WIN_COINS;
  }

  // ---- Tools: every action returns true when it did something. ----
  function plant(index) {
    const p = plots[index];
    if (p.crop >= 0) return false;
    const c = CROPS[state.seed];
    if (state.coins < c.seed) return false;
    state.coins -= c.seed;
    p.crop = c.id; p.age = 0; p.water = Math.max(p.water, 40); p.health = 100; p.pest = ''; p.wilted = false;
    moveGardenerTo(index);
    return true;
  }
  function water(index) {
    const p = plots[index];
    if (p.crop < 0 || p.water >= 100) return false;
    p.water = Math.min(100, p.water + 45);
    moveGardenerTo(index);
    return true;
  }
  function compost(index) {
    const p = plots[index];
    if (p.crop < 0) return false;
    p.age = Math.min(CROPS[p.crop].grow, p.age + 0.6);
    p.health = Math.min(100, p.health + 25);
    p.water = Math.min(100, p.water + 15);
    moveGardenerTo(index);
    return true;
  }
  function prune(index) {
    const p = plots[index];
    if (p.crop < 0) return false;
    let did = false;
    if (p.pest) { p.pest = ''; p.pestAge = 0; did = true; }
    if (p.wilted) { p.wilted = false; p.health = 60; did = true; }
    if (p.health < 100) { p.health = Math.min(100, p.health + 10); did = true; }
    if (did) moveGardenerTo(index);
    return did;
  }
  function scarecrow(index) {
    const p = plots[index];
    if (p.crop >= 0 || p.guard) return false;
    if (state.coins < 8) return false;
    state.coins -= 8;
    p.guard = true;
    moveGardenerTo(index);
    return true;
  }
  function harvest(index) {
    const p = plots[index];
    if (!isRipe(p)) return false;
    const c = CROPS[p.crop];
    let price = c.price;
    if (state.festival) price *= FESTIVAL_BONUS;
    state.coins += price;
    state.harvested += 1; state.sold += price;
    harvestedByCrop[p.crop] += 1;
    p.crop = -1; p.age = 0; p.health = 100; p.pest = '';
    moveGardenerTo(index);
    return true;
  }
  function shooCrow(x, y) {
    for (const c of crows) {
      if (!c.active) continue;
      if (Math.abs(c.x - x) < 60 && Math.abs(c.y - y) < 60) { c.active = false; return true; }
    }
    return false;
  }
  function applyTool(index) {
    if (index < 0 || index >= PLOTS) return false;
    if (state.tool === 'plant') return plant(index);
    if (state.tool === 'water') return water(index);
    if (state.tool === 'compost') return compost(index);
    if (state.tool === 'prune') return prune(index);
    if (state.tool === 'scarecrow') return scarecrow(index);
    return harvest(index);
  }
  function moveGardenerTo(index) {
    const { x, y, w, h } = plotXY(index);
    state.gardener.tx = x + w / 2;
    // Stand below the plot, but never under the tool belt: the gardener and
    // the tool in hand must stay visible (belt starts at y 668; the figure
    // spans 34 above to 10 below its anchor).
    state.gardener.ty = Math.min(y + h + 26, 652);
  }

  /** One fixed step. `direction` steers the gardener (-1/0/1); with `harmless`
   *  set (the title screen's backdrop) days pass but nothing is scored. */
  function step(dt, direction, harmless) {
    let events = 0;
    const g = state.gardener;
    // Gardener walks toward the clicked plot.
    const dx = g.tx - g.x, dy = g.ty - g.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4) {
      const speed = 260 * dt;
      g.x += (dx / dist) * Math.min(speed, dist);
      g.y += (dy / dist) * Math.min(speed, dist);
      g.facing = dx >= 0 ? 1 : -1;
      g.walking = true;
    } else g.walking = false;
    if (direction !== 0) {
      g.x = Math.min(1240, Math.max(40, g.x + direction * 260 * dt));
      g.tx = g.x; g.ty = g.y; g.facing = direction;
    }
    if (state.over) return events;

    state.dayClock += dt;
    if (state.dayClock >= DAY_SECONDS) {
      if (!harmless) events |= newDay();
      else { state.dayClock = 0; }
      if (state.over) events |= EVENT_OVER;
    }
    const dayFrac = dt / DAY_SECONDS;
    for (let i = 0; i < PLOTS; i += 1) {
      const p = plots[i];
      if (p.crop < 0) continue;
      const c = CROPS[p.crop];
      // Growth, water use, pest damage, wilting.
      p.age = Math.min(c.grow, p.age + growthRate(p) * dayFrac);
      p.water = Math.max(0, p.water - 6 * dayFrac);
      if (p.pest) {
        p.pestAge += dayFrac;
        p.health -= PESTS[p.pest].damage * dayFrac;
        if (p.pestAge > 2) { p.pest = ''; p.pestAge = 0; }
      }
      if (p.water <= 0 && p.age < c.grow) p.health -= 8 * dayFrac;
      if (p.health <= 0 && !p.wilted) { p.wilted = true; p.health = 0; events |= EVENT_WILT; }
    }
    // Crows fly to their target plot and peck; a scarecrow guard sends them off.
    for (const crow of crows) {
      if (!crow.active) continue;
      const t = plotXY(crow.target);
      const tx = t.x + t.w / 2, ty = t.y + 10;
      const cdx = tx - crow.x, cdy = ty - crow.y;
      const cd = Math.hypot(cdx, cdy);
      if (cd > 12) {
        crow.x += (cdx / cd) * 170 * dt;
        crow.y += (cdy / cd) * 170 * dt;
      } else {
        crow.pecking += dt;
        const p = plots[crow.target];
        if (p.crop >= 0) {
          p.health -= 20 * dt;
          if (p.health <= 0 && !p.wilted) { p.wilted = true; p.health = 0; events |= EVENT_WILT; }
        }
        if (crow.pecking > 2.5 || guardNear(crow.target)) { crow.active = false; crow.pecking = 0; }
      }
    }
    return events;
  }

  reset();
  return {
    state, reset, step, applyTool, shooCrow, plotXY, seasonName, seasonIndex,
    isRipe, isFestivalDay, cropOf,
    selectTool(id) { state.tool = id; },
    cycleSeed(dir) { state.seed = (state.seed + dir + CROPS.length) % CROPS.length; },
    dismissFestival() { state.festival = false; },
  };
}
