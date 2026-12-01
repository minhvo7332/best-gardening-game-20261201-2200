// Seedbound — the loop. One job: own the frame, the gardener's walk, and the
// wiring between input, world and render. Screenshot staging lives in shots.js.

import { CANVAS_W, CANVAS_H, CROPS, GARDENER_MAX_Y } from './config.js';
import { createWorld, applyTool, endDay, shooCrowAt, plotAt } from './world.js';
import { bindInput, plotFromPoint } from './input.js';
import { drawGame, plotCenter } from './render.js';
import { stageScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const params = new URLSearchParams(window.location.search);
const seedRaw = params.get('seed');
const seed = seedRaw === null ? 7 : Number(seedRaw) || 7;
const shot = params.get('shot');

let state = createWorld(seed);

// The gardener walks toward a target; the target's y is clamped so the avatar
// and its tool never slide under the bottom belt.
const gardener = { x: 640, y: 300, tx: 640, ty: 300 };

function moveGardenerTo(x, y) {
  gardener.tx = x;
  gardener.ty = Math.min(y, GARDENER_MAX_Y);
}

function startGame() {
  if (state.over) {
    state = createWorld(seed);
    gardener.x = 640;
    gardener.y = 300;
    gardener.tx = 640;
    gardener.ty = 300;
    return;
  }
  if (!state.started) {
    state.started = true;
    state.message = `Day 1, Spring. ${state.weatherByDay[0]}. Plant your first seeds — press 1, click a plot.`;
  }
}

function useToolOnPlot(idx) {
  if (!state.started || state.over) return;
  const crow = state.crows.find((c) => c.plot === idx);
  if (crow) {
    state.message = shooCrowAt(state, idx);
    return;
  }
  state.message = applyTool(state, state.tool, idx);
  const c = plotCenter(idx);
  moveGardenerTo(c.x, c.y);
}

bindInput(canvas, {
  onPlot(idx) {
    if (!state.started) {
      startGame();
      return;
    }
    useToolOnPlot(idx);
  },
  onBackground(x, y) {
    if (!state.started) {
      startGame();
      return;
    }
    moveGardenerTo(x, y);
  },
  onTool(id) {
    state.tool = id;
  },
  onSeedCycle(dir) {
    state.seedIdx = (state.seedIdx + dir + CROPS.length) % CROPS.length;
  },
  onNextDay() {
    if (state.started && !state.over) endDay(state);
  },
  onStart() {
    startGame();
  },
});

// For headless playtests: the live state, reachable from the page.
window.__seedbound = {
  get state() {
    return state;
  },
  gardener,
};

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  const step = (dt / 16.7) * 5;
  const dx = gardener.tx - gardener.x;
  const dy = gardener.ty - gardener.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 1) {
    const move = Math.min(dist, step);
    gardener.x += (dx / dist) * move;
    gardener.y += (dy / dist) * move;
  }
  if (shot) {
    // Staged scenes are frozen: the gardener stands on its mark and the
    // clock never moves, so two runs render the same pixels.
    gardener.x = gardener.tx;
    gardener.y = gardener.ty;
    drawGame(ctx, state, { gardenerX: gardener.x, gardenerY: gardener.y, time: 1000 });
  } else {
    drawGame(ctx, state, { gardenerX: gardener.x, gardenerY: gardener.y, time: now });
  }
  requestAnimationFrame(frame);
}

// A staged screenshot scene plays itself through the real rules, then raises
// the flag the screenshot script waits for.
if (shot) {
  stageScene(state, shot, moveGardenerTo);
  window.__shotReady = true;
} else {
  window.__shotReady = false;
}

requestAnimationFrame(frame);
