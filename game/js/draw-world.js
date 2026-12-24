// Lantern Vale world rendering: ground, roads, lake, scenery, the eight
// landmark buildings, villagers, the cart and Wren. Everything is drawn
// with canvas paths — no images — so the vale is fully self-contained.

import { WORLD, LANDMARKS, ROADS } from "./world-data.js";
import { biomeAt, BIOME_COLORS, LAKE, noise2 } from "./terrain.js";

const TILE = 90;

// Ground tiles coloured by biome, with a soft noise checker so large
// fields of one biome still read as textured terrain.
export function drawGround(ctx, cam, viewW, viewH) {
  const x0 = Math.max(0, Math.floor(cam.x / TILE) * TILE);
  const y0 = Math.max(0, Math.floor(cam.y / TILE) * TILE);
  const x1 = Math.min(WORLD.w, cam.x + viewW + TILE);
  const y1 = Math.min(WORLD.h, cam.y + viewH + TILE);
  for (let y = y0; y < y1; y += TILE) {
    for (let x = x0; x < x1; x += TILE) {
      const biome = biomeAt(x + TILE / 2, y + TILE / 2);
      const shades = BIOME_COLORS[biome];
      const pick = Math.floor(noise2(x, y, 300) * 3) % 3;
      ctx.fillStyle = shades[pick];
      ctx.fillRect(x - cam.x, y - cam.y, TILE + 1, TILE + 1);
    }
  }
  // Beyond the vale: deep forest-green border so edges look intentional.
  ctx.fillStyle = "#2e5d3a";
  if (cam.x < 0) ctx.fillRect(0, 0, -cam.x, viewH);
  if (cam.y < 0) ctx.fillRect(0, 0, viewW, -cam.y);
  if (cam.x + viewW > WORLD.w) ctx.fillRect(WORLD.w - cam.x, 0, viewW, viewH);
  if (cam.y + viewH > WORLD.h) ctx.fillRect(0, WORLD.h - cam.y, viewW, viewH);
}

// Dirt roads with a lighter centre line, drawn under everything else.
export function drawRoads(ctx, cam) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const pass of [[44, "#c9a86a"], [34, "#dcbf87"], [4, "#f2e2b8"]]) {
    ctx.strokeStyle = pass[1];
    ctx.lineWidth = pass[0];
    ctx.setLineDash(pass[0] === 4 ? [26, 30] : []);
    for (const road of ROADS) {
      ctx.beginPath();
      road.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(x - cam.x, y - cam.y);
        else ctx.lineTo(x - cam.x, y - cam.y);
      });
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
}

// Mirror Lake with animated sparkle and a sandy rim.
export function drawLake(ctx, cam, time) {
  const cx = LAKE.x - cam.x;
  const cy = LAKE.y - cam.y;
  ctx.fillStyle = "#eed9a0";
  ctx.beginPath();
  ctx.ellipse(cx, cy, LAKE.rx + 26, LAKE.ry + 22, 0, 0, Math.PI * 2);
  ctx.fill();
  const grad = ctx.createRadialGradient(cx - 120, cy - 80, 60, cx, cy, LAKE.rx);
  grad.addColorStop(0, "#7fd4e8");
  grad.addColorStop(0.6, "#3fa7c9");
  grad.addColorStop(1, "#2b7fa8");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const yy = cy - LAKE.ry * 0.7 + i * LAKE.ry * 0.22;
    const wob = Math.sin(time * 1.6 + i * 1.7) * 26;
    ctx.beginPath();
    ctx.moveTo(cx - LAKE.rx * 0.55 + wob, yy);
    ctx.quadraticCurveTo(cx + wob, yy - 14, cx + LAKE.rx * 0.55 + wob, yy);
    ctx.stroke();
  }
}

function shadow(ctx, x, y, rx) {
  ctx.fillStyle = "rgba(20,40,25,0.25)";
  ctx.beginPath();
  ctx.ellipse(x, y, rx, rx * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
}

// One piece of scenery. `night` (0..1) makes lamps glow after dusk.
export function drawSceneryItem(ctx, item, cam, time, night) {
  const x = item.x - cam.x;
  const y = item.y - cam.y;
  const s = item.s;
  if (item.kind === "pine" || item.kind === "snowpine") {
    shadow(ctx, x, y, 26 * s);
    ctx.fillStyle = "#6e4a26";
    ctx.fillRect(x - 4 * s, y - 16 * s, 8 * s, 16 * s);
    const greens = item.kind === "snowpine" ? ["#2f6b4f", "#3a7d5c", "#ffffff"] : ["#256b3a", "#2f7d46", "#3a9155"];
    for (let i = 0; i < 3; i++) {
      const w = (34 - i * 8) * s;
      const top = y - (34 + i * 26) * s;
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.moveTo(x - w, top + 30 * s);
      ctx.lineTo(x, top);
      ctx.lineTo(x + w, top + 30 * s);
      ctx.closePath();
      ctx.fill();
    }
  } else if (item.kind === "oak" || item.kind === "palm") {
    shadow(ctx, x, y, 30 * s);
    ctx.strokeStyle = "#6e4a26";
    ctx.lineWidth = 9 * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 6 * s, y - 30 * s, x + 2 * s, y - 52 * s);
    ctx.stroke();
    const leaf = item.kind === "palm" ? "#3fae6a" : "#4c9a3f";
    ctx.fillStyle = leaf;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + item.phase;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 22 * s, y - 62 * s + Math.sin(a) * 12 * s, 26 * s, 20 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = item.kind === "palm" ? "#57c47e" : "#63b84f";
    ctx.beginPath();
    ctx.ellipse(x, y - 66 * s, 30 * s, 24 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === "house") {
    shadow(ctx, x, y + 6, 62);
    ctx.fillStyle = "#f6ead2";
    ctx.fillRect(x - 46, y - 52, 92, 58);
    ctx.strokeStyle = "#8a6d4a";
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 46, y - 52, 92, 58);
    ctx.fillStyle = item.roof;
    ctx.beginPath();
    ctx.moveTo(x - 56, y - 50);
    ctx.lineTo(x, y - 96);
    ctx.lineTo(x + 56, y - 50);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#6e4a26";
    ctx.fillRect(x - 11, y - 34, 22, 40);
    ctx.fillStyle = night > 0.35 ? "#ffd76a" : "#bfe3f2";
    ctx.fillRect(x - 36, y - 40, 18, 18);
    ctx.fillRect(x + 18, y - 40, 18, 18);
  } else if (item.kind === "rock") {
    shadow(ctx, x, y, 22 * s);
    ctx.fillStyle = "#9aa5ad";
    ctx.beginPath();
    ctx.moveTo(x - 22 * s, y);
    ctx.lineTo(x - 12 * s, y - 24 * s);
    ctx.lineTo(x + 8 * s, y - 30 * s);
    ctx.lineTo(x + 24 * s, y - 8 * s);
    ctx.lineTo(x + 18 * s, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#b7c1c9";
    ctx.beginPath();
    ctx.moveTo(x - 12 * s, y - 24 * s);
    ctx.lineTo(x + 8 * s, y - 30 * s);
    ctx.lineTo(x + 4 * s, y - 12 * s);
    ctx.closePath();
    ctx.fill();
  } else if (item.kind === "cactus") {
    shadow(ctx, x, y, 18 * s);
    ctx.fillStyle = "#3e8e5a";
    ctx.fillRect(x - 8 * s, y - 58 * s, 16 * s, 58 * s);
    ctx.fillRect(x - 26 * s, y - 44 * s, 10 * s, 26 * s);
    ctx.fillRect(x - 26 * s, y - 44 * s, 20 * s, 9 * s);
    ctx.fillRect(x + 16 * s, y - 36 * s, 10 * s, 22 * s);
    ctx.fillRect(x + 6 * s, y - 36 * s, 20 * s, 9 * s);
    ctx.fillStyle = "#f28bb4";
    ctx.beginPath();
    ctx.arc(x, y - 62 * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === "flower") {
    const cols = ["#ff6b9d", "#ffd93d", "#c084fc", "#ff8c42", "#ffffff"];
    for (let i = 0; i < 5; i++) {
      const fx = x + Math.cos(item.phase + i * 2.4) * 14 * s;
      const fy = y + Math.sin(item.phase + i * 2.4) * 8 * s;
      ctx.fillStyle = cols[(i + Math.floor(item.hue * 5)) % 5];
      ctx.beginPath();
      ctx.arc(fx, fy, 4.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item.kind === "bush" || item.kind === "drybush") {
    ctx.fillStyle = item.kind === "bush" ? "#3f8f4a" : "#b8a05e";
    ctx.beginPath();
    ctx.ellipse(x, y - 12 * s, 24 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 16 * s, y - 6 * s, 16 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 16 * s, y - 6 * s, 16 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === "lamp") {
    ctx.strokeStyle = "#4a3520";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 62);
    ctx.stroke();
    drawLanternGlow(ctx, x, y - 70, 13, night, time + item.phase);
  }
}

// A hanging paper lantern with a warm halo that grows at night.
export function drawLanternGlow(ctx, x, y, r, night, time) {
  const flicker = 1 + Math.sin(time * 7) * 0.06;
  if (night > 0.05) {
    const halo = ctx.createRadialGradient(x, y, 2, x, y, r * 5 * flicker);
    halo.addColorStop(0, "rgba(255,190,80," + (0.5 * night) + ")");
    halo.addColorStop(1, "rgba(255,190,80,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 5 * flicker, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#ffb84d";
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.82, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c0392b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.82, r, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.82, y);
  ctx.lineTo(x + r * 0.82, y);
  ctx.stroke();
}

// The eight landmark buildings, each with its own silhouette so the
// horizon pulls the player forward. `lit` shows a burning festival
// lantern; `time` animates sails, clock hands and beacon light.
export function drawLandmark(ctx, place, cam, time, night, lit) {
  const x = place.x - cam.x;
  const y = place.y - cam.y;
  shadow(ctx, x, y + 8, 74);
  if (place.kind === "clock") {
    ctx.fillStyle = "#e8dcc0";
    ctx.fillRect(x - 34, y - 190, 68, 190);
    ctx.strokeStyle = "#8a6d4a";
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 34, y - 190, 68, 190);
    ctx.fillStyle = "#b03a2e";
    ctx.beginPath();
    ctx.moveTo(x - 46, y - 188);
    ctx.lineTo(x, y - 252);
    ctx.lineTo(x + 46, y - 188);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff8e6";
    ctx.beginPath();
    ctx.arc(x, y - 148, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#5d4037";
    ctx.lineWidth = 4;
    ctx.stroke();
    const hourA = (time * 0.02) % (Math.PI * 2);
    const minA = (time * 0.24) % (Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y - 148);
    ctx.lineTo(x + Math.sin(hourA) * 15, y - 148 - Math.cos(hourA) * 15);
    ctx.moveTo(x, y - 148);
    ctx.lineTo(x + Math.sin(minA) * 22, y - 148 - Math.cos(minA) * 22);
    ctx.stroke();
    ctx.fillStyle = "#6e4a26";
    ctx.fillRect(x - 14, y - 52, 28, 52);
    ctx.fillStyle = night > 0.35 ? "#ffd76a" : "#bfe3f2";
    ctx.fillRect(x - 24, y - 104, 16, 22);
    ctx.fillRect(x + 8, y - 104, 16, 22);
  } else if (place.kind === "market") {
    // Ring of striped stalls around a fountain.
    ctx.fillStyle = "#d9c9a3";
    ctx.beginPath();
    ctx.ellipse(x, y, 118, 84, 0, 0, Math.PI * 2);
    ctx.fill();
    const awnings = ["#c0392b", "#2471a3", "#229954", "#b7950b", "#8e44ad", "#d35400"];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const sx = x + Math.cos(a) * 92;
      const sy = y + Math.sin(a) * 62;
      ctx.fillStyle = "#8a6d4a";
      ctx.fillRect(sx - 30, sy - 6, 60, 30);
      for (let stripe = 0; stripe < 4; stripe++) {
        ctx.fillStyle = stripe % 2 ? "#fdf6e3" : awnings[i];
        ctx.beginPath();
        ctx.moveTo(sx - 38 + stripe * 19, sy - 8);
        ctx.lineTo(sx - 30 + stripe * 19, sy - 38);
        ctx.lineTo(sx - 11 + stripe * 19, sy - 38);
        ctx.lineTo(sx - 19 + stripe * 19, sy - 8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "#f39c12";
      ctx.beginPath();
      ctx.arc(sx - 14, sy + 8, 7, 0, Math.PI * 2);
      ctx.arc(sx + 4, sy + 10, 7, 0, Math.PI * 2);
      ctx.arc(sx + 18, sy + 6, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#aeb6bf";
    ctx.beginPath();
    ctx.ellipse(x, y, 40, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5dade2";
    ctx.beginPath();
    ctx.ellipse(x, y - 4, 33, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - 44 - Math.sin(time * 3) * 4);
    ctx.quadraticCurveTo(x - 16, y - 22, x - 22, y - 6);
    ctx.moveTo(x, y - 44 - Math.sin(time * 3) * 4);
    ctx.quadraticCurveTo(x + 16, y - 22, x + 22, y - 6);
    ctx.stroke();
  } else if (place.kind === "windmill") {
    ctx.fillStyle = "#f0e2c4";
    ctx.beginPath();
    ctx.moveTo(x - 42, y);
    ctx.lineTo(x - 26, y - 150);
    ctx.lineTo(x + 26, y - 150);
    ctx.lineTo(x + 42, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#8a6d4a";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#7d3c0a";
    ctx.beginPath();
    ctx.moveTo(x - 34, y - 148);
    ctx.lineTo(x, y - 196);
    ctx.lineTo(x + 34, y - 148);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#6e4a26";
    ctx.fillRect(x - 12, y - 44, 24, 44);
    ctx.fillStyle = night > 0.35 ? "#ffd76a" : "#bfe3f2";
    ctx.fillRect(x - 10, y - 104, 20, 24);
    // Four turning sails.
    ctx.save();
    ctx.translate(x, y - 168);
    ctx.rotate(time * 0.45);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = "#fdf6e3";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(16, -104);
      ctx.lineTo(44, -104);
      ctx.lineTo(10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#8a6d4a";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = "#5d4037";
    ctx.beginPath();
    ctx.arc(x, y - 168, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (place.kind === "temple") {
    ctx.fillStyle = "#d9c9a3";
    ctx.fillRect(x - 86, y - 16, 172, 18);
    ctx.fillRect(x - 70, y - 32, 140, 18);
    for (const px of [-58, -20, 20, 58]) {
      ctx.fillStyle = "#c0392b";
      ctx.fillRect(x + px - 7, y - 118, 14, 88);
    }
    ctx.fillStyle = "#f6ead2";
    ctx.fillRect(x - 44, y - 112, 88, 80);
    ctx.fillStyle = "#6e4a26";
    ctx.fillRect(x - 16, y - 66, 32, 66);
    for (let tier = 0; tier < 2; tier++) {
      const w = 104 - tier * 30;
      const ty = y - 118 - tier * 44;
      ctx.fillStyle = tier ? "#a93226" : "#c0392b";
      ctx.beginPath();
      ctx.moveTo(x - w, ty);
      ctx.quadraticCurveTo(x, ty - 34, x + w, ty);
      ctx.lineTo(x + w - 16, ty + 12);
      ctx.quadraticCurveTo(x, ty - 16, x - w + 16, ty + 12);
      ctx.closePath();
      ctx.fill();
    }
    drawLanternGlow(ctx, x - 70, y - 92, 15, Math.max(night, 0.45), time);
    drawLanternGlow(ctx, x + 70, y - 92, 15, Math.max(night, 0.45), time + 2);
  } else if (place.kind === "lighthouse") {
    for (let band = 0; band < 5; band++) {
      const wTop = 26 - band * 2;
      const wBot = 28 - band * 2;
      const by = y - band * 44;
      ctx.fillStyle = band % 2 ? "#fdf6e3" : "#c0392b";
      ctx.beginPath();
      ctx.moveTo(x - wBot, by);
      ctx.lineTo(x - wTop, by - 44);
      ctx.lineTo(x + wTop, by - 44);
      ctx.lineTo(x + wBot, by);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#2c3e50";
    ctx.fillRect(x - 20, y - 248, 40, 30);
    ctx.fillStyle = night > 0.2 || lit ? "#ffe27a" : "#bfe3f2";
    ctx.fillRect(x - 13, y - 242, 26, 18);
    ctx.fillStyle = "#c0392b";
    ctx.beginPath();
    ctx.moveTo(x - 26, y - 248);
    ctx.lineTo(x, y - 282);
    ctx.lineTo(x + 26, y - 248);
    ctx.closePath();
    ctx.fill();
    if (night > 0.15) {
      const sweep = Math.sin(time * 0.7) * 0.9;
      ctx.fillStyle = "rgba(255,226,122," + 0.22 * night + ")";
      ctx.beginPath();
      ctx.moveTo(x, y - 233);
      ctx.lineTo(x + Math.cos(sweep) * 420, y - 233 + Math.sin(sweep) * 190);
      ctx.lineTo(x + Math.cos(sweep + 0.24) * 420, y - 233 + Math.sin(sweep + 0.24) * 190);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#6e4a26";
    ctx.fillRect(x - 11, y - 40, 22, 40);
  } else if (place.kind === "pier") {
    // Wooden pier reaching into the lake, with boats and lantern posts.
    ctx.fillStyle = "#a67c52";
    ctx.fillRect(x - 16, y - 12, 190, 30);
    ctx.strokeStyle = "#7d5a38";
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 26, y - 12);
      ctx.lineTo(x + i * 26, y + 18);
      ctx.stroke();
    }
    for (const bx of [60, 140]) {
      const bob = Math.sin(time * 2 + bx) * 3;
      ctx.fillStyle = bx === 60 ? "#2471a3" : "#c0392b";
      ctx.beginPath();
      ctx.moveTo(x + bx - 34, y + 44 + bob);
      ctx.lineTo(x + bx + 34, y + 44 + bob);
      ctx.lineTo(x + bx + 20, y + 66 + bob);
      ctx.lineTo(x + bx - 20, y + 66 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#6e4a26";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + bx, y + 44 + bob);
      ctx.lineTo(x + bx, y - 6 + bob);
      ctx.stroke();
      ctx.fillStyle = "#fdf6e3";
      ctx.beginPath();
      ctx.moveTo(x + bx, y - 6 + bob);
      ctx.lineTo(x + bx, y + 36 + bob);
      ctx.lineTo(x + bx + 26, y + 36 + bob);
      ctx.closePath();
      ctx.fill();
    }
    drawLanternGlow(ctx, x + 8, y - 34, 13, Math.max(night, 0.3), time);
    drawLanternGlow(ctx, x + 168, y - 34, 13, Math.max(night, 0.3), time + 3);
  } else if (place.kind === "observatory") {
    ctx.fillStyle = "#d6dbdf";
    ctx.fillRect(x - 62, y - 96, 124, 96);
    ctx.strokeStyle = "#808b96";
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 62, y - 96, 124, 96);
    ctx.fillStyle = "#5d6d7e";
    ctx.beginPath();
    ctx.arc(x, y - 96, 66, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#2e4053";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 8, y - 158);
    ctx.lineTo(x + 86, y - 216);
    ctx.stroke();
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(x + 62, y - 200);
    ctx.lineTo(x + 92, y - 222);
    ctx.stroke();
    ctx.fillStyle = "#2c3e50";
    ctx.fillRect(x - 14, y - 50, 28, 50);
    ctx.fillStyle = night > 0.35 ? "#ffd76a" : "#aed6f1";
    ctx.fillRect(x - 48, y - 72, 20, 24);
    ctx.fillRect(x + 28, y - 72, 20, 24);
    if (lit) {
      const pulse = 0.5 + Math.sin(time * 3) * 0.2;
      const halo = ctx.createRadialGradient(x, y - 170, 4, x, y - 170, 150);
      halo.addColorStop(0, "rgba(255,220,120," + pulse + ")");
      halo.addColorStop(1, "rgba(255,220,120,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y - 170, 150, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (place.kind === "shrine") {
    ctx.fillStyle = "#eef4fa";
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 96, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c0392b";
    ctx.fillRect(x - 56, y - 118, 15, 118);
    ctx.fillRect(x + 41, y - 118, 15, 118);
    ctx.fillRect(x - 78, y - 146, 156, 17);
    ctx.fillRect(x - 62, y - 104, 124, 12);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x - 82, y - 156, 164, 12);
    ctx.fillStyle = "#808b96";
    ctx.fillRect(x - 24, y - 52, 48, 52);
    ctx.fillStyle = "#aeb6bf";
    ctx.beginPath();
    ctx.moveTo(x - 32, y - 52);
    ctx.lineTo(x, y - 82);
    ctx.lineTo(x + 32, y - 52);
    ctx.closePath();
    ctx.fill();
    drawLanternGlow(ctx, x - 88, y - 60, 13, Math.max(night, 0.35), time + 1);
    drawLanternGlow(ctx, x + 88, y - 60, 13, Math.max(night, 0.35), time + 4);
  }
  if (lit && place.lantern) {
    drawLanternGlow(ctx, x, y - 40, 17, Math.max(night, 0.55), time + x * 0.01);
  }
}

// Name label floating over a landmark, with a small parchment backing.
const LABEL_LIFT = {
  clock: 278, market: 158, windmill: 302, temple: 228,
  lighthouse: 308, pier: 118, observatory: 248, shrine: 182,
};

export function drawLandmarkLabel(ctx, place, cam) {
  const x = place.x - cam.x;
  const y = place.y - cam.y - (LABEL_LIFT[place.kind] || 240);
  ctx.font = "bold 19px Georgia, serif";
  const w = ctx.measureText(place.name).width + 22;
  ctx.fillStyle = "rgba(253,246,227,0.88)";
  ctx.strokeStyle = "#8a6d4a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 16, w, 32, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#4a3520";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(place.name, x, y + 1);
}

// A little top-down-ish character: coat, head, hat, swinging arms and
// legs, and an optional held lantern. Used for Wren and villagers.
export function drawPerson(ctx, px, py, opts) {
  const walk = opts.moving ? Math.sin(opts.time * 11) : 0;
  shadow(ctx, px, py + 4, 20);
  // Legs
  ctx.strokeStyle = "#4a3520";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(px - 6, py - 16);
  ctx.lineTo(px - 6 + walk * 9, py + 2);
  ctx.moveTo(px + 6, py - 16);
  ctx.lineTo(px + 6 - walk * 9, py + 2);
  ctx.stroke();
  // Coat
  ctx.fillStyle = opts.coat;
  ctx.beginPath();
  ctx.moveTo(px - 15, py - 8);
  ctx.quadraticCurveTo(px - 17, py - 42, px, py - 46);
  ctx.quadraticCurveTo(px + 17, py - 42, px + 15, py - 8);
  ctx.quadraticCurveTo(px, py - 2, px - 15, py - 8);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Belt and scarf
  ctx.fillStyle = "#f4d35e";
  ctx.fillRect(px - 13, py - 24, 26, 6);
  ctx.fillStyle = opts.scarf || "#e74c3c";
  ctx.fillRect(px - 10, py - 48, 20, 8);
  // Arms
  ctx.strokeStyle = opts.coat;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(px - 13, py - 40);
  ctx.lineTo(px - 20 - walk * 7, py - 16);
  ctx.moveTo(px + 13, py - 40);
  ctx.lineTo(px + 20 + walk * 7, py - 16);
  ctx.stroke();
  // Head and hat
  ctx.fillStyle = "#f2c99a";
  ctx.beginPath();
  ctx.arc(px, py - 58, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3b2a1a";
  ctx.beginPath();
  ctx.arc(px - 4.5, py - 58, 1.9, 0, Math.PI * 2);
  ctx.arc(px + 4.5, py - 58, 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#3b2a1a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py - 53, 5, 0.25, Math.PI - 0.25);
  ctx.stroke();
  ctx.fillStyle = opts.hat;
  ctx.beginPath();
  ctx.ellipse(px, py - 68, 19, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px, py - 68, 11, Math.PI, 0);
  ctx.fill();
  if (opts.lantern) {
    drawLanternGlow(ctx, px + 27, py - 22, 11, Math.max(opts.night || 0, 0.4), opts.time);
  }
  if (opts.name) {
    ctx.font = "bold 15px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(253,246,227,0.9)";
    const w = ctx.measureText(opts.name).width + 14;
    ctx.beginPath();
    ctx.roundRect(px - w / 2, py - 104, w, 24, 7);
    ctx.fill();
    ctx.fillStyle = "#4a3520";
    ctx.textBaseline = "middle";
    ctx.fillText(opts.name, px, py - 91);
  }
}

// The festival cart: wooden bed, big spoked wheels, lantern pole and a
// striped canopy. Rotates with its heading; Wren sits aboard when riding.
export function drawCart(ctx, cart, cam, time, night, rider) {
  const x = cart.x - cam.x;
  const y = cart.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(cart.angle);
  ctx.fillStyle = "rgba(20,40,25,0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 14, 62, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wheels
  for (const wy of [-30, 30]) {
    ctx.fillStyle = "#6e4a26";
    ctx.beginPath();
    ctx.arc(-6, wy, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f4d35e";
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = cart.wheel + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(-6, wy);
      ctx.lineTo(-6 + Math.cos(a) * 18, wy + Math.sin(a) * 18);
      ctx.stroke();
    }
    ctx.fillStyle = "#3b2a1a";
    ctx.beginPath();
    ctx.arc(-6, wy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bed and rails
  ctx.fillStyle = "#a67c52";
  ctx.beginPath();
  ctx.roundRect(-52, -30, 104, 60, 10);
  ctx.fill();
  ctx.strokeStyle = "#7d5a38";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = "#c9a86a";
  ctx.lineWidth = 3;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 14, -28);
    ctx.lineTo(i * 14, 28);
    ctx.stroke();
  }
  // Cargo: spare lanterns and a hay bale
  ctx.fillStyle = "#e8c97a";
  ctx.beginPath();
  ctx.ellipse(-34, 0, 18, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (rider) {
    drawPerson(ctx, x + Math.cos(cart.angle) * 16, y + Math.sin(cart.angle) * 16 - 14, {
      coat: "#1e8449", hat: "#f4d35e", scarf: "#e74c3c",
      moving: false, time, lantern: true, night,
    });
  }
  // Canopy + lantern pole drawn upright above the bed.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(cart.angle);
  ctx.strokeStyle = "#6e4a26";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(34, -26);
  ctx.lineTo(34, -78);
  ctx.moveTo(-40, -26);
  ctx.lineTo(-40, -70);
  ctx.stroke();
  for (let stripe = 0; stripe < 5; stripe++) {
    ctx.fillStyle = stripe % 2 ? "#fdf6e3" : "#c0392b";
    ctx.fillRect(-48 + stripe * 19, -92, 19, 20);
  }
  ctx.strokeStyle = "#8a6d4a";
  ctx.lineWidth = 2;
  ctx.strokeRect(-48, -92, 95, 20);
  ctx.restore();
  drawLanternGlow(ctx, x + Math.cos(cart.angle) * 52, y + Math.sin(cart.angle) * 52 - 66, 13, Math.max(night, 0.4), time);
}

// Glowing dashed quest route on the ground, from the player toward the
// current target, with a bouncing marker at the destination.
export function drawRoute(ctx, from, to, cam, time) {
  ctx.save();
  ctx.strokeStyle = "rgba(255,215,106,0.95)";
  ctx.lineWidth = 6;
  ctx.setLineDash([18, 16]);
  ctx.lineDashOffset = -time * 60;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(from.x - cam.x, from.y - cam.y);
  const mx = (from.x + to.x) / 2 - cam.x;
  const my = (from.y + to.y) / 2 - cam.y - 60;
  ctx.quadraticCurveTo(mx, my, to.x - cam.x, to.y - cam.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const bob = Math.sin(time * 4) * 8;
  const tx = to.x - cam.x;
  const ty = to.y - cam.y - 120 + bob;
  ctx.fillStyle = "#e74c3c";
  ctx.beginPath();
  ctx.moveTo(tx, ty + 34);
  ctx.quadraticCurveTo(tx - 20, ty + 6, tx - 15, ty - 12);
  ctx.quadraticCurveTo(tx, ty - 30, tx + 15, ty - 12);
  ctx.quadraticCurveTo(tx + 20, ty + 6, tx, ty + 34);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(tx, ty - 8, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Fireflies: soft pulsing dots, brighter at night.
export function drawFirefly(ctx, fly, cam, time, night) {
  const x = fly.x - cam.x + Math.sin(time * 1.3 + fly.phase) * 22;
  const y = fly.y - cam.y + Math.cos(time * 1.7 + fly.phase) * 16 - 26;
  const glow = 0.35 + night * 0.65;
  const pulse = 0.7 + Math.sin(time * 5 + fly.phase) * 0.3;
  const halo = ctx.createRadialGradient(x, y, 1, x, y, 20 * pulse);
  halo.addColorStop(0, "rgba(255,240,150," + 0.85 * glow + ")");
  halo.addColorStop(1, "rgba(255,240,150,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, 20 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff7b0";
  ctx.beginPath();
  ctx.arc(x, y, 3.4, 0, Math.PI * 2);
  ctx.fill();
}

// Butterflies and birds for a living sky.
export function drawCritters(ctx, cam, time, viewW) {
  ctx.strokeStyle = "rgba(44,62,80,0.75)";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    const bx = ((time * (26 + i * 5) + i * 340) % (viewW + 240)) - 120;
    const by = 90 + i * 44 + Math.sin(time * 2 + i * 2) * 14;
    const flap = Math.sin(time * 9 + i * 3) * 8;
    ctx.beginPath();
    ctx.moveTo(bx - 15, by - flap);
    ctx.quadraticCurveTo(bx - 5, by + 3, bx, by);
    ctx.quadraticCurveTo(bx + 5, by + 3, bx + 15, by - flap);
    ctx.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const bx = cam.x + ((i * 613 + Math.sin(time * 0.7 + i) * 160) % viewW);
    const by = 300 + ((i * 271) % 320) + Math.cos(time * 1.9 + i * 2) * 26;
    const flap = Math.abs(Math.sin(time * 12 + i)) * 7;
    ctx.fillStyle = ["#ff6b9d", "#c084fc", "#ffd93d"][i % 3];
    ctx.beginPath();
    ctx.ellipse(bx - 6, by, 7 - flap * 0.4, 5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(bx + 6, by, 7 - flap * 0.4, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export { LANDMARKS };
