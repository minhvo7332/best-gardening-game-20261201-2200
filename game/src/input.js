// Keyboard and pointer input. Held keys steer the gardener; one-shot presses
// (start, pause, tool select, seed cycle) are queued as bit flags and taken
// once by the loop, so a press between two frames is never lost or counted
// twice. A click on a plot applies the current tool; a click on a crow shoos
// it away. Pointer coordinates are mapped back into the 1280x720 field.
import { FIELD, GRID, TOOLS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(canvas, world) {
  let left = false;
  let right = false;
  let actions = 0;

  function plotAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    const x = (clientX - rect.left - ox) / scale;
    const y = (clientY - rect.top - oy) / scale;
    const col = Math.floor((x - GRID.x) / (GRID.plot + GRID.gap));
    const row = Math.floor((y - GRID.y) / (GRID.plot + GRID.gap));
    if (col < 0 || col >= GRID.cols || row < 0 || row >= GRID.rows) return -1;
    const px = GRID.x + col * (GRID.plot + GRID.gap);
    const py = GRID.y + row * (GRID.plot + GRID.gap);
    if (x < px || x > px + GRID.plot || y < py || y > py + GRID.plot) return -1;
    return row * GRID.cols + col;
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyQ' && !event.repeat) world.cycleSeed(-1);
    else if (event.code === 'KeyE' && !event.repeat) world.cycleSeed(1);
    else if (/^Digit[1-6]$/.test(event.code) && !event.repeat) {
      const tool = TOOLS[Number(event.code.slice(5)) - 1];
      if (tool) world.selectTool(tool.id);
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  window.addEventListener('blur', () => {
    left = false;
    right = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    const x = (event.clientX - rect.left - ox) / scale;
    const y = (event.clientY - rect.top - oy) / scale;
    if (!world.shooCrow(x, y)) {
      const index = plotAt(event.clientX, event.clientY);
      if (index >= 0) world.applyTool(index);
    }
    actions |= ACTION_CONFIRM;
  });
  canvas.addEventListener('pointermove', (event) => {
    world.state.hover = plotAt(event.clientX, event.clientY);
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
