// Lantern Vale world data: the valley's named places, its road network,
// the villagers who live there, and the festival quest chain. Pure data
// plus small lookups; terrain.js turns this into a playable landscape.

export const WORLD = { w: 3600, h: 2600 };

// Eight named landmarks. `kind` picks the drawing in draw-world.js,
// `lantern` marks the five places a festival lantern must be lit.
export const LANDMARKS = [
  { id: "clock", name: "Emberford Clock Tower", kind: "clock", x: 760, y: 1500, lantern: false },
  { id: "market", name: "Emberford Market Square", kind: "market", x: 980, y: 1620, lantern: false },
  { id: "windmill", name: "Windmill Hill", kind: "windmill", x: 1420, y: 1080, lantern: true },
  { id: "temple", name: "Lantern Temple", kind: "temple", x: 2050, y: 760, lantern: true },
  { id: "lighthouse", name: "Tidewatch Lighthouse", kind: "lighthouse", x: 3180, y: 1980, lantern: true },
  { id: "pier", name: "Mirror Lake Pier", kind: "pier", x: 2560, y: 1560, lantern: true },
  { id: "observatory", name: "Starfall Observatory", kind: "observatory", x: 1150, y: 420, lantern: false },
  { id: "shrine", name: "Snowcap Shrine", kind: "shrine", x: 2620, y: 380, lantern: true },
];

export function landmarkById(id) {
  return LANDMARKS.find((place) => place.id === id) || LANDMARKS[0];
}

// Roads are polylines between landmarks; the quest route and the map
// reuse the same points so the parchment map matches the ground.
export const ROADS = [
  [[760, 1500], [980, 1620], [1240, 1400], [1420, 1080]],
  [[1420, 1080], [1720, 920], [2050, 760]],
  [[2050, 760], [2380, 1080], [2560, 1560]],
  [[2560, 1560], [2880, 1780], [3180, 1980]],
  [[760, 1500], [900, 1050], [1150, 420]],
  [[2050, 760], [2350, 540], [2620, 380]],
  [[980, 1620], [1500, 1900], [2100, 2050], [2560, 1560]],
  [[1420, 1080], [1150, 420]],
];

// The five lantern stops in festival order.
export const LANTERN_ORDER = ["windmill", "temple", "pier", "lighthouse", "shrine"];

// Villagers: home spots they wander around, colours, and what they say.
// Elder Marigold starts the chain; the rest reward exploring with coins
// and directions.
export const VILLAGERS = [
  { id: "marigold", name: "Elder Marigold", role: "festival elder", x: 860, y: 1560, coat: "#8e44ad", hat: "#f4d35e",
    lines: ["Wren! The Festival of Returning Light begins at dusk.",
            "Fetch five lanterns from the market, then light one at each marked landmark.",
            "Follow the dashed route on your map — and take the cart, the vale is wide!"] },
  { id: "bram", name: "Bram the Baker", role: "baker", x: 1020, y: 1540, coat: "#c0392b", hat: "#fdf6e3",
    lines: ["Fresh ember-buns! Take a coin for the road, keeper.",
            "The windmill road climbs north-east from the square."] },
  { id: "sella", name: "Sella", role: "cartwright", x: 700, y: 1660, coat: "#2471a3", hat: "#7d3c0a",
    lines: ["That little cart by the tower? Yours for the festival.",
            "Press E to climb aboard. She rolls faster than your boots!"] },
  { id: "tom", name: "Old Tom", role: "fisherman", x: 2480, y: 1500, coat: "#1e8449", hat: "#f9e79f",
    lines: ["Mirror Lake is calm today. Fireflies rise here at dusk.",
            "Catch twelve and the temple bell will sing for you."] },
  { id: "pip", name: "Pip", role: "messenger kid", x: 1500, y: 1180, coat: "#e67e22", hat: "#2e86c1",
    lines: ["Race you to the windmill! ...Okay, you win by cart.",
            "Snow on the shrine path — sprint with Shift, mind your stamina."] },
  { id: "noor", name: "Noor", role: "star reader", x: 1220, y: 500, coat: "#2c3e70", hat: "#aeb6f1",
    lines: ["The Starfall beacon only kindles when all five lanterns burn.",
            "Come back at night; the observatory dome opens to the stars."] },
  { id: "gwen", name: "Gwen", role: "lighthouse keeper", x: 3080, y: 1900, coat: "#b03a2e", hat: "#f5cba7",
    lines: ["Tidewatch light guides the fishing boats home.",
            "Your festival lantern will make it twice as bright tonight."] },
];

// The quest chain, in order. `target` is a landmark id, `need` a count
// for collection steps; main.js advances through this list.
export const QUESTS = [
  { id: "talk", title: "Speak with Elder Marigold", target: "clock", need: 1,
    hint: "She waits by the clock tower in Emberford." },
  { id: "fetch", title: "Fetch 5 festival lanterns", target: "market", need: 5,
    hint: "Pick up the glowing lanterns around Market Square." },
  { id: "light", title: "Light the 5 festival lanterns", target: "windmill", need: 5,
    hint: "Follow the dashed route: windmill, temple, pier, lighthouse, shrine." },
  { id: "flies", title: "Gather 12 fireflies", target: "pier", need: 12,
    hint: "Fireflies drift over meadow, forest and lake shore." },
  { id: "beacon", title: "Kindle the Starfall beacon", target: "observatory", need: 1,
    hint: "Climb to the observatory and light the great beacon." },
  { id: "free", title: "Free-roam: explore Lantern Vale", target: "market", need: 0,
    hint: "The festival is lit. The whole vale is yours." },
];

// Where the cart waits at the start, beside the clock tower.
export const CART_HOME = { x: 660, y: 1600, angle: -0.5 };
export const PLAYER_HOME = { x: 800, y: 1585 };
