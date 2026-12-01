// Seedbound — drawing. One job: everything the player sees on the canvas.
// The gardener is drawn at the position main.js passes in; main.js clamps it
// above the tool belt, so the watering can is never hidden under the belt.

import { CANVAS_W, CANVAS_H, CROPS, SEASONS, TOOLS, GARDEN, BELT_Y, COLS, ROWS } from './config.js';
import { seasonOf, isFestival, stageOf, weatherToday, plantedCount, ripeCount, topHarvests } from './world.js';

export function plotCenter(idx) {
  const col = idx % COLS;
  const row = Math.floor(idx / COLS);
  const { x, y, plotW, plotH, gap } = GARDEN;
  return { x: x + col * (plotW + gap) + plotW / 2, y: y + row * (plotH + gap) + plotH / 2 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLeaf(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, s, s * 0.45, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, s, s * 0.45, 0.6, 0, Math.PI * 2);
  ctx.fill();
}

// One crop, drawn by its shape family at growth stage 1-4. cx,cy is the plot
// centre; size grows with the stage so growth is visible between screenshots.
function drawCrop(ctx, crop, stage, cx, cy, time) {
  const s = 0.45 + stage * 0.22;
  const fruit = crop.fruit;
  const leaf = crop.leaf;
  ctx.lineWidth = 2;
  if (crop.shape === 'vine') {
    ctx.strokeStyle = leaf;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16 * s);
    ctx.quadraticCurveTo(cx - 12 * s, cy - 4 * s, cx - 4 * s, cy - 22 * s);
    ctx.quadraticCurveTo(cx + 10 * s, cy - 10 * s, cx + 6 * s, cy - 26 * s);
    ctx.stroke();
    drawLeaf(ctx, cx - 6 * s, cy - 6 * s, 7 * s, leaf);
    drawLeaf(ctx, cx + 8 * s, cy - 16 * s, 6 * s, leaf);
    if (stage >= 3) {
      ctx.fillStyle = fruit;
      for (const [dx, dy] of [[-10, 2], [8, -12], [0, 8]]) {
        ctx.beginPath();
        ctx.arc(cx + dx * s, cy + dy * s, (stage === 4 ? 7 : 4) * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (crop.shape === 'root') {
    ctx.strokeStyle = leaf;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * s, cy + 4 * s);
      ctx.quadraticCurveTo(cx + dx * s - 4, cy - 14 * s, cx + dx * s + 2, cy - 22 * s);
      ctx.stroke();
    }
    if (stage >= 3) {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.moveTo(cx - 6 * s, cy + 2 * s);
      ctx.lineTo(cx + 6 * s, cy + 2 * s);
      ctx.lineTo(cx, cy + (stage === 4 ? 16 : 10) * s);
      ctx.closePath();
      ctx.fill();
    }
  } else if (crop.shape === 'mound') {
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8 * s, 16 * s, 7 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    drawLeaf(ctx, cx - 8 * s, cy - 2 * s, 6 * s, leaf);
    drawLeaf(ctx, cx + 10 * s, cy, 6 * s, leaf);
    if (stage >= 2) {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2 * s, (stage === 4 ? 15 : 9) * s, (stage === 4 ? 11 : 7) * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 8 * s);
      ctx.lineTo(cx, cy + 12 * s);
      ctx.stroke();
    }
  } else if (crop.shape === 'leafy') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      drawLeaf(ctx, cx + Math.cos(a) * 9 * s, cy + Math.sin(a) * 7 * s, 8 * s, i % 2 ? leaf : '#7cb342');
    }
    ctx.fillStyle = fruit;
    ctx.beginPath();
    ctx.arc(cx, cy, (stage === 4 ? 10 : 6) * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.shape === 'stalk') {
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16 * s);
    ctx.lineTo(cx, cy - 26 * s);
    ctx.stroke();
    drawLeaf(ctx, cx - 8 * s, cy - 8 * s, 8 * s, leaf);
    drawLeaf(ctx, cx + 8 * s, cy - 16 * s, 8 * s, leaf);
    if (stage >= 3) {
      ctx.fillStyle = fruit;
      ctx.save();
      ctx.translate(cx + 6 * s, cy - 6 * s);
      ctx.rotate(0.5);
      ctx.beginPath();
      ctx.ellipse(0, 0, 5 * s, 11 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (crop.shape === 'bush') {
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.arc(cx - 8 * s, cy + 4 * s, 9 * s, 0, Math.PI * 2);
    ctx.arc(cx + 8 * s, cy + 4 * s, 9 * s, 0, Math.PI * 2);
    ctx.arc(cx, cy - 6 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();
    if (stage >= 3) {
      ctx.fillStyle = fruit;
      const n = stage === 4 ? 5 : 3;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + time * 0.0002;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 10 * s, cy + Math.sin(a) * 7 * s, 4.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // tall (sunflower): a long stem and a bright flower head, kept inside
    // the plot so the head reads as a flower, never a floating ring.
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16 * s);
    ctx.lineTo(cx, cy - 20 * s);
    ctx.stroke();
    drawLeaf(ctx, cx - 7 * s, cy - 6 * s, 7 * s, leaf);
    if (stage >= 2) {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.arc(cx, cy - 22 * s, (stage === 4 ? 13 : 9) * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6d4c41';
      ctx.beginPath();
      ctx.arc(cx, cy - 22 * s, (stage === 4 ? 6.5 : 4.5) * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 1) {
    // A fresh sprout: two small leaves, no fruit yet.
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 10 * s);
    ctx.lineTo(cx, cy - 2 * s);
    ctx.stroke();
    drawLeaf(ctx, cx - 4 * s, cy - 4 * s, 4 * s, leaf);
    drawLeaf(ctx, cx + 4 * s, cy - 4 * s, 4 * s, leaf);
  }
}

function drawScarecrowMini(ctx, cx, cy) {
  ctx.strokeStyle = '#6d4c41';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 18);
  ctx.lineTo(cx, cy + 16);
  ctx.moveTo(cx - 12, cy - 8);
  ctx.lineTo(cx + 12, cy - 8);
  ctx.stroke();
  ctx.fillStyle = '#ffb300';
  ctx.beginPath();
  ctx.moveTo(cx - 9, cy - 16);
  ctx.lineTo(cx + 9, cy - 16);
  ctx.lineTo(cx, cy - 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8d6e63';
  ctx.beginPath();
  ctx.arc(cx, cy - 12, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrow(ctx, x, y, bob) {
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = '#212121';
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-4, -8, 11, 5, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(12, -4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb300';
  ctx.beginPath();
  ctx.moveTo(17, -5);
  ctx.lineTo(26, -2);
  ctx.lineTo(17, -1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(13, -6, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawToolInHand(ctx, tool, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (tool === 'water') {
    ctx.fillStyle = '#5c9ead';
    roundRect(ctx, -6, -8, 22, 15, 4);
    ctx.fill();
    ctx.strokeStyle = '#4a7d8c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(16, -4);
    ctx.lineTo(28, -12);
    ctx.moveTo(-6, -4);
    ctx.quadraticCurveTo(-14, -8, -10, 2);
    ctx.stroke();
    ctx.fillStyle = '#7ec8e3';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(28 + i * 3, 2 + i * 6, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tool === 'plant') {
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(0, -6);
    ctx.stroke();
    drawLeaf(ctx, -5, -6, 6, '#43a047');
    drawLeaf(ctx, 5, -8, 6, '#66bb6a');
  } else if (tool === 'compost') {
    ctx.fillStyle = '#6d4c41';
    ctx.beginPath();
    ctx.ellipse(6, 2, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath();
    ctx.arc(0, -4, 4, 0, Math.PI * 2);
    ctx.arc(10, -5, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === 'prune') {
    ctx.strokeStyle = '#78909c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.lineTo(10, -8);
    ctx.moveTo(12, 10);
    ctx.lineTo(-2, -8);
    ctx.stroke();
    ctx.fillStyle = '#37474f';
    ctx.beginPath();
    ctx.arc(-5, 12, 3, 0, Math.PI * 2);
    ctx.arc(13, 12, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === 'scarecrow') {
    drawScarecrowMini(ctx, 6, 2);
  } else if (tool === 'harvest') {
    ctx.fillStyle = '#a1887f';
    ctx.beginPath();
    ctx.ellipse(6, 4, 13, 8, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#e33e2b';
    ctx.beginPath();
    ctx.arc(0, -2, 4, 0, Math.PI * 2);
    ctx.arc(10, -4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(5, -3, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGardener(ctx, gx, gy, tool) {
  ctx.save();
  ctx.translate(gx, gy);
  // Legs and green overalls.
  ctx.fillStyle = '#4e342e';
  ctx.fillRect(-7, 8, 5, 12);
  ctx.fillRect(3, 8, 5, 12);
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, -11, -12, 22, 22, 5);
  ctx.fill();
  ctx.fillStyle = '#1b5e20';
  ctx.fillRect(-11, -2, 22, 4);
  // Head and straw hat.
  ctx.fillStyle = '#ffcc9e';
  ctx.beginPath();
  ctx.arc(0, -20, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb300';
  ctx.beginPath();
  ctx.ellipse(0, -26, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -27, 8, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#212121';
  ctx.beginPath();
  ctx.arc(-3, -21, 1.4, 0, Math.PI * 2);
  ctx.arc(3, -21, 1.4, 0, Math.PI * 2);
  ctx.fill();
  // The tool, held out to the right.
  drawToolInHand(ctx, tool, 16, -4);
  ctx.restore();
}

function drawCalendar(ctx, state, x, y) {
  ctx.textAlign = 'left';
  ctx.font = 'bold 11px sans-serif';
  const season = seasonOf(state.day);
  for (let s = 0; s < 4; s++) {
    const gx = x + s * 104;
    ctx.fillStyle = s === season ? '#b8860b' : '#5d4037';
    ctx.fillText(SEASONS[s].name, gx, y);
    for (let d = 0; d < 7; d++) {
      const day = s * 7 + d + 1;
      const dx = gx + d * 14;
      const dy = y + 12;
      ctx.fillStyle = day < state.day ? '#8d6e63' : day === state.day ? '#ffd54f' : '#d7ccc8';
      ctx.beginPath();
      ctx.arc(dx + 5, dy, 5, 0, Math.PI * 2);
      ctx.fill();
      if (day === state.day) {
        ctx.strokeStyle = '#b8860b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dx + 5, dy, 7.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (isFestival(day)) {
        ctx.fillStyle = '#b8860b';
        ctx.beginPath();
        ctx.arc(dx + 5, dy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#5d4037';
  ctx.fillText('Season calendar — gold dot = festival market day', x, y + 32);
}

function drawHUD(ctx, state) {
  const season = SEASONS[seasonOf(state.day)];
  ctx.fillStyle = 'rgba(255, 251, 235, 0.96)';
  ctx.fillRect(0, 0, CANVAS_W, 66);
  ctx.fillStyle = season.accent;
  ctx.fillRect(0, 66, CANVAS_W, 4);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#3e2723';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('🌱 SEEDBOUND', 16, 28);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#5d4037';
  const msg = state.message.length > 55 ? state.message.slice(0, 52) + '…' : state.message;
  ctx.fillText(msg, 16, 50);
  // Centre: day, season, weather, coins.
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillStyle = '#3e2723';
  ctx.fillText(`Day ${state.day} / 28 · ${season.name} · ${weatherToday(state)}`, 560, 26);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = isFestival(state.day) ? '#b8860b' : '#3e2723';
  const fest = isFestival(state.day) ? '  ★ Festival: 2× prices!' : '';
  ctx.fillText(`🪙 ${state.coins} / 600 coins${fest}`, 560, 48);
  drawCalendar(ctx, state, 836, 16);
}

function drawBelt(ctx, state) {
  ctx.fillStyle = '#4e342e';
  ctx.fillRect(0, BELT_Y, CANVAS_W, CANVAS_H - BELT_Y);
  ctx.fillStyle = '#6d4c41';
  ctx.fillRect(0, BELT_Y, CANVAS_W, 4);
  // Six tool buttons.
  TOOLS.forEach((tool, i) => {
    const x = 24 + i * 130;
    const y = BELT_Y + 16;
    const selected = state.tool === tool.id;
    ctx.fillStyle = selected ? '#ffecb3' : '#795548';
    roundRect(ctx, x, y, 120, 62, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffb300';
      ctx.lineWidth = 3;
      roundRect(ctx, x, y, 120, 62, 8);
      ctx.stroke();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = selected ? '#3e2723' : '#ffecb3';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`${tool.key}  ${tool.label}`, x + 10, y + 24);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = selected ? '#5d4037' : '#d7ccc8';
    ctx.fillText(tool.hint, x + 10, y + 44);
  });
  // Seed picker: the seed inventory.
  const crop = CROPS[state.seedIdx];
  const px = 824;
  ctx.fillStyle = '#5d4037';
  roundRect(ctx, px, BELT_Y + 16, 200, 62, 8);
  ctx.fill();
  ctx.fillStyle = '#ffecb3';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`Seed: ${crop.name}`, px + 10, BELT_Y + 38);
  ctx.font = '13px sans-serif';
  ctx.fillText(`${crop.cost}🪙 → ${crop.sell}🪙  (Q/E to change)`, px + 10, BELT_Y + 60);
  // Harvest inventory: total plus top crops.
  const hx = 1040;
  ctx.fillStyle = '#5d4037';
  roundRect(ctx, hx, BELT_Y + 16, 216, 62, 8);
  ctx.fill();
  const top = topHarvests(state, 3);
  ctx.fillStyle = '#ffecb3';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`Harvest ${state.harvestedTotal}`, hx + 10, BELT_Y + 38);
  ctx.font = '13px sans-serif';
  ctx.fillText(top.length ? top.map((h) => `${h.short}×${h.count}`).join('  ') : 'nothing picked yet', hx + 10, BELT_Y + 60);
  // Hint line under the belt.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#d7ccc8';
  ctx.font = '13px sans-serif';
  const ripe = ripeCount(state);
  ctx.fillText(
    `Click a plot to use ${TOOLS.find((t) => t.id === state.tool).label}  ·  1–6 tools  ·  Q/E seed  ·  N next day  ·  Space start   |   Ripe now: ${ripe} crop${ripe === 1 ? '' : 's'} — press 6 to harvest`,
    24,
    BELT_Y + 106,
  );
  ctx.fillText('Goal: 600 coins by the end of Winter to win the Golden Trowel.', 24, BELT_Y + 130);
  ctx.textAlign = 'right';
  ctx.fillText(`Planted: ${plantedCount(state)} / 50 plots`, CANVAS_W - 24, BELT_Y + 130);
  ctx.textAlign = 'left';
}

function drawPlots(ctx, state, time) {
  const { x, y, plotW, plotH, gap } = GARDEN;
  for (let i = 0; i < state.plots.length; i++) {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    const px = x + col * (plotW + gap);
    const py = y + row * (plotH + gap);
    const p = state.plots[i];
    const cx = px + plotW / 2;
    const cy = py + plotH / 2;
    ctx.fillStyle = p.watered ? '#6d4c41' : '#8a5a3b';
    roundRect(ctx, px, py, plotW, plotH, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1;
    for (let l = 1; l < 4; l++) {
      ctx.beginPath();
      ctx.moveTo(px + 6, py + (plotH / 4) * l);
      ctx.lineTo(px + plotW - 6, py + (plotH / 4) * l);
      ctx.stroke();
    }
    if (p.guard) {
      drawScarecrowMini(ctx, cx, cy);
    } else if (p.crop >= 0) {
      const stage = stageOf(p, p.crop);
      drawCrop(ctx, CROPS[p.crop], stage, cx, cy + 4, time);
      if (stage === 4) {
        ctx.strokeStyle = '#ffb300';
        ctx.lineWidth = 3;
        roundRect(ctx, px + 2, py + 2, plotW - 4, plotH - 4, 7);
        ctx.stroke();
        ctx.fillStyle = '#ffb300';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('RIPE', px + plotW - 6, py + 14);
        ctx.textAlign = 'left';
      }
      if (p.watered) {
        ctx.fillStyle = '#7ec8e3';
        ctx.beginPath();
        ctx.arc(px + 12, py + 12, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (p.damaged) {
        ctx.strokeStyle = '#3e2723';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + 10, py + plotH - 10);
        ctx.lineTo(px + 22, py + plotH - 22);
        ctx.moveTo(px + 22, py + plotH - 10);
        ctx.lineTo(px + 10, py + plotH - 22);
        ctx.stroke();
      }
      if (p.pest) {
        ctx.fillStyle = p.pest === 'aphid' ? '#7cb342' : '#8d6e63';
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc(px + plotW - 14 - k * 8, py + 12, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#c62828';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('!', px + plotW - 26, py + plotH - 8);
      }
    }
  }
}

function drawTitlePanel(ctx, state) {
  ctx.fillStyle = 'rgba(62, 39, 35, 0.45)';
  ctx.fillRect(0, 70, CANVAS_W, BELT_Y - 70);
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, 340, 108, 600, 330, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffb300';
  ctx.lineWidth = 3;
  roundRect(ctx, 340, 108, 600, 330, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#3e2723';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('🌱 SEEDBOUND', 640, 168);
  ctx.font = 'italic 17px sans-serif';
  ctx.fillStyle = '#5d4037';
  ctx.fillText('Tend a living allotment through four seasons —', 640, 198);
  ctx.fillText('and outwit the crows.', 640, 222);
  ctx.font = '15px sans-serif';
  ctx.fillText('Sow 12 crops, water them, fight aphids and slugs,', 640, 258);
  ctx.fillText('post scarecrows, and sell at the Harvest Festival.', 640, 282);
  ctx.font = 'bold 16px sans-serif';
  ctx.fillStyle = '#b8860b';
  ctx.fillText('Earn 600 coins by the end of Winter to win the Golden Trowel!', 640, 318);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#3e2723';
  ctx.fillText('Click a plot to plant · 1–6 tools · Q/E seed · N next day', 640, 352);
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('Press SPACE or click to start', 640, 392);
  ctx.textAlign = 'left';
}

function drawEndPanel(ctx, state) {
  ctx.fillStyle = 'rgba(62, 39, 35, 0.55)';
  ctx.fillRect(0, 70, CANVAS_W, BELT_Y - 70);
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, 340, 150, 600, 240, 14);
  ctx.fill();
  ctx.strokeStyle = state.won ? '#ffb300' : '#8d6e63';
  ctx.lineWidth = 3;
  roundRect(ctx, 340, 150, 600, 240, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#3e2723';
  ctx.font = 'bold 32px sans-serif';
  ctx.fillText(state.won ? '🏆 The Golden Trowel is yours!' : 'The year is over', 640, 210);
  ctx.font = '16px sans-serif';
  ctx.fillText(`You finished with ${state.coins} coins and ${state.harvestedTotal} crops harvested.`, 640, 252);
  ctx.fillText(state.won ? 'Four seasons of patient tending — well grown!' : '600 coins wins the Golden Trowel. Try another year!', 640, 282);
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('Press R to play again', 640, 330);
  ctx.textAlign = 'left';
}

// The whole frame. view = { gardenerX, gardenerY, time }.
export function drawGame(ctx, state, view) {
  const season = SEASONS[seasonOf(state.day)];
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Rolling hills and a fence behind the beds.
  ctx.fillStyle = season.hill;
  ctx.beginPath();
  ctx.moveTo(0, 120);
  ctx.quadraticCurveTo(320, 70, 640, 110);
  ctx.quadraticCurveTo(960, 150, 1280, 100);
  ctx.lineTo(1280, 200);
  ctx.lineTo(0, 200);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 70, CANVAS_W, BELT_Y - 70);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.arc(1120, 110, 26, 0, Math.PI * 2);
  ctx.fill();
  const weather = weatherToday(state);
  if (weather === 'rainy' || weather === 'stormy') {
    ctx.strokeStyle = weather === 'stormy' ? 'rgba(70,90,120,0.5)' : 'rgba(120,160,200,0.45)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 40; i++) {
      const rx = (i * 97) % CANVAS_W;
      const ry = 80 + ((i * 53 + Math.floor(view.time / 12)) % 440);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 14);
      ctx.stroke();
    }
    if (weather === 'stormy') {
      ctx.fillStyle = 'rgba(40,50,70,0.18)';
      ctx.fillRect(0, 70, CANVAS_W, BELT_Y - 70);
    }
  }
  drawPlots(ctx, state, view.time);
  // Crows hover above their target plots.
  for (const crow of state.crows) {
    const c = plotCenter(crow.plot);
    const bob = Math.sin(view.time / 300 + crow.plot) * 4;
    drawCrow(ctx, c.x, c.y - 52, bob);
  }
  drawGardener(ctx, view.gardenerX, view.gardenerY, state.tool);
  drawHUD(ctx, state);
  drawBelt(ctx, state);
  if (!state.started) drawTitlePanel(ctx, state);
  if (state.over) drawEndPanel(ctx, state);
}
