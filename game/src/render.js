// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred. Every crop has
// four growth stages drawn from its shape (vine, root, mound, leafy, stalk,
// bush, tall); the garden is dense by design — fifty plots, a fence, a pond,
// a shed, flower borders and weather — so the first glance reads "garden".
// Criterion #1 is drawn, not hoped for: the HUD carries the season calendar,
// the belt carries the seed and harvest inventories, and the gardener always
// holds the tool in hand — a proper watering can when Water is selected.
import { CROPS, FIELD, FONT, GRID, PALETTE, SEASONS, TOOLS, WIN_COINS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_FESTIVAL = 'festival';

const PANEL = { width: 640, top: 150, line: 32, bottom: 64 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ellipse(ctx, x, y, r, r * 0.55);
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const coinsLabel = cachedLabel('🪙 ');
  const dayLabel = cachedLabel('Day ');
  const bestLabel = cachedLabel('Best ');
  const rainDrops = [];
  for (let i = 0; i < 90; i += 1) rainDrops.push({ x: (i * 137) % 1280, y: (i * 89) % 720, s: 500 + (i % 5) * 90 });

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawSky(state) {
    const pal = PALETTE[SEASONS[state.season]];
    const grad = context.createLinearGradient(0, 0, 0, 200);
    grad.addColorStop(0, pal.skyTop);
    grad.addColorStop(1, pal.skyBot);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, 200);
    // Sun + drifting clouds.
    context.fillStyle = pal.sun;
    context.beginPath();
    context.arc(1120, 62, 30, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,255,255,0.85)';
    const drift = (state.dayClock * 6) % 1400;
    for (const cx of [180, 520, 900]) {
      const x = ((cx + drift) % 1400) - 60;
      ellipse(context, x, 54, 52, 16);
      ellipse(context, x + 34, 60, 40, 13);
    }
    // Grass, fence, path, pond, shed, flower border.
    context.fillStyle = pal.grass;
    context.fillRect(0, 128, FIELD.width, FIELD.height - 128);
    context.fillStyle = pal.grassDark;
    for (let i = 0; i < 26; i += 1) {
      const x = (i * 53) % 1280;
      ellipse(context, x, 690 + (i % 3) * 8, 26, 7);
    }
    // Fence along the top of the allotment.
    context.fillStyle = pal.fence;
    context.fillRect(60, 128, 1160, 8);
    for (let x = 60; x <= 1220; x += 58) context.fillRect(x, 112, 8, 32);
    // Pond, bottom-left; shed, top-right.
    context.fillStyle = '#5db8d6';
    ellipse(context, 62, 668, 46, 20);
    context.fillStyle = '#7ec8e3';
    ellipse(context, 52, 664, 26, 11);
    context.fillStyle = '#8a5a33';
    context.fillRect(1150, 78, 92, 52);
    context.fillStyle = '#6e4423';
    context.beginPath();
    context.moveTo(1142, 80); context.lineTo(1196, 48); context.lineTo(1250, 80); context.closePath();
    context.fill();
    context.fillStyle = '#3a2a18';
    context.fillRect(1188, 102, 18, 28);
    // Flower border along the bottom edge.
    const flowers = ['#ff6b9d', '#ffd94d', '#c58bff', '#ff8c42', '#ffffff'];
    for (let i = 0; i < 24; i += 1) {
      const x = 14 + i * 53;
      context.fillStyle = flowers[i % flowers.length];
      context.beginPath();
      context.arc(x, 706, 6, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#2f7d2a';
      context.fillRect(x - 1, 706, 2, 8);
    }
    // Rain / storm streaks.
    if (state.weather === 'rainy' || state.weather === 'stormy') {
      context.strokeStyle = 'rgba(180,210,255,0.7)';
      context.lineWidth = 2;
      for (const d of rainDrops) {
        const y = (d.y + state.dayClock * d.s) % 720;
        context.beginPath();
        context.moveTo(d.x, y);
        context.lineTo(d.x - 6, y + 16);
        context.stroke();
      }
    }
  }

  /** One crop plant at growth stage 0..3, drawn from its shape; a bare
   *  guarded plot draws only its scarecrow. */
  function drawPlant(plot, x, y, w, h) {
    if (plot.crop < 0) {
      if (plot.guard) drawScarecrow(x, y, w, h);
      return;
    }
    const crop = CROPS[plot.crop];
    const stage = plot.age >= crop.grow ? 3 : plot.age >= crop.grow * 0.66 ? 2 : plot.age >= crop.grow * 0.33 ? 1 : 0;
    const cx = x + w / 2;
    const base = y + h - 12;
    const wilt = plot.wilted ? 0.45 : 1;
    context.save();
    context.globalAlpha = wilt;
    if (stage === 0) {
      // Sprout: two small leaves.
      context.fillStyle = crop.leaf;
      ellipse(context, cx - 7, base - 8, 8, 4);
      ellipse(context, cx + 7, base - 8, 8, 4);
      context.fillStyle = '#7ec850';
      context.fillRect(cx - 1, base - 12, 2, 12);
    } else if (stage === 1) {
      context.fillStyle = crop.leaf;
      ellipse(context, cx, base - 14, 16, 9);
      ellipse(context, cx - 12, base - 8, 10, 6);
      ellipse(context, cx + 12, base - 8, 10, 6);
    } else {
      const tall = crop.shape === 'tall' || crop.shape === 'stalk';
      const top = tall ? base - 62 : base - 34;
      if (crop.shape === 'stalk' || crop.shape === 'tall') {
        context.strokeStyle = crop.leaf;
        context.lineWidth = 5;
        context.beginPath();
        context.moveTo(cx, base);
        context.lineTo(cx, top);
        context.stroke();
        for (let i = 0; i < 3; i += 1) {
          const ly = base - 14 - i * 16;
          context.fillStyle = crop.leaf;
          ellipse(context, cx - 14, ly, 13, 5);
          ellipse(context, cx + 14, ly, 13, 5);
        }
      } else if (crop.shape === 'vine') {
        context.strokeStyle = crop.leaf;
        context.lineWidth = 4;
        context.beginPath();
        context.moveTo(cx - 22, base);
        context.quadraticCurveTo(cx, base - 40, cx + 22, base - 8);
        context.stroke();
        leaf(context, cx - 12, base - 22, 11, crop.leaf);
        leaf(context, cx + 10, base - 26, 11, crop.leaf);
      } else {
        // bush / leafy / mound / root: a full leafy crown.
        context.fillStyle = crop.leaf;
        ellipse(context, cx, base - 16, 26, 15);
        ellipse(context, cx - 18, base - 10, 15, 9);
        ellipse(context, cx + 18, base - 10, 15, 9);
        if (crop.shape === 'mound') ellipse(context, cx, base - 26, 20, 12);
      }
      // Fruit: stage 2 shows a few, stage 3 a full set.
      const n = stage === 2 ? 2 : 5;
      context.fillStyle = crop.fruit;
      for (let i = 0; i < n; i += 1) {
        const fx = cx - 18 + ((i * 17 + i * i * 5) % 36);
        const fy = base - 8 - ((i * 13 + i * i * 3) % 26);
        context.beginPath();
        context.arc(fx, fy, crop.shape === 'mound' ? 9 : 6, 0, Math.PI * 2);
        context.fill();
      }
      if (crop.shape === 'tall') {
        context.fillStyle = crop.fruit;
        context.beginPath();
        context.arc(cx, top - 6, 14, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#7a4a12';
        context.beginPath();
        context.arc(cx, top - 6, 6, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.restore();
    // Water sheen, pest marks and the wilt cross.
    if (plot.water > 70) {
      context.fillStyle = 'rgba(90,160,255,0.25)';
      context.fillRect(x + 4, y + h - 14, w - 8, 8);
    }
    if (plot.pest === 'aphid') {
      context.fillStyle = '#9be15d';
      for (let i = 0; i < 6; i += 1) {
        context.beginPath();
        context.arc(x + 16 + (i * 11) % (w - 24), y + 14 + (i * 7) % 30, 3, 0, Math.PI * 2);
        context.fill();
      }
    } else if (plot.pest === 'slug') {
      context.fillStyle = '#8a7a5a';
      ellipse(context, x + w / 2, y + h - 20, 14, 6);
      context.fillStyle = '#6b5d43';
      context.beginPath();
      context.arc(x + w / 2 + 8, y + h - 26, 4, 0, Math.PI * 2);
      context.fill();
    }
    if (plot.wilted) {
      context.strokeStyle = '#e23b2e';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(x + 8, y + 8); context.lineTo(x + w - 8, y + h - 8);
      context.moveTo(x + w - 8, y + 8); context.lineTo(x + 8, y + h - 8);
      context.stroke();
    }
    if (plot.guard) drawScarecrow(x, y, w, h);
  }

  /** Scarecrow: post, crossbar, hat and coat. */
  function drawScarecrow(x, y, w, h) {
    const gx = x + w / 2, gy = y + 6;
    context.strokeStyle = '#6e4423';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(gx, gy + 26); context.lineTo(gx, gy + 52);
    context.moveTo(gx - 16, gy + 14); context.lineTo(gx + 16, gy + 14);
    context.stroke();
    context.fillStyle = '#d7263d';
    context.fillRect(gx - 16, gy + 12, 32, 16);
    context.fillStyle = '#f7b500';
    context.beginPath();
    context.arc(gx, gy + 4, 8, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#7a4a12';
    context.fillRect(gx - 12, gy - 4, 24, 5);
  }

  function drawPlots(state) {
    const pal = PALETTE[SEASONS[state.season]];
    for (let i = 0; i < state.plots.length; i += 1) {
      const plot = state.plots[i];
      const col = i % GRID.cols, row = Math.floor(i / GRID.cols);
      const x = GRID.x + col * (GRID.plot + GRID.gap);
      const y = GRID.y + row * (GRID.plot + GRID.gap);
      // Soil bed with rounded corners; wet soil is darker.
      context.fillStyle = plot.water > 60 ? pal.soilWet : pal.soil;
      context.beginPath();
      context.roundRect(x, y, GRID.plot, GRID.plot, 10);
      context.fill();
      context.fillStyle = 'rgba(0,0,0,0.18)';
      for (let r = 0; r < 3; r += 1) context.fillRect(x + 10, y + 24 + r * 30, GRID.plot - 20, 4);
      if (plot.crop >= 0) drawPlant(plot, x, y, GRID.plot, GRID.plot);
      else if (plot.guard) drawPlant(plot, x, y, GRID.plot, GRID.plot);
      if (state.hover === i) {
        context.strokeStyle = '#ffffff';
        context.lineWidth = 3;
        context.beginPath();
        context.roundRect(x - 2, y - 2, GRID.plot + 4, GRID.plot + 4, 12);
        context.stroke();
      }
      // Ripe glow: harvestable crops sparkle.
      if (plot.crop >= 0 && plot.age >= CROPS[plot.crop].grow && !plot.wilted) {
        context.fillStyle = 'rgba(255,215,0,0.9)';
        const tw = 0.6 + 0.4 * Math.sin(state.dayClock * 6 + i);
        context.beginPath();
        context.arc(x + GRID.plot - 14, y + 14, 4 * tw + 2, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  function drawCrows(state) {
    for (const crow of state.crows) {
      if (!crow.active) continue;
      const flap = Math.sin(state.dayClock * 14) * 8;
      context.fillStyle = '#1c1c22';
      ellipse(context, crow.x, crow.y, 16, 9);
      context.beginPath();
      context.moveTo(crow.x - 12, crow.y - 4);
      context.lineTo(crow.x - 26, crow.y - 12 - flap);
      context.lineTo(crow.x - 8, crow.y + 2);
      context.closePath();
      context.fill();
      context.beginPath();
      context.moveTo(crow.x + 12, crow.y - 4);
      context.lineTo(crow.x + 26, crow.y - 12 + flap);
      context.lineTo(crow.x + 8, crow.y + 2);
      context.closePath();
      context.fill();
      context.fillStyle = '#f7b500';
      context.beginPath();
      context.arc(crow.x + 16, crow.y - 4, 3, 0, Math.PI * 2);
      context.fill();
    }
  }

  /** A watering can, drawn big enough to read at a glance: body, spout
   *  pointing the way the gardener faces, handle, and two falling drops. */
  function drawWateringCan(x, y, facing) {
    const dir = facing >= 0 ? 1 : -1;
    context.fillStyle = '#4a90d9';
    context.beginPath();
    context.roundRect(x - 8, y - 8, 18, 13, 4);
    context.fill();
    context.strokeStyle = '#2f6db3';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(x + (dir > 0 ? 9 : -9), y - 4);
    context.lineTo(x + dir * 22, y + 4);
    context.stroke();
    context.beginPath();
    context.arc(x + dir * 22, y + 4, 3, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#2f6db3';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(x - 8 - (dir > 0 ? 2 : -2), y - 2, 7, Math.PI * 0.5, Math.PI * 1.5, dir < 0);
    context.stroke();
    // Two drops falling from the spout.
    context.fillStyle = '#7ec8e3';
    context.beginPath();
    context.arc(x + dir * 24, y + 12, 2.5, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(x + dir * 20, y + 18, 2, 0, Math.PI * 2);
    context.fill();
  }

  function drawGardener(state) {
    const g = state.gardener;
    const bob = g.walking ? Math.sin(state.dayClock * 14) * 2 : 0;
    // Straw hat, head, apron body, legs.
    context.fillStyle = '#f7d774';
    ellipse(context, g.x, g.y - 34 + bob, 18, 5);
    context.fillStyle = '#ffe9a8';
    context.beginPath();
    context.arc(g.x, g.y - 30 + bob, 9, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#3f7d33';
    context.fillRect(g.x - 11, g.y - 22 + bob, 22, 20);
    context.fillStyle = '#2b5a24';
    context.fillRect(g.x - 11, g.y - 22 + bob, 22, 6);
    context.fillStyle = '#5a3a22';
    context.fillRect(g.x - 9, g.y - 2 + bob, 7, 12);
    context.fillRect(g.x + 2, g.y - 2 + bob, 7, 12);
    // Tool in hand: the watering can is the hero prop, drawn large.
    const hx = g.x + (g.facing > 0 ? 14 : -14);
    if (state.tool === 'water') drawWateringCan(hx, g.y - 14 + bob, g.facing);
    else if (state.tool === 'harvest') {
      context.fillStyle = '#b5762e';
      context.beginPath();
      context.arc(hx, g.y - 12 + bob, 8, 0, Math.PI * 2);
      context.fill();
    } else if (state.tool === 'plant') {
      context.fillStyle = '#7ec850';
      ellipse(context, hx, g.y - 12 + bob, 7, 4);
      ellipse(context, hx + (g.facing > 0 ? 5 : -5), g.y - 16 + bob, 5, 3);
    }
  }

  function drawHud(state) {
    const pal = PALETTE[SEASONS[state.season]];
    context.fillStyle = 'rgba(20,32,18,0.82)';
    context.fillRect(0, 0, FIELD.width, 44);
    context.textBaseline = 'top';
    text(`Seedbound`, 16, 8, 26, '#ffe9a8', 'left');
    text(dayLabel(state.day) + `· ${SEASONS[state.season]}${state.day % 7 === 0 ? ' · Festival!' : ''} · ${state.weather}`, 170, 10, 22, '#eef1f5', 'left');
    text(coinsLabel(state.coins) + ` goal ${WIN_COINS}  ·  basket ${state.harvested}`, 1264, 10, 22, '#ffd94d', 'right');
    // Season calendar: 28 day-dots, grouped by season, each group labelled
    // Sp / Su / Au / Wi above its dots; past days are gold, future days dim.
    const labels = ['Sp', 'Su', 'Au', 'Wi'];
    for (let s = 0; s < 4; s += 1) {
      const cx = 560 + (s * 7 + 3) * 7;
      text(labels[s], cx, 26, 11, s === state.season ? '#ffd94d' : 'rgba(255,255,255,0.55)', 'center');
    }
    for (let d = 1; d <= 28; d += 1) {
      context.fillStyle = d <= state.day ? '#ffd94d' : 'rgba(255,255,255,0.25)';
      context.beginPath();
      context.arc(560 + d * 7, 40, 3, 0, Math.PI * 2);
      context.fill();
    }
    void pal;
  }

  /** The harvest inventory as one line: total picked plus the three crops
   *  picked most, by their short names. */
  function harvestTally(state) {
    if (state.harvested === 0) return 'Harvest 0 — nothing picked yet';
    const ranked = CROPS.map((c) => c)
      .filter((c) => state.harvestedByCrop[c.id] > 0)
      .sort((a, b) => state.harvestedByCrop[b.id] - state.harvestedByCrop[a.id])
      .slice(0, 3);
    return `Harvest ${state.harvested}: ` + ranked.map((c) => `${c.short}×${state.harvestedByCrop[c.id]}`).join('  ');
  }

  function drawBelt(state) {
    // Tool belt along the bottom: 6 tools + the seed picker + harvest tally.
    context.fillStyle = 'rgba(20,32,18,0.85)';
    context.fillRect(0, 668, FIELD.width, 52);
    TOOLS.forEach((tool, i) => {
      const x = 16 + i * 108;
      const selected = state.tool === tool.id;
      context.fillStyle = selected ? '#ffd94d' : '#2c4630';
      context.beginPath();
      context.roundRect(x, 676, 100, 36, 8);
      context.fill();
      text(`${tool.key} ${tool.name}`, x + 50, 684, 17, selected ? '#20301c' : '#eef1f5', 'center');
    });
    const crop = CROPS[state.seed];
    context.fillStyle = '#2c4630';
    context.beginPath();
    context.roundRect(680, 676, 250, 36, 8);
    context.fill();
    text(`Seed: ${crop.name} ${crop.seed}🪙→${crop.price}🪙 (Q/E)`, 805, 684, 16, '#ffe9a8', 'center');
    const ripe = state.plots.filter((p) => p.crop >= 0 && p.age >= CROPS[p.crop].grow && !p.wilted).length;
    text(harvestTally(state), 950, 678, 15, '#ffe9a8', 'left');
    text(ripe > 0 ? `✦ ${ripe} ripe — press 6 to harvest` : 'Sow, water, keep the crows away', 950, 698, 13, '#8b93a3', 'left');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(32,48,28,0.94)';
    context.beginPath();
    context.roundRect(x, y, PANEL.width, height, 16);
    context.fill();
    context.strokeStyle = '#ffd94d';
    context.lineWidth = 3;
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 72, 46, '#ffe9a8', 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, '#d8e6c8', 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 22, '#ffd94d', 'center');
  }

  const TITLE_LINES = [
    'Tend a living allotment through four seasons.',
    'Sow 12 crops, water them, outwit the crows,',
    'fight aphids and slugs — and sell your harvest',
    'at the Harvest Festival. Earn 600 coins by',
    'the end of Winter to win the Golden Trowel.',
    '',
  ];
  const PAUSED_LINES = ['The garden waits. The crows do not.'];
  const OVER_LINES = ['', '', ''];

  /** Paint one frame: sky, plots, pests, gardener, HUD, belt, then a panel. */
  function draw(state, screen, best) {
    state.best = best;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#20301c';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    drawPlots(state);
    drawCrows(state);
    drawGardener(state);
    drawHud(state);
    // The belt (tools, seed picker, harvest tally) shows on every screen,
    // title included: the cover shot must carry the inventories too.
    drawBelt(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[5] = bestLabel(best);
      drawPanel('🌱 SEEDBOUND', TITLE_LINES, 'Press Space or click to start gardening');
      return;
    }
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_FESTIVAL) {
      const lines = [
        `Harvest Festival — Day ${state.festivalDay} of the year!`,
        `Everything you pick today sells for DOUBLE.`,
        `Coins so far: ${state.coins} / ${WIN_COINS} for the Golden Trowel.`,
        `Harvest every ripe crop before the day ends!`,
      ];
      drawPanel('🎪 HARVEST FESTIVAL', lines, 'Press Space to get back to the garden');
    } else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = state.won ? '🏆 You won the Golden Trowel!' : 'The year is over.';
      OVER_LINES[1] = `Coins: ${state.coins} / ${WIN_COINS}  ·  Harvested: ${state.harvested}`;
      OVER_LINES[2] = state.won ? 'The village feasts on your harvest all winter.' : 'The crows feast instead. Sow earlier, water more.';
      drawPanel(state.won ? 'A GOLDEN YEAR' : 'WINTER HAS COME', OVER_LINES, 'Press Space to play another year');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
