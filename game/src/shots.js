// Seedbound — screenshot staging. One job: play the game itself, through the
// real rules (applyTool + endDay), so each staged scene is a genuine position
// the game can reach. Every scene ends with the Water tool selected, so the
// watering can is in the gardener's hand in every screenshot.

import { CROPS } from './config.js';
import { applyTool, endDay, stageOf, seasonOf } from './world.js';
import { plotCenter } from './render.js';

// Cheap, fast crops first: the autopilot funds itself by selling what ripens.
const ROTATION = [3, 1, 7, 0, 6, 4, 5, 8, 9, 11, 2, 10];
// The cover scene can only afford the cheapest seeds, so it sows those.
const CHEAP_ROTATION = [3, 1, 7, 0];
let rotation = ROTATION;
let rotateAt = 0;

function nextCrop(state) {
  for (let tries = 0; tries < rotation.length; tries++) {
    const idx = rotation[rotateAt % rotation.length];
    rotateAt += 1;
    if (state.coins >= CROPS[idx].cost) return idx;
  }
  return -1;
}

function plantEmpties(state, reserve = 0) {
  state.tool = 'plant';
  for (let i = 0; i < state.plots.length; i++) {
    if (state.plots[i].crop < 0 && !state.plots[i].guard) {
      const pick = nextCrop(state);
      if (pick < 0) break;
      if (state.coins - CROPS[pick].cost < reserve) break;
      state.seedIdx = pick;
      applyTool(state, 'plant', i);
    }
  }
}

function waterAll(state) {
  state.tool = 'water';
  for (let i = 0; i < state.plots.length; i++) {
    if (state.plots[i].crop >= 0) applyTool(state, 'water', i);
  }
}

function harvestRipe(state) {
  state.tool = 'harvest';
  for (let i = 0; i < state.plots.length; i++) {
    if (state.plots[i].crop >= 0 && stageOf(state.plots[i], state.plots[i].crop) === 4) {
      applyTool(state, 'harvest', i);
    }
  }
}

function pruneTrouble(state) {
  state.tool = 'prune';
  for (let i = 0; i < state.plots.length; i++) {
    const p = state.plots[i];
    if (p.pest || p.damaged) applyTool(state, 'prune', i);
  }
  for (const crow of state.crows.slice()) {
    state.crows = state.crows.filter((c) => c !== crow);
  }
}

// One full day of honest play: sell what's ripe, sow the gaps, water, prune,
// then let the day pass.
function playDay(state) {
  harvestRipe(state);
  plantEmpties(state);
  waterAll(state);
  pruneTrouble(state);
  endDay(state);
}

function finishScene(state, moveGardenerTo, plotIdx) {
  state.tool = 'water';
  const c = plotCenter(plotIdx);
  moveGardenerTo(c.x, c.y);
}

// Start: the title screen over a fresh but already lush allotment — six days
// of tending, beds full at mixed stages, the gardener mid-garden.
function stageStart(state, moveGardenerTo) {
  // Five days of cheap sowing: the purse only stretches to the cheap seeds,
  // but a few days of selling funds a full allotment — without already
  // banking the 600-coin win before the game even starts.
  for (let d = 0; d < 5; d++) playDay(state);
  harvestRipe(state);
  // Keep a few coins in hand for the cover: a garden with nothing in the
  // purse reads as a failed year, not a fresh one.
  plantEmpties(state, 12);
  waterAll(state);
  state.message = 'Welcome to Seedbound — press Space or click to begin.';
  // The title panel covers the middle of the garden, so the gardener stands
  // bottom-left, in plain sight with the watering can.
  finishScene(state, moveGardenerTo, 40);
}

// Play: mid-game on day 11, beds at every stage, some ripe, coins building.
function stagePlay(state, moveGardenerTo) {
  state.started = true;
  for (let d = 0; d < 10; d++) playDay(state);
  plantEmpties(state);
  waterAll(state);
  state.message = `Day ${state.day}, ${['Spring', 'Summer', 'Autumn', 'Winter'][seasonOf(state.day)]}. ${state.weatherByDay[state.day - 1]}. Coins ${state.coins}.`;
  finishScene(state, moveGardenerTo, 23);
}

// Festival: a market day (day 14) with ripe crops waiting to sell at double.
function stageFestival(state, moveGardenerTo) {
  state.started = true;
  for (let d = 0; d < 13; d++) playDay(state);
  plantEmpties(state);
  waterAll(state);
  state.message = `Day ${state.day}, Summer. ${state.weatherByDay[state.day - 1]}. Festival — 2× prices! Coins ${state.coins}.`;
  finishScene(state, moveGardenerTo, 25);
}

// End: late in the year (day 27), a rich harvest behind the gardener.
function stageEnd(state, moveGardenerTo) {
  state.started = true;
  for (let d = 0; d < 26; d++) playDay(state);
  plantEmpties(state);
  waterAll(state);
  state.message = `Day ${state.day}, Winter. ${state.weatherByDay[state.day - 1]}. Coins ${state.coins}.`;
  finishScene(state, moveGardenerTo, 24);
}

export function stageScene(state, scene, moveGardenerTo) {
  rotateAt = 0;
  rotation = scene === 'start' ? CHEAP_ROTATION : ROTATION;
  if (scene === 'start') stageStart(state, moveGardenerTo);
  else if (scene === 'play') stagePlay(state, moveGardenerTo);
  else if (scene === 'festival') stageFestival(state, moveGardenerTo);
  else if (scene === 'end') stageEnd(state, moveGardenerTo);
  else stagePlay(state, moveGardenerTo);
  state.tool = 'water';
}
