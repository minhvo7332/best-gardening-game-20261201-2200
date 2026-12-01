// Seedbound — the world: state, days, weather, pests, growth and economy.
// One job: the rules of the allotment. No drawing, no input, no DOM here.

import { CROPS, SEASONS, PLOT_COUNT, START_COINS, WIN_COINS, FESTIVAL_DAYS, WEATHERS } from './config.js';
import { makeRng } from './random.js';

export function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / 7));
}

export function seasonName(day) {
  return SEASONS[seasonOf(day)].name;
}

export function isFestival(day) {
  return FESTIVAL_DAYS.includes(day);
}

// Watered days a crop needs to ripen in this season: favoured crops grow a
// day faster, crops two seasons away from every favoured season a day slower.
export function daysToRipe(cropIdx, season) {
  const crop = CROPS[cropIdx];
  if (crop.fav.includes(season)) return Math.max(1, crop.days - 1);
  const opposite = crop.fav.every((f) => {
    const d = Math.abs(f - season);
    return Math.min(d, 4 - d) === 2;
  });
  return crop.days + (opposite ? 1 : 0);
}

export function stageOf(plot, cropIdx) {
  if (plot.crop < 0) return 0;
  const need = daysToRipe(cropIdx, plot.seasonPlanted);
  if (plot.fedDays >= need) return 4;
  if (plot.fedDays >= Math.ceil((need * 2) / 3)) return 3;
  if (plot.fedDays >= Math.ceil(need / 3)) return 2;
  return 1;
}

export function sellPrice(state, cropIdx) {
  const base = CROPS[cropIdx].sell;
  return isFestival(state.day) ? base * 2 : base;
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  // The whole year's weather is fixed the moment the year starts.
  const weatherByDay = [];
  for (let d = 0; d < 28; d++) {
    const r = rng.next();
    weatherByDay.push(r < 0.45 ? 'sunny' : r < 0.7 ? 'cloudy' : r < 0.9 ? 'rainy' : 'stormy');
  }
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i++) {
    plots.push({ crop: -1, fedDays: 0, watered: false, compost: false, pest: null, damaged: false, guard: false, seasonPlanted: 0 });
  }
  return {
    seed,
    rng,
    day: 1,
    coins: START_COINS,
    plots,
    harvestedByCrop: CROPS.map(() => 0),
    harvestedTotal: 0,
    crows: [],
    tool: 'water',
    seedIdx: 0,
    started: false,
    over: false,
    won: false,
    message: 'Welcome to Seedbound — press Space or click to begin.',
    weatherByDay,
  };
}

export function weatherToday(state) {
  return state.weatherByDay[state.day - 1] || 'sunny';
}

export function plotAt(state, col, row) {
  if (col < 0 || col >= 10 || row < 0 || row >= 5) return -1;
  return row * 10 + col;
}

export function plantedCount(state) {
  return state.plots.filter((p) => p.crop >= 0).length;
}

export function ripeCount(state) {
  return state.plots.filter((p) => p.crop >= 0 && stageOf(p, p.crop) === 4).length;
}

export function topHarvests(state, n) {
  return CROPS.map((c, i) => ({ name: c.name, short: c.short, count: state.harvestedByCrop[i] }))
    .filter((h) => h.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, n);
}

// One tool use on one plot. Returns a short announcement for the HUD.
export function applyTool(state, tool, idx) {
  const plot = state.plots[idx];
  if (!plot) return 'No plot there.';
  if (tool === 'plant') {
    if (plot.guard) return 'A scarecrow stands there.';
    if (plot.crop >= 0) return 'Something already grows here.';
    const crop = CROPS[state.seedIdx];
    if (state.coins < crop.cost) return `Need ${crop.cost} coins for ${crop.name} seed.`;
    state.coins -= crop.cost;
    plot.crop = state.seedIdx;
    plot.fedDays = 0;
    plot.watered = false;
    plot.compost = false;
    plot.pest = null;
    plot.damaged = false;
    plot.seasonPlanted = seasonOf(state.day);
    return `Planted ${crop.name} (${crop.cost} coins).`;
  }
  if (tool === 'water') {
    if (plot.crop < 0) return 'Nothing to water here.';
    if (plot.watered) return 'Already watered today.';
    plot.watered = true;
    return `Watered the ${CROPS[plot.crop].name}.`;
  }
  if (tool === 'compost') {
    if (plot.crop < 0) return 'Nothing to feed here.';
    if (plot.compost) return 'Already composted.';
    plot.compost = true;
    plot.fedDays += 1;
    return `Composted the ${CROPS[plot.crop].name} — it jumps ahead a day.`;
  }
  if (tool === 'prune') {
    if (plot.pest) {
      const kind = plot.pest;
      plot.pest = null;
      return `Pruned away the ${kind}s.`;
    }
    if (plot.damaged) {
      plot.damaged = false;
      return 'Pruned the storm damage away.';
    }
    const crow = state.crows.find((c) => c.plot === idx);
    if (crow) {
      state.crows = state.crows.filter((c) => c !== crow);
      return 'Shooed the crow off!';
    }
    return 'Nothing to prune here.';
  }
  if (tool === 'scarecrow') {
    if (plot.guard) {
      plot.guard = false;
      return 'Took the scarecrow down.';
    }
    if (plot.crop >= 0) return 'A crop grows here — pick an empty plot.';
    if (state.coins < 2) return 'Need 2 coins for a scarecrow.';
    state.coins -= 2;
    plot.guard = true;
    return 'Scarecrow posted — crows keep away.';
  }
  if (tool === 'harvest') {
    if (plot.crop < 0) return 'Nothing to harvest here.';
    if (stageOf(plot, plot.crop) !== 4) return `${CROPS[plot.crop].name} is not ripe yet.`;
    const crop = CROPS[plot.crop];
    const pay = sellPrice(state, plot.crop);
    state.coins += pay;
    state.harvestedByCrop[plot.crop] += 1;
    state.harvestedTotal += 1;
    plot.crop = -1;
    plot.fedDays = 0;
    plot.watered = false;
    plot.compost = false;
    plot.pest = null;
    plot.damaged = false;
    const fest = isFestival(state.day) ? ' — festival double!' : '';
    return `Harvested ${crop.name} for ${pay} coins${fest}.`;
  }
  return '';
}

// Shoo a crow by clicking it directly (mouse hit on the bird, not the plot).
export function shooCrowAt(state, idx) {
  const crow = state.crows.find((c) => c.plot === idx);
  if (!crow) return null;
  state.crows = state.crows.filter((c) => c !== crow);
  return 'Shooed the crow off!';
}

function guardNear(state, idx) {
  const col = idx % 10;
  const row = Math.floor(idx / 10);
  for (let r = Math.max(0, row - 2); r <= Math.min(4, row + 2); r++) {
    for (let c = Math.max(0, col - 2); c <= Math.min(9, col + 2); c++) {
      if (state.plots[r * 10 + c].guard) return true;
    }
  }
  return false;
}

// End the day: grow what was watered, roll weather and pests, advance.
// Returns the day's events for the HUD announcement.
export function endDay(state) {
  const weather = weatherToday(state);
  const events = [];
  const season = seasonOf(state.day);
  for (let i = 0; i < state.plots.length; i++) {
    const p = state.plots[i];
    if (p.crop < 0) continue;
    const fed = p.watered || weather === 'rainy';
    if (fed && !p.pest && !p.damaged) p.fedDays += 1;
    p.watered = false;
  }
  if (weather === 'stormy') {
    const grown = state.plots.map((p, i) => (p.crop >= 0 ? i : -1)).filter((i) => i >= 0);
    const hits = Math.min(grown.length, state.rng.int(1, 3));
    for (let k = 0; k < hits; k++) {
      const pick = grown.splice(state.rng.int(0, grown.length - 1), 1)[0];
      const p = state.plots[pick];
      p.damaged = true;
      p.fedDays = Math.max(0, p.fedDays - 1);
    }
    if (hits > 0) events.push(`Storm battered ${hits} crop${hits > 1 ? 's' : ''} — prune them.`);
  }
  // Aphids and slugs creep onto random planted plots.
  if (state.rng.chance(0.5)) {
    const grown = state.plots.map((p, i) => (p.crop >= 0 && !p.pest ? i : -1)).filter((i) => i >= 0);
    if (grown.length > 0) {
      const pick = grown[state.rng.int(0, grown.length - 1)];
      state.plots[pick].pest = state.rng.pick(['aphid', 'slug']);
      events.push(`A ${state.plots[pick].pest} infestation appeared — prune it.`);
    }
  }
  // Crows hunt ripe crops. A scarecrow within two plots turns them away.
  // At most three circle at once, so a big ripe harvest is never swarmed.
  if (ripeCount(state) > 0 && state.crows.length < 3 && state.rng.chance(0.55)) {
    const ripe = state.plots.map((p, i) => (p.crop >= 0 && stageOf(p, p.crop) === 4 ? i : -1)).filter((i) => i >= 0);
    const target = ripe[state.rng.int(0, ripe.length - 1)];
    if (guardNear(state, target)) {
      events.push('A crow circled, but the scarecrow sent it off.');
    } else if (!state.crows.some((c) => c.plot === target)) {
      state.crows.push({ plot: target, age: 0 });
      events.push('A crow is pecking at a ripe crop — click it to shoo!');
    }
  }
  // A crow left alone for two days eats the crop.
  for (const crow of state.crows.slice()) {
    crow.age += 1;
    if (crow.age >= 2) {
      const p = state.plots[crow.plot];
      if (p.crop >= 0) {
        events.push(`A crow stole the ripe ${CROPS[p.crop].name}!`);
        p.crop = -1;
        p.fedDays = 0;
      }
      state.crows = state.crows.filter((c) => c !== crow);
    }
  }
  state.day += 1;
  if (state.day > 28) {
    state.over = true;
    state.won = state.coins >= WIN_COINS;
    state.message = state.won
      ? `The year ends — ${state.coins} coins! You win the Golden Trowel!`
      : `The year ends — ${state.coins} coins, short of ${WIN_COINS}. The Golden Trowel waits for next year.`;
    return events;
  }
  const fest = isFestival(state.day) ? ' Harvest Festival — selling pays DOUBLE today!' : '';
  state.message = `Day ${state.day}, ${seasonName(state.day)}. ${weatherToday(state)}.${fest} Coins ${state.coins}.` +
    (events.length > 0 ? ` ${events.join(' ')}` : '');
  return events;
}
