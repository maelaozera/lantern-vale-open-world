# Lantern Vale — an open world in your browser

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/maelaozera/lantern-vale-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/maelaozera/lantern-vale-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Lantern Vale** is a complete, original open-world adventure that runs
offline in desktop Chrome from plain static files — no build step, no
network, no libraries. You are Wren, the vale's lantern keeper, on the
morning of the Festival of Returning Light. Five festival lanterns must
be carried across a living valley and lit at five landmarks before the
great beacon on the observatory hill can be kindled.

## The world

One seamless 3,600 × 2,600 valley you can cross on foot or by cart:

- **Six biomes** — Emberford village and its market square, pine forest,
  golden meadow, sun-baked desert, a lake with a sandy shore and pier,
  and snow-capped peaks in the north.
- **Eight named landmarks** — Emberford Clock Tower, Market Square,
  Windmill Hill, Lantern Temple, Tidewatch Lighthouse, Mirror Lake Pier,
  the Starfall Observatory and the Snowcap Shrine — joined by a road
  network you can follow or ignore.
- **A real map** — always-on minimap with a dashed quest route, plus a
  full-screen parchment map (M) naming every landmark; click it to drop
  a waypoint and the route redraws to your marker.

## How to play

Serve the `game/` folder with any static server and open `index.html`
in desktop Chrome. Everything loads from local files; the game makes
no network request.

| Input | Action |
| --- | --- |
| W A S D / arrow keys | Walk (or steer the cart) |
| Shift | Sprint (drains stamina) |
| E | Talk, light a lantern, board / leave the cart |
| F | Wave / greet a villager |
| M or Tab | Full map — click to set a waypoint |
| Mouse wheel | Zoom the camera |
| Mouse click | Walk toward the clicked point |
| P / Esc | Pause |
| R | Restart the festival day |

## The quest

Elder Marigold's festival chain sends you across the whole vale:
fetch five festival lanterns from the market, light them at the
windmill, temple, lighthouse, pier and snow shrine, gather twelve
fireflies on the way, then kindle the Starfall beacon. Villagers
wander, talk and hand out coins; the day turns to dusk and night,
lanterns glow, and after the beacon is lit the vale stays open for
free-roam exploring.

## Structure

- `game/js/world-data.js` — landmarks, roads, villagers, quest chain
- `game/js/terrain.js` — seeded biome field, scenery, collision
- `game/js/draw-world.js` — terrain, landmarks, characters, cart
- `game/js/draw-hud.js` — minimap, full map, quest tracker, dialogs
- `game/js/audio.js` — tiny WebAudio chimes and ambience
- `game/js/main.js` — game state, input, quests, day cycle
- `main.ts` — copies `game/` + `screenshots/` out and builds the dossier

MIT licensed. Original code, art, names and sounds; no external assets.
