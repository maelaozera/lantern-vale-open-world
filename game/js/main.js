// Lantern Vale main: game state, keyboard + mouse input, the festival
// quest chain, day cycle, camera, and the render loop that stitches
// terrain, world and HUD together. Screenshot modes (?shot=1..4) pose
// deterministic scenes of the real game for the entry's screenshots.

import { WORLD, LANDMARKS, VILLAGERS, QUESTS, LANTERN_ORDER, CART_HOME, PLAYER_HOME, landmarkById } from "./world-data.js";
import { scatterScenery, scatterFireflies, marketLanterns, collides, biomeAt } from "./terrain.js";
import {
  drawGround, drawRoads, drawLake, drawSceneryItem, drawLandmark,
  drawLandmarkLabel, drawPerson, drawCart, drawRoute, drawFirefly,
  drawCritters, drawLanternGlow,
} from "./draw-world.js";
import {
  drawMinimap, drawFullMap, drawStatus, drawQuestTracker,
  drawControls, drawDialog, drawToast, drawTitle, drawPause, drawVictory,
} from "./draw-hud.js";
import { unlockAudio, playGreet, playPickup, playLantern, playCoin, playCartRoll, playBeacon, playCricket } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const VIEW_W = canvas.width;
const VIEW_H = canvas.height;
document.getElementById("fallback").classList.add("ready");

const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");

function freshState() {
  return {
    mode: "title", // title | play | map | pause | victory
    time: 0,
    clock: 9.5, // hours; a full day lasts about 6 real minutes
    player: { x: PLAYER_HOME.x, y: PLAYER_HOME.y, moving: false, face: 1 },
    cart: { x: CART_HOME.x, y: CART_HOME.y, angle: CART_HOME.angle, wheel: 0, speed: 0 },
    riding: false,
    health: 100,
    stamina: 100,
    coins: 0,
    carried: 0,
    flies: 0,
    questIndex: 0,
    questProgress: 0,
    lit: new Set(),
    beaconLit: false,
    waypoint: null,
    walkTarget: null,
    dialog: null,
    toast: null,
    toastUntil: 0,
    zoom: 1,
    greeted: new Set(),
    scenery: scatterScenery(20261224),
    fireflies: scatterFireflies(20261224),
    pickups: marketLanterns(),
    villagers: VILLAGERS.map((v) => ({ ...v, x: v.x, y: v.y, tx: v.x, ty: v.y, wait: Math.random() * 3, moving: false })),
    particles: [],
  };
}

let state = freshState();

// The current quest object and where its route should point.
function currentQuest() {
  return QUESTS[Math.min(state.questIndex, QUESTS.length - 1)];
}

function routeTarget() {
  const quest = currentQuest();
  if (quest.id === "light") {
    const next = LANTERN_ORDER.find((id) => !state.lit.has(id));
    return next ? landmarkById(next) : landmarkById("observatory");
  }
  if (quest.id === "flies") {
    let best = null;
    let bestD = Infinity;
    for (const fly of state.fireflies) {
      if (fly.taken) continue;
      const d = Math.hypot(fly.x - state.player.x, fly.y - state.player.y);
      if (d < bestD) { bestD = d; best = fly; }
    }
    return best ? { x: best.x, y: best.y, name: "Firefly" } : landmarkById("pier");
  }
  return landmarkById(quest.target);
}

function toast(text) {
  state.toast = text;
  state.toastUntil = state.time + 3.4;
}

function advanceQuest() {
  state.questIndex = Math.min(state.questIndex + 1, QUESTS.length - 1);
  state.questProgress = 0;
  const quest = currentQuest();
  toast("New quest: " + quest.title);
}

// Night factor 0 (midday) .. 1 (deep night) from the clock.
function nightFactor() {
  const c = state.clock;
  if (c >= 7 && c <= 17) return 0;
  if (c > 17 && c < 20) return (c - 17) / 3;
  if (c >= 20 || c < 5) return 1;
  return 1 - (c - 5) / 2;
}

// ---- Input: keyboard, mouse click-to-walk, wheel zoom, map clicks ----
const keys = new Set();
let mapRect = null;

window.addEventListener("keydown", (event) => {
  unlockAudio();
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "tab"].includes(key)) event.preventDefault();
  keys.add(key);
  if (state.mode === "title" && (key === "enter" || key === " ")) startPlay();
  else if (state.mode === "victory" && key === "enter") state.mode = "play";
  else if (key === "m" || key === "tab") {
    state.mode = state.mode === "map" ? "play" : "map";
  } else if (key === "p" || (key === "escape" && state.mode !== "map")) {
    state.mode = state.mode === "pause" ? "play" : "pause";
  } else if (key === "escape" && state.mode === "map") {
    state.mode = "play";
  } else if (key === "r" && state.mode !== "title") {
    const keepMode = "play";
    state = freshState();
    state.mode = keepMode;
    toast("A new festival morning begins.");
  } else if (key === "e" && state.mode === "play") {
    interact();
  } else if (key === "f" && state.mode === "play") {
    greet();
  }
});

window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

canvas.addEventListener("click", (event) => {
  unlockAudio();
  const point = canvasPoint(event);
  if (state.mode === "title") { startPlay(); return; }
  if (state.mode === "victory") { state.mode = "play"; return; }
  if (state.dialog) { advanceDialog(); return; }
  if (state.mode === "map" && mapRect) {
    const wx = ((point.x - mapRect.x) / mapRect.w) * WORLD.w;
    const wy = ((point.y - mapRect.y) / mapRect.h) * WORLD.h;
    if (wx >= 0 && wx <= WORLD.w && wy >= 0 && wy <= WORLD.h) {
      state.waypoint = { x: wx, y: wy };
      state.walkTarget = { x: wx, y: wy };
      toast("Waypoint set — follow the purple marker.");
    }
    return;
  }
  if (state.mode === "play") {
    const cam = camera();
    state.walkTarget = {
      x: cam.x + point.x / state.zoom,
      y: cam.y + point.y / state.zoom,
    };
  }
});

canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  state.zoom = Math.max(0.62, Math.min(1.5, state.zoom - Math.sign(event.deltaY) * 0.09));
}, { passive: false });

function startPlay() {
  state.mode = "play";
  toast("Speak with Elder Marigold by the clock tower.");
}

// Camera centres the player (or cart), clamped near the vale's edges.
function camera() {
  const focus = state.riding ? state.cart : state.player;
  const viewW = VIEW_W / state.zoom;
  const viewH = VIEW_H / state.zoom;
  return {
    x: Math.max(-160, Math.min(WORLD.w - viewW + 160, focus.x - viewW / 2)),
    y: Math.max(-160, Math.min(WORLD.h - viewH + 160, focus.y - viewH / 2)),
    w: viewW,
    h: viewH,
  };
}

// ---- Interaction: talk, light lanterns, board the cart, beacon ----
function nearestVillager(maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const villager of state.villagers) {
    const d = Math.hypot(villager.x - state.player.x, villager.y - state.player.y);
    if (d < bestD) { bestD = d; best = villager; }
  }
  return best;
}

function openDialog(villager) {
  state.dialog = { name: villager.name, role: villager.role, lines: villager.lines, index: 0, text: villager.lines[0], who: villager };
  playGreet();
}

function advanceDialog() {
  const dialog = state.dialog;
  if (!dialog) return;
  dialog.index++;
  if (dialog.index >= dialog.lines.length) {
    state.dialog = null;
    finishTalk(dialog.who);
  } else {
    dialog.text = dialog.lines[dialog.index];
  }
}

function finishTalk(villager) {
  const quest = currentQuest();
  if (quest.id === "talk" && villager.id === "marigold") {
    advanceQuest();
  }
  if (!state.greeted.has(villager.id)) {
    state.greeted.add(villager.id);
    state.coins += 5;
    playCoin();
    toast(villager.name + " tips you 5 coins.");
  }
}

function greet() {
  const villager = nearestVillager(120);
  if (villager) {
    playGreet();
    burst(villager.x, villager.y - 80, "#ffd76a", 8);
    toast("You wave at " + villager.name + ".");
  } else {
    toast("No one nearby to greet — try the village.");
  }
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 90;
    state.particles.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 60,
      life: 0.9, color, r: 3 + Math.random() * 4,
    });
  }
}

function interact() {
  if (state.dialog) { advanceDialog(); return; }
  const quest = currentQuest();
  // Light a festival lantern at its landmark.
  for (const place of LANDMARKS) {
    if (!place.lantern || state.lit.has(place.id)) continue;
    if (Math.hypot(place.x - state.player.x, place.y - state.player.y) < 150) {
      if (state.carried <= 0) {
        toast("You need a festival lantern from Market Square first.");
        return;
      }
      state.carried--;
      state.lit.add(place.id);
      playLantern();
      burst(place.x, place.y - 90, "#ffb84d", 26);
      state.coins += 20;
      if (quest.id === "light") {
        state.questProgress = state.lit.size;
        if (state.lit.size >= 5) advanceQuest();
        else toast("Lantern lit at " + place.name + "! +20 coins (" + state.lit.size + "/5)");
      } else {
        toast("Lantern lit at " + place.name + "! +20 coins");
      }
      return;
    }
  }
  // Kindle the beacon once every lantern burns.
  const observatory = landmarkById("observatory");
  if (Math.hypot(observatory.x - state.player.x, observatory.y - state.player.y) < 170) {
    if (state.lit.size >= 5 && !state.beaconLit) {
      state.beaconLit = true;
      playBeacon();
      burst(observatory.x, observatory.y - 190, "#ffe27a", 60);
      state.coins += 100;
      if (quest.id === "beacon" || quest.id === "flies") {
        state.questIndex = QUESTS.length - 1;
        state.questProgress = 0;
      }
      state.mode = "victory";
      return;
    }
    if (!state.beaconLit) {
      toast("The beacon waits for all five lanterns (" + state.lit.size + "/5 lit).");
      return;
    }
  }
  // Board or leave the cart.
  const cartDist = Math.hypot(state.cart.x - state.player.x, state.cart.y - state.player.y);
  if (state.riding) {
    state.riding = false;
    state.player.x = state.cart.x + 56;
    state.player.y = state.cart.y + 30;
    toast("You hop down from the cart.");
    return;
  }
  if (cartDist < 110) {
    state.riding = true;
    state.walkTarget = null;
    toast("Aboard the festival cart — WASD to drive, E to hop off.");
    return;
  }
  // Talk to whoever is close.
  const villager = nearestVillager(130);
  if (villager) { openDialog(villager); return; }
  toast("Nothing here — follow the dashed route.");
}

// ---- Simulation step: movement, villagers, pickups, clock ----
function moveActor(actor, dx, dy, radius) {
  const nx = actor.x + dx;
  const ny = actor.y + dy;
  if (!collides(state.scenery, nx, actor.y, radius)) actor.x = nx;
  if (!collides(state.scenery, actor.x, ny, radius)) actor.y = ny;
}

function update(dt) {
  state.time += dt;
  state.clock = (state.clock + dt / 15) % 24; // 1 game hour = 15 s
  const quest = currentQuest();

  // Villagers wander around their home spots.
  for (const villager of state.villagers) {
    villager.wait -= dt;
    const dx = villager.tx - villager.x;
    const dy = villager.ty - villager.y;
    const dist = Math.hypot(dx, dy);
    villager.moving = dist > 6;
    if (villager.moving) {
      villager.x += (dx / dist) * 46 * dt;
      villager.y += (dy / dist) * 46 * dt;
    } else if (villager.wait <= 0) {
      const home = VILLAGERS.find((v) => v.id === villager.id);
      villager.tx = home.x + (Math.random() - 0.5) * 260;
      villager.ty = home.y + (Math.random() - 0.5) * 200;
      villager.wait = 2 + Math.random() * 4;
    }
  }

  // Particles drift and fade.
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 130 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  if (state.mode !== "play" || state.dialog) return;

  // Movement input: WASD / arrows, or click-to-walk target.
  let mx = 0;
  let my = 0;
  if (keys.has("a") || keys.has("arrowleft")) mx -= 1;
  if (keys.has("d") || keys.has("arrowright")) mx += 1;
  if (keys.has("w") || keys.has("arrowup")) my -= 1;
  if (keys.has("s") || keys.has("arrowdown")) my += 1;
  if ((mx || my) && state.walkTarget) state.walkTarget = null;
  if (!mx && !my && state.walkTarget) {
    const dx = state.walkTarget.x - state.player.x;
    const dy = state.walkTarget.y - state.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 18) state.walkTarget = null;
    else { mx = dx / dist; my = dy / dist; }
  }
  const len = Math.hypot(mx, my);
  const sprinting = keys.has("shift") && state.stamina > 2 && !state.riding;
  if (sprinting && len) state.stamina = Math.max(0, state.stamina - 26 * dt);
  else state.stamina = Math.min(100, state.stamina + 15 * dt);
  state.health = Math.min(100, state.health + 1.2 * dt);

  if (state.riding) {
    // Cart: steer with A/D, drive with W/S, faster than boots.
    if (keys.has("a") || keys.has("arrowleft")) state.cart.angle -= 2.1 * dt;
    if (keys.has("d") || keys.has("arrowright")) state.cart.angle += 2.1 * dt;
    let drive = 0;
    if (keys.has("w") || keys.has("arrowup")) drive += 1;
    if (keys.has("s") || keys.has("arrowdown")) drive -= 0.55;
    if (!drive && state.walkTarget) {
      const want = Math.atan2(state.walkTarget.y - state.cart.y, state.walkTarget.x - state.cart.x);
      let turn = want - state.cart.angle;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      state.cart.angle += Math.max(-2.1 * dt, Math.min(2.1 * dt, turn));
      drive = Math.hypot(state.walkTarget.x - state.cart.x, state.walkTarget.y - state.cart.y) > 40 ? 1 : 0;
    }
    const speed = drive * 430;
    state.cart.speed = speed;
    if (speed) {
      moveActor(state.cart, Math.cos(state.cart.angle) * speed * dt, Math.sin(state.cart.angle) * speed * dt, 34);
      state.cart.wheel += speed * dt * 0.045;
      if (Math.random() < dt * 3) playCartRoll();
      if (Math.random() < dt * 14) {
        state.particles.push({
          x: state.cart.x - Math.cos(state.cart.angle) * 50,
          y: state.cart.y - Math.sin(state.cart.angle) * 50 + 16,
          vx: (Math.random() - 0.5) * 30, vy: -24 - Math.random() * 20,
          life: 0.7, color: "rgba(220,191,135,0.8)", r: 5 + Math.random() * 5,
        });
      }
    }
    state.player.x = state.cart.x;
    state.player.y = state.cart.y;
    state.player.moving = Boolean(speed);
  } else if (len) {
    const speed = sprinting ? 355 : 225;
    moveActor(state.player, (mx / len) * speed * dt, (my / len) * speed * dt, 16);
    state.player.moving = true;
    state.player.face = mx < 0 ? -1 : 1;
  } else {
    state.player.moving = false;
  }

  // Pickups: market lanterns and fireflies, gathered by walking over.
  for (const pickup of state.pickups) {
    if (pickup.taken) continue;
    if (Math.hypot(pickup.x - state.player.x, pickup.y - state.player.y) < 52) {
      pickup.taken = true;
      state.carried++;
      playPickup();
      burst(pickup.x, pickup.y - 40, "#ffb84d", 14);
      if (quest.id === "fetch") {
        state.questProgress = state.carried;
        if (state.carried >= 5) advanceQuest();
        else toast("Festival lantern collected (" + state.carried + "/5).");
      } else {
        toast("Festival lantern collected (" + state.carried + " carried).");
      }
    }
  }
  for (const fly of state.fireflies) {
    if (fly.taken) continue;
    if (Math.hypot(fly.x - state.player.x, fly.y - state.player.y) < 56) {
      fly.taken = true;
      state.flies++;
      playPickup();
      burst(fly.x, fly.y - 30, "#fff7b0", 10);
      if (quest.id === "flies") {
        state.questProgress = state.flies;
        if (state.flies >= 12) advanceQuest();
        else toast("Firefly gathered (" + state.flies + "/12).");
      } else {
        toast("Firefly gathered (" + state.flies + " total).");
      }
    }
  }
  if (nightFactor() > 0.6 && Math.random() < dt * 0.5) playCricket();
}

// ---- Rendering: world, then interface overlays ----
function render() {
  const cam = camera();
  const night = nightFactor();
  const target = routeTarget();
  state.quest = currentQuest();
  state.routeTarget = target;

  ctx.save();
  ctx.scale(state.zoom, state.zoom);
  drawGround(ctx, cam, cam.w, cam.h);
  drawRoads(ctx, cam);
  drawLake(ctx, cam, state.time);
  if (state.mode !== "title" && target) {
    drawRoute(ctx, state.player, target, cam, state.time);
  }
  if (state.waypoint) {
    const wx = state.waypoint.x - cam.x;
    const wy = state.waypoint.y - cam.y;
    ctx.fillStyle = "#8e44ad";
    ctx.beginPath();
    ctx.moveTo(wx, wy - 44 + Math.sin(state.time * 4) * 5);
    ctx.lineTo(wx + 15, wy - 18);
    ctx.lineTo(wx, wy + 2);
    ctx.lineTo(wx - 15, wy - 18);
    ctx.closePath();
    ctx.fill();
  }
  // Scenery, landmarks and people share one painter's-order pass.
  const drawables = [];
  for (const item of state.scenery) {
    if (item.x > cam.x - 160 && item.x < cam.x + cam.w + 160 && item.y > cam.y - 220 && item.y < cam.y + cam.h + 160) {
      drawables.push({ y: item.y, draw: () => drawSceneryItem(ctx, item, cam, state.time, night) });
    }
  }
  for (const place of LANDMARKS) {
    drawables.push({
      y: place.y + 10,
      draw: () => {
        drawLandmark(ctx, place, cam, state.time, night, state.lit.has(place.id) || (place.id === "observatory" && state.beaconLit));
        if (Math.hypot(place.x - state.player.x, place.y - state.player.y) < 900 || SHOT) {
          drawLandmarkLabel(ctx, place, cam);
        }
      },
    });
  }
  for (const pickup of state.pickups) {
    if (pickup.taken) continue;
    drawables.push({
      y: pickup.y,
      draw: () => drawLanternGlow(ctx, pickup.x - cam.x, pickup.y - cam.y - 34 + Math.sin(state.time * 3 + pickup.x) * 5, 16, Math.max(night, 0.5), state.time),
    });
  }
  for (const villager of state.villagers) {
    drawables.push({
      y: villager.y,
      draw: () => drawPerson(ctx, villager.x - cam.x, villager.y - cam.y, {
        coat: villager.coat, hat: villager.hat, moving: villager.moving,
        time: state.time + villager.x * 0.01, name: villager.name, night,
      }),
    });
  }
  drawables.push({
    y: state.cart.y + 6,
    draw: () => drawCart(ctx, state.cart, cam, state.time, night, state.riding),
  });
  if (!state.riding) {
    drawables.push({
      y: state.player.y,
      draw: () => drawPerson(ctx, state.player.x - cam.x, state.player.y - cam.y, {
        coat: "#1e8449", hat: "#f4d35e", scarf: "#e74c3c",
        moving: state.player.moving, time: state.time, lantern: true, night, name: "Wren (you)",
      }),
    });
  }
  drawables.sort((a, b) => a.y - b.y);
  for (const drawable of drawables) drawable.draw();
  for (const fly of state.fireflies) {
    if (!fly.taken) drawFirefly(ctx, fly, cam, state.time, night);
  }
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Day-cycle tint, then critters above the tint.
  if (night > 0) {
    ctx.fillStyle = "rgba(16,24,64," + night * 0.42 + ")";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = "rgba(255,255,255," + night * 0.9 + ")";
    for (let i = 0; i < 70; i++) {
      const sx = (i * 197.3) % VIEW_W;
      const sy = (i * 113.7) % (VIEW_H * 0.55);
      ctx.fillRect(sx, sy, 2.4, 2.4);
    }
    if (night > 0.35) {
      ctx.fillStyle = "#fdf6e3";
      ctx.beginPath();
      ctx.arc(VIEW_W - 330, 74, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(16,24,64,0.85)";
      ctx.beginPath();
      ctx.arc(VIEW_W - 318, 66, 26, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = "rgba(255,236,170,0.10)";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  drawCritters(ctx, cam, state.time, VIEW_W);

  // Interface.
  if (state.mode === "title") {
    drawTitle(ctx, VIEW_W, VIEW_H, state.time);
    return;
  }
  drawStatus(ctx, state);
  drawMinimap(ctx, state, VIEW_W);
  drawQuestTracker(ctx, state, VIEW_W);
  drawControls(ctx, VIEW_W, VIEW_H);
  if (state.toast && state.time < state.toastUntil) drawToast(ctx, state.toast, VIEW_W);
  if (state.dialog) drawDialog(ctx, state.dialog, VIEW_W, VIEW_H);
  if (state.mode === "map") mapRect = drawFullMap(ctx, state, VIEW_W, VIEW_H);
  if (state.mode === "pause") drawPause(ctx, VIEW_W, VIEW_H);
  if (state.mode === "victory") drawVictory(ctx, state, VIEW_W, VIEW_H, state.time);
}

// ---- Deterministic screenshot poses (?shot=1..4) ----
// Each pose arranges the real game state — player, cart, quest, clock —
// so the entry's screenshots are honest renders of this code.
function poseShot(which) {
  state.mode = "play";
  state.time = 12.35;
  state.coins = 45;
  if (which === "1") {
    // Cover: Emberford square — Wren, Elder Marigold's dialog, market
    // stalls, clock tower, cart, minimap route and quest tracker.
    state.clock = 10.2;
    state.player.x = 845;
    state.player.y = 1495;
    state.cart.x = 688;
    state.cart.y = 1435;
    state.cart.angle = 0.35;
    state.questIndex = 1;
    state.questProgress = 2;
    state.carried = 2;
    state.pickups[0].taken = true;
    state.pickups[1].taken = true;
    const marigold = state.villagers[0];
    marigold.x = 918; marigold.y = 1452; marigold.tx = 918; marigold.ty = 1452;
    state.dialog = {
      name: "Elder Marigold", role: "festival elder",
      lines: marigold.lines, index: 1, text: marigold.lines[1], who: marigold,
    };
    toast("Festival lantern collected (2/5).");
  } else if (which === "2") {
    // Driving the shore road toward Tidewatch Lighthouse at golden hour.
    state.clock = 17.6;
    state.riding = true;
    state.cart.x = 2900;
    state.cart.y = 1835;
    state.cart.angle = 0.55;
    state.cart.wheel = 2.4;
    state.player.x = state.cart.x;
    state.player.y = state.cart.y;
    state.questIndex = 2;
    state.lit = new Set(["windmill", "temple", "pier"]);
    state.questProgress = 3;
    state.carried = 2;
    state.flies = 5;
    toast("Lantern lit at Mirror Lake Pier! +20 coins (3/5)");
  } else if (which === "3") {
    // Full parchment map: every landmark named, quest route dashed.
    state.clock = 11.4;
    state.mode = "map";
    state.player.x = 1700;
    state.player.y = 950;
    state.questIndex = 2;
    state.lit = new Set(["windmill"]);
    state.questProgress = 1;
    state.carried = 4;
    state.waypoint = { x: 2560, y: 1560 };
  } else if (which === "4") {
    // Night at the Lantern Temple: lanterns lit, fireflies gathered.
    state.clock = 21.3;
    state.player.x = 1985;
    state.player.y = 1040;
    state.cart.x = 1845;
    state.cart.y = 1095;
    state.cart.angle = 0.3;
    state.questIndex = 3;
    state.lit = new Set(["windmill", "temple"]);
    state.questProgress = 7;
    state.flies = 7;
    state.carried = 3;
    state.fireflies.slice(0, 7).forEach((fly) => { fly.taken = true; });
    // A drift of remaining fireflies around the temple path.
    const drift = [[1880, 880], [2075, 860], [2150, 980], [1920, 1080], [2220, 900], [1760, 990]];
    drift.forEach(([fx, fy], i) => {
      state.fireflies[7 + i].x = fx;
      state.fireflies[7 + i].y = fy;
    });
    toast("Firefly gathered (7/12).");
  }
}

if (SHOT) poseShot(SHOT);

// Main loop with clamped delta so tab switches never teleport Wren.
let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (state.mode !== "pause") update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for local play-testing in the console.
window.lanternVale = { get state() { return state; }, biomeAt };
