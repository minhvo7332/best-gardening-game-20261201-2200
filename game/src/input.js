// Seedbound — keyboard and mouse. One job: turn browser events into game
// intents. It never touches the world itself; it calls the hooks main.js gives
// it, so the same intents drive live play and the scripted autopilot.

import { GARDEN, TOOLS, COLS, ROWS } from './config.js';

// Which plot (index 0-49) sits under a canvas point, or -1 for none.
export function plotFromPoint(x, y) {
  const { x: gx, y: gy, plotW, plotH, gap } = GARDEN;
  const spanW = plotW + gap;
  const spanH = plotH + gap;
  const col = Math.floor((x - gx) / spanW);
  const row = Math.floor((y - gy) / spanH);
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return -1;
  const px = x - gx - col * spanW;
  const py = y - gy - row * spanH;
  if (px < 0 || px >= plotW || py < 0 || py >= plotH) return -1;
  return row * COLS + col;
}

export function bindInput(canvas, hooks) {
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    const idx = plotFromPoint(x, y);
    if (idx >= 0) {
      hooks.onPlot(idx, x, y);
      return;
    }
    hooks.onBackground(x, y);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const tool = TOOLS.find((t) => t.key === key);
    if (tool) {
      hooks.onTool(tool.id);
      return;
    }
    if (key === 'q') {
      hooks.onSeedCycle(-1);
      return;
    }
    if (key === 'e') {
      hooks.onSeedCycle(1);
      return;
    }
    if (key === 'n' || key === 'enter') {
      hooks.onNextDay();
      return;
    }
    if (key === ' ' || key === 'spacebar') {
      event.preventDefault();
      hooks.onStart();
    }
  });
}
