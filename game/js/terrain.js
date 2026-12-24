// Lantern Vale terrain: a seeded landscape so every visit (and every
// screenshot) shows the same valley. Biomes are decided by position
// with soft noise edges; scenery is scattered once at load and sorted
// for painter's-order drawing in draw-world.js.

import { WORLD, LANDMARKS, ROADS } from "./world-data.js";

// Small deterministic PRNG (mulberry32) — same seed, same vale.
export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth value noise from a hashed lattice, for biome borders.
function lattice(ix, iy) {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function noise2(x, y, scale) {
  const gx = x / scale;
  const gy = y / scale;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const fx = gx - ix;
  const fy = gy - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = lattice(ix, iy);
  const b = lattice(ix + 1, iy);
  const c = lattice(ix, iy + 1);
  const d = lattice(ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

// Mirror Lake: an ellipse south-east of the temple.
export const LAKE = { x: 2720, y: 1420, rx: 430, ry: 300 };

export function lakeDistance(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx;
  const dy = (y - LAKE.y) / LAKE.ry;
  return Math.sqrt(dx * dx + dy * dy);
}

export function isWater(x, y) {
  return lakeDistance(x, y) < 1;
}

// Biome at a point: snow peaks north, desert south-west, pine forest
// west-centre, village around Emberford, meadow elsewhere, sand shore.
export function biomeAt(x, y) {
  const wobble = (noise2(x, y, 520) - 0.5) * 260;
  if (lakeDistance(x, y) < 1.12) return "shore";
  if (y + wobble < 560 && x > 1500) return "snow";
  if (y + wobble < 430) return "snow";
  if (x < 1250 && y > 1750 + wobble) return "desert";
  if (x + wobble < 620 && y > 700 && y < 2100) return "forest";
  if (x > 1750 && x < 2450 && y < 1150 + wobble) return "forest";
  const dv = Math.hypot(x - 870, y - 1560);
  if (dv < 430) return "village";
  return "meadow";
}

export const BIOME_COLORS = {
  meadow: ["#7ec850", "#74bd47", "#8ad45c"],
  forest: ["#4e9a4e", "#468c46", "#57a857"],
  desert: ["#e8c97a", "#e0bd68", "#f0d48c"],
  snow: ["#eef4fa", "#e2ecf6", "#f7fbff"],
  shore: ["#eed9a0", "#e6cd8e", "#f4e3b2"],
  village: ["#8fce62", "#84c258", "#9ad873"],
};

// Distance from a point to the nearest road segment, so scenery keeps
// off the paths and the cart can feel "on road".
export function roadDistance(x, y) {
  let best = Infinity;
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.length; i++) {
      const [ax, ay] = road[i];
      const [bx, by] = road[i + 1];
      const vx = bx - ax;
      const vy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)));
      const d = Math.hypot(x - (ax + vx * t), y - (ay + vy * t));
      if (d < best) best = d;
    }
  }
  return best;
}

function clearOfLandmarks(x, y, pad) {
  return LANDMARKS.every((place) => Math.hypot(x - place.x, y - place.y) > pad);
}

// Scatter trees, rocks, flowers, houses and cacti with the seeded RNG.
// Returns one list sorted by y so taller things overlap correctly.
export function scatterScenery(seed) {
  const rng = makeRng(seed);
  const items = [];
  const kinds = {
    forest: ["pine", "pine", "pine", "oak", "rock", "bush"],
    meadow: ["oak", "flower", "flower", "bush", "rock", "pine"],
    desert: ["cactus", "rock", "cactus", "drybush"],
    snow: ["pine", "pine", "rock", "snowpine"],
    shore: ["palm", "rock", "bush"],
    village: ["flower", "bush", "oak", "lamp"],
  };
  for (let i = 0; i < 2600; i++) {
    const x = 60 + rng() * (WORLD.w - 120);
    const y = 60 + rng() * (WORLD.h - 120);
    if (isWater(x, y)) continue;
    if (roadDistance(x, y) < 46) continue;
    if (!clearOfLandmarks(x, y, 120)) continue;
    const biome = biomeAt(x, y);
    const pool = kinds[biome];
    const kind = pool[Math.floor(rng() * pool.length)];
    items.push({ kind, x, y, s: 0.8 + rng() * 0.55, hue: rng(), phase: rng() * 6.28 });
  }
  // Emberford houses ring the square and the clock tower.
  const houseSpots = [
    [560, 1420], [620, 1340], [880, 1360], [1080, 1420], [1160, 1580],
    [1100, 1780], [880, 1820], [640, 1800], [520, 1620], [1240, 1700],
  ];
  const roofs = ["#c0392b", "#d35400", "#8e44ad", "#2471a3", "#b7950b"];
  houseSpots.forEach(([x, y], i) => {
    items.push({ kind: "house", x, y, s: 1, hue: i / houseSpots.length, phase: 0, roof: roofs[i % roofs.length] });
  });
  // Festival bunting poles around the market.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    items.push({ kind: "lamp", x: 980 + Math.cos(a) * 150, y: 1620 + Math.sin(a) * 120, s: 1, hue: i / 8, phase: a });
  }
  items.sort((a, b) => a.y - b.y);
  return items;
}

// Solid scenery blocks walking and driving; flowers and lamps do not.
const SOLID = new Set(["pine", "oak", "snowpine", "palm", "rock", "cactus", "house"]);

export function collides(scenery, x, y, radius) {
  if (x < 40 || y < 40 || x > WORLD.w - 40 || y > WORLD.h - 40) return true;
  if (lakeDistance(x, y) < 0.97) return true;
  for (const item of scenery) {
    if (!SOLID.has(item.kind)) continue;
    const dx = item.x - x;
    if (dx > 90 || dx < -90) continue;
    const dy = item.y - y;
    if (dy > 90 || dy < -90) continue;
    const r = (item.kind === "house" ? 52 : 20 * item.s) + radius;
    if (dx * dx + dy * dy < r * r) return true;
  }
  return false;
}

// Fireflies drift over meadow, forest and shore; twelve are needed.
export function scatterFireflies(seed) {
  const rng = makeRng(seed + 77);
  const flies = [];
  let guard = 0;
  while (flies.length < 26 && guard++ < 4000) {
    const x = 200 + rng() * (WORLD.w - 400);
    const y = 300 + rng() * (WORLD.h - 500);
    const biome = biomeAt(x, y);
    if (biome === "desert" || biome === "snow") continue;
    if (isWater(x, y)) continue;
    flies.push({ x, y, phase: rng() * 6.28, taken: false });
  }
  return flies;
}

// The five unlit festival lanterns waiting around Market Square.
export function marketLanterns() {
  return [
    { x: 900, y: 1540, taken: false },
    { x: 1060, y: 1550, taken: false },
    { x: 980, y: 1490, taken: false },
    { x: 890, y: 1700, taken: false },
    { x: 1075, y: 1690, taken: false },
  ];
}
