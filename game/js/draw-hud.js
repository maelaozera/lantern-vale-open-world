// Lantern Vale interface drawing: minimap, full parchment map, quest
// tracker, status bars, dialogs, title and end screens. The map is
// painted from the same biome field and road data as the world, so it
// always matches the ground the player is crossing.

import { WORLD, LANDMARKS, ROADS } from "./world-data.js";
import { biomeAt, BIOME_COLORS, LAKE } from "./terrain.js";

export function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || "rgba(24,34,48,0.82)";
  ctx.strokeStyle = "#d9a441";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

function mapPoint(rect, x, y) {
  return [rect.x + (x / WORLD.w) * rect.w, rect.y + (y / WORLD.h) * rect.h];
}

// Paint the vale into a rectangle: biome blocks, lake, roads, then
// landmark icons with names (full map) or dots (minimap).
export function paintMap(ctx, rect, opts) {
  const step = opts.detailed ? 14 : 9;
  for (let py = 0; py < rect.h; py += step) {
    for (let px = 0; px < rect.w; px += step) {
      const wx = ((px + step / 2) / rect.w) * WORLD.w;
      const wy = ((py + step / 2) / rect.h) * WORLD.h;
      ctx.fillStyle = BIOME_COLORS[biomeAt(wx, wy)][1];
      ctx.fillRect(rect.x + px, rect.y + py, step + 1, step + 1);
    }
  }
  const [lx, ly] = mapPoint(rect, LAKE.x, LAKE.y);
  ctx.fillStyle = "#3fa7c9";
  ctx.beginPath();
  ctx.ellipse(lx, ly, (LAKE.rx / WORLD.w) * rect.w, (LAKE.ry / WORLD.h) * rect.h, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#dcbf87";
  ctx.lineWidth = opts.detailed ? 5 : 3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([x, y], i) => {
      const [mx, my] = mapPoint(rect, x, y);
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    });
    ctx.stroke();
  }
  // Dashed quest route from the player to the target.
  if (opts.routeFrom && opts.routeTo) {
    const [ax, ay] = mapPoint(rect, opts.routeFrom.x, opts.routeFrom.y);
    const [bx, by] = mapPoint(rect, opts.routeTo.x, opts.routeTo.y);
    ctx.strokeStyle = "#e74c3c";
    ctx.lineWidth = opts.detailed ? 5 : 3.5;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -opts.time * 40;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - rect.h * 0.06, bx, by);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#e74c3c";
    ctx.beginPath();
    ctx.arc(bx, by, opts.detailed ? 10 : 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(bx, by, opts.detailed ? 4.5 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const place of LANDMARKS) {
    const [mx, my] = mapPoint(rect, place.x, place.y);
    const lit = opts.lit && opts.lit.has(place.id);
    ctx.fillStyle = lit ? "#ffb84d" : "#fdf6e3";
    ctx.strokeStyle = "#4a3520";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx, my, opts.detailed ? 9 : 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#c0392b";
    ctx.beginPath();
    ctx.arc(mx, my, opts.detailed ? 3.6 : 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (opts.detailed) {
      ctx.font = "bold 17px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const label = place.name.replace("Emberford ", "");
      const w = ctx.measureText(label).width + 14;
      ctx.fillStyle = "rgba(253,246,227,0.92)";
      ctx.beginPath();
      ctx.roundRect(mx - w / 2, my - 34, w, 24, 7);
      ctx.fill();
      ctx.fillStyle = "#4a3520";
      ctx.fillText(label, mx, my - 21);
    }
  }
  if (opts.player) {
    const [mx, my] = mapPoint(rect, opts.player.x, opts.player.y);
    ctx.fillStyle = "#1e8449";
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(mx, my, opts.detailed ? 11 : 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "bold " + (opts.detailed ? 13 : 10) + "px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("W", mx, my + 1);
  }
  if (opts.waypoint) {
    const [mx, my] = mapPoint(rect, opts.waypoint.x, opts.waypoint.y);
    ctx.fillStyle = "#8e44ad";
    ctx.beginPath();
    ctx.moveTo(mx, my - 13);
    ctx.lineTo(mx + 9, my);
    ctx.lineTo(mx, my + 13);
    ctx.lineTo(mx - 9, my);
    ctx.closePath();
    ctx.fill();
  }
}

// Always-on minimap, top-right, with compass letters.
export function drawMinimap(ctx, state, viewW) {
  const rect = { x: viewW - 252, y: 18, w: 234, h: 170 };
  panel(ctx, rect.x - 8, rect.y - 8, rect.w + 16, rect.h + 16);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
  ctx.clip();
  paintMap(ctx, rect, {
    detailed: false, time: state.time, player: state.player,
    routeFrom: state.player, routeTo: state.routeTarget,
    lit: state.lit, waypoint: state.waypoint,
  });
  ctx.restore();
  ctx.fillStyle = "#fdf6e3";
  ctx.font = "bold 15px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("N", rect.x + rect.w / 2, rect.y + 12);
  ctx.fillText("S", rect.x + rect.w / 2, rect.y + rect.h + 2);
  ctx.fillText("W", rect.x + 2, rect.y + rect.h / 2);
  ctx.fillText("E", rect.x + rect.w - 2, rect.y + rect.h / 2);
  return rect;
}

// Full parchment map (M / Tab). Clicking sets a waypoint.
export function drawFullMap(ctx, state, viewW, viewH) {
  ctx.fillStyle = "rgba(10,18,28,0.72)";
  ctx.fillRect(0, 0, viewW, viewH);
  const rect = { x: 130, y: 78, w: viewW - 260, h: viewH - 170 };
  ctx.fillStyle = "#f3e5c3";
  ctx.strokeStyle = "#8a6d4a";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(rect.x - 22, rect.y - 48, rect.w + 44, rect.h + 96, 20);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#4a3520";
  ctx.font = "bold 34px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Map of Lantern Vale", viewW / 2, rect.y - 24);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 12);
  ctx.clip();
  paintMap(ctx, rect, {
    detailed: true, time: state.time, player: state.player,
    routeFrom: state.player, routeTo: state.routeTarget,
    lit: state.lit, waypoint: state.waypoint,
  });
  ctx.restore();
  ctx.strokeStyle = "#8a6d4a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 12);
  ctx.stroke();
  ctx.fillStyle = "#4a3520";
  ctx.font = "19px Georgia, serif";
  ctx.fillText("Red dashed line: quest route   •   Click the map to drop a waypoint   •   M / Esc: close", viewW / 2, rect.y + rect.h + 28);
  return rect;
}

function bar(ctx, x, y, w, frac, color, label) {
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, 15, 7);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, frac)), 11, 5);
  ctx.fill();
  ctx.fillStyle = "#fdf6e3";
  ctx.font = "bold 12px Georgia, serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + 8, y + 8);
}

// Top-left status: name, health, stamina, coins, lanterns, clock.
export function drawStatus(ctx, state) {
  panel(ctx, 16, 16, 336, 118);
  ctx.fillStyle = "#ffd76a";
  ctx.font = "bold 22px Georgia, serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("Wren, Lantern Keeper", 32, 40);
  bar(ctx, 32, 56, 190, state.health / 100, "#e74c3c", "Health");
  bar(ctx, 32, 78, 190, state.stamina / 100, "#2ecc71", "Stamina");
  ctx.fillStyle = "#fdf6e3";
  ctx.font = "bold 18px Georgia, serif";
  ctx.fillText("Coins " + state.coins, 238, 64);
  ctx.fillText("Lanterns " + state.carried + "/5", 238, 88);
  const hours = Math.floor(state.clock);
  const mins = Math.floor((state.clock - hours) * 60);
  const phase = state.clock < 6 || state.clock >= 19 ? "Night" : state.clock < 9 ? "Morning" : state.clock < 17 ? "Day" : "Dusk";
  ctx.font = "17px Georgia, serif";
  ctx.fillText(phase + "  " + String(hours).padStart(2, "0") + ":" + String(mins).padStart(2, "0"), 32, 114);
  ctx.fillText(state.riding ? "Riding the festival cart" : "On foot", 168, 114);
}

// Quest tracker under the minimap: title, progress pips, hint, and a
// compass arrow with distance to the target.
export function drawQuestTracker(ctx, state, viewW) {
  const quest = state.quest;
  const x = viewW - 268;
  const y = 206;
  panel(ctx, x, y, 252, 128, "rgba(62,42,18,0.88)");
  ctx.fillStyle = "#ffd76a";
  ctx.font = "bold 16px Georgia, serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("FESTIVAL QUEST", x + 16, y + 22);
  ctx.fillStyle = "#fdf6e3";
  ctx.font = "bold 19px Georgia, serif";
  wrapText(ctx, quest.title, x + 16, y + 48, 220, 22, 2);
  if (quest.need > 0) {
    for (let i = 0; i < quest.need; i++) {
      ctx.fillStyle = i < state.questProgress ? "#ffb84d" : "rgba(253,246,227,0.3)";
      ctx.beginPath();
      ctx.arc(x + 24 + i * 22, y + 96, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#8a6d4a";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.fillStyle = "#fdf6e3";
    ctx.font = "bold 17px Georgia, serif";
    ctx.fillText(state.questProgress + " / " + quest.need, x + 24 + quest.need * 22 + 6, y + 97);
  }
  if (state.routeTarget) {
    const dx = state.routeTarget.x - state.player.x;
    const dy = state.routeTarget.y - state.player.y;
    const dist = Math.round(Math.hypot(dx, dy) / 10);
    const angle = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(x + 30, y + 118);
    ctx.rotate(angle);
    ctx.fillStyle = "#e74c3c";
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#fdf6e3";
    ctx.font = "15px Georgia, serif";
    const shortName = state.routeTarget.name.replace("Emberford ", "");
    ctx.fillText(shortName + " — " + dist + " m", x + 52, y + 119);
  }
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(" ");
  let line = "";
  let lines = 0;
  for (const word of words) {
    const trial = line ? line + " " + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return;
      line = word;
    } else {
      line = trial;
    }
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

// Bottom control strip, always visible so the game teaches itself.
export function drawControls(ctx, viewW, viewH) {
  panel(ctx, 16, viewH - 52, viewW - 32, 38, "rgba(24,34,48,0.78)");
  ctx.fillStyle = "#fdf6e3";
  ctx.font = "bold 17px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    "WASD / Arrows: move    Shift: sprint    E: talk · light · cart    F: greet    M: map (click = waypoint)    Wheel: zoom    Click: walk there    P: pause",
    viewW / 2, viewH - 32,
  );
}

// Villager dialog box with name, role and a continue prompt.
export function drawDialog(ctx, dialog, viewW, viewH) {
  panel(ctx, 190, viewH - 196, viewW - 380, 128, "rgba(253,246,227,0.96)");
  ctx.fillStyle = "#8e44ad";
  ctx.font = "bold 24px Georgia, serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(dialog.name, 222, viewH - 168);
  ctx.fillStyle = "#8a6d4a";
  ctx.font = "italic 17px Georgia, serif";
  ctx.fillText(dialog.role, 222 + ctx.measureText(dialog.name).width + 60, viewH - 167);
  ctx.fillStyle = "#33302a";
  ctx.font = "21px Georgia, serif";
  wrapText(ctx, dialog.text, 222, viewH - 132, viewW - 444, 27, 2);
  ctx.fillStyle = "#c0392b";
  ctx.font = "bold 16px Georgia, serif";
  ctx.textAlign = "right";
  ctx.fillText("E / click: continue ▸", viewW - 222, viewH - 86);
}

// Short toast messages ("Lantern lit at Windmill Hill! +20 coins").
export function drawToast(ctx, toast, viewW) {
  ctx.font = "bold 22px Georgia, serif";
  const w = ctx.measureText(toast).width + 48;
  panel(ctx, viewW / 2 - w / 2, 20, w, 46, "rgba(62,42,18,0.92)");
  ctx.fillStyle = "#ffd76a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(toast, viewW / 2, 44);
}

// Title screen: the vale at dusk behind a parchment card. The world is
// already rendered underneath, so the cover shot shows the real game.
export function drawTitle(ctx, viewW, viewH, time) {
  ctx.fillStyle = "rgba(16,26,40,0.45)";
  ctx.fillRect(0, 0, viewW, viewH);
  panel(ctx, viewW / 2 - 380, 92, 760, 470, "rgba(253,246,227,0.95)");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#c0392b";
  ctx.font = "bold 76px Georgia, serif";
  ctx.fillText("Lantern Vale", viewW / 2, 176);
  ctx.fillStyle = "#8a6d4a";
  ctx.font = "italic 24px Georgia, serif";
  ctx.fillText("An open-world festival adventure", viewW / 2, 228);
  ctx.fillStyle = "#33302a";
  ctx.font = "21px Georgia, serif";
  const lines = [
    "You are Wren, keeper of the vale's lanterns. Cross one living",
    "valley — village, pine forest, desert, lake and snow peaks —",
    "on foot or by festival cart. Follow the dashed route on your",
    "map, light five lanterns at eight named landmarks, gather",
    "fireflies, and kindle the Starfall beacon before night falls.",
  ];
  lines.forEach((line, i) => ctx.fillText(line, viewW / 2, 282 + i * 31));
  const pulse = 0.75 + Math.sin(time * 3.4) * 0.25;
  ctx.fillStyle = "rgba(192,57,43," + pulse + ")";
  ctx.font = "bold 30px Georgia, serif";
  ctx.fillText("Click or press Enter to begin", viewW / 2, 472);
  ctx.fillStyle = "#8a6d4a";
  ctx.font = "18px Georgia, serif";
  ctx.fillText("WASD move · Shift sprint · E interact · M map · wheel zoom", viewW / 2, 518);
}

// Pause overlay.
export function drawPause(ctx, viewW, viewH) {
  ctx.fillStyle = "rgba(10,18,28,0.6)";
  ctx.fillRect(0, 0, viewW, viewH);
  panel(ctx, viewW / 2 - 260, viewH / 2 - 150, 520, 300, "rgba(253,246,227,0.96)");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#c0392b";
  ctx.font = "bold 52px Georgia, serif";
  ctx.fillText("Paused", viewW / 2, viewH / 2 - 92);
  ctx.fillStyle = "#33302a";
  ctx.font = "21px Georgia, serif";
  ctx.fillText("The lanterns wait for you, Wren.", viewW / 2, viewH / 2 - 34);
  ctx.fillText("P / Esc: resume      R: restart the day", viewW / 2, viewH / 2 + 22);
  ctx.fillText("M: map      E: talk, light, board the cart", viewW / 2, viewH / 2 + 62);
}

// Festival-complete banner; free-roam continues behind it.
export function drawVictory(ctx, state, viewW, viewH, time) {
  ctx.fillStyle = "rgba(20,16,40,0.42)";
  ctx.fillRect(0, 0, viewW, viewH);
  panel(ctx, viewW / 2 - 400, 130, 800, 360, "rgba(253,246,227,0.96)");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#c0392b";
  ctx.font = "bold 56px Georgia, serif";
  ctx.fillText("The Vale Is Lit!", viewW / 2, 204);
  ctx.fillStyle = "#33302a";
  ctx.font = "23px Georgia, serif";
  ctx.fillText("Five lanterns burn from windmill to snow shrine,", viewW / 2, 268);
  ctx.fillText("and the Starfall beacon answers them all.", viewW / 2, 302);
  ctx.font = "bold 26px Georgia, serif";
  ctx.fillStyle = "#8a6d4a";
  ctx.fillText("Coins gathered: " + state.coins + "    Fireflies: " + state.flies + " / 12", viewW / 2, 358);
  const pulse = 0.75 + Math.sin(time * 3.4) * 0.25;
  ctx.fillStyle = "rgba(192,57,43," + pulse + ")";
  ctx.font = "bold 26px Georgia, serif";
  ctx.fillText("Click to keep exploring — the vale stays open", viewW / 2, 428);
}
