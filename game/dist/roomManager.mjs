// src/domain/hex/hexCoordinates.ts
var HEX_RADIUS = 1;
var SQRT_3 = Math.sqrt(3);
var HEX_DIRECTIONS = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 }
];
function hexKey(q, r) {
  return `${q},${r}`;
}
var MAX_HEX_CACHE_SIZE = 4096;
var parsedKeyCache = /* @__PURE__ */ new Map();
var neighborKeysCache = /* @__PURE__ */ new Map();
function parseHexKey(key) {
  const cached = parsedKeyCache.get(key);
  if (cached) return cached;
  const commaIdx = key.indexOf(",");
  const coord = {
    q: +key.slice(0, commaIdx),
    r: +key.slice(commaIdx + 1)
  };
  if (parsedKeyCache.size >= MAX_HEX_CACHE_SIZE) {
    parsedKeyCache.clear();
  }
  parsedKeyCache.set(key, coord);
  return coord;
}
function getNeighborKeys(key) {
  const cached = neighborKeysCache.get(key);
  if (cached) return cached;
  const { q, r } = parseHexKey(key);
  const neighbors = [
    `${q + 1},${r}`,
    `${q + 1},${r - 1}`,
    `${q},${r - 1}`,
    `${q - 1},${r}`,
    `${q - 1},${r + 1}`,
    `${q},${r + 1}`
  ];
  if (neighborKeysCache.size >= MAX_HEX_CACHE_SIZE) {
    neighborKeysCache.clear();
  }
  neighborKeysCache.set(key, neighbors);
  return neighbors;
}
function hexDistance(a, b) {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  const ds = -a.q - a.r - (-b.q - b.r);
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(ds)) / 2;
}
function axialToWorld(q, r, radius = HEX_RADIUS) {
  const x = radius * SQRT_3 * (q + r / 2);
  const z = radius * 1.5 * r;
  return { x, z };
}

// src/domain/game/rules.ts
var FACTION_PALETTES = {
  [0 /* NEUTRAL */]: {
    id: 0 /* NEUTRAL */,
    name: "\u041D\u0435\u0439\u0442\u0440\u0430\u043B",
    tileHex: "#9ba3af",
    tileSideHex: "#737b87",
    accentHex: "#59606b",
    bannerHex: "#7e8694"
  },
  [1 /* EMERALD */]: {
    id: 1 /* EMERALD */,
    name: "\u0417\u0435\u043B\u0451\u043D\u044B\u0435",
    tileHex: "#6cb373",
    tileSideHex: "#4b8a52",
    accentHex: "#2f6d37",
    bannerHex: "#3fa34d"
  },
  [2 /* CRIMSON */]: {
    id: 2 /* CRIMSON */,
    name: "\u041A\u0440\u0430\u0441\u043D\u044B\u0435",
    tileHex: "#d46a6a",
    tileSideHex: "#a54848",
    accentHex: "#7d2e2e",
    bannerHex: "#c84b4b"
  },
  [3 /* COBALT */]: {
    id: 3 /* COBALT */,
    name: "\u0421\u0438\u043D\u0438\u0435",
    tileHex: "#6397cc",
    tileSideHex: "#4371a0",
    accentHex: "#2b4f75",
    bannerHex: "#3e7ec0"
  },
  [4 /* AMBER */]: {
    id: 4 /* AMBER */,
    name: "\u0416\u0451\u043B\u0442\u044B\u0435",
    tileHex: "#d8ad56",
    tileSideHex: "#aa8132",
    accentHex: "#7d5c1d",
    bannerHex: "#cf9628"
  },
  [5 /* VIOLET */]: {
    id: 5 /* VIOLET */,
    name: "\u0424\u0438\u043E\u043B\u0435\u0442\u043E\u0432\u044B\u0435",
    tileHex: "#a27bc4",
    tileSideHex: "#795599",
    accentHex: "#553870",
    bannerHex: "#8d5db8"
  },
  [6 /* TEAL */]: {
    id: 6 /* TEAL */,
    name: "\u0411\u0438\u0440\u044E\u0437\u043E\u0432\u044B\u0435",
    tileHex: "#5cb3a9",
    tileSideHex: "#3c887f",
    accentHex: "#256059",
    bannerHex: "#369b90"
  }
};
var PLAYABLE_FACTIONS = [
  1 /* EMERALD */,
  2 /* CRIMSON */,
  3 /* COBALT */,
  4 /* AMBER */,
  5 /* VIOLET */,
  6 /* TEAL */
];
var MAX_UNIT_MOVE_STEPS = 4;
var CATAPULT_MOVE_STEPS = 2;
var CATAPULT_MIN_RANGE = 2;
var CATAPULT_RANGE = 5;
var CATAPULT_TOWN_GOLD_LOSS = 12;
var HEAVY_CATAPULT_MOVE_STEPS = 0;
var HEAVY_CATAPULT_MIN_RANGE = 4;
var HEAVY_CATAPULT_RANGE = 16;
var HEAVY_CATAPULT_TOWN_GOLD_LOSS = 20;
var CATAPULT_REGENERATOR_DAMAGE_BONUS = 1;
var TREE_CHOP_BONUS = 3;
var FARM_INCOME = 4;
var TRADING_POST_BASE_INCOME = 10;
var TRADING_POST_FARM_SYNERGY = 2;
var TRADING_POST_BASE_COST = 24;
var TRADING_POST_COST_STEP = 8;
var HEX_BASE_INCOME = 1;
var BASE_FARM_COST = 8;
var FARM_COST_STEP = 2;
var STARTING_PROVINCE_MONEY = 14;
var DEMOLISH_REFUND_RATE = 0.25;
var FLARE_COST = 8;
var FLARE_RADIUS = 3;
var FLARE_DURATION_TURNS = 3;
var REGENERATOR_COST = 28;
var REGENERATOR_RADIUS = 2;
var REGENERATOR_DURATION_TURNS = 3;
var REGENERATOR_UPKEEP = 6;
var REGENERATOR_FARM_BONUS = 4;
var REGENERATOR_STRENGTH_BONUS = 1;
var TURN_TIME_LIMIT_SECONDS = 600;
function getTurnTimeLimitSeconds(config) {
  const raw = config?.turnTimeLimitSeconds;
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw < 0) {
    return TURN_TIME_LIMIT_SECONDS;
  }
  return Math.floor(raw);
}
var BLACK_MARK_COST = 10;
var BLACK_MARK_DURATION_TURNS = 6;
var ENTITY_META = {
  ["NONE" /* NONE */]: {
    type: "NONE" /* NONE */,
    label: "\u041F\u0443\u0441\u0442\u043E\u0439 \u0433\u0435\u043A\u0441",
    shortLabel: "\u041F\u0443\u0441\u0442\u043E",
    strength: 0,
    defense: 0,
    cost: 0,
    costStep: 0,
    upkeep: 0,
    income: 1,
    visionRadius: 2,
    description: "\u0421\u0432\u043E\u0431\u043E\u0434\u043D\u0430\u044F \u0437\u0435\u043C\u043B\u044F, \u043F\u0440\u0438\u043D\u043E\u0441\u0438\u0442 +1 \u043C\u043E\u043D\u0435\u0442\u0443 \u0432 \u0445\u043E\u0434."
  },
  ["PINE" /* PINE */]: {
    type: "PINE" /* PINE */,
    label: "\u0421\u043E\u0441\u043D\u0430",
    shortLabel: "\u0421\u043E\u0441\u043D\u0430",
    strength: 0,
    defense: 0,
    cost: 0,
    costStep: 0,
    upkeep: 0,
    income: 0,
    visionRadius: 1,
    description: "\u0411\u043B\u043E\u043A\u0438\u0440\u0443\u0435\u0442 \u0434\u043E\u0445\u043E\u0434 \u0433\u0435\u043A\u0441\u0430. \u0412\u044B\u0440\u0443\u0431\u043A\u0430 \u043F\u0440\u0438\u043D\u043E\u0441\u0438\u0442 +3 \u043C\u043E\u043D\u0435\u0442\u044B."
  },
  ["PALM" /* PALM */]: {
    type: "PALM" /* PALM */,
    label: "\u041F\u0430\u043B\u044C\u043C\u0430",
    shortLabel: "\u041F\u0430\u043B\u044C\u043C\u0430",
    strength: 0,
    defense: 0,
    cost: 0,
    costStep: 0,
    upkeep: 0,
    income: 0,
    visionRadius: 1,
    description: "\u0411\u044B\u0441\u0442\u0440\u043E \u0440\u0430\u0437\u0440\u0430\u0441\u0442\u0430\u0435\u0442\u0441\u044F \u0443 \u0431\u0435\u0440\u0435\u0433\u0430 \u0438 \u0431\u043B\u043E\u043A\u0438\u0440\u0443\u0435\u0442 \u0434\u043E\u0445\u043E\u0434. \u0412\u044B\u0440\u0443\u0431\u043A\u0430: +3 \u043C\u043E\u043D\u0435\u0442\u044B."
  },
  ["GRAVE" /* GRAVE */]: {
    type: "GRAVE" /* GRAVE */,
    label: "\u041C\u043E\u0433\u0438\u043B\u0430",
    shortLabel: "\u041C\u043E\u0433\u0438\u043B\u0430",
    strength: 0,
    defense: 0,
    cost: 0,
    costStep: 0,
    upkeep: 0,
    income: 0,
    visionRadius: 1,
    description: "\u041E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u043F\u043E\u0441\u043B\u0435 \u0433\u0438\u0431\u0435\u043B\u0438 \u0432\u043E\u0438\u043D\u0430. \u0412 \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u043C \u0440\u0430\u0443\u043D\u0434\u0435 \u043F\u0440\u043E\u0440\u0430\u0441\u0442\u0451\u0442 \u0434\u0435\u0440\u0435\u0432\u043E\u043C."
  },
  ["TOWN" /* TOWN */]: {
    type: "TOWN" /* TOWN */,
    label: "\u0421\u0442\u043E\u043B\u0438\u0446\u0430 \u043F\u0440\u043E\u0432\u0438\u043D\u0446\u0438\u0438",
    shortLabel: "\u0421\u0442\u043E\u043B\u0438\u0446\u0430",
    strength: 0,
    defense: 1,
    cost: 0,
    costStep: 0,
    upkeep: 0,
    income: 1,
    visionRadius: 3,
    description: "\u0421\u0435\u0440\u0434\u0446\u0435 \u043F\u0440\u043E\u0432\u0438\u043D\u0446\u0438\u0438. \u0425\u0440\u0430\u043D\u0438\u0442 \u043A\u0430\u0437\u043D\u0443, \u0437\u0430\u0449\u0438\u0449\u0430\u0435\u0442 \u0441\u043E\u0441\u0435\u0434\u0435\u0439 (\u0437\u0430\u0449\u0438\u0442\u0430 1) \u0438 \u043E\u0441\u0432\u0435\u0449\u0430\u0435\u0442 \u043E\u043A\u0440\u0435\u0441\u0442\u043D\u043E\u0441\u0442\u0438."
  },
  ["FARM" /* FARM */]: {
    type: "FARM" /* FARM */,
    label: "\u0424\u0435\u0440\u043C\u0430",
    shortLabel: "\u0424\u0435\u0440\u043C\u0430",
    strength: 0,
    defense: 0,
    cost: BASE_FARM_COST,
    costStep: FARM_COST_STEP,
    upkeep: 0,
    income: FARM_INCOME,
    visionRadius: 2,
    description: "\u041E\u0441\u043D\u043E\u0432\u043D\u043E\u0439 \u0438\u0441\u0442\u043E\u0447\u043D\u0438\u043A \u0437\u043E\u043B\u043E\u0442\u0430 \u0432 \u043F\u0440\u043E\u0432\u0438\u043D\u0446\u0438\u0438. \u0421\u0442\u0440\u043E\u0438\u0442\u0441\u044F \u0440\u044F\u0434\u043E\u043C \u0441\u043E \u0441\u0442\u043E\u043B\u0438\u0446\u0435\u0439, \u0434\u0440\u0443\u0433\u043E\u0439 \u0444\u0435\u0440\u043C\u043E\u0439 \u0438\u043B\u0438 \u0442\u043E\u0440\u0433\u043E\u0432\u044B\u043C \u043F\u043E\u0441\u0430\u0434\u043E\u043C. \u0413\u0440\u0430\u043D\u0438\u0447\u0430 \u0441 \u0442\u043E\u0440\u0433\u043E\u0432\u044B\u043C \u043F\u043E\u0441\u0430\u0434\u043E\u043C, \u0434\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u043E \u0443\u0441\u0438\u043B\u0438\u0432\u0430\u0435\u0442 \u0435\u0433\u043E \u0434\u043E\u0445\u043E\u0434 \u043D\u0430 +2 \u043C\u043E\u043D\u0435\u0442\u044B."
  },
  ["TRADING_POST" /* TRADING_POST */]: {
    type: "TRADING_POST" /* TRADING_POST */,
    label: "\u0422\u043E\u0440\u0433\u043E\u0432\u044B\u0439 \u043F\u043E\u0441\u0430\u0434",
    shortLabel: "\u041F\u043E\u0441\u0430\u0434",
    strength: 0,
    defense: 0,
    cost: TRADING_POST_BASE_COST,
    costStep: TRADING_POST_COST_STEP,
    upkeep: 0,
    income: TRADING_POST_BASE_INCOME,
    visionRadius: 3,
    description: "\u041A\u0440\u0443\u043F\u043D\u044B\u0439 \u0442\u043E\u0440\u0433\u043E\u0432\u044B\u0439 \u0443\u0437\u0435\u043B \u043D\u0430 3 \u0441\u043C\u0435\u0436\u043D\u044B\u0445 \u0433\u0435\u043A\u0441\u0430\u0445 (\u0448\u0430\u0442\u0440\u044B \u0438 \u043A\u043E\u043B\u043E\u043A\u043E\u043B\u044C\u043D\u044F) \u2014 \u0443\u043B\u0443\u0447\u0448\u0435\u043D\u0438\u0435 \u0441\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u044E\u0449\u0435\u0439 \u0444\u0435\u0440\u043C\u044B. \u0414\u0430\u0451\u0442 +10 \u0437\u043E\u043B\u043E\u0442\u0430 \u0432 \u0445\u043E\u0434 \u0438 \u0434\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u043E +2 \u0437\u043E\u043B\u043E\u0442\u0430 \u0437\u0430 \u043A\u0430\u0436\u0434\u0443\u044E \u043E\u0431\u044B\u0447\u043D\u0443\u044E \u0444\u0435\u0440\u043C\u0443, \u0433\u0440\u0430\u043D\u0438\u0447\u0430\u0449\u0443\u044E \u0441 \u043F\u043E\u0441\u0430\u0434\u043E\u043C. \u041B\u0443\u0447\u0448\u0435 \u0441\u0442\u0440\u043E\u0438\u0442\u044C \u0432 \u0437\u0430\u0449\u0438\u0449\u0451\u043D\u043D\u043E\u043C \u0442\u044B\u043B\u0443 \u0438 \u043E\u043A\u0440\u0443\u0436\u0430\u0442\u044C \u0444\u0435\u0440\u043C\u0430\u043C\u0438."
  },
  ["TOWER" /* TOWER */]: {
    type: "TOWER" /* TOWER */,
    label: "\u0411\u0430\u0448\u043D\u044F",
    shortLabel: "\u0411\u0430\u0448\u043D\u044F",
    strength: 0,
    defense: 2,
    cost: 10,
    costStep: 3,
    upkeep: 1,
    income: 1,
    visionRadius: 3,
    description: "\u041D\u0430\u0434\u0451\u0436\u043D\u043E\u0435 \u0443\u043A\u0440\u0435\u043F\u043B\u0435\u043D\u0438\u0435, \u0434\u0430\u044E\u0449\u0435\u0435 \u0437\u0430\u0449\u0438\u0442\u0443 2 \u0441\u0432\u043E\u0435\u043C\u0443 \u0433\u0435\u043A\u0441\u0443 \u0438 \u0432\u0441\u0435\u043C 6 \u0441\u043E\u0441\u0435\u0434\u043D\u0438\u043C \u043A\u043B\u0435\u0442\u043A\u0430\u043C. \u041E\u0441\u0442\u0430\u043D\u0430\u0432\u043B\u0438\u0432\u0430\u0435\u0442 \u043A\u0440\u0435\u0441\u0442\u044C\u044F\u043D \u0438 \u043A\u043E\u043F\u0435\u0439\u0449\u0438\u043A\u043E\u0432, \u043F\u0440\u043E\u0431\u0438\u0432\u0430\u0435\u0442\u0441\u044F \u0431\u0430\u0440\u043E\u043D\u043E\u043C, \u0440\u044B\u0446\u0430\u0440\u0435\u043C \u0438\u043B\u0438 \u043A\u0430\u0442\u0430\u043F\u0443\u043B\u044C\u0442\u043E\u0439."
  },
  ["STRONG_TOWER" /* STRONG_TOWER */]: {
    type: "STRONG_TOWER" /* STRONG_TOWER */,
    label: "\u0426\u0438\u0442\u0430\u0434\u0435\u043B\u044C",
    shortLabel: "\u0426\u0438\u0442\u0430\u0434\u0435\u043B\u044C",
    strength: 0,
    defense: 3,
    cost: 24,
    costStep: 5,
    upkeep: 6,
    income: 1,
    visionRadius: 4,
    description: "\u041C\u043E\u0449\u043D\u0430\u044F \u043A\u0440\u0435\u043F\u043E\u0441\u0442\u044C, \u043E\u0431\u0435\u0441\u043F\u0435\u0447\u0438\u0432\u0430\u044E\u0449\u0430\u044F \u0437\u0430\u0449\u0438\u0442\u0443 3 \u0441\u0432\u043E\u0435\u043C\u0443 \u0433\u0435\u043A\u0441\u0443 \u0438 6 \u0441\u043E\u0441\u0435\u0434\u043D\u0438\u043C. \u041C\u043E\u0436\u043D\u043E \u0432\u043E\u0437\u0432\u0435\u0441\u0442\u0438 \u043F\u043E\u0432\u0435\u0440\u0445 \u043E\u0431\u044B\u0447\u043D\u043E\u0439 \u0431\u0430\u0448\u043D\u0438. \u041F\u0440\u043E\u0431\u0438\u0432\u0430\u0435\u0442\u0441\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u0440\u044B\u0446\u0430\u0440\u0435\u043C \u0438\u043B\u0438 \u0440\u0430\u0437\u0440\u0443\u0448\u0430\u0435\u0442\u0441\u044F \u043A\u0430\u0442\u0430\u043F\u0443\u043B\u044C\u0442\u043E\u0439."
  },
  ["BEACON" /* BEACON */]: {
    type: "BEACON" /* BEACON */,
    label: "\u0421\u0438\u0433\u043D\u0430\u043B\u044C\u043D\u044B\u0439 \u043C\u0430\u044F\u043A",
    shortLabel: "\u041C\u0430\u044F\u043A",
    strength: 0,
    defense: 0,
    cost: 10,
    costStep: 2,
    upkeep: 1,
    income: 1,
    visionRadius: 5,
    description: "\u0421\u0442\u0430\u0446\u0438\u043E\u043D\u0430\u0440\u043D\u0430\u044F \u0434\u043E\u0437\u043E\u0440\u043D\u0430\u044F \u0432\u044B\u0448\u043A\u0430, \u043F\u043E\u0441\u0442\u043E\u044F\u043D\u043D\u043E \u0440\u0430\u0441\u043A\u0440\u044B\u0432\u0430\u044E\u0449\u0430\u044F \u0442\u0443\u043C\u0430\u043D \u0432\u043E\u0439\u043D\u044B \u0432 \u0440\u0430\u0434\u0438\u0443\u0441\u0435 5 \u0433\u0435\u043A\u0441\u043E\u0432. \u041F\u043E\u043C\u043E\u0433\u0430\u0435\u0442 \u043A\u043E\u043D\u0442\u0440\u043E\u043B\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0433\u0440\u0430\u043D\u0438\u0446\u044B \u0438 \u043D\u0430\u0432\u043E\u0434\u0438\u0442\u044C \u043A\u0430\u0442\u0430\u043F\u0443\u043B\u044C\u0442\u044B \u043D\u0430 \u0446\u0435\u043B\u0438."
  },
  ["PEASANT" /* PEASANT */]: {
    type: "PEASANT" /* PEASANT */,
    label: "\u041A\u0440\u0435\u0441\u0442\u044C\u044F\u043D\u0438\u043D",
    shortLabel: "\u041A\u0440\u0435\u0441\u0442\u044C\u044F\u043D\u0438\u043D",
    strength: 1,
    defense: 1,
    cost: 6,
    costStep: 2,
    upkeep: 2,
    income: 1,
    visionRadius: 2,
    description: "\u0421\u0430\u043C\u044B\u0439 \u043F\u0440\u043E\u0441\u0442\u043E\u0439 \u044E\u043D\u0438\u0442: \u043F\u043E\u0437\u0432\u043E\u043B\u044F\u0435\u0442 \u043E\u0441\u0432\u0430\u0438\u0432\u0430\u0442\u044C \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u044B\u0435 \u0442\u0435\u0440\u0440\u0438\u0442\u043E\u0440\u0438\u0438 \u0438 \u0440\u0443\u0431\u0438\u0442\u044C \u043B\u0435\u0441 (+3 \u0437\u043E\u043B\u043E\u0442\u0430), \u043D\u043E \u043D\u0435 \u043C\u043E\u0436\u0435\u0442 \u043F\u043E\u0431\u043E\u0440\u043E\u0442\u044C \u0434\u0440\u0443\u0433\u0438\u0445 \u0432\u043E\u0438\u043D\u043E\u0432 \u0438 \u0443\u043A\u0440\u0435\u043F\u043B\u0435\u043D\u0438\u044F."
  },
  ["SPEARMAN" /* SPEARMAN */]: {
    type: "SPEARMAN" /* SPEARMAN */,
    label: "\u041A\u043E\u043F\u0435\u0439\u0449\u0438\u043A",
    shortLabel: "\u041A\u043E\u043F\u0435\u0439\u0449\u0438\u043A",
    strength: 2,
    defense: 2,
    cost: 14,
    costStep: 3,
    upkeep: 6,
    income: 1,
    visionRadius: 2,
    description: "\u0411\u0430\u0437\u043E\u0432\u044B\u0439 \u0431\u043E\u0435\u0432\u043E\u0439 \u043E\u0442\u0440\u044F\u0434. \u0423\u0432\u0435\u0440\u0435\u043D\u043D\u043E \u043F\u043E\u0431\u0435\u0436\u0434\u0430\u0435\u0442 \u043A\u0440\u0435\u0441\u0442\u044C\u044F\u043D, \u043F\u0440\u043E\u0431\u0438\u0432\u0430\u0435\u0442 \u0432\u0440\u0430\u0436\u0435\u0441\u043A\u0438\u0435 \u0441\u0442\u043E\u043B\u0438\u0446\u044B \u0438 \u043F\u0440\u0438\u043A\u0440\u044B\u0432\u0430\u0435\u0442 \u0441\u043E\u0441\u0435\u0434\u043D\u0438\u0435 \u043A\u043B\u0435\u0442\u043A\u0438 \u0437\u0430\u0449\u0438\u0442\u043E\u0439 2."
  },
  ["BARON" /* BARON */]: {
    type: "BARON" /* BARON */,
    label: "\u0411\u0430\u0440\u043E\u043D",
    shortLabel: "\u0411\u0430\u0440\u043E\u043D",
    strength: 3,
    defense: 3,
    cost: 22,
    costStep: 4,
    upkeep: 18,
    income: 1,
    visionRadius: 2,
    description: "\u0422\u044F\u0436\u0451\u043B\u044B\u0439 \u0432\u043E\u0438\u043D \u0441 \u0441\u0438\u043B\u043E\u0439 3. \u0428\u0442\u0443\u0440\u043C\u0443\u0435\u0442 \u0431\u0430\u0448\u043D\u0438 \u0438 \u043A\u043E\u043F\u0435\u0439\u0449\u0438\u043A\u043E\u0432, \u0437\u0430\u0449\u0438\u0449\u0430\u0435\u0442 \u043F\u0440\u0438\u043B\u0435\u0433\u0430\u044E\u0449\u0438\u0435 \u0433\u0435\u043A\u0441\u044B \u043D\u0430 \u0443\u0440\u043E\u0432\u043D\u0435 \u0446\u0438\u0442\u0430\u0434\u0435\u043B\u0438, \u043D\u043E \u0442\u0440\u0435\u0431\u0443\u0435\u0442 \u0437\u0430\u043C\u0435\u0442\u043D\u043E\u0433\u043E \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u043D\u0438\u044F."
  },
  ["KNIGHT" /* KNIGHT */]: {
    type: "KNIGHT" /* KNIGHT */,
    label: "\u0420\u044B\u0446\u0430\u0440\u044C",
    shortLabel: "\u0420\u044B\u0446\u0430\u0440\u044C",
    strength: 4,
    defense: 3,
    cost: 30,
    costStep: 5,
    upkeep: 36,
    income: 1,
    visionRadius: 2,
    description: "\u042D\u043B\u0438\u0442\u043D\u044B\u0439 \u0448\u0442\u0443\u0440\u043C\u043E\u0432\u043E\u0439 \u043E\u0442\u0440\u044F\u0434 \u0432\u044B\u0441\u0448\u0435\u0439 \u0441\u0438\u043B\u044B (4). \u0415\u0434\u0438\u043D\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439 \u043F\u0435\u0445\u043E\u0442\u043D\u044B\u0439 \u044E\u043D\u0438\u0442, \u0441\u043F\u043E\u0441\u043E\u0431\u043D\u044B\u0439 \u043D\u0430\u043F\u0440\u044F\u043C\u0443\u044E \u0441\u043E\u043A\u0440\u0443\u0448\u0438\u0442\u044C \u0446\u0438\u0442\u0430\u0434\u0435\u043B\u044C, \u0431\u0430\u0440\u043E\u043D\u0430 \u0438 \u0434\u0440\u0443\u0433\u043E\u0433\u043E \u0440\u044B\u0446\u0430\u0440\u044F."
  },
  ["CATAPULT" /* CATAPULT */]: {
    type: "CATAPULT" /* CATAPULT */,
    label: "\u041A\u0430\u0442\u0430\u043F\u0443\u043B\u044C\u0442\u0430",
    shortLabel: "\u041A\u0430\u0442\u0430\u043F\u0443\u043B\u044C\u0442\u0430",
    strength: 1,
    defense: 1,
    cost: 18,
    costStep: 4,
    upkeep: 6,
    income: 1,
    visionRadius: 3,
    description: "\u041F\u043E\u043B\u0435\u0432\u0430\u044F \u043E\u0441\u0430\u0434\u043D\u0430\u044F \u043C\u0430\u0448\u0438\u043D\u0430 (\u0434\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u044C 2\u20135 \u0433\u0435\u043A\u0441\u043E\u0432, \u0443\u0440\u043E\u043D 1). \u0421\u043D\u043E\u0441\u0438\u0442 \u0431\u0430\u0448\u043D\u0438, \u0444\u0435\u0440\u043C\u044B \u0438 \u043F\u043E\u0441\u0430\u0434\u044B, \u043F\u043E\u0432\u0440\u0435\u0436\u0434\u0430\u0435\u0442 \u0446\u0438\u0442\u0430\u0434\u0435\u043B\u0438 \u0438 \u043F\u043E\u043D\u0438\u0436\u0430\u0435\u0442 \u0440\u0430\u043D\u0433 \u043F\u0435\u0445\u043E\u0442\u044B. \u0412 \u0437\u043E\u043D\u0435 \u0420\u0435\u0433\u0435\u043D\u0435\u0440\u0430\u0442\u043E\u0440\u0430 \u043F\u043E\u043B\u0443\u0447\u0430\u0435\u0442 +1 \u043A \u0443\u0440\u043E\u043D\u0443 (\u0438\u0442\u043E\u0433\u043E 2). \u041C\u043E\u0436\u043D\u043E \u0443\u043B\u0443\u0447\u0448\u0438\u0442\u044C \u0434\u043E \u041E\u0441\u0430\u0434\u043D\u043E\u0433\u043E \u0442\u0440\u0435\u0431\u0443\u0448\u0435\u0442\u0430."
  },
  ["HEAVY_CATAPULT" /* HEAVY_CATAPULT */]: {
    type: "HEAVY_CATAPULT" /* HEAVY_CATAPULT */,
    label: "\u041E\u0441\u0430\u0434\u043D\u044B\u0439 \u0442\u0440\u0435\u0431\u0443\u0448\u0435\u0442",
    shortLabel: "\u0422\u0440\u0435\u0431\u0443\u0448\u0435\u0442",
    strength: 2,
    defense: 2,
    cost: 32,
    costStep: 8,
    upkeep: 22,
    income: 1,
    visionRadius: 4,
    description: "\u0421\u0442\u0430\u0446\u0438\u043E\u043D\u0430\u0440\u043D\u043E\u0435 \u0434\u0430\u043B\u044C\u043D\u043E\u0431\u043E\u0439\u043D\u043E\u0435 \u0443\u043B\u0443\u0447\u0448\u0435\u043D\u0438\u0435: \u0441\u0442\u0440\u043E\u0438\u0442\u0441\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u043E\u0432\u0435\u0440\u0445 \u0441\u0442\u043E\u044F\u0449\u0435\u0439 \u041A\u0430\u0442\u0430\u043F\u0443\u043B\u044C\u0442\u044B \u0438 \u043D\u0435 \u043C\u043E\u0436\u0435\u0442 \u043F\u0435\u0440\u0435\u0434\u0432\u0438\u0433\u0430\u0442\u044C\u0441\u044F. \u0411\u044C\u0451\u0442 \u043D\u0430 4\u201316 \u0433\u0435\u043A\u0441\u043E\u0432 (\u0441\u043B\u0435\u043F\u0430\u044F \u0437\u043E\u043D\u0430 3 \u0433\u0435\u043A\u0441\u0430) \u0441 \u0431\u0430\u0437\u043E\u0432\u044B\u043C \u0443\u0440\u043E\u043D\u043E\u043C 2 (\u0441\u0440\u0430\u0437\u0443 \u0440\u0430\u0437\u0440\u0443\u0448\u0430\u0435\u0442 \u0446\u0438\u0442\u0430\u0434\u0435\u043B\u044C \u0438 \u0441\u0431\u0438\u0432\u0430\u0435\u0442 2 \u0440\u0430\u043D\u0433\u0430 \u043F\u0435\u0445\u043E\u0442\u044B). \u0412 \u0437\u043E\u043D\u0435 \u0420\u0435\u0433\u0435\u043D\u0435\u0440\u0430\u0442\u043E\u0440\u0430 \u043F\u043E\u043B\u0443\u0447\u0430\u0435\u0442 +1 \u043A \u0443\u0440\u043E\u043D\u0443 (\u0438\u0442\u043E\u0433\u043E 3)."
  }
};
function isInfantryUnit(entity) {
  return entity === "PEASANT" /* PEASANT */ || entity === "SPEARMAN" /* SPEARMAN */ || entity === "BARON" /* BARON */ || entity === "KNIGHT" /* KNIGHT */;
}
function isCatapult(entity) {
  return entity === "CATAPULT" /* CATAPULT */ || entity === "HEAVY_CATAPULT" /* HEAVY_CATAPULT */;
}
function getCatapultRange(entity) {
  if (entity === "HEAVY_CATAPULT" /* HEAVY_CATAPULT */) {
    return { min: HEAVY_CATAPULT_MIN_RANGE, max: HEAVY_CATAPULT_RANGE };
  }
  return { min: CATAPULT_MIN_RANGE, max: CATAPULT_RANGE };
}
function getCatapultMoveSteps(entity) {
  if (entity === "HEAVY_CATAPULT" /* HEAVY_CATAPULT */) {
    return HEAVY_CATAPULT_MOVE_STEPS;
  }
  return CATAPULT_MOVE_STEPS;
}
function getCatapultBaseDamage(entity) {
  if (entity === "HEAVY_CATAPULT" /* HEAVY_CATAPULT */) {
    return 2;
  }
  return entity === "CATAPULT" /* CATAPULT */ ? 1 : 0;
}
var CATAPULT_AMMO_META = {
  ["STONE" /* STONE */]: {
    type: "STONE" /* STONE */,
    label: "\u041A\u0430\u043C\u0435\u043D\u044C",
    shortLabel: "\u041A\u0430\u043C\u0435\u043D\u044C",
    cost: 6,
    maxRange: 16,
    blastRadius: 0,
    durationTurns: 0,
    trebuchetOnly: false,
    description: "\u0422\u044F\u0436\u0451\u043B\u044B\u0439 \u043A\u0430\u043C\u0435\u043D\u043D\u044B\u0439 \u0441\u043D\u0430\u0440\u044F\u0434: \u043C\u0430\u043A\u0441\u0438\u043C\u0430\u043B\u044C\u043D\u0430\u044F \u0434\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u044C (\u0434\u043E 16 \u0433\u0435\u043A\u0441\u043E\u0432 \u0443 \u0442\u0440\u0435\u0431\u0443\u0448\u0435\u0442\u0430) \u0438 \u043F\u043E\u043B\u043D\u044B\u0439 \u0443\u0440\u043E\u043D \u043F\u043E \u043E\u0434\u043D\u043E\u0439 \u0446\u0435\u043B\u0438, \u0432\u043A\u043B\u044E\u0447\u0430\u044F \u0446\u0438\u0442\u0430\u0434\u0435\u043B\u0438 \u0438 \u0441\u0442\u043E\u043B\u0438\u0446\u044B."
  },
  ["ARROWS" /* ARROWS */]: {
    type: "ARROWS" /* ARROWS */,
    label: "\u0421\u0442\u0440\u0435\u043B\u044B",
    shortLabel: "\u0421\u0442\u0440\u0435\u043B\u044B",
    cost: 14,
    maxRange: 10,
    blastRadius: 2,
    durationTurns: 0,
    trebuchetOnly: false,
    description: "\u0417\u0430\u043B\u043F \u0441\u0442\u0440\u0435\u043B \u043F\u043E \u043E\u0431\u043B\u0430\u0441\u0442\u0438 \u0440\u0430\u0434\u0438\u0443\u0441\u043E\u043C 2 \u0433\u0435\u043A\u0441\u0430 (\u0434\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0434\u043E 10). \u0423\u0440\u043E\u043D \u0447\u0443\u0442\u044C \u043D\u0438\u0436\u0435 \u043A\u0430\u043C\u043D\u044F \u0438 \u043D\u0435 \u043F\u0440\u043E\u0431\u0438\u0432\u0430\u0435\u0442 \u043A\u0440\u0435\u043F\u043A\u0438\u0435 \u0446\u0438\u0442\u0430\u0434\u0435\u043B\u0438 \u2014 \u043E\u0442\u043B\u0438\u0447\u043D\u043E \u0431\u044C\u0451\u0442 \u043F\u043E \u043F\u0435\u0445\u043E\u0442\u0435 \u0438 \u0444\u0435\u0440\u043C\u0430\u043C."
  },
  ["FIRE" /* FIRE */]: {
    type: "FIRE" /* FIRE */,
    label: "\u041E\u0433\u043E\u043D\u044C",
    shortLabel: "\u041E\u0433\u043E\u043D\u044C",
    cost: 34,
    maxRange: 8,
    blastRadius: 3,
    durationTurns: 3,
    trebuchetOnly: true,
    description: "\u0417\u0430\u0436\u0438\u0433\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u0441\u043D\u0430\u0440\u044F\u0434 (\u0442\u043E\u043B\u044C\u043A\u043E \u0442\u0440\u0435\u0431\u0443\u0448\u0435\u0442, \u0434\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0434\u043E 8): \u043F\u043E\u0434\u0436\u0438\u0433\u0430\u0435\u0442 \u043E\u0431\u043B\u0430\u0441\u0442\u044C \u0440\u0430\u0434\u0438\u0443\u0441\u043E\u043C 3 \u0433\u0435\u043A\u0441\u0430 \u0438 \u043D\u0430\u043D\u043E\u0441\u0438\u0442 \u043F\u043E 1 \u0435\u0434. \u0443\u0440\u043E\u043D\u0430 \u043A\u0430\u0436\u0434\u044B\u0439 \u0445\u043E\u0434 \u043D\u0430 \u043F\u0440\u043E\u0442\u044F\u0436\u0435\u043D\u0438\u0438 3 \u0445\u043E\u0434\u043E\u0432."
  }
};
var FIRE_ZONE_TICK_DAMAGE = 1;
var FIRE_ZONE_TOWN_GOLD_LOSS = 8;
function getAvailableCatapultAmmo(entity) {
  if (entity === "HEAVY_CATAPULT" /* HEAVY_CATAPULT */) {
    return [
      "STONE" /* STONE */,
      "ARROWS" /* ARROWS */,
      "FIRE" /* FIRE */
    ];
  }
  if (entity === "CATAPULT" /* CATAPULT */) {
    return ["STONE" /* STONE */, "ARROWS" /* ARROWS */];
  }
  return [];
}
function isAmmoAllowedForEntity(entity, ammo) {
  if (!isCatapult(entity)) return false;
  if (CATAPULT_AMMO_META[ammo].trebuchetOnly) {
    return entity === "HEAVY_CATAPULT" /* HEAVY_CATAPULT */;
  }
  return true;
}
function getCatapultAmmoCost(ammo) {
  return CATAPULT_AMMO_META[ammo].cost;
}
function getCatapultAmmoBlastRadius(ammo) {
  return CATAPULT_AMMO_META[ammo].blastRadius;
}
function getCatapultAmmoRange(entity, ammo) {
  const base = getCatapultRange(entity);
  const ammoMax = CATAPULT_AMMO_META[ammo].maxRange;
  return { min: base.min, max: Math.min(base.max, ammoMax) };
}
function getEffectiveCatapultDamage(state, faction, entity, hexKeyForCheck) {
  const base = getCatapultBaseDamage(entity);
  if (base <= 0) return 0;
  return isHexInRegeneratorRadius(state, faction, hexKeyForCheck) ? base + CATAPULT_REGENERATOR_DAMAGE_BONUS : base;
}
function getEffectiveCatapultAmmoDamage(state, faction, entity, hexKeyForCheck, ammo) {
  if (ammo === "FIRE" /* FIRE */) {
    return FIRE_ZONE_TICK_DAMAGE;
  }
  const stoneDmg = getEffectiveCatapultDamage(
    state,
    faction,
    entity,
    hexKeyForCheck
  );
  if (ammo === "STONE" /* STONE */) {
    return stoneDmg;
  }
  if (entity === "HEAVY_CATAPULT" /* HEAVY_CATAPULT */) {
    return Math.max(1, stoneDmg - 1);
  }
  return 1;
}
function getCatapultTownGoldLoss(state, faction, entity, hexKeyForCheck, ammo = "STONE" /* STONE */) {
  if (ammo === "FIRE" /* FIRE */) {
    return FIRE_ZONE_TOWN_GOLD_LOSS;
  }
  const baseLoss = entity === "HEAVY_CATAPULT" /* HEAVY_CATAPULT */ ? HEAVY_CATAPULT_TOWN_GOLD_LOSS : CATAPULT_TOWN_GOLD_LOSS;
  let total = baseLoss;
  if (isHexInRegeneratorRadius(state, faction, hexKeyForCheck)) {
    const baseDmg = Math.max(1, getCatapultBaseDamage(entity));
    const boostedDmg = baseDmg + CATAPULT_REGENERATOR_DAMAGE_BONUS;
    total = Math.round(baseLoss * boostedDmg / baseDmg);
  }
  if (ammo === "ARROWS" /* ARROWS */) {
    return Math.max(4, Math.round(total * 0.5));
  }
  return total;
}
function isUnit(entity) {
  return isInfantryUnit(entity) || isCatapult(entity);
}
function isTree(entity) {
  return entity === "PINE" /* PINE */ || entity === "PALM" /* PALM */;
}
function isBuilding(entity) {
  return entity === "TOWN" /* TOWN */ || entity === "FARM" /* FARM */ || entity === "TRADING_POST" /* TRADING_POST */ || entity === "TOWER" /* TOWER */ || entity === "STRONG_TOWER" /* STRONG_TOWER */ || entity === "BEACON" /* BEACON */;
}
function isDemolishable(entity) {
  return entity === "FARM" /* FARM */ || entity === "TRADING_POST" /* TRADING_POST */ || entity === "TOWER" /* TOWER */ || entity === "STRONG_TOWER" /* STRONG_TOWER */ || entity === "BEACON" /* BEACON */;
}
function getUnitStrength(entity) {
  return ENTITY_META[entity].strength;
}
function getEntityDefense(entity) {
  return ENTITY_META[entity].defense;
}
function getEntityUpkeep(entity) {
  return ENTITY_META[entity].upkeep;
}
function getTradingPostClusterAt(state, key) {
  const clusters = state.tradingPosts;
  if (!clusters || clusters.length === 0) return null;
  for (const cluster of clusters) {
    if (cluster.hexKeys.includes(key)) {
      return cluster;
    }
  }
  return null;
}
function getProvinceTradingPosts(state, provinceId) {
  const province = state.provinces[provinceId];
  const clusters = state.tradingPosts;
  if (!province || !clusters || clusters.length === 0) return [];
  const hexSet = new Set(province.hexKeys);
  return clusters.filter(
    (c) => c.faction === province.faction && c.hexKeys.every(
      (k) => hexSet.has(k) && state.cells[k]?.entity === "TRADING_POST" /* TRADING_POST */
    )
  );
}
function getTradingPostTriangleCandidates(anchorKey) {
  const { q, r } = parseHexKey(anchorKey);
  const triangles = [];
  for (let i = 0; i < HEX_DIRECTIONS.length; i++) {
    const d1 = HEX_DIRECTIONS[i];
    const d2 = HEX_DIRECTIONS[(i + 1) % HEX_DIRECTIONS.length];
    triangles.push([
      anchorKey,
      hexKey(q + d1.q, r + d1.r),
      hexKey(q + d2.q, r + d2.r)
    ]);
  }
  return triangles;
}
function countTradingPostAdjacentFarms(state, faction, clusterHexKeys) {
  const clusterSet = new Set(clusterHexKeys);
  const countedFarms = /* @__PURE__ */ new Set();
  for (const key of clusterHexKeys) {
    for (const nk of getNeighborKeys(key)) {
      if (clusterSet.has(nk) || countedFarms.has(nk)) continue;
      const cell = state.cells[nk];
      if (cell && cell.faction === faction && cell.entity === "FARM" /* FARM */) {
        countedFarms.add(nk);
      }
    }
  }
  return countedFarms.size;
}
function isValidTradingPostTriangle(state, provinceId, hexKeys) {
  let hasFarm = false;
  for (const key of hexKeys) {
    const cell = state.cells[key];
    if (!cell || cell.provinceId !== provinceId) return false;
    if (cell.entity === "FARM" /* FARM */) {
      hasFarm = true;
    } else if (cell.entity !== "NONE" /* NONE */) {
      return false;
    }
  }
  return hasFarm;
}
function findBestTradingPostFootprint(state, provinceId, anchorKey) {
  const province = state.provinces[provinceId];
  if (!province) return null;
  const anchorCell = state.cells[anchorKey];
  if (!anchorCell || anchorCell.provinceId !== provinceId) return null;
  if (anchorCell.entity !== "NONE" /* NONE */ && anchorCell.entity !== "FARM" /* FARM */) {
    return null;
  }
  let best = null;
  let bestScore = -Infinity;
  let bestTieKey = "";
  for (const tri of getTradingPostTriangleCandidates(anchorKey)) {
    if (!isValidTradingPostTriangle(state, provinceId, tri)) continue;
    let replacedFarms = 0;
    let hostileExposure = 0;
    for (const k of tri) {
      if (state.cells[k]?.entity === "FARM" /* FARM */) replacedFarms++;
      const touchesEnemy = getNeighborKeys(k).some((nk) => {
        const n = state.cells[nk];
        return n && n.faction !== province.faction && n.faction !== 0 /* NEUTRAL */;
      });
      if (touchesEnemy) hostileExposure++;
    }
    const adjOutsideFarms = countTradingPostAdjacentFarms(
      state,
      province.faction,
      tri
    );
    const netGain = TRADING_POST_BASE_INCOME + adjOutsideFarms * TRADING_POST_FARM_SYNERGY - replacedFarms * FARM_INCOME;
    const score = netGain * 10 - hostileExposure * 6 - replacedFarms * 2;
    const tieKey = [...tri].sort().join("|");
    if (score > bestScore || score === bestScore && (!best || tieKey < bestTieKey)) {
      bestScore = score;
      bestTieKey = tieKey;
      best = tri;
    }
  }
  return best;
}
function countEntityTypeInProvince(state, provinceId, entity) {
  const province = state.provinces[provinceId];
  if (!province) return 0;
  if (entity === "TRADING_POST" /* TRADING_POST */) {
    return getProvinceTradingPosts(state, provinceId).length;
  }
  let count = 0;
  for (const key of province.hexKeys) {
    if (state.cells[key]?.entity === entity) {
      count++;
    }
  }
  return count;
}
function getPurchaseCost(entity, existingOfTypeInProvince) {
  const meta = ENTITY_META[entity];
  return meta.cost + Math.max(0, existingOfTypeInProvince) * meta.costStep;
}
function getProvincePurchaseCost(state, provinceId, entity) {
  const existing = countEntityTypeInProvince(state, provinceId, entity);
  return getPurchaseCost(entity, existing);
}
function getDemolishRefund(entity, existingOfTypeInProvince) {
  if (!isDemolishable(entity)) return 0;
  const meta = ENTITY_META[entity];
  const lastBuiltCost = meta.cost + Math.max(0, existingOfTypeInProvince - 1) * meta.costStep;
  return Math.max(1, Math.floor(lastBuiltCost * DEMOLISH_REFUND_RATE));
}
function isHexInRegeneratorRadius(state, faction, key) {
  const regs = state.regenerators;
  if (!regs || regs.length === 0) return false;
  const targetCoord = parseHexKey(key);
  for (const reg of regs) {
    if (reg.faction !== faction || reg.turnsRemaining <= 0) continue;
    if (hexDistance(parseHexKey(reg.centerKey), targetCoord) <= reg.radius) {
      return true;
    }
  }
  return false;
}
function getEffectiveUnitStrength(state, faction, entity, hexKeyForCheck) {
  const base = getUnitStrength(entity);
  if (base <= 0) return 0;
  if (isHexInRegeneratorRadius(state, faction, hexKeyForCheck)) {
    return base + REGENERATOR_STRENGTH_BONUS;
  }
  return base;
}
function getUnitByStrength(strength) {
  switch (strength) {
    case 1:
      return "PEASANT" /* PEASANT */;
    case 2:
      return "SPEARMAN" /* SPEARMAN */;
    case 3:
      return "BARON" /* BARON */;
    case 4:
      return "KNIGHT" /* KNIGHT */;
    default:
      return null;
  }
}
function getMergedUnitType(first, second) {
  if (!isInfantryUnit(first) || !isInfantryUnit(second)) {
    return null;
  }
  const combined = getUnitStrength(first) + getUnitStrength(second);
  return combined <= 4 ? getUnitByStrength(combined) : null;
}
function getHexProtection(state, targetKey) {
  const cell = state.cells[targetKey];
  if (!cell || cell.faction === 0 /* NEUTRAL */ || state.factions[cell.faction]?.isEliminated) {
    return 0;
  }
  let maxDefense = getEntityDefense(cell.entity);
  for (const neighborKey of getNeighborKeys(targetKey)) {
    const neighbor = state.cells[neighborKey];
    if (neighbor && neighbor.faction === cell.faction) {
      const def = getEntityDefense(neighbor.entity);
      if (def > maxDefense) {
        maxDefense = def;
      }
    }
  }
  return maxDefense;
}
function getTreeSpawnMultiplier(rate) {
  switch (rate) {
    case "NONE" /* NONE */:
      return 0;
    case "LOW" /* LOW */:
      return 0.45;
    case "NORMAL" /* NORMAL */:
      return 1;
    case "HIGH" /* HIGH */:
      return 2;
  }
}
function getRelationKey(a, b) {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}
function getRelation(state, a, b) {
  if (a === b) return "FRIEND" /* FRIEND */;
  if (a === 0 /* NEUTRAL */ || b === 0 /* NEUTRAL */) {
    return "WAR" /* WAR */;
  }
  if (!state.config.diplomacyEnabled) {
    return "WAR" /* WAR */;
  }
  return state.diplomacy.relations[getRelationKey(a, b)] ?? "NEUTRAL" /* NEUTRAL */;
}
function canAttackFaction(state, attacker, defender) {
  if (attacker === defender) return false;
  if (defender === 0 /* NEUTRAL */) return true;
  if (state.factions[defender]?.isEliminated) return true;
  if (!state.config.diplomacyEnabled) return true;
  return getRelation(state, attacker, defender) === "WAR" /* WAR */;
}
function isProtectedCountryCell(state, attackerFaction, cell) {
  if (cell.faction === attackerFaction) return false;
  if (cell.faction === 0 /* NEUTRAL */) return false;
  if (state.factions[cell.faction]?.isEliminated) return false;
  return !canAttackFaction(state, attackerFaction, cell.faction);
}
function computeVisibleHexes(state, viewerFaction) {
  const allKeys = Object.keys(state.cells);
  if (!state.config.fogOfWar) {
    return new Set(allKeys);
  }
  const visible = /* @__PURE__ */ new Set();
  const visionSources = [];
  for (const cell of Object.values(state.cells)) {
    const sharesVision = cell.faction === viewerFaction || cell.faction !== 0 /* NEUTRAL */ && !state.factions[cell.faction]?.isEliminated && state.config.diplomacyEnabled && getRelation(state, viewerFaction, cell.faction) === "FRIEND" /* FRIEND */;
    if (!sharesVision) continue;
    visible.add(cell.key);
    const radius = ENTITY_META[cell.entity].visionRadius;
    visionSources.push({ q: cell.q, r: cell.r, radius });
  }
  for (const flare of state.flares) {
    if (flare.turnsRemaining <= 0) continue;
    const coord = parseHexKey(flare.centerKey);
    visionSources.push({ q: coord.q, r: coord.r, radius: flare.radius });
  }
  for (const src of visionSources) {
    const rad = src.radius;
    for (let dq = -rad; dq <= rad; dq++) {
      const rMin = Math.max(-rad, -dq - rad);
      const rMax = Math.min(rad, -dq + rad);
      for (let dr = rMin; dr <= rMax; dr++) {
        const k = hexKey(src.q + dq, src.r + dr);
        if (state.cells[k]) {
          visible.add(k);
        }
      }
    }
  }
  return visible;
}
function getSubsidyProvinceId(state, faction) {
  const provs = Object.values(state.provinces).filter((p) => p.faction === faction).sort((a, b) => {
    if (b.money !== a.money) return b.money - a.money;
    if (b.hexKeys.length !== a.hexKeys.length) {
      return b.hexKeys.length - a.hexKeys.length;
    }
    return a.id.localeCompare(b.id);
  });
  return provs[0]?.id ?? null;
}
function getActiveSubsidiesForFaction(state, faction) {
  const incoming = [];
  const outgoing = [];
  let incomingTotal = 0;
  let outgoingTotal = 0;
  if (!state.diplomacy?.subsidies || state.diplomacy.subsidies.length === 0) {
    return { incoming, outgoing, incomingTotal, outgoingTotal };
  }
  for (const sub of state.diplomacy.subsidies) {
    if (sub.turnsRemaining <= 0 || sub.amountPerTurn <= 0) continue;
    if (sub.fromFaction !== faction && sub.toFaction !== faction) continue;
    const fromInfo = state.factions[sub.fromFaction];
    const toInfo = state.factions[sub.toFaction];
    if (!fromInfo || fromInfo.isEliminated || !toInfo || toInfo.isEliminated) {
      continue;
    }
    if (getRelation(state, sub.fromFaction, sub.toFaction) === "WAR" /* WAR */) {
      continue;
    }
    if (sub.toFaction === faction) {
      incoming.push(sub);
      incomingTotal += sub.amountPerTurn;
    }
    if (sub.fromFaction === faction) {
      outgoing.push(sub);
      outgoingTotal += sub.amountPerTurn;
    }
  }
  return { incoming, outgoing, incomingTotal, outgoingTotal };
}

// src/domain/ai/aiStrategy.ts
function getTrustKey(actor, target) {
  return `${actor}->${target}`;
}
function getRichestProvinceForFaction(state, faction) {
  const id = getSubsidyProvinceId(state, faction);
  return id ? state.provinces[id] ?? null : null;
}
function computeBorderGraph(state) {
  const borders = /* @__PURE__ */ new Map();
  for (const cell of Object.values(state.cells)) {
    if (cell.faction === 0 /* NEUTRAL */) continue;
    for (const nk of getNeighborKeys(cell.key)) {
      const n = state.cells[nk];
      if (!n || n.faction === 0 /* NEUTRAL */ || n.faction === cell.faction) {
        continue;
      }
      let set = borders.get(cell.faction);
      if (!set) {
        set = /* @__PURE__ */ new Set();
        borders.set(cell.faction, set);
      }
      set.add(n.faction);
    }
  }
  return borders;
}
function evaluateWorldPower(state) {
  const livingFactions = state.turnOrder.filter(
    (f) => state.factions[f] && !state.factions[f].isEliminated
  );
  const provinceCounts = /* @__PURE__ */ new Map();
  const farmCounts = /* @__PURE__ */ new Map();
  const grossIncomeByFaction = /* @__PURE__ */ new Map();
  const upkeepByFaction = /* @__PURE__ */ new Map();
  const militaryByFaction = /* @__PURE__ */ new Map();
  for (const f of livingFactions) {
    provinceCounts.set(f, 0);
    farmCounts.set(f, 0);
    grossIncomeByFaction.set(f, 0);
    upkeepByFaction.set(f, 0);
    militaryByFaction.set(f, 0);
  }
  for (const prov of Object.values(state.provinces)) {
    const f = prov.faction;
    if (!provinceCounts.has(f)) continue;
    provinceCounts.set(f, (provinceCounts.get(f) ?? 0) + 1);
    farmCounts.set(f, (farmCounts.get(f) ?? 0) + prov.farmCount);
    grossIncomeByFaction.set(
      f,
      (grossIncomeByFaction.get(f) ?? 0) + prov.income
    );
    upkeepByFaction.set(f, (upkeepByFaction.get(f) ?? 0) + prov.upkeep);
  }
  for (const cell of Object.values(state.cells)) {
    const f = cell.faction;
    if (f === 0 /* NEUTRAL */ || !militaryByFaction.has(f)) continue;
    let mil = 0;
    if (isUnit(cell.entity)) {
      mil = cell.entity === "HEAVY_CATAPULT" /* HEAVY_CATAPULT */ ? 5.8 : cell.entity === "CATAPULT" /* CATAPULT */ ? 3.6 : getUnitStrength(cell.entity) * 1.45;
    } else if (cell.entity === "STRONG_TOWER" /* STRONG_TOWER */) {
      mil = 2.6;
    } else if (cell.entity === "TOWER" /* TOWER */) {
      mil = 1.4;
    }
    if (mil > 0) {
      militaryByFaction.set(f, (militaryByFaction.get(f) ?? 0) + mil);
    }
  }
  let totalWorldHexes = 0;
  let totalWorldGrossIncome = 0;
  let totalWorldNetIncome = 0;
  for (const f of livingFactions) {
    const info = state.factions[f];
    totalWorldHexes += info.hexCount;
    totalWorldGrossIncome += Math.max(0, grossIncomeByFaction.get(f) ?? 0);
    totalWorldNetIncome += info.totalNetIncome;
  }
  const rawProfiles = [];
  for (const f of livingFactions) {
    const info = state.factions[f];
    const gross = grossIncomeByFaction.get(f) ?? 0;
    const upkeep = upkeepByFaction.get(f) ?? 0;
    const mil = militaryByFaction.get(f) ?? 0;
    const hist = state.incomeHistory[f] ?? [info.totalNetIncome];
    const recent = hist.slice(-5);
    const avgRecentIncome = recent.reduce((sum, v) => sum + v, 0) / Math.max(1, recent.length);
    const incomeTrend = recent.length >= 2 ? recent[recent.length - 1] - recent[0] : 0;
    const globalIncomeShare = totalWorldGrossIncome > 0 ? Math.max(0, gross) / totalWorldGrossIncome : 1 / Math.max(1, livingFactions.length);
    const globalHexShare = totalWorldHexes > 0 ? info.hexCount / totalWorldHexes : 1 / Math.max(1, livingFactions.length);
    let friendCount = 0;
    let warCount = 0;
    for (const other of livingFactions) {
      if (other === f) continue;
      const rel = getRelation(state, f, other);
      if (rel === "FRIEND" /* FRIEND */) friendCount++;
      else if (rel === "WAR" /* WAR */) warCount++;
    }
    const friendsNeededToWin = Math.max(
      0,
      livingFactions.length - 1 - friendCount
    );
    const powerScore = Math.max(
      1,
      info.hexCount * 2.2 + gross * 2.8 + Math.max(-18, info.totalNetIncome) * 2.3 + Math.max(-10, Math.min(18, incomeTrend)) * 1.4 + Math.min(180, info.totalMoney) * 0.42 + mil * 2.9
    );
    rawProfiles.push({
      factionId: f,
      hexCount: info.hexCount,
      provinceCount: provinceCounts.get(f) ?? 0,
      farmCount: farmCounts.get(f) ?? 0,
      totalMoney: info.totalMoney,
      totalGrossIncome: gross,
      totalUpkeep: upkeep,
      totalNetIncome: info.totalNetIncome,
      avgRecentIncome,
      incomeTrend,
      militaryScore: mil,
      globalIncomeShare,
      globalHexShare,
      powerScore,
      friendCount,
      warCount,
      friendsNeededToWin
    });
  }
  rawProfiles.sort((a, b) => b.powerScore - a.powerScore);
  const avgPowerScore = rawProfiles.reduce((s, p) => s + p.powerScore, 0) / Math.max(1, rawProfiles.length);
  const avgNetIncome = rawProfiles.reduce((s, p) => s + p.totalNetIncome, 0) / Math.max(1, rawProfiles.length);
  const secondPower = rawProfiles[1]?.powerScore ?? avgPowerScore;
  const profiles = {};
  const ranked = [];
  let hegemonFaction = null;
  let diplomaticFrontrunner = null;
  let smallestFriendsNeeded = 999;
  for (let i = 0; i < rawProfiles.length; i++) {
    const raw = rawProfiles[i];
    const rank = i + 1;
    const isHegemon = livingFactions.length >= 3 && state.turn >= 4 && (raw.globalIncomeShare >= 0.36 || raw.globalHexShare >= 0.38 || rank === 1 && raw.powerScore >= secondPower * 1.38);
    let tier = "MID";
    if (isHegemon) {
      tier = "HEGEMON";
      if (hegemonFaction === null) hegemonFaction = raw.factionId;
    } else if (rank === 1 || raw.powerScore >= avgPowerScore * 1.18) {
      tier = "STRONG";
    } else if (raw.powerScore <= avgPowerScore * 0.72) {
      tier = "WEAK";
    }
    const isDiplomaticThreat = state.config.diplomacyEnabled && livingFactions.length >= 3 && raw.friendCount >= 1 && raw.friendsNeededToWin <= 2;
    if (isDiplomaticThreat && (raw.friendsNeededToWin < smallestFriendsNeeded || raw.friendsNeededToWin === smallestFriendsNeeded && diplomaticFrontrunner !== null && raw.powerScore > (profiles[diplomaticFrontrunner]?.powerScore ?? 0))) {
      smallestFriendsNeeded = raw.friendsNeededToWin;
      diplomaticFrontrunner = raw.factionId;
    }
    const profile = {
      ...raw,
      rank,
      tier,
      isDiplomaticThreat
    };
    profiles[raw.factionId] = profile;
    ranked.push(profile);
  }
  return {
    livingFactions,
    profiles,
    ranked,
    totalWorldHexes,
    totalWorldGrossIncome,
    totalWorldNetIncome,
    avgPowerScore,
    avgNetIncome,
    hegemonFaction,
    diplomaticFrontrunner
  };
}
function getPairTrust(state, aiFaction, other) {
  const relKey = getRelationKey(aiFaction, other);
  const pair = state.diplomacy.pairMemory?.[relKey];
  const trustLog = state.diplomacy.trustLog ?? {};
  const direct = trustLog[getTrustKey(other, aiFaction)];
  let globalBetrayals = 0;
  let globalSubsidiesBroken = 0;
  const prefix = `${other}->`;
  for (const [k, rec] of Object.entries(trustLog)) {
    if (k.startsWith(prefix)) {
      globalBetrayals += rec.betrayals;
      globalSubsidiesBroken += rec.subsidiesBroken;
    }
  }
  const pastFriendshipTurns = pair?.pastFriendshipTurns ?? 0;
  const friendshipsCompleted = pair?.friendshipsCompleted ?? 0;
  const warsFought = pair?.warsFought ?? 0;
  const lastWarEndedTurn = pair?.lastWarEndedTurn ?? -99;
  const dealsAccepted = pair?.dealsAccepted ?? 0;
  const betrayalsAgainstMe = direct?.betrayals ?? 0;
  const subsidiesBrokenAgainstMe = direct?.subsidiesBroken ?? 0;
  const rejectedDeals = direct?.rejectedDeals ?? 0;
  const giftsGiven = direct?.giftsGiven ?? 0;
  const otherMarked = (state.diplomacy.blackMarks[other] ?? 0) > 0;
  let trustScore = 0;
  trustScore += Math.min(24, friendshipsCompleted * 12);
  trustScore += Math.min(18, pastFriendshipTurns * 0.55);
  trustScore += Math.min(10, dealsAccepted * 2.5);
  trustScore += Math.min(12, giftsGiven * 0.35);
  trustScore -= betrayalsAgainstMe * 48;
  trustScore -= Math.max(0, globalBetrayals - betrayalsAgainstMe) * 14;
  trustScore -= subsidiesBrokenAgainstMe * 24;
  trustScore -= Math.max(0, globalSubsidiesBroken - subsidiesBrokenAgainstMe) * 6;
  trustScore -= Math.min(12, warsFought * 3);
  trustScore -= Math.min(8, rejectedDeals * 2);
  if (otherMarked) trustScore -= 16;
  return {
    trustScore,
    pastFriendshipTurns,
    friendshipsCompleted,
    betrayalsAgainstMe,
    globalBetrayals,
    subsidiesBrokenAgainstMe,
    globalSubsidiesBroken,
    warsFought,
    lastWarEndedTurn,
    dealsAccepted,
    rejectedDeals,
    giftsGiven
  };
}
function assessAiNeeds(state, aiFaction, world) {
  const ai = world.profiles[aiFaction];
  const factionBorders = computeBorderGraph(state);
  const borderingFactions = factionBorders.get(aiFaction) ?? /* @__PURE__ */ new Set();
  const neutralNeighbors = /* @__PURE__ */ new Set();
  for (const cell of Object.values(state.cells)) {
    if (cell.faction !== aiFaction) continue;
    for (const nk of getNeighborKeys(cell.key)) {
      if (state.cells[nk]?.faction === 0 /* NEUTRAL */) {
        neutralNeighbors.add(nk);
      }
    }
  }
  const neutralFrontierCount = neutralNeighbors.size;
  const activeWars = world.livingFactions.filter(
    (f) => f !== aiFaction && getRelation(state, aiFaction, f) === "WAR" /* WAR */
  );
  const aiProvs = Object.values(state.provinces).filter(
    (p) => p.faction === aiFaction
  );
  const isBankruptRisk = aiProvs.some(
    (p) => p.money + p.netIncome < 2 || p.netIncome < 0 && p.money < 12
  );
  const cashUrgency = !ai ? 0.5 : isBankruptRisk ? 1 : ai.totalMoney < 14 ? 0.8 : ai.totalMoney < 28 ? 0.45 : ai.totalMoney > 65 ? 0.08 : 0.22;
  const incomeRatio = ai && world.avgNetIncome > 2 ? ai.totalNetIncome / Math.max(4, world.avgNetIncome) : 1;
  const incomeUrgency = !ai ? 0.5 : ai.totalNetIncome <= 0 ? 1 : incomeRatio < 0.65 ? 0.82 : incomeRatio < 0.92 ? 0.48 : 0.15;
  let totalEnemyPower = 0;
  let primaryEnemy = null;
  let maxEnemyThreat = -1;
  for (const enemy of activeWars) {
    const ep = world.profiles[enemy];
    if (!ep) continue;
    const borderWeight = borderingFactions.has(enemy) ? 1.25 : 0.7;
    const threat = ep.powerScore * borderWeight;
    totalEnemyPower += ep.powerScore;
    if (threat > maxEnemyThreat) {
      maxEnemyThreat = threat;
      primaryEnemy = enemy;
    }
  }
  const aiPower = ai?.powerScore ?? 10;
  const warLoadRatio = totalEnemyPower / Math.max(1, aiPower);
  const peaceUrgency = activeWars.length === 0 ? 0 : Math.min(
    1,
    Math.max(
      0,
      (warLoadRatio - 0.85) * 0.75 + (activeWars.length >= 2 ? 0.32 : 0) + (isBankruptRisk ? 0.25 : 0)
    )
  );
  const allyUrgency = activeWars.length === 0 ? world.hegemonFaction && world.hegemonFaction !== aiFaction ? 0.42 : 0.1 : Math.min(
    1,
    Math.max(
      0.25,
      (warLoadRatio - 0.7) * 0.7 + (activeWars.length >= 2 ? 0.3 : 0)
    )
  );
  const landUrgency = !ai ? 0.4 : ai.globalHexShare < 0.8 / Math.max(2, world.livingFactions.length) ? 0.78 : 0.32;
  const isFinanciallyStrong = Boolean(
    ai && !isBankruptRisk && ai.totalMoney >= 35 && ai.totalNetIncome >= Math.max(8, world.avgNetIncome * 0.95)
  );
  return {
    cashUrgency,
    incomeUrgency,
    peaceUrgency,
    allyUrgency,
    landUrgency,
    isFinanciallyStrong,
    isBankruptRisk,
    primaryEnemy,
    activeWars,
    neutralFrontierCount,
    borderingFactions,
    factionBorders
  };
}
function computeFriendshipNetDesireForAi(state, aiFaction, partner, duration, world, needs, trust) {
  const ai = world.profiles[aiFaction];
  const them = world.profiles[partner];
  if (!ai || !them) return -10;
  const difficulty = state.config.difficulty;
  const powerRatio = them.powerScore / Math.max(1, ai.powerScore);
  const incomeRatio = them.totalGrossIncome / Math.max(1, ai.totalGrossIncome);
  const isBordering = needs.borderingFactions.has(partner);
  const rel = getRelation(state, aiFaction, partner);
  let desire = 0;
  if (powerRatio < 0.72) {
    desire -= 24 + Math.round((0.72 - powerRatio) * 28);
  } else if (powerRatio < 0.95) {
    desire -= 12;
  } else if (powerRatio <= 1.35) {
    desire -= 4;
  } else {
    desire += Math.min(18, Math.round((powerRatio - 1.1) * 18));
  }
  if (incomeRatio < 0.7) {
    desire -= 6;
  } else if (them.globalIncomeShare >= 0.34) {
    desire -= difficulty === "EASY" /* EASY */ ? 4 : 16;
  }
  if (isBordering && needs.activeWars.length > 0 && rel !== "WAR" /* WAR */) {
    desire += 10 + Math.round(needs.peaceUrgency * 10);
  } else if (!isBordering && needs.activeWars.length === 0) {
    desire -= 10;
  }
  if (rel === "WAR" /* WAR */) {
    if (powerRatio < 0.85) {
      desire -= 24;
    } else if (powerRatio > 1.15 || needs.peaceUrgency > 0.5) {
      desire += 12;
    } else {
      desire -= 8;
    }
  }
  if (trust.betrayalsAgainstMe > 0) {
    desire -= trust.betrayalsAgainstMe * 44;
  } else if (trust.friendshipsCompleted > 0 || trust.pastFriendshipTurns >= 10) {
    desire += Math.min(
      14,
      trust.friendshipsCompleted * 6 + Math.floor(trust.pastFriendshipTurns / 6)
    );
  }
  if (trust.subsidiesBrokenAgainstMe > 0) {
    desire -= trust.subsidiesBrokenAgainstMe * 14;
  }
  if ((state.diplomacy.blackMarks[partner] ?? 0) > 0) {
    desire -= 16;
  }
  if (them.friendsNeededToWin <= 2 && world.livingFactions.length >= 3) {
    desire -= difficulty === "HARD" /* HARD */ ? 55 : difficulty === "BALANCED" /* BALANCED */ ? 38 : 20;
  } else if (them.friendCount >= Math.max(2, Math.floor((world.livingFactions.length - 1) * 0.5))) {
    desire -= difficulty === "HARD" /* HARD */ ? 16 : 9;
  }
  const durFactor = Math.max(0.75, Math.min(1.4, duration / 15));
  if (desire < 0) {
    desire = Math.round(desire * durFactor);
  }
  if (difficulty === "HARD" /* HARD */) {
    desire -= 6;
  } else if (difficulty === "EASY" /* EASY */) {
    desire += 7;
  }
  return desire;
}
function evaluateResourceSideForAi(state, side, giver, receiver, isAiReceiving, world, needs, trust) {
  const aiFaction = isAiReceiving ? receiver : giver;
  const partner = isAiReceiving ? giver : receiver;
  const ai = world.profiles[aiFaction];
  const them = world.profiles[partner];
  const difficulty = state.config.difficulty;
  switch (side.type) {
    case "NOTHING" /* NOTHING */:
    case "FRIENDSHIP" /* FRIENDSHIP */:
      return 0;
    case "MONEY" /* MONEY */: {
      if (side.amount <= 0) return 0;
      if (isAiReceiving) {
        const mult = 0.85 + needs.cashUrgency * 0.72;
        return side.amount * mult;
      }
      const aiProv = getRichestProvinceForFaction(state, aiFaction);
      const treasury = aiProv?.money ?? 0;
      const drainRatio = treasury > 0 ? side.amount / treasury : 2;
      const painMult = 1.05 + needs.cashUrgency * 0.85 + (drainRatio > 0.55 ? (drainRatio - 0.55) * 1.1 : 0);
      return side.amount * painMult;
    }
    case "SUBSIDY" /* SUBSIDY */: {
      const dur = Math.max(3, Math.min(25, side.duration ?? 10));
      if (side.amount <= 0) return 0;
      const rawTotal = side.amount * dur;
      if (isAiReceiving) {
        let reliability = 0.66;
        if (trust.subsidiesBrokenAgainstMe > 0) {
          reliability *= Math.pow(0.45, trust.subsidiesBrokenAgainstMe);
        }
        if (trust.betrayalsAgainstMe > 0) {
          reliability *= 0.35;
        }
        if (them && them.totalNetIncome < side.amount) {
          reliability *= them.totalNetIncome <= 0 ? 0.52 : 0.78;
        }
        const lengthDecay = dur > 14 ? 0.86 : 1;
        const needMult = 0.9 + needs.incomeUrgency * 0.58;
        return rawTotal * reliability * lengthDecay * needMult;
      }
      const aiNet = ai?.totalNetIncome ?? 0;
      let burdenMult = 0.78 + needs.incomeUrgency * 0.65;
      if (aiNet - side.amount < 1) {
        burdenMult += 1.2;
      }
      if (difficulty === "HARD" /* HARD */) {
        burdenMult += 0.12;
      }
      return rawTotal * burdenMult;
    }
    case "LAND" /* LAND */: {
      const keys = side.hexKeys ?? [];
      const cnt = keys.length > 0 ? keys.length : side.amount;
      if (cnt <= 0) return 0;
      if (isAiReceiving) {
        let value = 0;
        if (keys.length > 0) {
          for (const k of keys) {
            const cell = state.cells[k];
            const bordersAi = getNeighborKeys(k).some(
              (nk) => state.cells[nk]?.faction === aiFaction
            );
            const cleanBonus = cell?.entity === "NONE" /* NONE */ ? 3 : 0;
            value += (bordersAi ? 19 : 11) + cleanBonus;
          }
        } else {
          value = cnt * (15 + needs.landUrgency * 6);
        }
        return value;
      }
      const powerPenalty = them && ai && them.powerScore > ai.powerScore ? 1.35 : 1.08;
      return cnt * 21 * powerPenalty;
    }
    case "END_WAR" /* END_WAR */: {
      if (getRelation(state, aiFaction, partner) !== "WAR" /* WAR */) {
        return 0;
      }
      const ratio = (them?.powerScore ?? 10) / Math.max(1, ai?.powerScore ?? 10);
      if (isAiReceiving) {
        if (ratio > 1.15 || needs.peaceUrgency > 0.45) {
          return 18 + Math.round(needs.peaceUrgency * 22);
        }
        return 6;
      }
      if (ratio < 0.75) {
        return 36 + Math.round((0.75 - ratio) * 35);
      }
      if (ratio < 1.05 && needs.peaceUrgency < 0.35) {
        return 22;
      }
      if (needs.peaceUrgency >= 0.55 || ratio > 1.25) {
        return 4;
      }
      return 14;
    }
    case "DECLARE_WAR" /* DECLARE_WAR */: {
      const warTarget = side.warTargetFaction;
      if (warTarget === void 0 || warTarget === giver) return 0;
      const targetProfile = world.profiles[warTarget];
      if (isAiReceiving) {
        if (getRelation(state, partner, warTarget) === "WAR" /* WAR */) {
          return 0;
        }
        const partnerBordersTarget = needs.factionBorders.get(partner)?.has(warTarget) ?? false;
        const isMyEnemy = getRelation(state, aiFaction, warTarget) === "WAR" /* WAR */;
        const isHegemon = world.hegemonFaction === warTarget;
        const isDipThreat = Boolean(targetProfile?.isDiplomaticThreat);
        if (isMyEnemy) {
          const base = partnerBordersTarget ? 38 : 20;
          const strengthBonus = Math.min(
            24,
            Math.round(
              (them?.powerScore ?? 10) / Math.max(1, targetProfile?.powerScore ?? 10) * 14
            )
          );
          return (base + strengthBonus) * (0.85 + needs.allyUrgency * 0.55);
        }
        if (isDipThreat || isHegemon) {
          return partnerBordersTarget ? 32 : 16;
        }
        return 4;
      }
      const relWithTarget = getRelation(state, aiFaction, warTarget);
      if (relWithTarget === "WAR" /* WAR */) return 0;
      if (relWithTarget === "FRIEND" /* FRIEND */) {
        if (targetProfile?.isDiplomaticThreat && targetProfile.friendsNeededToWin <= 1) {
          return 25;
        }
        return 120;
      }
      const targetTrust = getPairTrust(state, aiFaction, warTarget);
      const targetPowerRatio = (targetProfile?.powerScore ?? 10) / Math.max(1, ai?.powerScore ?? 10);
      const aiBordersTarget = needs.borderingFactions.has(warTarget);
      let warCost = 20;
      if (aiBordersTarget) {
        warCost += Math.round(targetPowerRatio * 20);
      } else {
        warCost += 10;
      }
      if (needs.activeWars.length >= 1) {
        warCost += 18 * needs.activeWars.length;
      }
      if (targetTrust.friendshipsCompleted > 0 && targetTrust.betrayalsAgainstMe === 0) {
        warCost += 16;
      }
      if (targetProfile?.isDiplomaticThreat || world.hegemonFaction === warTarget) {
        warCost = Math.max(8, warCost - 18);
      }
      if (targetTrust.betrayalsAgainstMe > 0) {
        warCost = Math.max(6, warCost - 16);
      }
      return warCost;
    }
    case "REMOVE_BLACK_MARK" /* REMOVE_BLACK_MARK */: {
      const aiMarkedByPartner = state.diplomacy.blackMarkPairs.some(
        (p) => p.turnsRemaining > 0 && p.issuer === partner && p.target === aiFaction
      );
      if (isAiReceiving) {
        return aiMarkedByPartner ? 22 : 6;
      }
      const partnerMarkedByAi = state.diplomacy.blackMarkPairs.some(
        (p) => p.turnsRemaining > 0 && p.issuer === aiFaction && p.target === partner
      );
      if (!partnerMarkedByAi) return 8;
      if (trust.betrayalsAgainstMe > 0) return 38;
      return 20;
    }
  }
}
function evaluateIncomingExchangeForAi(state, aiFaction, proposer, offer, helpers) {
  const world = evaluateWorldPower(state);
  const needs = assessAiNeeds(state, aiFaction, world);
  const trust = getPairTrust(state, aiFaction, proposer);
  const aiProfile = world.profiles[aiFaction];
  const proposerProfile = world.profiles[proposer];
  const difficulty = state.config.difficulty;
  if (!aiProfile || !proposerProfile) {
    return { accepts: false, reason: "\u0443\u0441\u043B\u043E\u0432\u0438\u044F \u043D\u0435\u0432\u044B\u0433\u043E\u0434\u043D\u044B", netScore: -100 };
  }
  if (offer.targetGives.type === "MONEY" /* MONEY */) {
    const aiProv = getRichestProvinceForFaction(state, aiFaction);
    if (!aiProv || aiProv.money < offer.targetGives.amount) {
      return { accepts: false, reason: "\u043D\u0435\u0434\u043E\u0441\u0442\u0430\u0442\u043E\u0447\u043D\u043E \u0437\u043E\u043B\u043E\u0442\u0430", netScore: -100 };
    }
  } else if (offer.targetGives.type === "LAND" /* LAND */) {
    if (offer.targetGives.hexKeys && offer.targetGives.hexKeys.length > 0) {
      const allValid = offer.targetGives.hexKeys.every(
        (k) => helpers.isFreeTransferableHex(state, aiFaction, k)
      );
      if (!allValid) {
        return { accepts: false, reason: "\u043D\u0435\u0434\u043E\u0441\u0442\u0430\u0442\u043E\u0447\u043D\u043E \u0437\u0435\u043C\u0435\u043B\u044C", netScore: -100 };
      }
    } else {
      const avail = helpers.getTransferableFreeHexes(state, aiFaction, proposer);
      if (avail.length < offer.targetGives.amount) {
        return { accepts: false, reason: "\u043D\u0435\u0434\u043E\u0441\u0442\u0430\u0442\u043E\u0447\u043D\u043E \u0437\u0435\u043C\u0435\u043B\u044C", netScore: -100 };
      }
    }
  } else if (offer.targetGives.type === "SUBSIDY" /* SUBSIDY */) {
    if (offer.targetGives.amount > Math.max(2, aiProfile.totalNetIncome + 1) && needs.cashUrgency > 0.5) {
      return { accepts: false, reason: "\u0441\u043B\u0438\u0448\u043A\u043E\u043C \u0432\u044B\u0441\u043E\u043A\u0438\u0435 \u0434\u043E\u0442\u0430\u0446\u0438\u0438", netScore: -100 };
    }
  }
  const involvesFriendship = offer.targetGives.type === "FRIENDSHIP" /* FRIENDSHIP */ || offer.proposerGives.type === "FRIENDSHIP" /* FRIENDSHIP */;
  const isEmptyFriendshipForFriendship = offer.targetGives.type === "FRIENDSHIP" /* FRIENDSHIP */ && offer.proposerGives.type === "FRIENDSHIP" /* FRIENDSHIP */;
  if (involvesFriendship && world.livingFactions.length >= 2) {
    const aiWouldWinInstead = aiProfile.friendsNeededToWin <= 1;
    if (!aiWouldWinInstead && proposerProfile.friendsNeededToWin <= 1) {
      return {
        accepts: false,
        reason: "\u043D\u0435 \u0434\u043E\u043F\u0443\u0441\u0442\u0438\u0442 \u0434\u0438\u043F\u043B\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u043E\u0439 \u043F\u043E\u0431\u0435\u0434\u044B",
        netScore: -999
      };
    }
    if (!aiWouldWinInstead && world.livingFactions.length >= 3 && proposerProfile.friendsNeededToWin === 2 && (difficulty === "HARD" /* HARD */ || proposerProfile.tier === "HEGEMON" || isEmptyFriendshipForFriendship)) {
      return {
        accepts: false,
        reason: "\u043E\u043F\u0430\u0441\u0430\u0435\u0442\u0441\u044F \u0432\u0430\u0448\u0435\u0439 \u0434\u0438\u043F\u043B\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u043E\u0439 \u043F\u043E\u0431\u0435\u0434\u044B",
        netScore: -120
      };
    }
  }
  if (isEmptyFriendshipForFriendship) {
    const dur = Math.max(
      offer.targetGives.duration ?? 15,
      offer.proposerGives.duration ?? 15
    );
    const desire = computeFriendshipNetDesireForAi(
      state,
      aiFaction,
      proposer,
      dur,
      world,
      needs,
      trust
    );
    const threshold = difficulty === "HARD" /* HARD */ ? 14 : difficulty === "BALANCED" /* BALANCED */ ? 8 : 0;
    if (desire < threshold) {
      return {
        accepts: false,
        reason: trust.betrayalsAgainstMe > 0 ? "\u043F\u043E\u043C\u043D\u0438\u0442 \u0432\u0430\u0448\u0435 \u043F\u0440\u0435\u0434\u0430\u0442\u0435\u043B\u044C\u0441\u0442\u0432\u043E" : "\u043D\u0443\u0436\u043D\u044B \u0440\u0435\u0441\u0443\u0440\u0441\u044B \u0438\u043B\u0438 \u0440\u0435\u0430\u043B\u044C\u043D\u0430\u044F \u0432\u044B\u0433\u043E\u0434\u0430",
        netScore: desire - threshold
      };
    }
  }
  let friendshipDelta = 0;
  if (involvesFriendship) {
    const dur = Math.max(
      offer.targetGives.type === "FRIENDSHIP" /* FRIENDSHIP */ ? offer.targetGives.duration ?? 15 : 0,
      offer.proposerGives.type === "FRIENDSHIP" /* FRIENDSHIP */ ? offer.proposerGives.duration ?? 15 : 0
    );
    friendshipDelta = computeFriendshipNetDesireForAi(
      state,
      aiFaction,
      proposer,
      dur || 15,
      world,
      needs,
      trust
    );
  }
  const receivesResourceValue = evaluateResourceSideForAi(
    state,
    offer.proposerGives,
    proposer,
    aiFaction,
    true,
    world,
    needs,
    trust
  );
  const givesResourceValue = evaluateResourceSideForAi(
    state,
    offer.targetGives,
    aiFaction,
    proposer,
    false,
    world,
    needs,
    trust
  );
  if (offer.targetGives.type === "NOTHING" /* NOTHING */ && offer.proposerGives.type !== "FRIENDSHIP" /* FRIENDSHIP */) {
    return { accepts: true, netScore: receivesResourceValue };
  }
  const trustBonus = Math.max(-24, Math.min(10, trust.trustScore * 0.25));
  const difficultyMargin = difficulty === "HARD" /* HARD */ ? 4 : difficulty === "BALANCED" /* BALANCED */ ? 1 : -3;
  const netScore = receivesResourceValue - givesResourceValue + friendshipDelta + trustBonus - difficultyMargin;
  if (netScore >= 0) {
    return { accepts: true, netScore };
  }
  const reason = trust.betrayalsAgainstMe > 0 ? "\u043F\u043E\u043C\u043D\u0438\u0442 \u0432\u0430\u0448\u0435 \u043F\u0440\u0435\u0434\u0430\u0442\u0435\u043B\u044C\u0441\u0442\u0432\u043E" : trust.subsidiesBrokenAgainstMe > 0 && offer.proposerGives.type === "SUBSIDY" /* SUBSIDY */ ? "\u043D\u0435 \u0434\u043E\u0432\u0435\u0440\u044F\u0435\u0442 \u0432\u0430\u0448\u0438\u043C \u0434\u043E\u0442\u0430\u0446\u0438\u044F\u043C" : involvesFriendship && receivesResourceValue < 1 ? "\u043D\u0443\u0436\u043D\u044B \u0440\u0435\u0441\u0443\u0440\u0441\u044B \u0437\u0430 \u0441\u043E\u044E\u0437" : "\u0443\u0441\u043B\u043E\u0432\u0438\u044F \u043D\u0435\u0432\u044B\u0433\u043E\u0434\u043D\u044B";
  return { accepts: false, reason, netScore };
}
function planAiDiplomaticActions(state, aiFaction, helpers) {
  const intents = [];
  if (!state.config.diplomacyEnabled) return intents;
  const world = evaluateWorldPower(state);
  const ai = world.profiles[aiFaction];
  if (!ai) return intents;
  const needs = assessAiNeeds(state, aiFaction, world);
  const difficulty = state.config.difficulty;
  const richestProv = getRichestProvinceForFaction(state, aiFaction);
  const livingOthers = world.livingFactions.filter((f) => f !== aiFaction);
  if (livingOthers.length === 0) return intents;
  const hasPendingWith = (other) => state.diplomacy.messages.some(
    (m) => (m.fromFaction === aiFaction && m.toFaction === other || m.fromFaction === other && m.toFaction === aiFaction) && m.status === "PENDING" /* PENDING */
  );
  const hasRecentDiplomacyWith = (other, cooldownTurns = 4) => state.diplomacy.messages.some(
    (m) => state.turn - m.turn < cooldownTurns && (m.fromFaction === aiFaction && m.toFaction === other || m.fromFaction === other && m.toFaction === aiFaction)
  );
  for (const sub of state.diplomacy.subsidies) {
    if (sub.fromFaction !== aiFaction || sub.turnsRemaining <= 0) continue;
    const recipient = world.profiles[sub.toFaction];
    const shouldBreak = needs.isBankruptRisk && ai.totalNetIncome < 0 || ai.totalNetIncome < -2 && ai.totalMoney < 14 || Boolean(
      recipient && difficulty !== "EASY" /* EASY */ && (recipient.isDiplomaticThreat || recipient.tier === "HEGEMON" && recipient.powerScore > ai.powerScore * 1.45)
    );
    if (shouldBreak) {
      intents.push({ kind: "CANCEL_SUBSIDY", subsidyId: sub.id });
      break;
    }
  }
  if (world.diplomaticFrontrunner !== null && world.diplomaticFrontrunner !== aiFaction) {
    const threatId = world.diplomaticFrontrunner;
    const threat = world.profiles[threatId];
    const rel = getRelation(state, aiFaction, threatId);
    if (threat) {
      if (richestProv && richestProv.money >= BLACK_MARK_COST + 6 && !helpers.hasBlackMarkBetween(state, aiFaction, threatId) && rel !== "FRIEND" /* FRIEND */) {
        intents.push({
          kind: "BLACK_MARK",
          target: threatId,
          provinceId: richestProv.id
        });
        return intents;
      }
      if (rel === "NEUTRAL" /* NEUTRAL */ && (threat.friendsNeededToWin <= 1 || threat.friendsNeededToWin === 2 && difficulty !== "EASY" /* EASY */ && needs.borderingFactions.has(threatId))) {
        intents.push({ kind: "DECLARE_WAR", target: threatId });
        return intents;
      }
      if (rel === "FRIEND" /* FRIEND */ && threat.friendsNeededToWin <= 1 && difficulty !== "EASY" /* EASY */) {
        intents.push({ kind: "DECLARE_WAR", target: threatId });
        return intents;
      }
      if (richestProv && richestProv.money >= 16) {
        const hireCandidate = livingOthers.find((cand) => {
          if (cand === threatId || hasPendingWith(cand) || hasRecentDiplomacyWith(cand, 3)) {
            return false;
          }
          return getRelation(state, aiFaction, cand) !== "WAR" /* WAR */ && getRelation(state, cand, threatId) === "NEUTRAL" /* NEUTRAL */ && (needs.factionBorders.get(cand)?.has(threatId) ?? false);
        });
        if (hireCandidate !== void 0) {
          const payment = Math.min(24, Math.max(10, Math.floor(richestProv.money * 0.45)));
          intents.push({
            kind: "PROPOSE_EXCHANGE",
            target: hireCandidate,
            provinceId: richestProv.id,
            offer: {
              targetGives: {
                type: "DECLARE_WAR" /* DECLARE_WAR */,
                amount: 0,
                warTargetFaction: threatId
              },
              proposerGives: { type: "MONEY" /* MONEY */, amount: payment }
            }
          });
          return intents;
        }
      }
    }
  }
  if (state.turn >= 4 && needs.peaceUrgency >= 0.42) {
    const sortedEnemies = [...needs.activeWars].sort(
      (a, b) => (world.profiles[b]?.powerScore ?? 0) - (world.profiles[a]?.powerScore ?? 0)
    );
    for (const enemy of sortedEnemies) {
      const ep = world.profiles[enemy];
      if (!ep || hasPendingWith(enemy) || hasRecentDiplomacyWith(enemy, 3)) {
        continue;
      }
      if (ep.powerScore > ai.powerScore * 1.18 || needs.activeWars.length >= 2 && ep.powerScore >= ai.powerScore * 0.9) {
        const offerGold = richestProv ? Math.min(28, Math.floor(richestProv.money * 0.48)) : 0;
        const subsidyAmt = Math.max(2, Math.min(8, Math.floor(Math.max(4, ai.totalNetIncome) * 0.38)));
        intents.push({
          kind: "PROPOSE_EXCHANGE",
          target: enemy,
          provinceId: richestProv?.id,
          offer: {
            targetGives: { type: "END_WAR" /* END_WAR */, amount: 0 },
            proposerGives: offerGold >= 8 ? { type: "MONEY" /* MONEY */, amount: offerGold } : { type: "SUBSIDY" /* SUBSIDY */, amount: subsidyAmt, duration: 6 }
          }
        });
        return intents;
      }
    }
  }
  if (state.turn >= 4 && world.hegemonFaction !== null && world.hegemonFaction !== aiFaction) {
    const hegemon = world.hegemonFaction;
    const relWithHegemon = getRelation(state, aiFaction, hegemon);
    if (relWithHegemon === "WAR" /* WAR */ && richestProv && richestProv.money >= BLACK_MARK_COST + 10 && !helpers.hasBlackMarkBetween(state, aiFaction, hegemon)) {
      intents.push({
        kind: "BLACK_MARK",
        target: hegemon,
        provinceId: richestProv.id
      });
      return intents;
    }
    if (relWithHegemon === "WAR" /* WAR */ && richestProv && (richestProv.money >= 14 || ai.totalNetIncome >= 6)) {
      const partner = livingOthers.filter((cand) => {
        if (cand === hegemon || hasPendingWith(cand) || hasRecentDiplomacyWith(cand, 4)) {
          return false;
        }
        return getRelation(state, aiFaction, cand) !== "WAR" /* WAR */ && getRelation(state, cand, hegemon) === "NEUTRAL" /* NEUTRAL */ && (needs.factionBorders.get(cand)?.has(hegemon) ?? false);
      }).sort(
        (a, b) => (world.profiles[b]?.powerScore ?? 0) - (world.profiles[a]?.powerScore ?? 0)
      )[0];
      if (partner !== void 0) {
        const payment = Math.min(24, Math.floor(richestProv.money * 0.42));
        const subAmt = Math.max(3, Math.min(7, Math.floor(ai.totalNetIncome * 0.35)));
        intents.push({
          kind: "PROPOSE_EXCHANGE",
          target: partner,
          provinceId: richestProv.id,
          offer: {
            targetGives: {
              type: "DECLARE_WAR" /* DECLARE_WAR */,
              amount: 0,
              warTargetFaction: hegemon
            },
            proposerGives: payment >= 10 ? { type: "MONEY" /* MONEY */, amount: payment } : { type: "SUBSIDY" /* SUBSIDY */, amount: subAmt, duration: 6 }
          }
        });
        return intents;
      }
    }
  }
  if (state.turn >= 2 && livingOthers.length >= 2) {
    const maxAiFriends = Math.max(1, Math.floor(livingOthers.length / 2));
    if (needs.primaryEnemy !== null && needs.allyUrgency >= 0.45 && richestProv && richestProv.money >= 15) {
      const primaryEnemy = needs.primaryEnemy;
      const recruit = livingOthers.filter((cand) => {
        if (cand === primaryEnemy || hasPendingWith(cand) || hasRecentDiplomacyWith(cand, 4)) {
          return false;
        }
        const trust = getPairTrust(state, aiFaction, cand);
        return trust.betrayalsAgainstMe === 0 && getRelation(state, aiFaction, cand) !== "WAR" /* WAR */ && getRelation(state, cand, primaryEnemy) === "NEUTRAL" /* NEUTRAL */ && (needs.factionBorders.get(cand)?.has(primaryEnemy) ?? false);
      }).sort(
        (a, b) => (world.profiles[b]?.powerScore ?? 0) - (world.profiles[a]?.powerScore ?? 0)
      )[0];
      if (recruit !== void 0) {
        const payment = Math.min(20, Math.max(10, Math.floor(richestProv.money * 0.38)));
        intents.push({
          kind: "PROPOSE_EXCHANGE",
          target: recruit,
          provinceId: richestProv.id,
          offer: {
            targetGives: {
              type: "DECLARE_WAR" /* DECLARE_WAR */,
              amount: 0,
              warTargetFaction: primaryEnemy
            },
            proposerGives: { type: "MONEY" /* MONEY */, amount: payment }
          }
        });
        return intents;
      }
    }
    if (ai.friendCount < maxAiFriends) {
      const neutralCandidates = livingOthers.filter((other) => {
        const op = world.profiles[other];
        if (!op || hasPendingWith(other) || hasRecentDiplomacyWith(other, 4)) {
          return false;
        }
        if (getRelation(state, aiFaction, other) !== "NEUTRAL" /* NEUTRAL */) {
          return false;
        }
        if (!helpers.canFormFriendship(state, aiFaction, other).allowed) {
          return false;
        }
        if (op.friendsNeededToWin <= 2 && ai.friendsNeededToWin > 1) {
          return false;
        }
        const trust = getPairTrust(state, aiFaction, other);
        if (trust.betrayalsAgainstMe > 0) return false;
        return true;
      }).sort((a, b) => {
        const aBorder = needs.borderingFactions.has(a) ? 15 : 0;
        const bBorder = needs.borderingFactions.has(b) ? 15 : 0;
        const aTrust = getPairTrust(state, aiFaction, a).trustScore;
        const bTrust = getPairTrust(state, aiFaction, b).trustScore;
        return bBorder + bTrust - (aBorder + aTrust);
      });
      for (const other of neutralCandidates) {
        const op = world.profiles[other];
        const trust = getPairTrust(state, aiFaction, other);
        const isBordering = needs.borderingFactions.has(other);
        const powerRatio = op.powerScore / Math.max(1, ai.powerScore);
        const dur = trust.friendshipsCompleted > 0 ? 15 : 12;
        if ((needs.cashUrgency >= 0.65 || needs.incomeUrgency >= 0.65) && isBordering && (op.totalMoney >= 18 || op.totalNetIncome >= 6) && powerRatio <= 1.25) {
          const askSubsidy = op.totalNetIncome >= 7 && trust.subsidiesBrokenAgainstMe === 0;
          const subAmt = Math.max(3, Math.min(8, Math.floor(op.totalNetIncome * 0.35)));
          const goldAmt = Math.max(10, Math.min(28, Math.floor(op.totalMoney * 0.42)));
          intents.push({
            kind: "PROPOSE_EXCHANGE",
            target: other,
            provinceId: richestProv?.id,
            offer: {
              proposerGives: {
                type: "FRIENDSHIP" /* FRIENDSHIP */,
                amount: 0,
                duration: dur
              },
              targetGives: askSubsidy ? { type: "SUBSIDY" /* SUBSIDY */, amount: subAmt, duration: 8 } : { type: "MONEY" /* MONEY */, amount: goldAmt }
            }
          });
          return intents;
        }
        if (isBordering && needs.activeWars.length > 0 && powerRatio >= 0.85 && richestProv && (richestProv.money >= 12 || ai.totalNetIncome >= 5)) {
          const offerGold = Math.min(22, Math.max(8, Math.floor(richestProv.money * 0.35)));
          const offerSub = Math.max(2, Math.min(6, Math.floor(ai.totalNetIncome * 0.32)));
          intents.push({
            kind: "PROPOSE_EXCHANGE",
            target: other,
            provinceId: richestProv.id,
            offer: {
              targetGives: {
                type: "FRIENDSHIP" /* FRIENDSHIP */,
                amount: 0,
                duration: dur
              },
              proposerGives: offerGold >= 10 ? { type: "MONEY" /* MONEY */, amount: offerGold } : { type: "SUBSIDY" /* SUBSIDY */, amount: offerSub, duration: 7 }
            }
          });
          return intents;
        }
        if (isBordering && state.turn >= 3 && powerRatio <= 0.78 && (needs.activeWars.length > 0 || needs.borderingFactions.size >= 2) && (op.totalNetIncome >= 4 || op.totalMoney >= 14)) {
          const tributeSub = Math.max(2, Math.min(7, Math.floor(Math.max(4, op.totalNetIncome) * 0.35)));
          intents.push({
            kind: "PROPOSE_EXCHANGE",
            target: other,
            provinceId: richestProv?.id,
            offer: {
              proposerGives: {
                type: "FRIENDSHIP" /* FRIENDSHIP */,
                amount: 0,
                duration: dur
              },
              targetGives: op.totalNetIncome >= 5 ? { type: "SUBSIDY" /* SUBSIDY */, amount: tributeSub, duration: 8 } : {
                type: "MONEY" /* MONEY */,
                amount: Math.min(20, Math.max(8, Math.floor(op.totalMoney * 0.4)))
              }
            }
          });
          return intents;
        }
        if (isBordering && needs.activeWars.length === 0 && needs.borderingFactions.size >= 2 && needs.neutralFrontierCount <= 3 && state.turn >= 4 && powerRatio >= 0.88 && richestProv && (richestProv.money >= 18 || ai.totalNetIncome >= 8) && (state.turn + aiFaction + other) % 2 === 0) {
          const offerGold = Math.min(24, Math.max(10, Math.floor(richestProv.money * 0.32)));
          const offerSub = Math.max(3, Math.min(6, Math.floor(ai.totalNetIncome * 0.25)));
          intents.push({
            kind: "PROPOSE_EXCHANGE",
            target: other,
            provinceId: richestProv.id,
            offer: {
              targetGives: {
                type: "FRIENDSHIP" /* FRIENDSHIP */,
                amount: 0,
                duration: dur
              },
              proposerGives: offerGold >= 12 ? { type: "MONEY" /* MONEY */, amount: offerGold } : { type: "SUBSIDY" /* SUBSIDY */, amount: offerSub, duration: 7 }
            }
          });
          return intents;
        }
        if (trust.friendshipsCompleted >= 1 && trust.pastFriendshipTurns >= 10 && state.turn - trust.lastWarEndedTurn >= 6 && (state.turn + aiFaction + other) % 3 === 0) {
          if (op.totalMoney >= ai.totalMoney + 10 && op.totalMoney >= 16) {
            intents.push({
              kind: "PROPOSE_EXCHANGE",
              target: other,
              provinceId: richestProv?.id,
              offer: {
                proposerGives: {
                  type: "FRIENDSHIP" /* FRIENDSHIP */,
                  amount: 0,
                  duration: 15
                },
                targetGives: {
                  type: "MONEY" /* MONEY */,
                  amount: Math.min(18, Math.max(8, Math.floor(op.totalMoney * 0.3)))
                }
              }
            });
            return intents;
          }
          if (richestProv && richestProv.money >= 14) {
            intents.push({
              kind: "PROPOSE_EXCHANGE",
              target: other,
              provinceId: richestProv.id,
              offer: {
                targetGives: {
                  type: "FRIENDSHIP" /* FRIENDSHIP */,
                  amount: 0,
                  duration: 15
                },
                proposerGives: {
                  type: "MONEY" /* MONEY */,
                  amount: Math.min(16, Math.max(8, Math.floor(richestProv.money * 0.28)))
                }
              }
            });
            return intents;
          }
        }
      }
    }
    if (state.turn >= 5 && needs.isFinanciallyStrong && richestProv && richestProv.money >= 36) {
      for (const friend of livingOthers) {
        if (getRelation(state, aiFaction, friend) !== "FRIEND" /* FRIEND */ || hasPendingWith(friend) || hasRecentDiplomacyWith(friend, 6)) {
          continue;
        }
        const fp = world.profiles[friend];
        if (!fp || fp.powerScore > ai.powerScore * 0.95) continue;
        const freeHexes = helpers.getTransferableFreeHexes(state, friend, aiFaction).filter(
          (k) => getNeighborKeys(k).some((nk) => state.cells[nk]?.faction === aiFaction)
        );
        if (freeHexes.length >= 1) {
          const wantKeys = freeHexes.slice(0, Math.min(2, freeHexes.length));
          const offerGold = Math.min(
            richestProv.money - 12,
            wantKeys.length * 18
          );
          if (offerGold >= wantKeys.length * 15) {
            intents.push({
              kind: "PROPOSE_EXCHANGE",
              target: friend,
              provinceId: richestProv.id,
              offer: {
                targetGives: {
                  type: "LAND" /* LAND */,
                  amount: wantKeys.length,
                  hexKeys: wantKeys
                },
                proposerGives: { type: "MONEY" /* MONEY */, amount: offerGold }
              }
            });
            return intents;
          }
        }
      }
    }
  }
  if (state.turn >= 2 && !needs.isBankruptRisk) {
    let bestTarget = null;
    const shareThreatLine = Math.max(0.28, 1.12 / Math.max(2, world.livingFactions.length));
    for (const other of needs.borderingFactions) {
      const op = world.profiles[other];
      if (!op || hasPendingWith(other)) continue;
      if (getRelation(state, aiFaction, other) !== "NEUTRAL" /* NEUTRAL */) {
        continue;
      }
      const trust = getPairTrust(state, aiFaction, other);
      if (state.turn - trust.lastWarEndedTurn < 5) continue;
      const powerRatio = ai.powerScore / Math.max(1, op.powerScore);
      const otherMarked = (state.diplomacy.blackMarks[other] ?? 0) > 0;
      const canHandleFront = needs.activeWars.length === 0 || needs.activeWars.length === 1 && powerRatio >= (difficulty === "HARD" /* HARD */ ? 1.28 : 1.48);
      if (!canHandleFront && !otherMarked && !op.isDiplomaticThreat) continue;
      let warScore = 0;
      if (powerRatio >= 1.25) warScore += 28 + Math.min(20, (powerRatio - 1.25) * 20);
      else if (powerRatio >= 0.95) warScore += 14;
      else if (powerRatio < 0.72) warScore -= 24;
      if (needs.neutralFrontierCount === 0) warScore += 12;
      else if (needs.neutralFrontierCount <= 2) warScore += 7;
      if (needs.activeWars.length === 0 && state.turn >= 5 && ai.totalNetIncome >= 10 && ai.totalMoney >= 18) {
        warScore += 6;
      }
      if (op.totalNetIncome <= 2) warScore += 10;
      if (op.globalIncomeShare >= shareThreatLine && difficulty !== "EASY" /* EASY */) {
        warScore += 7;
      }
      if (op.tier === "HEGEMON" && op.warCount >= 1) warScore += 22;
      if (op.isDiplomaticThreat) warScore += 32;
      if (otherMarked) warScore += 20;
      if (trust.betrayalsAgainstMe > 0) warScore += 35;
      if (trust.subsidiesBrokenAgainstMe > 0) warScore += 14;
      if (trust.friendshipsCompleted > 0 && trust.betrayalsAgainstMe === 0) {
        warScore -= 18;
      }
      if (op.warCount >= 1) warScore += 14;
      const threshold = difficulty === "HARD" /* HARD */ ? 16 : difficulty === "BALANCED" /* BALANCED */ ? 20 : 26;
      if (warScore >= threshold && (!bestTarget || warScore > bestTarget.score)) {
        bestTarget = { faction: other, score: warScore };
      }
    }
    if (bestTarget) {
      intents.push({ kind: "DECLARE_WAR", target: bestTarget.faction });
    }
  }
  return intents;
}

// src/domain/game/diplomacyService.ts
var SUBSIDY_DURATION_TURNS = 10;
var MIN_SUBSIDY_DURATION = 3;
var MAX_SUBSIDY_DURATION = 25;
var DEFAULT_FRIENDSHIP_DURATION = 15;
var MIN_FRIENDSHIP_DURATION = 5;
var MAX_FRIENDSHIP_DURATION = 30;
function createInitialDiplomacy(turnOrder, diplomacyEnabled) {
  const relations = {};
  const friendshipTurns = {};
  const blackMarks = {};
  const pendingNotices = {};
  for (const f of turnOrder) {
    blackMarks[f] = 0;
    pendingNotices[f] = [];
  }
  for (let i = 0; i < turnOrder.length; i++) {
    for (let j = i + 1; j < turnOrder.length; j++) {
      const key = getRelationKey(turnOrder[i], turnOrder[j]);
      relations[key] = diplomacyEnabled ? "NEUTRAL" /* NEUTRAL */ : "WAR" /* WAR */;
    }
  }
  return {
    relations,
    friendshipTurns,
    blackMarks,
    blackMarkPairs: [],
    subsidies: [],
    messages: [],
    pendingNotices,
    pairMemory: {},
    trustLog: {},
    nextMessageId: 1,
    nextSubsidyId: 1,
    nextNoticeId: 1
  };
}
function ensurePairMemory(state, a, b) {
  if (!state.diplomacy.pairMemory) {
    state.diplomacy.pairMemory = {};
  }
  const key = getRelationKey(a, b);
  let rec = state.diplomacy.pairMemory[key];
  if (!rec) {
    rec = {
      pastFriendshipTurns: 0,
      friendshipsCompleted: 0,
      warsFought: 0,
      lastWarEndedTurn: -99,
      dealsAccepted: 0
    };
    state.diplomacy.pairMemory[key] = rec;
  }
  return rec;
}
function ensureTrustRecord(state, actor, target) {
  if (!state.diplomacy.trustLog) {
    state.diplomacy.trustLog = {};
  }
  const key = getTrustKey(actor, target);
  let rec = state.diplomacy.trustLog[key];
  if (!rec) {
    rec = {
      betrayals: 0,
      subsidiesBroken: 0,
      rejectedDeals: 0,
      giftsGiven: 0
    };
    state.diplomacy.trustLog[key] = rec;
  }
  return rec;
}
function getRichestProvince(state, faction) {
  const id = getSubsidyProvinceId(state, faction);
  return id ? state.provinces[id] ?? null : null;
}
function syncBlackMarkCounters(state) {
  for (const fId of state.turnOrder) {
    state.diplomacy.blackMarks[fId] = 0;
  }
  for (const pair of state.diplomacy.blackMarkPairs) {
    if (pair.turnsRemaining <= 0) continue;
    state.diplomacy.blackMarks[pair.target] = Math.max(
      state.diplomacy.blackMarks[pair.target] ?? 0,
      pair.turnsRemaining
    );
  }
}
function hasBlackMarkBetween(state, a, b) {
  return state.diplomacy.blackMarkPairs.some(
    (p) => p.turnsRemaining > 0 && (p.issuer === a && p.target === b || p.issuer === b && p.target === a)
  );
}
function canFormFriendship(state, a, b) {
  if (a === b) return { allowed: false };
  if (hasBlackMarkBetween(state, a, b)) {
    return {
      allowed: false,
      reason: "\u041C\u0435\u0436\u0434\u0443 \u0434\u0435\u0440\u0436\u0430\u0432\u0430\u043C\u0438 \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u0435\u0442 \u0427\u0451\u0440\u043D\u0430\u044F \u043C\u0435\u0442\u043A\u0430."
    };
  }
  for (const pair of state.diplomacy.blackMarkPairs) {
    if (pair.turnsRemaining <= 0) continue;
    if (a === pair.issuer) {
      if (getRelation(state, b, pair.target) === "FRIEND" /* FRIEND */) {
        return {
          allowed: false,
          reason: `\u0427\u0451\u0440\u043D\u0430\u044F \u043C\u0435\u0442\u043A\u0430 \u0437\u0430\u043F\u0440\u0435\u0449\u0430\u0435\u0442 \u0434\u0440\u0443\u0436\u0438\u0442\u044C \u043E\u0434\u043D\u043E\u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E \u0441 \xAB${FACTION_PALETTES[pair.issuer].name}\xBB \u0438 \xAB${FACTION_PALETTES[pair.target].name}\xBB.`
        };
      }
    }
    if (a === pair.target) {
      if (getRelation(state, b, pair.issuer) === "FRIEND" /* FRIEND */) {
        return {
          allowed: false,
          reason: `\u0427\u0451\u0440\u043D\u0430\u044F \u043C\u0435\u0442\u043A\u0430 \u0437\u0430\u043F\u0440\u0435\u0449\u0430\u0435\u0442 \u0434\u0440\u0443\u0436\u0438\u0442\u044C \u043E\u0434\u043D\u043E\u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E \u0441 \xAB${FACTION_PALETTES[pair.issuer].name}\xBB \u0438 \xAB${FACTION_PALETTES[pair.target].name}\xBB.`
        };
      }
    }
    if (b === pair.issuer) {
      if (getRelation(state, a, pair.target) === "FRIEND" /* FRIEND */) {
        return {
          allowed: false,
          reason: `\u0427\u0451\u0440\u043D\u0430\u044F \u043C\u0435\u0442\u043A\u0430 \u0437\u0430\u043F\u0440\u0435\u0449\u0430\u0435\u0442 \u0434\u0440\u0443\u0436\u0438\u0442\u044C \u043E\u0434\u043D\u043E\u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E \u0441 \xAB${FACTION_PALETTES[pair.issuer].name}\xBB \u0438 \xAB${FACTION_PALETTES[pair.target].name}\xBB.`
        };
      }
    }
    if (b === pair.target) {
      if (getRelation(state, a, pair.issuer) === "FRIEND" /* FRIEND */) {
        return {
          allowed: false,
          reason: `\u0427\u0451\u0440\u043D\u0430\u044F \u043C\u0435\u0442\u043A\u0430 \u0437\u0430\u043F\u0440\u0435\u0449\u0430\u0435\u0442 \u0434\u0440\u0443\u0436\u0438\u0442\u044C \u043E\u0434\u043D\u043E\u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E \u0441 \xAB${FACTION_PALETTES[pair.issuer].name}\xBB \u0438 \xAB${FACTION_PALETTES[pair.target].name}\xBB.`
        };
      }
    }
  }
  return { allowed: true };
}
function queueNotice(state, recipient, fromFaction, category, text, messageId) {
  if (!state.diplomacy.pendingNotices[recipient]) {
    state.diplomacy.pendingNotices[recipient] = [];
  }
  state.diplomacy.pendingNotices[recipient].push({
    id: state.diplomacy.nextNoticeId++,
    turn: state.turn,
    fromFaction,
    toFaction: recipient,
    category,
    text,
    messageId
  });
}
function queueNoticeToAllHumansExcept(state, actor, category, text, messageId) {
  for (const fId of state.turnOrder) {
    const info = state.factions[fId];
    if (info && info.isHuman && !info.isEliminated && fId !== actor) {
      queueNotice(state, fId, actor, category, text, messageId);
    }
  }
}
function addMessage(state, payload) {
  const msg = {
    id: state.diplomacy.nextMessageId++,
    turn: state.turn,
    ...payload
  };
  state.diplomacy.messages = [msg, ...state.diplomacy.messages].slice(0, 60);
  return msg;
}
function pushDiplomacyEvent(events, state, faction, note, toKey, amount) {
  events.push({
    id: state.nextEventId++,
    type: "DIPLOMACY_UPDATED" /* DIPLOMACY_UPDATED */,
    faction,
    toKey,
    amount,
    note
  });
}
function isFreeTransferableHex(state, fromFaction, key) {
  const cell = state.cells[key];
  if (!cell || cell.faction !== fromFaction) return false;
  if (cell.entity === "TOWN" /* TOWN */) return false;
  const isFree = cell.entity === "NONE" /* NONE */ || cell.entity === "PINE" /* PINE */ || cell.entity === "PALM" /* PALM */ || cell.entity === "GRAVE" /* GRAVE */;
  if (!isFree) return false;
  if (cell.provinceId) {
    const prov = state.provinces[cell.provinceId];
    if (prov && prov.hexKeys.length <= 2) return false;
  }
  return true;
}
function getTransferableFreeHexes(state, fromFaction, toFaction) {
  const candidates = [];
  for (const cell of Object.values(state.cells)) {
    if (!isFreeTransferableHex(state, fromFaction, cell.key)) continue;
    const bordering = getNeighborKeys(cell.key).some(
      (nk) => state.cells[nk]?.faction === toFaction
    );
    candidates.push({
      key: cell.key,
      bordering,
      empty: cell.entity === "NONE" /* NONE */
    });
  }
  candidates.sort((a, b) => {
    if (a.bordering !== b.bordering) return a.bordering ? -1 : 1;
    if (a.empty !== b.empty) return a.empty ? -1 : 1;
    return 0;
  });
  return candidates.map((c) => c.key);
}
function transferFreeLandHexes(state, fromFaction, toFaction, side, events) {
  const provRemaining = /* @__PURE__ */ new Map();
  for (const prov of Object.values(state.provinces)) {
    if (prov.faction === fromFaction) {
      provRemaining.set(prov.id, prov.hexKeys.length);
    }
  }
  const candidateKeys = side.hexKeys && side.hexKeys.length > 0 ? [...new Set(side.hexKeys)] : getTransferableFreeHexes(state, fromFaction, toFaction).slice(
    0,
    Math.max(0, side.amount)
  );
  const toTransfer = [];
  for (const key of candidateKeys) {
    if (!isFreeTransferableHex(state, fromFaction, key)) continue;
    const cell = state.cells[key];
    if (cell.provinceId) {
      const rem = provRemaining.get(cell.provinceId) ?? 0;
      if (rem <= 2) continue;
      provRemaining.set(cell.provinceId, rem - 1);
    }
    toTransfer.push(key);
  }
  for (const key of toTransfer) {
    const cell = state.cells[key];
    if (!cell) continue;
    cell.faction = toFaction;
    cell.unitMoved = false;
    events.push({
      id: state.nextEventId++,
      type: "HEX_CAPTURED" /* HEX_CAPTURED */,
      faction: toFaction,
      toKey: key
    });
  }
  if (toTransfer.length > 0) {
    reconcileProvinces(state);
  }
  return toTransfer.length;
}
function declareWar(state, actor, target) {
  const events = [];
  if (actor === target || !state.config.diplomacyEnabled) return events;
  const relKey = getRelationKey(actor, target);
  const current = getRelation(state, actor, target);
  if (current === "WAR" /* WAR */) return events;
  const betrayedFriend = current === "FRIEND" /* FRIEND */;
  state.diplomacy.relations[relKey] = "WAR" /* WAR */;
  delete state.diplomacy.friendshipTurns[relKey];
  const prevSubCount = state.diplomacy.subsidies.length;
  state.diplomacy.subsidies = state.diplomacy.subsidies.filter(
    (s) => !(s.fromFaction === actor && s.toFaction === target || s.fromFaction === target && s.toFaction === actor)
  );
  if (state.diplomacy.subsidies.length !== prevSubCount) {
    reconcileProvinces(state);
  }
  const pairMem = ensurePairMemory(state, actor, target);
  pairMem.warsFought += 1;
  if (betrayedFriend) {
    ensureTrustRecord(state, actor, target).betrayals += 1;
    state.diplomacy.blackMarkPairs.push({
      issuer: target,
      target: actor,
      turnsRemaining: BLACK_MARK_DURATION_TURNS
    });
    syncBlackMarkCounters(state);
  }
  const actorName = FACTION_PALETTES[actor].name;
  const targetName = FACTION_PALETTES[target].name;
  const text = betrayedFriend ? `${actorName} \u0440\u0430\u0437\u043E\u0440\u0432\u0430\u043B\u0430 \u0434\u0440\u0443\u0436\u0431\u0443 \u0438 \u043E\u0431\u044A\u044F\u0432\u0438\u043B\u0430 \u0432\u043E\u0439\u043D\u0443 \u0434\u0435\u0440\u0436\u0430\u0432\u0435 \xAB${targetName}\xBB! \u041D\u0430\u043B\u043E\u0436\u0435\u043D\u0430 \u0427\u0451\u0440\u043D\u0430\u044F \u043C\u0435\u0442\u043A\u0430.` : `${actorName} \u043E\u0431\u044A\u044F\u0432\u0438\u043B\u0430 \u0432\u043E\u0439\u043D\u0443 \u0434\u0435\u0440\u0436\u0430\u0432\u0435 \xAB${targetName}\xBB.`;
  addMessage(state, {
    fromFaction: actor,
    toFaction: target,
    type: "WAR_DECLARED" /* WAR_DECLARED */,
    status: "INFO" /* INFO */,
    text
  });
  queueNoticeToAllHumansExcept(state, actor, "WAR", text);
  pushDiplomacyEvent(events, state, actor, text);
  return events;
}
function issueBlackMark(state, actor, target, provinceId) {
  const events = [];
  if (actor === target || !state.config.diplomacyEnabled) return events;
  const payProv = (provinceId ? state.provinces[provinceId] : null) ?? getRichestProvince(state, actor);
  if (!payProv || payProv.money < BLACK_MARK_COST) return events;
  payProv.money -= BLACK_MARK_COST;
  const existing = state.diplomacy.blackMarkPairs.find(
    (p) => p.issuer === actor && p.target === target
  );
  if (existing) {
    existing.turnsRemaining += BLACK_MARK_DURATION_TURNS;
  } else {
    state.diplomacy.blackMarkPairs.push({
      issuer: actor,
      target,
      turnsRemaining: BLACK_MARK_DURATION_TURNS
    });
  }
  syncBlackMarkCounters(state);
  const text = `${FACTION_PALETTES[actor].name} \u043F\u043E\u0441\u0442\u0430\u0432\u0438\u043B\u0430 \u0427\u0451\u0440\u043D\u0443\u044E \u043C\u0435\u0442\u043A\u0443 \u0434\u0435\u0440\u0436\u0430\u0432\u0435 \xAB${FACTION_PALETTES[target].name}\xBB (${BLACK_MARK_DURATION_TURNS} \u0445.).`;
  addMessage(state, {
    fromFaction: actor,
    toFaction: target,
    type: "BLACK_MARK" /* BLACK_MARK */,
    status: "INFO" /* INFO */,
    goldAmount: BLACK_MARK_COST,
    text
  });
  queueNoticeToAllHumansExcept(state, actor, "BLACK_MARK", text);
  pushDiplomacyEvent(
    events,
    state,
    actor,
    text,
    payProv.townKey,
    -BLACK_MARK_COST
  );
  return events;
}
function removeBlackMarkBetween(state, a, b) {
  const before = state.diplomacy.blackMarkPairs.length;
  state.diplomacy.blackMarkPairs = state.diplomacy.blackMarkPairs.filter(
    (p) => !(p.issuer === a && p.target === b || p.issuer === b && p.target === a)
  );
  syncBlackMarkCounters(state);
  return state.diplomacy.blackMarkPairs.length < before;
}
function describeExchangeSide(side) {
  switch (side.type) {
    case "NOTHING" /* NOTHING */:
      return "\u041D\u0438\u0447\u0435\u0433\u043E";
    case "MONEY" /* MONEY */:
      return `${side.amount} \u0437\u043E\u043B.`;
    case "LAND" /* LAND */: {
      const cnt = side.hexKeys?.length ?? side.amount;
      return `${cnt} \u043A\u043B. \u0437\u0435\u043C\u043B\u0438`;
    }
    case "FRIENDSHIP" /* FRIENDSHIP */: {
      const dur = side.duration ?? DEFAULT_FRIENDSHIP_DURATION;
      return `\u0414\u0440\u0443\u0436\u0431\u0430 (${dur} \u0445.)`;
    }
    case "DECLARE_WAR" /* DECLARE_WAR */:
      return side.warTargetFaction ? `\u0412\u043E\u0439\u043D\u0430 \u0441 \xAB${FACTION_PALETTES[side.warTargetFaction].name}\xBB` : "\u041E\u0431\u044A\u044F\u0432\u043B\u0435\u043D\u0438\u0435 \u0432\u043E\u0439\u043D\u044B";
    case "END_WAR" /* END_WAR */:
      return "\u041F\u0440\u0435\u043A\u0440\u0430\u0449\u0435\u043D\u0438\u0435 \u0432\u043E\u0439\u043D\u044B";
    case "REMOVE_BLACK_MARK" /* REMOVE_BLACK_MARK */:
      return "\u0421\u043D\u044F\u0442\u0438\u0435 \u0427\u0451\u0440\u043D\u043E\u0439 \u043C\u0435\u0442\u043A\u0438";
    case "SUBSIDY" /* SUBSIDY */: {
      const dur = side.duration ?? SUBSIDY_DURATION_TURNS;
      return `\u0414\u043E\u0442\u0430\u0446\u0438\u0438 ${side.amount}/\u0445\u043E\u0434 (${dur} \u0445.)`;
    }
  }
}
function applyExchangeSide(state, giver, receiver, side, events, giverProvinceId) {
  switch (side.type) {
    case "NOTHING" /* NOTHING */:
      return;
    case "MONEY" /* MONEY */: {
      const fromProv = (giverProvinceId ? state.provinces[giverProvinceId] : null) ?? getRichestProvince(state, giver);
      const toProv = getRichestProvince(state, receiver);
      if (fromProv && toProv && side.amount > 0) {
        const actual = Math.min(fromProv.money, side.amount);
        fromProv.money -= actual;
        toProv.money += actual;
      }
      return;
    }
    case "LAND" /* LAND */: {
      transferFreeLandHexes(state, giver, receiver, side, events);
      return;
    }
    case "FRIENDSHIP" /* FRIENDSHIP */: {
      const check = canFormFriendship(state, giver, receiver);
      if (check.allowed) {
        const relKey = getRelationKey(giver, receiver);
        const dur = Math.max(
          MIN_FRIENDSHIP_DURATION,
          Math.min(
            MAX_FRIENDSHIP_DURATION,
            side.duration ?? DEFAULT_FRIENDSHIP_DURATION
          )
        );
        state.diplomacy.relations[relKey] = "FRIEND" /* FRIEND */;
        state.diplomacy.friendshipTurns[relKey] = Math.max(
          state.diplomacy.friendshipTurns[relKey] ?? 0,
          dur
        );
      }
      return;
    }
    case "END_WAR" /* END_WAR */: {
      if (getRelation(state, giver, receiver) === "WAR" /* WAR */) {
        state.diplomacy.relations[getRelationKey(giver, receiver)] = "NEUTRAL" /* NEUTRAL */;
        ensurePairMemory(state, giver, receiver).lastWarEndedTurn = state.turn;
      }
      return;
    }
    case "DECLARE_WAR" /* DECLARE_WAR */: {
      const warVictim = side.warTargetFaction ?? receiver;
      if (warVictim !== giver) {
        events.push(...declareWar(state, giver, warVictim));
      }
      return;
    }
    case "REMOVE_BLACK_MARK" /* REMOVE_BLACK_MARK */: {
      removeBlackMarkBetween(state, giver, receiver);
      return;
    }
    case "SUBSIDY" /* SUBSIDY */: {
      if (side.amount > 0) {
        const dur = Math.max(
          MIN_SUBSIDY_DURATION,
          Math.min(
            MAX_SUBSIDY_DURATION,
            side.duration ?? SUBSIDY_DURATION_TURNS
          )
        );
        state.diplomacy.subsidies.push({
          id: state.diplomacy.nextSubsidyId++,
          fromFaction: giver,
          toFaction: receiver,
          amountPerTurn: side.amount,
          turnsRemaining: dur
        });
      }
      return;
    }
  }
}
function proposeExchangeDeal(state, proposer, target, offer, proposerProvinceId) {
  const events = [];
  if (proposer === target || !state.config.diplomacyEnabled) return events;
  const targetInfo = state.factions[target];
  if (!targetInfo || targetInfo.isEliminated) return events;
  const rel = getRelation(state, proposer, target);
  if (offer.targetGives.type === "LAND" /* LAND */ && rel !== "FRIEND" /* FRIEND */) {
    pushDiplomacyEvent(
      events,
      state,
      proposer,
      "\u0417\u0430\u043F\u0440\u0430\u0448\u0438\u0432\u0430\u0442\u044C \u0437\u0435\u043C\u043B\u0438 \u043C\u043E\u0436\u043D\u043E \u0442\u043E\u043B\u044C\u043A\u043E \u0443 \u0434\u0440\u0443\u0436\u0435\u0441\u0442\u0432\u0435\u043D\u043D\u043E\u0439 \u0434\u0435\u0440\u0436\u0430\u0432\u044B."
    );
    return events;
  }
  if (offer.targetGives.type === "FRIENDSHIP" /* FRIENDSHIP */ || offer.proposerGives.type === "FRIENDSHIP" /* FRIENDSHIP */) {
    const check = canFormFriendship(state, proposer, target);
    if (!check.allowed) {
      pushDiplomacyEvent(
        events,
        state,
        proposer,
        check.reason ?? "\u041D\u0435\u0432\u043E\u0437\u043C\u043E\u0436\u043D\u043E \u0437\u0430\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0434\u0440\u0443\u0436\u0431\u0443 \u0438\u0437-\u0437\u0430 \u0427\u0451\u0440\u043D\u043E\u0439 \u043C\u0435\u0442\u043A\u0438."
      );
      return events;
    }
  }
  const proposerName = FACTION_PALETTES[proposer].name;
  const targetName = FACTION_PALETTES[target].name;
  const summary = `${targetName} (${describeExchangeSide(offer.targetGives)}) \u21C4 ${proposerName} (${describeExchangeSide(offer.proposerGives)})`;
  if (!targetInfo.isHuman) {
    const evaluation = evaluateIncomingExchangeForAi(
      state,
      target,
      proposer,
      offer,
      STRATEGY_HELPERS
    );
    if (evaluation.accepts) {
      applyExchangeSide(
        state,
        proposer,
        target,
        offer.proposerGives,
        events,
        proposerProvinceId
      );
      applyExchangeSide(state, target, proposer, offer.targetGives, events);
      reconcileProvinces(state);
      ensurePairMemory(state, proposer, target).dealsAccepted += 1;
      const isFriendshipDeal = offer.targetGives.type === "FRIENDSHIP" /* FRIENDSHIP */ || offer.proposerGives.type === "FRIENDSHIP" /* FRIENDSHIP */;
      const text2 = isFriendshipDeal ? `${proposerName} \u0438 ${targetName} \u0437\u0430\u043A\u043B\u044E\u0447\u0438\u043B\u0438 \u0434\u0440\u0443\u0436\u0431\u0443.` : `\u0421\u043E\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0437\u0430\u043A\u043B\u044E\u0447\u0435\u043D\u043E: ${summary}.`;
      addMessage(state, {
        fromFaction: target,
        toFaction: proposer,
        type: "EXCHANGE_OFFER" /* EXCHANGE_OFFER */,
        status: "ACCEPTED" /* ACCEPTED */,
        exchangeOffer: offer,
        text: text2
      });
      const changedRelation = isFriendshipDeal ? "FRIEND" : offer.targetGives.type === "END_WAR" /* END_WAR */ || offer.proposerGives.type === "END_WAR" /* END_WAR */ ? "NEUTRAL" : "EXCHANGE";
      queueNoticeToAllHumansExcept(state, proposer, changedRelation, text2);
      pushDiplomacyEvent(events, state, proposer, text2);
      recalculateFactionSummaries(state);
      if (state.winner !== null) {
        events.push({
          id: state.nextEventId++,
          type: "GAME_WON" /* GAME_WON */,
          faction: state.winner
        });
      }
    } else {
      ensureTrustRecord(state, proposer, target).rejectedDeals += 1;
      const reason = evaluation.reason ?? "\u0443\u0441\u043B\u043E\u0432\u0438\u044F \u043D\u0435\u0432\u044B\u0433\u043E\u0434\u043D\u044B";
      const text2 = `${targetName} \u043E\u0442\u043A\u043B\u043E\u043D\u0438\u043B\u0430 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \xAB${proposerName}\xBB (${reason}).`;
      addMessage(state, {
        fromFaction: target,
        toFaction: proposer,
        type: "EXCHANGE_OFFER" /* EXCHANGE_OFFER */,
        status: "REJECTED" /* REJECTED */,
        exchangeOffer: offer,
        text: text2
      });
      queueNoticeToAllHumansExcept(state, proposer, "REJECTED", text2);
      pushDiplomacyEvent(events, state, proposer, text2);
    }
    return events;
  }
  const text = `${proposerName} \u043F\u0440\u0435\u0434\u043B\u0430\u0433\u0430\u0435\u0442 \u043E\u0431\u043C\u0435\u043D: ${summary}.`;
  const createdMsg = addMessage(state, {
    fromFaction: proposer,
    toFaction: target,
    type: "EXCHANGE_OFFER" /* EXCHANGE_OFFER */,
    status: "PENDING" /* PENDING */,
    exchangeOffer: offer,
    text
  });
  queueNotice(state, target, proposer, "EXCHANGE", text, createdMsg.id);
  pushDiplomacyEvent(
    events,
    state,
    proposer,
    `\u0417\u0430\u043F\u0440\u043E\u0441 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D: ${targetName}.`
  );
  return events;
}
function proposePeace(state, actor, target, goldOffer = 0, provinceId) {
  return proposeExchangeDeal(
    state,
    actor,
    target,
    {
      targetGives: {
        type: "FRIENDSHIP" /* FRIENDSHIP */,
        amount: 0,
        duration: DEFAULT_FRIENDSHIP_DURATION
      },
      proposerGives: goldOffer > 0 ? { type: "MONEY" /* MONEY */, amount: goldOffer } : { type: "NOTHING" /* NOTHING */, amount: 0 }
    },
    provinceId
  );
}
function sendGoldExchange(state, actorProvinceId, target, amount, note) {
  const events = [];
  const province = state.provinces[actorProvinceId];
  if (!province || amount <= 0 || province.money < amount) return events;
  const targetProv = getRichestProvince(state, target);
  if (!targetProv) return events;
  province.money -= amount;
  targetProv.money += amount;
  ensureTrustRecord(state, province.faction, target).giftsGiven += amount;
  const text = note?.trim() ? `${FACTION_PALETTES[province.faction].name} \u043F\u0435\u0440\u0435\u0434\u0430\u043B\u0430 ${amount} \u0437\u043E\u043B.: \xAB${note.trim()}\xBB` : `${FACTION_PALETTES[province.faction].name} \u043F\u0435\u0440\u0435\u0434\u0430\u043B\u0430 ${amount} \u0437\u043E\u043B.`;
  addMessage(state, {
    fromFaction: province.faction,
    toFaction: target,
    type: "TRADE_GOLD" /* TRADE_GOLD */,
    status: "INFO" /* INFO */,
    goldAmount: amount,
    text
  });
  queueNotice(state, target, province.faction, "EXCHANGE", text);
  pushDiplomacyEvent(
    events,
    state,
    province.faction,
    text,
    province.townKey,
    -amount
  );
  return events;
}
function sendDiplomaticNote(state, actor, target, rawText) {
  const events = [];
  const trimmed = rawText.trim();
  if (!trimmed) return events;
  const text = `${FACTION_PALETTES[actor].name}: \xAB${trimmed}\xBB`;
  addMessage(state, {
    fromFaction: actor,
    toFaction: target,
    type: "NOTE" /* NOTE */,
    status: "INFO" /* INFO */,
    text
  });
  queueNotice(state, target, actor, "MESSAGE", text);
  pushDiplomacyEvent(events, state, actor, `\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E (${FACTION_PALETTES[target].name}).`);
  return events;
}
function respondToDiplomaticMessage(state, messageId, accept) {
  const events = [];
  const msg = state.diplomacy.messages.find((m) => m.id === messageId);
  if (!msg || msg.status !== "PENDING" /* PENDING */) return events;
  const responderName = state.factions[msg.toFaction]?.name ?? FACTION_PALETTES[msg.toFaction].name;
  const senderName = state.factions[msg.fromFaction]?.name ?? FACTION_PALETTES[msg.fromFaction].name;
  if (!accept) {
    msg.status = "REJECTED" /* REJECTED */;
    const rejectText = `${responderName} \u043E\u0442\u043A\u043B\u043E\u043D\u0438\u043B(\u0430) \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \xAB${senderName}\xBB.`;
    queueNoticeToAllHumansExcept(state, msg.toFaction, "REJECTED", rejectText);
    pushDiplomacyEvent(events, state, msg.toFaction, rejectText);
    return events;
  }
  if (msg.type === "EXCHANGE_OFFER" /* EXCHANGE_OFFER */ && msg.exchangeOffer) {
    applyExchangeSide(
      state,
      msg.fromFaction,
      msg.toFaction,
      msg.exchangeOffer.proposerGives,
      events
    );
    applyExchangeSide(
      state,
      msg.toFaction,
      msg.fromFaction,
      msg.exchangeOffer.targetGives,
      events
    );
    reconcileProvinces(state);
    msg.status = "ACCEPTED" /* ACCEPTED */;
    ensurePairMemory(state, msg.fromFaction, msg.toFaction).dealsAccepted += 1;
    const isFriendship = msg.exchangeOffer.proposerGives.type === "FRIENDSHIP" /* FRIENDSHIP */ || msg.exchangeOffer.targetGives.type === "FRIENDSHIP" /* FRIENDSHIP */;
    if (isFriendship) {
      const friendText = `${senderName} \u0438 ${responderName} \u0437\u0430\u043A\u043B\u044E\u0447\u0438\u043B\u0438 \u0434\u0440\u0443\u0436\u0431\u0443.`;
      queueNoticeToAllHumansExcept(state, msg.toFaction, "FRIEND", friendText);
      pushDiplomacyEvent(events, state, msg.toFaction, friendText);
    } else {
      const dealText = `\u0421\u043E\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0437\u0430\u043A\u043B\u044E\u0447\u0435\u043D\u043E: ${senderName} \u21C4 ${responderName}.`;
      queueNotice(state, msg.fromFaction, msg.toFaction, "EXCHANGE", dealText);
      pushDiplomacyEvent(events, state, msg.toFaction, dealText);
    }
  } else if (msg.type === "PEACE_OFFER" /* PEACE_OFFER */) {
    const senderProv = getRichestProvince(state, msg.fromFaction);
    const receiverProv = getRichestProvince(state, msg.toFaction);
    const gold = msg.goldAmount ?? 0;
    if (gold > 0 && senderProv && senderProv.money >= gold && receiverProv) {
      senderProv.money -= gold;
      receiverProv.money += gold;
    }
    const relKey = getRelationKey(msg.fromFaction, msg.toFaction);
    state.diplomacy.relations[relKey] = "FRIEND" /* FRIEND */;
    state.diplomacy.friendshipTurns[relKey] = DEFAULT_FRIENDSHIP_DURATION;
    msg.status = "ACCEPTED" /* ACCEPTED */;
    const friendText = `${senderName} \u0438 ${responderName} \u0437\u0430\u043A\u043B\u044E\u0447\u0438\u043B\u0438 \u0434\u0440\u0443\u0436\u0431\u0443.`;
    queueNoticeToAllHumansExcept(state, msg.toFaction, "FRIEND", friendText);
    pushDiplomacyEvent(events, state, msg.toFaction, friendText);
  }
  recalculateFactionSummaries(state);
  if (state.winner !== null) {
    events.push({
      id: state.nextEventId++,
      type: "GAME_WON" /* GAME_WON */,
      faction: state.winner
    });
  }
  return events;
}
function processTurnSubsidies(state, activeFaction) {
  const remaining = [];
  for (const sub of state.diplomacy.subsidies) {
    if (sub.fromFaction === activeFaction) {
      const fromProv = getRichestProvince(state, sub.fromFaction);
      const toProv = getRichestProvince(state, sub.toFaction);
      const rel = getRelation(state, sub.fromFaction, sub.toFaction);
      if (fromProv && toProv && rel !== "WAR" /* WAR */ && !state.factions[sub.toFaction]?.isEliminated) {
        const pay = Math.min(fromProv.money, sub.amountPerTurn);
        fromProv.money -= pay;
        toProv.money += pay;
      }
      if (sub.turnsRemaining - 1 > 0) {
        remaining.push({ ...sub, turnsRemaining: sub.turnsRemaining - 1 });
      }
    } else {
      remaining.push(sub);
    }
  }
  state.diplomacy.subsidies = remaining;
}
function cancelDiplomaticSubsidy(state, actor, subsidyId) {
  const events = [];
  if (state.winner !== null) return events;
  const actorInfo = state.factions[actor];
  if (!actorInfo || actorInfo.isEliminated) return events;
  const idx = state.diplomacy.subsidies.findIndex((s) => s.id === subsidyId);
  if (idx === -1) return events;
  const sub = state.diplomacy.subsidies[idx];
  if (sub.fromFaction !== actor && sub.toFaction !== actor) return events;
  state.diplomacy.subsidies.splice(idx, 1);
  reconcileProvinces(state);
  const otherFaction = sub.fromFaction === actor ? sub.toFaction : sub.fromFaction;
  if (sub.fromFaction === actor) {
    ensureTrustRecord(state, actor, otherFaction).subsidiesBroken += 1;
  }
  const actorName = state.factions[actor]?.name ?? FACTION_PALETTES[actor].name;
  const otherName = state.factions[otherFaction]?.name ?? FACTION_PALETTES[otherFaction].name;
  const text = `${actorName} \u043F\u0440\u0435\u0440\u0432\u0430\u043B(\u0430) \u0434\u043E\u0433\u043E\u0432\u043E\u0440 \u043E \u0434\u043E\u0442\u0430\u0446\u0438\u044F\u0445 (${sub.amountPerTurn}/\u0445\u043E\u0434) \u0441 \xAB${otherName}\xBB.`;
  addMessage(state, {
    fromFaction: actor,
    toFaction: otherFaction,
    type: "NOTE" /* NOTE */,
    status: "INFO" /* INFO */,
    text
  });
  queueNotice(state, otherFaction, actor, "EXCHANGE", text);
  pushDiplomacyEvent(events, state, actor, text);
  return events;
}
function surrenderFaction(state, faction) {
  const events = [];
  if (state.winner !== null) return events;
  const info = state.factions[faction];
  if (!info || info.isEliminated) return events;
  const wasActiveTurn = getActiveFaction(state) === faction;
  for (const cell of Object.values(state.cells)) {
    if (cell.faction !== faction) continue;
    cell.provinceId = null;
    cell.unitMoved = false;
    if (isUnit(cell.entity) || isBuilding(cell.entity)) {
      cell.entity = "NONE" /* NONE */;
    }
  }
  if (state.regenerators && state.regenerators.length > 0) {
    state.regenerators = state.regenerators.filter((r) => r.faction !== faction);
  }
  if (state.fireZones && state.fireZones.length > 0) {
    state.fireZones = state.fireZones.filter((z) => z.faction !== faction);
  }
  if (state.tradingPosts && state.tradingPosts.length > 0) {
    state.tradingPosts = state.tradingPosts.filter((p) => p.faction !== faction);
  }
  state.diplomacy.subsidies = state.diplomacy.subsidies.filter(
    (s) => s.fromFaction !== faction && s.toFaction !== faction
  );
  for (const msg of state.diplomacy.messages) {
    if (msg.status === "PENDING" /* PENDING */ && (msg.fromFaction === faction || msg.toFaction === faction)) {
      msg.status = "REJECTED" /* REJECTED */;
    }
  }
  for (const other of state.turnOrder) {
    if (other === faction) continue;
    const relKey = getRelationKey(faction, other);
    if (state.diplomacy.relations[relKey] === "FRIEND" /* FRIEND */) {
      state.diplomacy.relations[relKey] = "NEUTRAL" /* NEUTRAL */;
    }
    delete state.diplomacy.friendshipTurns[relKey];
  }
  info.isEliminated = true;
  reconcileProvinces(state);
  const actorName = info.name ?? FACTION_PALETTES[faction].name;
  const text = `${actorName} \u0441\u0434\u0430\u043B\u0430\u0441\u044C \u0438 \u0432\u044B\u0448\u043B\u0430 \u0438\u0437 \u043F\u0430\u0440\u0442\u0438\u0438.`;
  addMessage(state, {
    fromFaction: faction,
    toFaction: faction,
    type: "NOTE" /* NOTE */,
    status: "INFO" /* INFO */,
    text
  });
  queueNoticeToAllHumansExcept(state, faction, "NEUTRAL", text);
  pushDiplomacyEvent(events, state, faction, text);
  if (state.winner !== null) {
    events.push({
      id: state.nextEventId++,
      type: "GAME_WON" /* GAME_WON */,
      faction: state.winner
    });
    return events;
  }
  if (wasActiveTurn) {
    events.push(...advanceTurn(state));
  }
  return events;
}
function tickBlackMarkPairs(state) {
  state.diplomacy.blackMarkPairs = state.diplomacy.blackMarkPairs.map((p) => ({ ...p, turnsRemaining: p.turnsRemaining - 1 })).filter((p) => p.turnsRemaining > 0);
  syncBlackMarkCounters(state);
}
function tickFriendshipTimers(state) {
  const timers = state.diplomacy.friendshipTurns;
  if (!timers) return;
  for (const [relKey, turns] of Object.entries(timers)) {
    const [aStr, bStr] = relKey.split("-");
    const a = Number(aStr);
    const b = Number(bStr);
    const pairMem = ensurePairMemory(state, a, b);
    pairMem.pastFriendshipTurns += 1;
    const next = turns - 1;
    if (next > 0) {
      timers[relKey] = next;
      continue;
    }
    delete timers[relKey];
    if (state.diplomacy.relations[relKey] === "FRIEND" /* FRIEND */) {
      pairMem.friendshipsCompleted += 1;
      state.diplomacy.relations[relKey] = "NEUTRAL" /* NEUTRAL */;
      if (state.factions[a]?.isHuman && !state.factions[a].isEliminated) {
        queueNotice(
          state,
          a,
          b,
          "NEUTRAL",
          `\u0421\u0440\u043E\u043A \u0434\u0440\u0443\u0436\u0431\u044B \u0441 \u0434\u0435\u0440\u0436\u0430\u0432\u043E\u0439 \xAB${FACTION_PALETTES[b].name}\xBB \u0438\u0441\u0442\u0451\u043A.`
        );
      }
      if (state.factions[b]?.isHuman && !state.factions[b].isEliminated) {
        queueNotice(
          state,
          b,
          a,
          "NEUTRAL",
          `\u0421\u0440\u043E\u043A \u0434\u0440\u0443\u0436\u0431\u044B \u0441 \u0434\u0435\u0440\u0436\u0430\u0432\u043E\u0439 \xAB${FACTION_PALETTES[a].name}\xBB \u0438\u0441\u0442\u0451\u043A.`
        );
      }
    }
  }
}
var STRATEGY_HELPERS = {
  canFormFriendship,
  hasBlackMarkBetween,
  getTransferableFreeHexes,
  isFreeTransferableHex
};
function runAiDiplomacyTurn(state, aiFaction) {
  const events = [];
  if (!state.config.diplomacyEnabled) return events;
  const aiInfo = state.factions[aiFaction];
  if (!aiInfo || aiInfo.isEliminated) return events;
  const intents = planAiDiplomaticActions(state, aiFaction, STRATEGY_HELPERS);
  for (const intent of intents) {
    if (state.winner !== null) break;
    switch (intent.kind) {
      case "CANCEL_SUBSIDY":
        events.push(...cancelDiplomaticSubsidy(state, aiFaction, intent.subsidyId));
        break;
      case "BLACK_MARK":
        events.push(
          ...issueBlackMark(state, aiFaction, intent.target, intent.provinceId)
        );
        break;
      case "DECLARE_WAR":
        events.push(...declareWar(state, aiFaction, intent.target));
        break;
      case "PROPOSE_EXCHANGE":
        events.push(
          ...proposeExchangeDeal(
            state,
            aiFaction,
            intent.target,
            intent.offer,
            intent.provinceId
          )
        );
        break;
    }
  }
  return events;
}

// src/domain/game/mapGenerator.ts
function nextRandom(state) {
  let t = state.prngState += 1831565813;
  t = Math.imul(t ^ t >>> 15, t | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
var SeededNoise2D = class _SeededNoise2D {
  perm;
  constructor(seed) {
    const rng = { prngState: seed >>> 0 || 1337 };
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(nextRandom(rng) * (i + 1));
      const tmp = p[i];
      p[i] = p[j];
      p[j] = tmp;
    }
    this.perm = new Uint8Array(512);
    for (let i = 0; i < 512; i++) {
      this.perm[i] = p[i & 255];
    }
  }
  static fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }
  static lerp(a, b, t) {
    return a + t * (b - a);
  }
  grad(hash, x, y) {
    const h = hash & 7;
    const u = h < 4 ? x : y;
    const v = h < 4 ? y : x;
    return ((h & 1) !== 0 ? -u : u) + ((h & 2) !== 0 ? -2 * v : 2 * v);
  }
  /** Smooth 2D Perlin noise roughly in [-1, 1]. */
  noise(x, y) {
    const xi = Math.floor(x) & 255;
    const yi = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = _SeededNoise2D.fade(xf);
    const v = _SeededNoise2D.fade(yf);
    const aa = this.perm[this.perm[xi] + yi];
    const ab = this.perm[this.perm[xi] + yi + 1];
    const ba = this.perm[this.perm[xi + 1] + yi];
    const bb = this.perm[this.perm[xi + 1] + yi + 1];
    const x1 = _SeededNoise2D.lerp(
      this.grad(aa, xf, yf),
      this.grad(ba, xf - 1, yf),
      u
    );
    const x2 = _SeededNoise2D.lerp(
      this.grad(ab, xf, yf - 1),
      this.grad(bb, xf - 1, yf - 1),
      u
    );
    return _SeededNoise2D.lerp(x1, x2, v) * 0.45;
  }
  /** Multi-octave Fractional Brownian Motion in roughly [-1, 1]. */
  fbm(x, y, octaves = 4) {
    let total = 0;
    let amplitude = 0.52;
    let frequency = 1;
    let maxAmp = 0;
    for (let i = 0; i < octaves; i++) {
      total += this.noise(x * frequency, y * frequency) * amplitude;
      maxAmp += amplitude;
      amplitude *= 0.5;
      frequency *= 2.03;
    }
    return total / maxAmp;
  }
};
function getBoundsSpecForSize(size) {
  switch (size) {
    case "SMALL" /* SMALL */:
      return {
        halfWidthWorld: 19,
        halfHeightWorld: 16,
        targetHexes: 165,
        lobeCount: 5,
        fjordCount: 4,
        fjordLength: 5,
        pocketCarves: 14
      };
    case "MEDIUM" /* MEDIUM */:
      return {
        halfWidthWorld: 26,
        halfHeightWorld: 22,
        targetHexes: 310,
        lobeCount: 7,
        fjordCount: 6,
        fjordLength: 7,
        pocketCarves: 28
      };
    case "LARGE" /* LARGE */:
      return {
        halfWidthWorld: 34,
        halfHeightWorld: 28,
        targetHexes: 510,
        lobeCount: 9,
        fjordCount: 8,
        fjordLength: 9,
        pocketCarves: 46
      };
    case "GIANT" /* GIANT */:
      return {
        halfWidthWorld: 43,
        halfHeightWorld: 35,
        targetHexes: 780,
        lobeCount: 12,
        fjordCount: 11,
        fjordLength: 12,
        pocketCarves: 72
      };
  }
}
function findLargestConnectedComponent(landSet) {
  const visited = /* @__PURE__ */ new Set();
  let largest = [];
  for (const key of landSet) {
    if (visited.has(key)) continue;
    const queue = [key];
    const comp = [];
    visited.add(key);
    while (queue.length > 0) {
      const curr = queue.shift();
      comp.push(curr);
      for (const nk of getNeighborKeys(curr)) {
        if (landSet.has(nk) && !visited.has(nk)) {
          visited.add(nk);
          queue.push(nk);
        }
      }
    }
    if (comp.length > largest.length) {
      largest = comp;
    }
  }
  return largest;
}
function generateLandCoords(config, rng) {
  const spec = getBoundsSpecForSize(config.mapSize);
  const noise = new SeededNoise2D(config.seed || 1337);
  const maxW = spec.halfWidthWorld;
  const maxH = spec.halfHeightWorld;
  const lobes = [];
  const spineAngle = nextRandom(rng) * Math.PI * 2;
  let curX = -Math.cos(spineAngle) * maxW * 0.48;
  let curZ = -Math.sin(spineAngle) * maxH * 0.48;
  let heading = spineAngle + (nextRandom(rng) - 0.5) * 0.5;
  const stepDist = Math.hypot(maxW, maxH) * 0.85 / Math.max(3, spec.lobeCount - 1);
  for (let i = 0; i < spec.lobeCount; i++) {
    const a = nextRandom(rng) * Math.PI;
    const rx = maxW * (0.2 + nextRandom(rng) * 0.16);
    const rz = maxH * (0.18 + nextRandom(rng) * 0.16);
    lobes.push({
      x: curX,
      z: curZ,
      rx,
      rz,
      cosA: Math.cos(a),
      sinA: Math.sin(a),
      weight: 0.88 + nextRandom(rng) * 0.35
    });
    if (i > 0 && i < spec.lobeCount - 1 && nextRandom(rng) < 0.55) {
      const branchDir = heading + (nextRandom(rng) < 0.5 ? 1 : -1) * (0.85 + nextRandom(rng) * 0.6);
      const branchLen = stepDist * (0.95 + nextRandom(rng) * 0.75);
      const bx = Math.max(-maxW * 0.72, Math.min(maxW * 0.72, curX + Math.cos(branchDir) * branchLen));
      const bz = Math.max(-maxH * 0.72, Math.min(maxH * 0.72, curZ + Math.sin(branchDir) * branchLen));
      const ba = nextRandom(rng) * Math.PI;
      lobes.push({
        x: bx,
        z: bz,
        rx: rx * (0.72 + nextRandom(rng) * 0.35),
        rz: rz * (0.72 + nextRandom(rng) * 0.35),
        cosA: Math.cos(ba),
        sinA: Math.sin(ba),
        weight: 0.82 + nextRandom(rng) * 0.3
      });
    }
    heading += (nextRandom(rng) - 0.5) * 1.15;
    curX = Math.max(-maxW * 0.72, Math.min(maxW * 0.72, curX + Math.cos(heading) * stepDist));
    curZ = Math.max(-maxH * 0.72, Math.min(maxH * 0.72, curZ + Math.sin(heading) * stepDist));
  }
  const offX1 = nextRandom(rng) * 90 - 45;
  const offZ1 = nextRandom(rng) * 90 - 45;
  const offX2 = nextRandom(rng) * 90 - 45;
  const offZ2 = nextRandom(rng) * 90 - 45;
  const offX3 = nextRandom(rng) * 90 - 45;
  const offZ3 = nextRandom(rng) * 90 - 45;
  const offP1 = nextRandom(rng) * 90 - 45;
  const offP2 = nextRandom(rng) * 90 - 45;
  const maxGridBound = Math.ceil(Math.max(maxW, maxH) / 1.35) + 4;
  const warpAmp = Math.max(3.6, maxW * 0.19);
  const scored = [];
  for (let q = -maxGridBound; q <= maxGridBound; q++) {
    for (let r = -maxGridBound; r <= maxGridBound; r++) {
      const world = axialToWorld(q, r);
      if (Math.abs(world.x) > maxW || Math.abs(world.z) > maxH) continue;
      const wx = world.x + noise.fbm(world.x * 0.065 + offX1, world.z * 0.065 + offZ1, 3) * warpAmp;
      const wz = world.z + noise.fbm(world.x * 0.065 + offX2, world.z * 0.065 + offZ2, 3) * warpAmp;
      let lobeField = 0;
      for (let i = 0; i < lobes.length; i++) {
        const l = lobes[i];
        const dx = wx - l.x;
        const dz = wz - l.z;
        const lx = (dx * l.cosA - dz * l.sinA) / l.rx;
        const lz = (dx * l.sinA + dz * l.cosA) / l.rz;
        const d2 = lx * lx + lz * lz;
        const influence = Math.exp(-d2 * 1.15) * l.weight;
        if (influence > lobeField) {
          lobeField = influence;
        }
      }
      const macroNoise = noise.fbm(wx * 0.085 + offX3, wz * 0.085 + offZ3, 4);
      const poreNoise = noise.fbm(world.x * 0.27 + offP1, world.z * 0.27 + offP2, 3);
      const microJagged = noise.noise(world.x * 0.52 - offP2, world.z * 0.52 + offP1);
      let score = lobeField * 1.35 + macroNoise * 0.55 + microJagged * 0.18;
      if (poreNoise < -0.14) {
        score -= Math.abs(poreNoise + 0.14) * 2.6 + 0.45;
      }
      if (config.scenario === "ARCHIPELAGO" /* ARCHIPELAGO */) {
        score -= Math.abs(noise.fbm(wx * 0.12 - offX1, wz * 0.12 + offZ2, 3)) * 0.65;
      } else if (config.scenario === "TWIN_CONTINENTS" /* TWIN_CONTINENTS */) {
        const nx = world.x / maxW;
        const nz = world.z / maxH;
        const straitPos = nx + noise.fbm(world.x * 0.07 + offX2, world.z * 0.07, 2) * 0.36;
        const straitCut = Math.exp(-(straitPos * straitPos) / 0.032) * 0.95;
        const bridges = Math.abs(nz - 0.38) < 0.11 || Math.abs(nz + 0.38) < 0.11 ? 0.65 : 0;
        score += bridges - straitCut;
      } else if (config.scenario === "CITADEL_RING" /* CITADEL_RING */) {
        const nx = world.x / maxW;
        const nz = world.z / maxH;
        const warpedR = Math.hypot(nx * 1.15, nz * 1.15) + macroNoise * 0.25;
        const trough = Math.exp(-Math.pow(warpedR - 0.45, 2) / 0.022) * 0.95;
        const angle = Math.atan2(nz, nx);
        const spokes = Math.pow(Math.abs(Math.cos(angle * 1.5)), 9) * 0.68;
        score += spokes - trough;
      }
      scored.push({ coord: { q, r }, score });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  const initialTake = Math.min(
    scored.length,
    Math.round(spec.targetHexes * 1.24)
  );
  const landSet = /* @__PURE__ */ new Set();
  for (let i = 0; i < initialTake; i++) {
    const c = scored[i].coord;
    landSet.add(hexKey(c.q, c.r));
  }
  const initialMain = findLargestConnectedComponent(landSet);
  landSet.clear();
  for (const k of initialMain) landSet.add(k);
  if (landSet.size > 55) {
    const carved = new Set(landSet);
    for (let p = 0; p < spec.pocketCarves; p++) {
      const dense = [...carved].filter((k) => {
        let nCount = 0;
        for (const nk of getNeighborKeys(k)) {
          if (carved.has(nk)) nCount++;
        }
        return nCount >= 5;
      });
      if (dense.length === 0) break;
      const seedKey = dense[Math.floor(nextRandom(rng) * dense.length)];
      const pocketSize = 1 + Math.floor(nextRandom(rng) * 3);
      const removed = [seedKey];
      carved.delete(seedKey);
      let cursor = seedKey;
      for (let s = 1; s < pocketSize; s++) {
        const candidates = getNeighborKeys(cursor).filter((nk) => {
          if (!carved.has(nk)) return false;
          let ln = 0;
          for (const nnk of getNeighborKeys(nk)) {
            if (carved.has(nnk)) ln++;
          }
          return ln >= 4;
        });
        if (candidates.length === 0) break;
        const pick = candidates[Math.floor(nextRandom(rng) * candidates.length)];
        carved.delete(pick);
        removed.push(pick);
        cursor = pick;
      }
      const mainAfter = findLargestConnectedComponent(carved);
      if (mainAfter.length < carved.size - 3) {
        for (const rk of removed) carved.add(rk);
      }
    }
    for (let f = 0; f < spec.fjordCount; f++) {
      const coast = [...carved].filter((k) => {
        let nCount = 0;
        for (const nk of getNeighborKeys(k)) {
          if (carved.has(nk)) nCount++;
        }
        return nCount >= 2 && nCount <= 4;
      });
      if (coast.length === 0) break;
      let cursor = coast[Math.floor(nextRandom(rng) * coast.length)];
      const path = [cursor];
      const used = /* @__PURE__ */ new Set([cursor]);
      for (let step = 0; step < spec.fjordLength; step++) {
        const nexts = getNeighborKeys(cursor).filter((nk) => {
          if (!carved.has(nk) || used.has(nk)) return false;
          let touchesPath = 0;
          let landDeg = 0;
          for (const nnk of getNeighborKeys(nk)) {
            if (used.has(nnk)) touchesPath++;
            if (carved.has(nnk)) landDeg++;
          }
          return touchesPath <= 1 && landDeg >= 3;
        });
        if (nexts.length === 0) break;
        const pick = nexts[Math.floor(nextRandom(rng) * nexts.length)];
        path.push(pick);
        used.add(pick);
        cursor = pick;
      }
      for (const rk of path) carved.delete(rk);
      const mainAfter = findLargestConnectedComponent(carved);
      if (mainAfter.length < Math.floor(landSet.size * 0.72)) {
        for (const rk of path) carved.add(rk);
      }
    }
    const bestComp = findLargestConnectedComponent(carved);
    if (bestComp.length >= Math.floor(spec.targetHexes * 0.65)) {
      landSet.clear();
      for (const k of bestComp) landSet.add(k);
    }
  }
  const largestComponent = findLargestConnectedComponent(landSet);
  const coords = largestComponent.map(parseHexKey);
  if (coords.length > 0) {
    let sumQ = 0;
    let sumR = 0;
    for (const c of coords) {
      sumQ += c.q;
      sumR += c.r;
    }
    const shiftQ = Math.round(sumQ / coords.length);
    const shiftR = Math.round(sumR / coords.length);
    if (shiftQ !== 0 || shiftR !== 0) {
      return coords.map((c) => ({ q: c.q - shiftQ, r: c.r - shiftR }));
    }
  }
  return coords;
}
function createInitialGameState(config, customPlayers) {
  const normalizedConfig = {
    ...config,
    riversAndLakes: true,
    seed: config.seed || 1337
  };
  const rng = { prngState: normalizedConfig.seed };
  const coords = generateLandCoords(normalizedConfig, rng);
  const cells = {};
  for (const coord of coords) {
    const key = hexKey(coord.q, coord.r);
    cells[key] = {
      key,
      q: coord.q,
      r: coord.r,
      faction: 0 /* NEUTRAL */,
      entity: "NONE" /* NONE */,
      unitMoved: false,
      provinceId: null,
      elevation: 0.04 + nextRandom(rng) * 0.06,
      isCoastal: false
    };
  }
  for (const cell of Object.values(cells)) {
    const neighborCount = getNeighborKeys(cell.key).filter(
      (nKey) => Boolean(cells[nKey])
    ).length;
    cell.isCoastal = neighborCount < 6;
  }
  const clampedFactions = Math.max(
    2,
    Math.min(PLAYABLE_FACTIONS.length, normalizedConfig.factionCount)
  );
  const customSlotByFaction = /* @__PURE__ */ new Map();
  let turnOrder;
  if (customPlayers && customPlayers.length > 0) {
    const chosen = [];
    for (const slot of customPlayers) {
      if (PLAYABLE_FACTIONS.includes(slot.factionId) && !customSlotByFaction.has(slot.factionId) && chosen.length < clampedFactions) {
        customSlotByFaction.set(slot.factionId, slot);
        chosen.push(slot.factionId);
      }
    }
    const remaining = PLAYABLE_FACTIONS.filter((f) => !chosen.includes(f));
    for (let i = remaining.length - 1; i > 0; i--) {
      const j = Math.floor(nextRandom(rng) * (i + 1));
      [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
    }
    turnOrder = [...chosen, ...remaining].slice(0, clampedFactions);
  } else {
    const shuffled = [...PLAYABLE_FACTIONS];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(nextRandom(rng) * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    turnOrder = shuffled.slice(0, clampedFactions);
  }
  const allKeys = Object.keys(cells);
  const capitalKeys = [];
  if (allKeys.length > 0) {
    const wellConnected = allKeys.filter(
      (k) => getNeighborKeys(k).filter((nk) => Boolean(cells[nk])).length >= 4
    );
    const startPool = wellConnected.length > 0 ? wellConnected : allKeys;
    const firstIdx = Math.floor(nextRandom(rng) * startPool.length);
    capitalKeys.push(startPool[firstIdx]);
    for (let f = 1; f < turnOrder.length; f++) {
      let bestKey = allKeys[0];
      let bestScore = -Infinity;
      for (const candidateKey of allKeys) {
        if (capitalKeys.includes(candidateKey)) continue;
        const candCoord = cells[candidateKey];
        let minDist = Infinity;
        for (const chosenKey of capitalKeys) {
          const d = hexDistance(candCoord, cells[chosenKey]);
          if (d < minDist) minDist = d;
        }
        const landNeighbors = getNeighborKeys(candidateKey).filter(
          (nk) => Boolean(cells[nk])
        ).length;
        const score = minDist + (landNeighbors >= 4 ? 0.8 : -1.5);
        if (score > bestScore) {
          bestScore = score;
          bestKey = candidateKey;
        }
      }
      capitalKeys.push(bestKey);
    }
  }
  for (let i = 0; i < turnOrder.length; i++) {
    const faction = turnOrder[i];
    const capKey = capitalKeys[i];
    if (!capKey || !cells[capKey]) continue;
    cells[capKey].faction = faction;
    cells[capKey].entity = "TOWN" /* TOWN */;
    const neighbors = getNeighborKeys(capKey).filter(
      (nk) => cells[nk] && cells[nk].faction === 0 /* NEUTRAL */
    );
    for (let j = neighbors.length - 1; j > 0; j--) {
      const k = Math.floor(nextRandom(rng) * (j + 1));
      [neighbors[j], neighbors[k]] = [neighbors[k], neighbors[j]];
    }
    const startExtra = Math.min(3, neighbors.length);
    for (let j = 0; j < startExtra; j++) {
      const nCell = cells[neighbors[j]];
      nCell.faction = faction;
      nCell.entity = "NONE" /* NONE */;
    }
  }
  const treeMult = getTreeSpawnMultiplier(normalizedConfig.treeSpawnRate);
  if (treeMult > 0) {
    const palmProb = Math.min(0.42, 0.13 * treeMult);
    const pineProb = Math.min(0.45, 0.15 * treeMult);
    for (const cell of Object.values(cells)) {
      if (cell.faction !== 0 /* NEUTRAL */) continue;
      const roll = nextRandom(rng);
      if (cell.isCoastal && roll < palmProb) {
        cell.entity = "PALM" /* PALM */;
      } else if (!cell.isCoastal && roll < pineProb) {
        cell.entity = "PINE" /* PINE */;
      }
    }
  }
  const factions = {};
  for (let i = 0; i < turnOrder.length; i++) {
    const fId = turnOrder[i];
    const customSlot = customSlotByFaction.get(fId);
    factions[fId] = {
      id: fId,
      name: customSlot?.nickname.trim() || FACTION_PALETTES[fId].name,
      isHuman: customPlayers && customPlayers.length > 0 ? Boolean(customSlot) : i < normalizedConfig.humanCount,
      isEliminated: false,
      hexCount: 0,
      totalMoney: 0,
      totalNetIncome: 0
    };
  }
  const incomeHistory = {};
  for (const fId of turnOrder) {
    incomeHistory[fId] = [];
  }
  const state = {
    config: { ...normalizedConfig, factionCount: clampedFactions },
    turn: 1,
    activeFactionIndex: 0,
    turnOrder,
    factions,
    cells,
    provinces: {},
    diplomacy: createInitialDiplomacy(
      turnOrder,
      normalizedConfig.diplomacyEnabled
    ),
    incomeHistory,
    flares: [],
    nextFlareId: 1,
    regenerators: [],
    nextRegeneratorId: 1,
    fireZones: [],
    nextFireZoneId: 1,
    tradingPosts: [],
    nextTradingPostId: 1,
    winner: null,
    victoryReason: null,
    stats: {
      turnsPlayed: 1,
      hexesCaptured: 0,
      unitsRecruited: 0,
      farmsBuilt: 0,
      treesChopped: 0,
      catapultShots: 0,
      buildingsDemolished: 0
    },
    nextEventId: 1,
    prngState: rng.prngState
  };
  reconcileProvinces(state, STARTING_PROVINCE_MONEY);
  recalculateFactionSummaries(state);
  for (const fId of turnOrder) {
    state.incomeHistory[fId] = [state.factions[fId].totalNetIncome];
  }
  return state;
}
function recalculateFactionSummaries(state) {
  for (const fId of state.turnOrder) {
    const info = state.factions[fId];
    info.hexCount = 0;
    info.totalMoney = 0;
    info.totalNetIncome = 0;
  }
  for (const cell of Object.values(state.cells)) {
    if (cell.faction !== 0 /* NEUTRAL */ && state.factions[cell.faction]) {
      state.factions[cell.faction].hexCount++;
    }
  }
  for (const province of Object.values(state.provinces)) {
    const info = state.factions[province.faction];
    if (info) {
      info.totalMoney += province.money;
      info.totalNetIncome += province.netIncome;
    }
  }
  const aliveFactions = [];
  for (const fId of state.turnOrder) {
    const info = state.factions[fId];
    const hasProvince = Object.values(state.provinces).some(
      (p) => p.faction === fId
    );
    info.isEliminated = info.isEliminated || !hasProvince;
    if (!info.isEliminated) {
      aliveFactions.push(fId);
    }
  }
  if (aliveFactions.length === 1) {
    state.winner = aliveFactions[0];
    state.victoryReason = "DOMINATION";
    return;
  }
  if (state.config.diplomacyEnabled && aliveFactions.length >= 2) {
    const activeFaction = state.turnOrder[state.activeFactionIndex];
    const orderedCandidates = activeFaction !== void 0 && aliveFactions.includes(activeFaction) ? [activeFaction, ...aliveFactions.filter((f) => f !== activeFaction)] : aliveFactions;
    for (const candidate of orderedCandidates) {
      const allFriends = aliveFactions.every(
        (other) => other === candidate || getRelation(state, candidate, other) === "FRIEND" /* FRIEND */
      );
      if (allFriends) {
        state.winner = candidate;
        state.victoryReason = "DIPLOMACY";
        return;
      }
    }
  }
  state.winner = null;
  state.victoryReason = null;
}

// src/domain/game/gameEngine.ts
function cloneGameState(state) {
  try {
    return structuredClone(state);
  } catch {
    return JSON.parse(JSON.stringify(state));
  }
}
function getActiveFaction(state) {
  return state.turnOrder[state.activeFactionIndex];
}
function pushEvent(events, state, payload) {
  events.push({
    id: state.nextEventId++,
    ...payload
  });
}
function computeProvinceEconomics(state, faction, hexKeys) {
  let income = 0;
  let upkeep = 0;
  let farmCount = 0;
  let tradingPostCount = 0;
  const hexSet = new Set(hexKeys);
  for (const key of hexKeys) {
    const cell = state.cells[key];
    if (!cell) continue;
    if (cell.entity === "FARM" /* FARM */) {
      farmCount++;
      income += HEX_BASE_INCOME + FARM_INCOME;
      if (isHexInRegeneratorRadius(state, faction, key)) {
        income += REGENERATOR_FARM_BONUS;
      }
    } else if (!isTree(cell.entity) && cell.entity !== "GRAVE" /* GRAVE */) {
      income += HEX_BASE_INCOME;
    }
    upkeep += getEntityUpkeep(cell.entity);
  }
  for (const post of state.tradingPosts ?? []) {
    if (post.faction === faction && post.hexKeys.every(
      (k) => hexSet.has(k) && state.cells[k]?.entity === "TRADING_POST" /* TRADING_POST */
    )) {
      tradingPostCount++;
      const adjFarms = countTradingPostAdjacentFarms(
        state,
        faction,
        post.hexKeys
      );
      income += TRADING_POST_BASE_INCOME + adjFarms * TRADING_POST_FARM_SYNERGY;
    }
  }
  for (const reg of state.regenerators ?? []) {
    if (reg.faction === faction && reg.turnsRemaining > 0 && hexSet.has(reg.centerKey)) {
      upkeep += REGENERATOR_UPKEEP;
    }
  }
  return {
    income,
    upkeep,
    netIncome: income - upkeep,
    farmCount,
    tradingPostCount
  };
}
function dismantleTradingPostCluster(state, clusterId, clearToNone = true) {
  if (!state.tradingPosts) return;
  const idx = state.tradingPosts.findIndex((c) => c.id === clusterId);
  if (idx === -1) return;
  const [cluster] = state.tradingPosts.splice(idx, 1);
  if (clearToNone) {
    for (const k of cluster.hexKeys) {
      const c = state.cells[k];
      if (c && c.entity === "TRADING_POST" /* TRADING_POST */) {
        c.entity = "NONE" /* NONE */;
      }
    }
  }
}
function reconcileProvinces(state, initialMoneyOverride) {
  if (!state.regenerators) {
    state.regenerators = [];
  }
  if (!state.tradingPosts) {
    state.tradingPosts = [];
  }
  if (!state.nextTradingPostId) {
    state.nextTradingPostId = 1;
  }
  state.regenerators = state.regenerators.filter(
    (r) => r.turnsRemaining > 0 && state.cells[r.centerKey]?.faction === r.faction
  );
  const previousProvinces = state.provinces;
  const previousProvinceMap = /* @__PURE__ */ new Map();
  for (const p of Object.values(previousProvinces)) {
    previousProvinceMap.set(p.id, p);
  }
  const oldProvinceByHex = /* @__PURE__ */ new Map();
  for (const cell of Object.values(state.cells)) {
    if (cell.provinceId) {
      oldProvinceByHex.set(cell.key, cell.provinceId);
    }
    cell.provinceId = null;
  }
  const visited = /* @__PURE__ */ new Set();
  const newComponents = [];
  for (const cell of Object.values(state.cells)) {
    if (cell.faction === 0 /* NEUTRAL */ || state.factions[cell.faction]?.isEliminated || visited.has(cell.key)) {
      continue;
    }
    const queue = [cell.key];
    const comp = [];
    visited.add(cell.key);
    let qHead = 0;
    while (qHead < queue.length) {
      const currKey = queue[qHead++];
      comp.push(currKey);
      for (const nKey of getNeighborKeys(currKey)) {
        const neighbor = state.cells[nKey];
        if (neighbor && neighbor.faction === cell.faction && !visited.has(nKey)) {
          visited.add(nKey);
          queue.push(nKey);
        }
      }
    }
    if (comp.length >= 2) {
      newComponents.push({ faction: cell.faction, keys: comp });
    } else {
      const lone = state.cells[comp[0]];
      if (lone.entity === "TOWN" /* TOWN */ || lone.entity === "TRADING_POST" /* TRADING_POST */) {
        lone.entity = "NONE" /* NONE */;
      }
      if (isUnit(lone.entity)) {
        lone.entity = "GRAVE" /* GRAVE */;
        lone.unitMoved = false;
      }
    }
  }
  const oldProvinceTotalSurviving = /* @__PURE__ */ new Map();
  for (const comp of newComponents) {
    for (const key of comp.keys) {
      const oldId = oldProvinceByHex.get(key);
      if (oldId && previousProvinceMap.has(oldId)) {
        const oldProv = previousProvinceMap.get(oldId);
        if (oldProv.faction === comp.faction) {
          oldProvinceTotalSurviving.set(
            oldId,
            (oldProvinceTotalSurviving.get(oldId) ?? 0) + 1
          );
        }
      }
    }
  }
  const nextProvinces = {};
  let provinceCounter = 1;
  for (const comp of newComponents) {
    const contribCounts = /* @__PURE__ */ new Map();
    for (const key of comp.keys) {
      const oldId = oldProvinceByHex.get(key);
      if (oldId && previousProvinceMap.has(oldId)) {
        const oldProv = previousProvinceMap.get(oldId);
        if (oldProv.faction === comp.faction) {
          contribCounts.set(oldId, (contribCounts.get(oldId) ?? 0) + 1);
        }
      }
    }
    let money = initialMoneyOverride ?? 0;
    if (initialMoneyOverride === void 0) {
      for (const [oldId, hexCountInComp] of contribCounts.entries()) {
        const oldProv = previousProvinceMap.get(oldId);
        const totalSurviving = oldProvinceTotalSurviving.get(oldId) ?? 1;
        money += Math.round(oldProv.money * hexCountInComp / totalSurviving);
      }
    }
    const townKeys = comp.keys.filter(
      (k) => state.cells[k].entity === "TOWN" /* TOWN */
    );
    let primaryTownKey;
    if (townKeys.length >= 1) {
      primaryTownKey = townKeys[0];
      for (let i = 1; i < townKeys.length; i++) {
        state.cells[townKeys[i]].entity = "NONE" /* NONE */;
      }
    } else {
      const emptyHex = comp.keys.find(
        (k) => state.cells[k].entity === "NONE" /* NONE */
      );
      const nonCriticalHex = comp.keys.find(
        (k) => !isUnit(state.cells[k].entity) && state.cells[k].entity !== "TRADING_POST" /* TRADING_POST */
      );
      const nonUnitHex = comp.keys.find(
        (k) => !isUnit(state.cells[k].entity)
      );
      primaryTownKey = emptyHex ?? nonCriticalHex ?? nonUnitHex ?? comp.keys[0];
      state.cells[primaryTownKey].entity = "TOWN" /* TOWN */;
      state.cells[primaryTownKey].unitMoved = false;
    }
    const stableId = `prov_${comp.faction}_${primaryTownKey}`;
    const provId = nextProvinces[stableId] ? `${stableId}_${provinceCounter++}` : stableId;
    for (const key of comp.keys) {
      state.cells[key].provinceId = provId;
    }
    nextProvinces[provId] = {
      id: provId,
      faction: comp.faction,
      hexKeys: comp.keys,
      townKey: primaryTownKey,
      money,
      income: 0,
      upkeep: 0,
      netIncome: 0,
      farmCount: 0,
      tradingPostCount: 0
    };
  }
  const survivingPosts = [];
  const validTradingPostHexes = /* @__PURE__ */ new Set();
  for (const post of state.tradingPosts) {
    const firstCell = state.cells[post.hexKeys[0]];
    const sharedProvId = firstCell?.provinceId ?? null;
    const intact = sharedProvId !== null && post.hexKeys.every((k) => {
      const c = state.cells[k];
      return Boolean(c) && c.faction === post.faction && c.provinceId === sharedProvId && c.entity === "TRADING_POST" /* TRADING_POST */;
    });
    if (intact) {
      survivingPosts.push(post);
      for (const k of post.hexKeys) validTradingPostHexes.add(k);
    } else {
      for (const k of post.hexKeys) {
        const c = state.cells[k];
        if (c && c.entity === "TRADING_POST" /* TRADING_POST */) {
          c.entity = "NONE" /* NONE */;
        }
      }
    }
  }
  state.tradingPosts = survivingPosts;
  for (const cell of Object.values(state.cells)) {
    if (cell.entity === "TRADING_POST" /* TRADING_POST */ && !validTradingPostHexes.has(cell.key)) {
      cell.entity = "NONE" /* NONE */;
    }
  }
  for (const prov of Object.values(nextProvinces)) {
    const econ = computeProvinceEconomics(state, prov.faction, prov.hexKeys);
    prov.income = econ.income;
    prov.upkeep = econ.upkeep;
    prov.netIncome = econ.netIncome;
    prov.farmCount = econ.farmCount;
    prov.tradingPostCount = econ.tradingPostCount;
  }
  state.provinces = nextProvinces;
  for (const fId of state.turnOrder) {
    const subs = getActiveSubsidiesForFaction(state, fId);
    if (subs.incomingTotal === 0 && subs.outgoingTotal === 0) continue;
    const primaryId = getSubsidyProvinceId(state, fId);
    if (!primaryId || !state.provinces[primaryId]) continue;
    const prov = state.provinces[primaryId];
    prov.income += subs.incomingTotal;
    prov.upkeep += subs.outgoingTotal;
    prov.netIncome = prov.income - prov.upkeep;
  }
  recalculateFactionSummaries(state);
}
function computeReachableHexes(state, fromKey) {
  const result = /* @__PURE__ */ new Map();
  const startCell = state.cells[fromKey];
  if (!startCell || !isUnit(startCell.entity) || startCell.unitMoved || !startCell.provinceId) {
    return result;
  }
  const faction = startCell.faction;
  const provinceId = startCell.provinceId;
  const unitStrength = getEffectiveUnitStrength(
    state,
    faction,
    startCell.entity,
    fromKey
  );
  const catapultMode = isCatapult(startCell.entity);
  const maxSteps = catapultMode ? getCatapultMoveSteps(startCell.entity) : MAX_UNIT_MOVE_STEPS;
  if (maxSteps <= 0) {
    return result;
  }
  const queue = [
    { key: fromKey, steps: 0, path: [fromKey] }
  ];
  const visitedDist = /* @__PURE__ */ new Map([[fromKey, 0]]);
  let qHead = 0;
  while (qHead < queue.length) {
    const { key, steps, path } = queue[qHead++];
    if (steps >= maxSteps) continue;
    for (const nKey of getNeighborKeys(key)) {
      const neighbor = state.cells[nKey];
      if (!neighbor) continue;
      const nextPath = [...path, nKey];
      if (neighbor.faction === faction && neighbor.provinceId === provinceId) {
        const canLand = catapultMode ? neighbor.entity === "NONE" /* NONE */ || neighbor.entity === "GRAVE" /* GRAVE */ : neighbor.entity === "NONE" /* NONE */ || isTree(neighbor.entity) || neighbor.entity === "GRAVE" /* GRAVE */ || getMergedUnitType(startCell.entity, neighbor.entity) !== null;
        if (canLand && nKey !== fromKey && !result.has(nKey)) {
          result.set(nKey, nextPath);
        }
        const prevDist = visitedDist.get(nKey);
        if (!isTree(neighbor.entity) && (prevDist === void 0 || steps + 1 < prevDist)) {
          visitedDist.set(nKey, steps + 1);
          queue.push({ key: nKey, steps: steps + 1, path: nextPath });
        }
      } else if (!catapultMode && neighbor.faction !== faction) {
        if (!canAttackFaction(state, faction, neighbor.faction)) continue;
        const protection = getHexProtection(state, nKey);
        if (unitStrength > protection && !result.has(nKey)) {
          result.set(nKey, nextPath);
        }
      }
    }
  }
  return result;
}
function getHexKeysInRadius(state, centerKey, radius) {
  const center = state.cells[centerKey];
  if (!center) return [];
  if (radius <= 0) return [centerKey];
  const keys = [];
  for (let dq = -radius; dq <= radius; dq++) {
    const rMin = Math.max(-radius, -dq - radius);
    const rMax = Math.min(radius, -dq + radius);
    for (let dr = rMin; dr <= rMax; dr++) {
      const k = hexKey(center.q + dq, center.r + dr);
      if (state.cells[k]) {
        keys.push(k);
      }
    }
  }
  return keys;
}
function isSiegeDamageableCell(state, attackerFaction, cell, ammoType) {
  if (isProtectedCountryCell(state, attackerFaction, cell)) {
    return false;
  }
  if (cell.faction === attackerFaction) {
    return isTree(cell.entity);
  }
  if (cell.faction === 0 /* NEUTRAL */ || state.factions[cell.faction]?.isEliminated) {
    return isTree(cell.entity);
  }
  if (cell.entity === "NONE" /* NONE */ || cell.entity === "GRAVE" /* GRAVE */) {
    return false;
  }
  if (ammoType === "ARROWS" /* ARROWS */ && cell.entity === "STRONG_TOWER" /* STRONG_TOWER */) {
    return false;
  }
  return true;
}
function computeCatapultTargets(state, fromKey, ammoType = "STONE" /* STONE */) {
  const targets = /* @__PURE__ */ new Set();
  const origin = state.cells[fromKey];
  if (!origin || !isCatapult(origin.entity) || origin.unitMoved || !origin.provinceId) {
    return targets;
  }
  if (!isAmmoAllowedForEntity(origin.entity, ammoType)) {
    return targets;
  }
  const prov = state.provinces[origin.provinceId];
  if (!prov || prov.money < getCatapultAmmoCost(ammoType)) {
    return targets;
  }
  const { min, max } = getCatapultAmmoRange(origin.entity, ammoType);
  const blastRadius = getCatapultAmmoBlastRadius(ammoType);
  const visible = computeVisibleHexes(state, origin.faction);
  for (const cell of Object.values(state.cells)) {
    if (cell.key === fromKey) continue;
    const dist = hexDistance(origin, cell);
    if (dist < min || dist > max) continue;
    if (!visible.has(cell.key)) continue;
    if (isProtectedCountryCell(state, origin.faction, cell)) {
      continue;
    }
    if (blastRadius <= 0 && cell.faction === origin.faction && (isBuilding(cell.entity) || isUnit(cell.entity))) {
      continue;
    }
    targets.add(cell.key);
  }
  return targets;
}
function applySiegeDamageToCell(state, target, dmg, attackerFaction, firingEntity, fromKey, ammoType, prefix) {
  if (!isSiegeDamageableCell(state, attackerFaction, target, ammoType)) {
    return { damaged: false, isTreeCleared: false, affectedKeys: [], note: "" };
  }
  const affectedKeys = [target.key];
  let impactNote = `${prefix}\u041F\u043E\u043F\u0430\u0434\u0430\u043D\u0438\u0435!`;
  switch (target.entity) {
    case "PINE" /* PINE */:
    case "PALM" /* PALM */:
      target.entity = "NONE" /* NONE */;
      state.stats.treesChopped++;
      impactNote = "\u0414\u0435\u0440\u0435\u0432\u043E \u0441\u043D\u0435\u0441\u0435\u043D\u043E!";
      return {
        damaged: true,
        isTreeCleared: true,
        affectedKeys,
        note: impactNote
      };
    case "STRONG_TOWER" /* STRONG_TOWER */:
      if (dmg >= 2) {
        target.entity = "NONE" /* NONE */;
        impactNote = `${prefix}\u0426\u0438\u0442\u0430\u0434\u0435\u043B\u044C \u0440\u0430\u0437\u0440\u0443\u0448\u0435\u043D\u0430!`;
      } else {
        target.entity = "TOWER" /* TOWER */;
        impactNote = `${prefix}\u0426\u0438\u0442\u0430\u0434\u0435\u043B\u044C \u043F\u043E\u0432\u0440\u0435\u0436\u0434\u0435\u043D\u0430!`;
      }
      break;
    case "TRADING_POST" /* TRADING_POST */: {
      const cluster = getTradingPostClusterAt(state, target.key);
      if (cluster) {
        for (const ck of cluster.hexKeys) {
          if (!affectedKeys.includes(ck)) affectedKeys.push(ck);
        }
        dismantleTradingPostCluster(state, cluster.id, true);
      } else {
        target.entity = "NONE" /* NONE */;
      }
      impactNote = `${prefix}\u0422\u043E\u0440\u0433\u043E\u0432\u044B\u0439 \u043F\u043E\u0441\u0430\u0434 \u0440\u0430\u0437\u0440\u0443\u0448\u0435\u043D!`;
      break;
    }
    case "TOWER" /* TOWER */:
    case "FARM" /* FARM */:
    case "BEACON" /* BEACON */:
      target.entity = "NONE" /* NONE */;
      impactNote = `${prefix}\u0423\u043A\u0440\u0435\u043F\u043B\u0435\u043D\u0438\u0435 \u0440\u0430\u0437\u0440\u0443\u0448\u0435\u043D\u043E!`;
      break;
    case "HEAVY_CATAPULT" /* HEAVY_CATAPULT */:
      if (dmg >= 2) {
        target.entity = "GRAVE" /* GRAVE */;
        target.unitMoved = false;
        impactNote = `${prefix}\u0422\u0440\u0435\u0431\u0443\u0448\u0435\u0442 \u0443\u043D\u0438\u0447\u0442\u043E\u0436\u0435\u043D!`;
      } else {
        target.entity = "CATAPULT" /* CATAPULT */;
        impactNote = `${prefix}\u0422\u0440\u0435\u0431\u0443\u0448\u0435\u0442 \u043F\u043E\u0432\u0440\u0435\u0436\u0434\u0451\u043D!`;
      }
      break;
    case "CATAPULT" /* CATAPULT */:
      target.entity = "GRAVE" /* GRAVE */;
      target.unitMoved = false;
      impactNote = `${prefix}\u041A\u0430\u0442\u0430\u043F\u0443\u043B\u044C\u0442\u0430 \u0443\u043D\u0438\u0447\u0442\u043E\u0436\u0435\u043D\u0430!`;
      break;
    case "KNIGHT" /* KNIGHT */:
    case "BARON" /* BARON */:
    case "SPEARMAN" /* SPEARMAN */:
    case "PEASANT" /* PEASANT */: {
      const nextStrength = getUnitStrength(target.entity) - dmg;
      if (nextStrength <= 0) {
        target.entity = "GRAVE" /* GRAVE */;
        target.unitMoved = false;
        impactNote = `${prefix}\u041E\u0442\u0440\u044F\u0434 \u0443\u043D\u0438\u0447\u0442\u043E\u0436\u0435\u043D!`;
      } else {
        target.entity = getUnitByStrength(nextStrength) ?? "PEASANT" /* PEASANT */;
        impactNote = `${prefix}\u041E\u0442\u0440\u044F\u0434 \u043E\u0441\u043B\u0430\u0431\u043B\u0435\u043D (\u2212${dmg})!`;
      }
      break;
    }
    case "TOWN" /* TOWN */: {
      const targetProv = target.provinceId ? state.provinces[target.provinceId] : null;
      if (targetProv) {
        const loss = Math.min(
          targetProv.money,
          getCatapultTownGoldLoss(
            state,
            attackerFaction,
            firingEntity,
            fromKey ?? target.key,
            ammoType
          )
        );
        targetProv.money -= loss;
        impactNote = loss > 0 ? `${prefix}\u0421\u0442\u043E\u043B\u0438\u0446\u0430: \u2212${loss} \u0437\u043E\u043B.` : `${prefix}\u041E\u0431\u0441\u0442\u0440\u0435\u043B \u0441\u0442\u043E\u043B\u0438\u0446\u044B!`;
      }
      break;
    }
    default:
      return { damaged: false, isTreeCleared: false, affectedKeys: [], note: "" };
  }
  return { damaged: true, isTreeCleared: false, affectedKeys, note: impactNote };
}
function executeCatapultFire(state, fromKey, targetKey, ammoType = "STONE" /* STONE */) {
  const events = [];
  const activeFaction = getActiveFaction(state);
  const origin = state.cells[fromKey];
  const target = state.cells[targetKey];
  if (!origin || !target || origin.faction !== activeFaction || !origin.provinceId) {
    return events;
  }
  const province = state.provinces[origin.provinceId];
  const cost = getCatapultAmmoCost(ammoType);
  if (!province || province.money < cost) return events;
  const validTargets = computeCatapultTargets(state, fromKey, ammoType);
  if (!validTargets.has(targetKey)) return events;
  const firingEntity = origin.entity;
  const dmg = getEffectiveCatapultAmmoDamage(
    state,
    activeFaction,
    firingEntity,
    fromKey,
    ammoType
  );
  const boosted = ammoType !== "FIRE" /* FIRE */ && isHexInRegeneratorRadius(state, activeFaction, fromKey);
  const prefix = boosted ? "+1! " : "";
  province.money -= cost;
  origin.unitMoved = true;
  state.stats.catapultShots++;
  const blastRadius = getCatapultAmmoBlastRadius(ammoType);
  const blastKeys = getHexKeysInRadius(state, targetKey, blastRadius);
  const affectedSet = /* @__PURE__ */ new Set();
  let combatHitCount = 0;
  let treesCleared = 0;
  let singleNote = "\u041F\u0443\u0441\u0442\u043E\u0439 \u0433\u0435\u043A\u0441";
  for (const k of blastKeys) {
    const cell = state.cells[k];
    if (!cell) continue;
    const res = applySiegeDamageToCell(
      state,
      cell,
      dmg,
      activeFaction,
      firingEntity,
      fromKey,
      ammoType,
      prefix
    );
    if (res.damaged) {
      if (res.isTreeCleared) {
        treesCleared++;
        if (combatHitCount === 0) singleNote = res.note;
      } else {
        combatHitCount++;
        singleNote = res.note;
      }
      for (const ak of res.affectedKeys) {
        affectedSet.add(ak);
      }
    }
  }
  if (ammoType === "FIRE" /* FIRE */) {
    if (!state.fireZones) state.fireZones = [];
    if (!state.nextFireZoneId) state.nextFireZoneId = 1;
    const remaining = Math.max(
      1,
      CATAPULT_AMMO_META["FIRE" /* FIRE */].durationTurns - 1
    );
    state.fireZones.push({
      id: state.nextFireZoneId++,
      faction: activeFaction,
      centerKey: targetKey,
      radius: blastRadius,
      turnsRemaining: remaining
    });
  }
  let impactNote = singleNote;
  if (ammoType === "FIRE" /* FIRE */) {
    if (combatHitCount > 0) {
      impactNote = `\u041E\u0433\u043E\u043D\u044C! \u0417\u0430\u0434\u0435\u0442\u043E: ${combatHitCount} (3 \u0445.)`;
    } else if (treesCleared > 0) {
      impactNote = `\u041E\u0433\u043E\u043D\u044C! \u0414\u0435\u0440\u0435\u0432\u044C\u0435\u0432: \u2212${treesCleared} (3 \u0445.)`;
    } else {
      impactNote = "\u041F\u043E\u0434\u0436\u043E\u0433 \u043E\u0431\u043B\u0430\u0441\u0442\u0438 (3 \u0445.)";
    }
  } else if (blastRadius > 0) {
    if (combatHitCount > 1) {
      impactNote = `${prefix}\u0417\u0430\u043B\u043F \u0441\u0442\u0440\u0435\u043B: ${combatHitCount} \u0446.`;
    } else if (combatHitCount === 1) {
      impactNote = singleNote;
    } else if (treesCleared > 1) {
      impactNote = `\u0420\u0430\u0441\u0447\u0438\u0449\u0435\u043D\u043E \u0434\u0435\u0440\u0435\u0432\u044C\u0435\u0432: ${treesCleared}`;
    } else if (treesCleared === 1) {
      impactNote = "\u0414\u0435\u0440\u0435\u0432\u043E \u0441\u043D\u0435\u0441\u0435\u043D\u043E!";
    } else {
      impactNote = "\u041F\u0443\u0441\u0442\u0430\u044F \u043E\u0431\u043B\u0430\u0441\u0442\u044C";
    }
  } else if (combatHitCount === 0 && treesCleared === 0) {
    impactNote = "\u041F\u0443\u0441\u0442\u043E\u0439 \u0433\u0435\u043A\u0441";
  }
  pushEvent(events, state, {
    type: "CATAPULT_FIRED" /* CATAPULT_FIRED */,
    faction: activeFaction,
    fromKey,
    toKey: targetKey,
    entity: firingEntity,
    ammoType,
    amount: dmg,
    path: [...affectedSet],
    note: impactNote
  });
  reconcileProvinces(state);
  return events;
}
function executeTransferProvinceMoney(state, fromProvinceId, toProvinceId, rawAmount) {
  const events = [];
  const activeFaction = getActiveFaction(state);
  if (fromProvinceId === toProvinceId) return events;
  const fromProv = state.provinces[fromProvinceId];
  const toProv = state.provinces[toProvinceId];
  if (!fromProv || !toProv || fromProv.faction !== activeFaction || toProv.faction !== activeFaction) {
    return events;
  }
  const amount = Math.floor(rawAmount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > fromProv.money) {
    return events;
  }
  fromProv.money -= amount;
  toProv.money += amount;
  pushEvent(events, state, {
    type: "PROVINCE_MONEY_TRANSFERRED" /* PROVINCE_MONEY_TRANSFERRED */,
    faction: activeFaction,
    fromKey: fromProv.townKey,
    toKey: toProv.townKey,
    amount,
    note: `\u041F\u0435\u0440\u0435\u0432\u043E\u0434 ${amount} \u0437.`
  });
  recalculateFactionSummaries(state);
  return events;
}
function computeBuildableHexes(state, provinceId, entityType) {
  const valid = /* @__PURE__ */ new Set();
  const province = state.provinces[provinceId];
  if (!province) return valid;
  const cost = getProvincePurchaseCost(state, provinceId, entityType);
  if (province.money < cost) return valid;
  if (entityType === "FARM" /* FARM */) {
    for (const key of province.hexKeys) {
      const cell = state.cells[key];
      if (cell.entity !== "NONE" /* NONE */) continue;
      const adjacentToSupport = getNeighborKeys(key).some((nk) => {
        const n = state.cells[nk];
        return n && n.provinceId === provinceId && (n.entity === "TOWN" /* TOWN */ || n.entity === "FARM" /* FARM */ || n.entity === "TRADING_POST" /* TRADING_POST */);
      });
      if (adjacentToSupport) {
        valid.add(key);
      }
    }
    return valid;
  }
  if (entityType === "TRADING_POST" /* TRADING_POST */) {
    for (const key of province.hexKeys) {
      if (findBestTradingPostFootprint(state, provinceId, key) !== null) {
        valid.add(key);
      }
    }
    return valid;
  }
  if (entityType === "TOWER" /* TOWER */ || entityType === "BEACON" /* BEACON */ || entityType === "CATAPULT" /* CATAPULT */) {
    for (const key of province.hexKeys) {
      if (state.cells[key].entity === "NONE" /* NONE */) {
        valid.add(key);
      }
    }
    return valid;
  }
  if (entityType === "HEAVY_CATAPULT" /* HEAVY_CATAPULT */) {
    for (const key of province.hexKeys) {
      if (state.cells[key].entity === "CATAPULT" /* CATAPULT */) {
        valid.add(key);
      }
    }
    return valid;
  }
  if (entityType === "STRONG_TOWER" /* STRONG_TOWER */) {
    for (const key of province.hexKeys) {
      const ent = state.cells[key].entity;
      if (ent === "NONE" /* NONE */ || ent === "TOWER" /* TOWER */) {
        valid.add(key);
      }
    }
    return valid;
  }
  for (const key of province.hexKeys) {
    const cell = state.cells[key];
    if (cell.entity === "NONE" /* NONE */ || isTree(cell.entity) || cell.entity === "GRAVE" /* GRAVE */ || getMergedUnitType(entityType, cell.entity) !== null) {
      valid.add(key);
    }
    const effectiveStrength = getEffectiveUnitStrength(
      state,
      province.faction,
      entityType,
      key
    );
    for (const nKey of getNeighborKeys(key)) {
      const neighbor = state.cells[nKey];
      if (!neighbor || neighbor.faction === province.faction) continue;
      if (!canAttackFaction(state, province.faction, neighbor.faction)) {
        continue;
      }
      const protection = getHexProtection(state, nKey);
      if (effectiveStrength > protection) {
        valid.add(nKey);
      }
    }
  }
  return valid;
}
function computeRegeneratorHexes(state, provinceId) {
  const valid = /* @__PURE__ */ new Set();
  const province = state.provinces[provinceId];
  if (!province || province.money < REGENERATOR_COST) return valid;
  const occupied = new Set((state.regenerators ?? []).map((r) => r.centerKey));
  for (const key of province.hexKeys) {
    if (!occupied.has(key)) {
      valid.add(key);
    }
  }
  return valid;
}
function computeDemolishableHexes(state, provinceId) {
  const valid = /* @__PURE__ */ new Set();
  const province = state.provinces[provinceId];
  if (!province) return valid;
  for (const key of province.hexKeys) {
    if (isDemolishable(state.cells[key].entity)) {
      valid.add(key);
    }
  }
  return valid;
}
function executeDemolishBuilding(state, provinceId, targetKey) {
  const events = [];
  const activeFaction = getActiveFaction(state);
  const province = state.provinces[provinceId];
  const cell = state.cells[targetKey];
  if (!province || !cell || province.faction !== activeFaction || cell.provinceId !== provinceId || !isDemolishable(cell.entity)) {
    return events;
  }
  const removedEntity = cell.entity;
  const existingCount = countEntityTypeInProvince(
    state,
    provinceId,
    removedEntity
  );
  const refund = getDemolishRefund(removedEntity, existingCount);
  if (removedEntity === "TRADING_POST" /* TRADING_POST */) {
    const cluster = getTradingPostClusterAt(state, targetKey);
    if (cluster) {
      dismantleTradingPostCluster(state, cluster.id, true);
    } else {
      cell.entity = "NONE" /* NONE */;
    }
  } else {
    cell.entity = "NONE" /* NONE */;
  }
  province.money += refund;
  state.stats.buildingsDemolished++;
  pushEvent(events, state, {
    type: "BUILDING_DEMOLISHED" /* BUILDING_DEMOLISHED */,
    faction: activeFaction,
    toKey: targetKey,
    entity: removedEntity,
    amount: refund
  });
  reconcileProvinces(state);
  return events;
}
function executeLaunchFlare(state, provinceId, targetKey) {
  const events = [];
  const activeFaction = getActiveFaction(state);
  const province = state.provinces[provinceId];
  const cell = state.cells[targetKey];
  if (!province || !cell || province.faction !== activeFaction || province.money < FLARE_COST) {
    return events;
  }
  province.money -= FLARE_COST;
  state.flares.push({
    id: state.nextFlareId++,
    faction: activeFaction,
    centerKey: targetKey,
    radius: FLARE_RADIUS,
    turnsRemaining: FLARE_DURATION_TURNS
  });
  pushEvent(events, state, {
    type: "FLARE_LAUNCHED" /* FLARE_LAUNCHED */,
    faction: activeFaction,
    toKey: targetKey,
    amount: -FLARE_COST,
    note: `\u041E\u0441\u0432\u0435\u0449\u0435\u043D\u043E (${FLARE_DURATION_TURNS} \u0445.)`
  });
  recalculateFactionSummaries(state);
  return events;
}
function executePlaceRegenerator(state, provinceId, targetKey) {
  const events = [];
  const activeFaction = getActiveFaction(state);
  const province = state.provinces[provinceId];
  const cell = state.cells[targetKey];
  if (!province || !cell || province.faction !== activeFaction || cell.provinceId !== provinceId || province.money < REGENERATOR_COST) {
    return events;
  }
  if (!state.regenerators) {
    state.regenerators = [];
  }
  if (!state.nextRegeneratorId) {
    state.nextRegeneratorId = 1;
  }
  if (state.regenerators.some((r) => r.centerKey === targetKey)) {
    return events;
  }
  province.money -= REGENERATOR_COST;
  state.regenerators.push({
    id: state.nextRegeneratorId++,
    faction: activeFaction,
    centerKey: targetKey,
    radius: REGENERATOR_RADIUS,
    turnsRemaining: REGENERATOR_DURATION_TURNS
  });
  pushEvent(events, state, {
    type: "REGENERATOR_PLACED" /* REGENERATOR_PLACED */,
    faction: activeFaction,
    toKey: targetKey,
    amount: -REGENERATOR_COST,
    note: `\u0420\u0435\u0433\u0435\u043D\u0435\u0440\u0430\u0442\u043E\u0440 (${REGENERATOR_DURATION_TURNS} \u0445.)`
  });
  reconcileProvinces(state);
  return events;
}
function executeUnitMove(state, fromKey, toKey) {
  const events = [];
  const activeFaction = getActiveFaction(state);
  const fromCell = state.cells[fromKey];
  const toCell = state.cells[toKey];
  if (!fromCell || !toCell || fromCell.faction !== activeFaction) {
    return events;
  }
  const reachable = computeReachableHexes(state, fromKey);
  const path = reachable.get(toKey);
  if (!path) return events;
  const movingEntity = fromCell.entity;
  const sourceProvinceId = fromCell.provinceId;
  const province = state.provinces[sourceProvinceId];
  fromCell.entity = "NONE" /* NONE */;
  fromCell.unitMoved = false;
  if (toCell.faction === activeFaction) {
    if (isTree(toCell.entity)) {
      toCell.entity = movingEntity;
      toCell.unitMoved = true;
      if (province) {
        province.money += TREE_CHOP_BONUS;
      }
      state.stats.treesChopped++;
      pushEvent(events, state, {
        type: "UNIT_MOVED" /* UNIT_MOVED */,
        faction: activeFaction,
        fromKey,
        toKey,
        entity: movingEntity,
        path
      });
      pushEvent(events, state, {
        type: "TREE_CHOPPED" /* TREE_CHOPPED */,
        faction: activeFaction,
        toKey,
        amount: TREE_CHOP_BONUS
      });
    } else if (isUnit(toCell.entity)) {
      const merged = getMergedUnitType(movingEntity, toCell.entity);
      if (merged) {
        toCell.entity = merged;
        pushEvent(events, state, {
          type: "UNIT_MOVED" /* UNIT_MOVED */,
          faction: activeFaction,
          fromKey,
          toKey,
          entity: movingEntity,
          path
        });
        pushEvent(events, state, {
          type: "UNIT_MERGED" /* UNIT_MERGED */,
          faction: activeFaction,
          toKey,
          entity: merged
        });
      }
    } else {
      toCell.entity = movingEntity;
      toCell.unitMoved = true;
      pushEvent(events, state, {
        type: "UNIT_MOVED" /* UNIT_MOVED */,
        faction: activeFaction,
        fromKey,
        toKey,
        entity: movingEntity,
        path
      });
    }
  } else {
    const choppedTree = isTree(toCell.entity);
    toCell.faction = activeFaction;
    toCell.entity = movingEntity;
    toCell.unitMoved = true;
    state.stats.hexesCaptured++;
    pushEvent(events, state, {
      type: "UNIT_MOVED" /* UNIT_MOVED */,
      faction: activeFaction,
      fromKey,
      toKey,
      entity: movingEntity,
      path
    });
    pushEvent(events, state, {
      type: "HEX_CAPTURED" /* HEX_CAPTURED */,
      faction: activeFaction,
      toKey,
      entity: movingEntity
    });
    if (choppedTree) {
      state.stats.treesChopped++;
    }
  }
  reconcileProvinces(state);
  return events;
}
function executeBuyAndPlace(state, provinceId, entityType, targetKey) {
  const events = [];
  const activeFaction = getActiveFaction(state);
  const province = state.provinces[provinceId];
  const targetCell = state.cells[targetKey];
  if (!province || !targetCell || province.faction !== activeFaction) {
    return events;
  }
  const validHexes = computeBuildableHexes(state, provinceId, entityType);
  if (!validHexes.has(targetKey)) {
    return events;
  }
  const cost = getProvincePurchaseCost(state, provinceId, entityType);
  province.money -= cost;
  if (entityType === "TRADING_POST" /* TRADING_POST */) {
    const footprint = findBestTradingPostFootprint(state, provinceId, targetKey);
    if (!footprint) {
      province.money += cost;
      return events;
    }
    if (!state.tradingPosts) state.tradingPosts = [];
    if (!state.nextTradingPostId) state.nextTradingPostId = 1;
    for (const hexKeyInCluster of footprint) {
      const c = state.cells[hexKeyInCluster];
      if (c) {
        c.entity = "TRADING_POST" /* TRADING_POST */;
        c.unitMoved = false;
      }
    }
    state.tradingPosts.push({
      id: state.nextTradingPostId++,
      faction: activeFaction,
      anchorKey: footprint[0],
      hexKeys: footprint
    });
    state.stats.farmsBuilt++;
    pushEvent(events, state, {
      type: "BUILDING_BUILT" /* BUILDING_BUILT */,
      faction: activeFaction,
      toKey: footprint[0],
      entity: "TRADING_POST" /* TRADING_POST */,
      amount: -cost,
      path: footprint
    });
  } else if (entityType === "FARM" /* FARM */ || entityType === "TOWER" /* TOWER */ || entityType === "STRONG_TOWER" /* STRONG_TOWER */ || entityType === "BEACON" /* BEACON */) {
    targetCell.entity = entityType;
    targetCell.unitMoved = false;
    if (entityType === "FARM" /* FARM */) {
      state.stats.farmsBuilt++;
    }
    pushEvent(events, state, {
      type: "BUILDING_BUILT" /* BUILDING_BUILT */,
      faction: activeFaction,
      toKey: targetKey,
      entity: entityType,
      amount: -cost
    });
  } else if (entityType === "HEAVY_CATAPULT" /* HEAVY_CATAPULT */) {
    if (targetCell.entity !== "CATAPULT" /* CATAPULT */) {
      province.money += cost;
      return events;
    }
    targetCell.entity = "HEAVY_CATAPULT" /* HEAVY_CATAPULT */;
    state.stats.unitsRecruited++;
    pushEvent(events, state, {
      type: "UNIT_MERGED" /* UNIT_MERGED */,
      faction: activeFaction,
      toKey: targetKey,
      entity: "HEAVY_CATAPULT" /* HEAVY_CATAPULT */,
      amount: -cost
    });
  } else {
    state.stats.unitsRecruited++;
    if (targetCell.faction === activeFaction) {
      if (isTree(targetCell.entity)) {
        targetCell.entity = entityType;
        targetCell.unitMoved = true;
        province.money += TREE_CHOP_BONUS;
        state.stats.treesChopped++;
        pushEvent(events, state, {
          type: "UNIT_BOUGHT" /* UNIT_BOUGHT */,
          faction: activeFaction,
          toKey: targetKey,
          entity: entityType,
          amount: -cost
        });
        pushEvent(events, state, {
          type: "TREE_CHOPPED" /* TREE_CHOPPED */,
          faction: activeFaction,
          toKey: targetKey,
          amount: TREE_CHOP_BONUS
        });
      } else if (isUnit(targetCell.entity)) {
        const merged = getMergedUnitType(entityType, targetCell.entity);
        if (merged) {
          targetCell.entity = merged;
          pushEvent(events, state, {
            type: "UNIT_MERGED" /* UNIT_MERGED */,
            faction: activeFaction,
            toKey: targetKey,
            entity: merged,
            amount: -cost
          });
        }
      } else {
        targetCell.entity = entityType;
        targetCell.unitMoved = false;
        pushEvent(events, state, {
          type: "UNIT_BOUGHT" /* UNIT_BOUGHT */,
          faction: activeFaction,
          toKey: targetKey,
          entity: entityType,
          amount: -cost
        });
      }
    } else {
      targetCell.faction = activeFaction;
      targetCell.entity = entityType;
      targetCell.unitMoved = true;
      state.stats.hexesCaptured++;
      pushEvent(events, state, {
        type: "UNIT_BOUGHT" /* UNIT_BOUGHT */,
        faction: activeFaction,
        toKey: targetKey,
        entity: entityType,
        amount: -cost
      });
      pushEvent(events, state, {
        type: "HEX_CAPTURED" /* HEX_CAPTURED */,
        faction: activeFaction,
        toKey: targetKey,
        entity: entityType
      });
    }
  }
  reconcileProvinces(state);
  return events;
}
function runEnvironmentalGrowth(state, events) {
  const treeMult = getTreeSpawnMultiplier(state.config.treeSpawnRate);
  const newPines = [];
  const newPalms = [];
  for (const cell of Object.values(state.cells)) {
    if (cell.entity === "GRAVE" /* GRAVE */) {
      if (treeMult === 0) {
        cell.entity = "NONE" /* NONE */;
      } else if (cell.isCoastal) {
        newPalms.push(cell.key);
      } else {
        newPines.push(cell.key);
      }
      continue;
    }
    if (treeMult === 0 || cell.entity !== "NONE" /* NONE */) continue;
    const neighbors = getNeighborKeys(cell.key).map((nk) => state.cells[nk]).filter((c) => Boolean(c));
    if (cell.isCoastal) {
      const adjacentPalms = neighbors.filter(
        (n) => n.entity === "PALM" /* PALM */
      ).length;
      const prob = Math.min(0.65, 0.24 * treeMult);
      if (adjacentPalms >= 1 && nextRandom(state) < prob) {
        newPalms.push(cell.key);
      }
    } else {
      const adjacentPines = neighbors.filter(
        (n) => n.entity === "PINE" /* PINE */
      ).length;
      const prob = Math.min(0.6, 0.22 * treeMult);
      if (adjacentPines >= 2 && nextRandom(state) < prob) {
        newPines.push(cell.key);
      }
    }
  }
  for (const key of newPines) {
    state.cells[key].entity = "PINE" /* PINE */;
    pushEvent(events, state, {
      type: "TREE_GROWN" /* TREE_GROWN */,
      faction: state.cells[key].faction,
      toKey: key,
      entity: "PINE" /* PINE */
    });
  }
  for (const key of newPalms) {
    state.cells[key].entity = "PALM" /* PALM */;
    pushEvent(events, state, {
      type: "TREE_GROWN" /* TREE_GROWN */,
      faction: state.cells[key].faction,
      toKey: key,
      entity: "PALM" /* PALM */
    });
  }
}
function advanceTurn(state) {
  const events = [];
  if (state.winner !== null) return events;
  const totalFactions = state.turnOrder.length;
  let wrappedRound = false;
  let nextIndex = state.activeFactionIndex;
  for (let step = 0; step < totalFactions; step++) {
    nextIndex = (nextIndex + 1) % totalFactions;
    if (nextIndex === 0) {
      wrappedRound = true;
    }
    const candidate = state.turnOrder[nextIndex];
    if (!state.factions[candidate].isEliminated) {
      break;
    }
  }
  state.activeFactionIndex = nextIndex;
  if (wrappedRound) {
    state.turn++;
    state.stats.turnsPlayed = state.turn;
    runEnvironmentalGrowth(state, events);
    tickBlackMarkPairs(state);
    tickFriendshipTimers(state);
    state.flares = state.flares.map((f) => ({ ...f, turnsRemaining: f.turnsRemaining - 1 })).filter((f) => f.turnsRemaining > 0);
  }
  const nextFaction = getActiveFaction(state);
  for (const cell of Object.values(state.cells)) {
    if (cell.faction === nextFaction && isUnit(cell.entity)) {
      cell.unitMoved = false;
    }
  }
  reconcileProvinces(state);
  const activeSubsidies = getActiveSubsidiesForFaction(state, nextFaction);
  const subsidyProvId = getSubsidyProvinceId(state, nextFaction);
  for (const province of Object.values(state.provinces)) {
    if (province.faction !== nextFaction) continue;
    const subsidyDelta = province.id === subsidyProvId ? activeSubsidies.incomingTotal - activeSubsidies.outgoingTotal : 0;
    province.money += province.netIncome - subsidyDelta;
    if (province.money < 0) {
      province.money = 0;
      for (const key of province.hexKeys) {
        const cell = state.cells[key];
        if (isUnit(cell.entity)) {
          cell.entity = "GRAVE" /* GRAVE */;
          cell.unitMoved = false;
        }
      }
      pushEvent(events, state, {
        type: "PROVINCE_BANKRUPT" /* PROVINCE_BANKRUPT */,
        faction: nextFaction,
        toKey: province.townKey
      });
    }
  }
  processTurnSubsidies(state, nextFaction);
  if (state.fireZones && state.fireZones.length > 0) {
    const survivingZones = [];
    for (const zone of state.fireZones) {
      if (zone.faction !== nextFaction) {
        if (zone.turnsRemaining > 0) survivingZones.push(zone);
        continue;
      }
      if (zone.turnsRemaining <= 0) continue;
      const burnKeys = getHexKeysInRadius(state, zone.centerKey, zone.radius);
      for (const bk of burnKeys) {
        const cell = state.cells[bk];
        if (!cell) continue;
        const res = applySiegeDamageToCell(
          state,
          cell,
          FIRE_ZONE_TICK_DAMAGE,
          nextFaction,
          "HEAVY_CATAPULT" /* HEAVY_CATAPULT */,
          null,
          "FIRE" /* FIRE */,
          "\u041E\u0433\u043E\u043D\u044C: "
        );
        if (res.damaged) {
          pushEvent(events, state, {
            type: "FIRE_ZONE_DAMAGE" /* FIRE_ZONE_DAMAGE */,
            faction: nextFaction,
            toKey: bk,
            amount: FIRE_ZONE_TICK_DAMAGE,
            note: res.note
          });
        }
      }
      const nextRem = zone.turnsRemaining - 1;
      if (nextRem > 0) {
        survivingZones.push({ ...zone, turnsRemaining: nextRem });
      }
    }
    state.fireZones = survivingZones;
  }
  if (state.regenerators && state.regenerators.length > 0) {
    state.regenerators = state.regenerators.map(
      (r) => r.faction === nextFaction ? { ...r, turnsRemaining: r.turnsRemaining - 1 } : r
    ).filter((r) => r.turnsRemaining > 0);
  }
  reconcileProvinces(state);
  if (wrappedRound) {
    for (const fId of state.turnOrder) {
      if (!state.incomeHistory[fId]) state.incomeHistory[fId] = [];
      state.incomeHistory[fId].push(state.factions[fId].totalNetIncome);
      if (state.incomeHistory[fId].length > 18) {
        state.incomeHistory[fId].shift();
      }
    }
  }
  pushEvent(events, state, {
    type: "TURN_CHANGED" /* TURN_CHANGED */,
    faction: nextFaction
  });
  if (state.winner !== null) {
    pushEvent(events, state, {
      type: "GAME_WON" /* GAME_WON */,
      faction: state.winner
    });
  }
  return events;
}

// src/domain/ai/aiService.ts
var BUYABLE_INFANTRY = [
  "PEASANT" /* PEASANT */,
  "SPEARMAN" /* SPEARMAN */,
  "BARON" /* BARON */,
  "KNIGHT" /* KNIGHT */
];
function isHostileBorderHex(state, key, faction) {
  return getNeighborKeys(key).some((nk) => {
    const n = state.cells[nk];
    return n && n.faction !== 0 /* NEUTRAL */ && !state.factions[n.faction]?.isEliminated && canAttackFaction(state, faction, n.faction);
  });
}
function isNeutralBorderHex(state, key, faction) {
  return getNeighborKeys(key).some((nk) => {
    const n = state.cells[nk];
    return n && n.faction !== faction && (n.faction === 0 /* NEUTRAL */ || Boolean(state.factions[n.faction]?.isEliminated));
  });
}
function countHostileNeighbors(state, key, faction) {
  let count = 0;
  for (const nk of getNeighborKeys(key)) {
    const n = state.cells[nk];
    if (n && n.faction !== 0 /* NEUTRAL */ && !state.factions[n.faction]?.isEliminated && canAttackFaction(state, faction, n.faction)) {
      count++;
    }
  }
  return count;
}
function isSpreadingTree(state, key) {
  const cell = state.cells[key];
  if (!cell) return false;
  if (cell.entity === "PALM" /* PALM */) {
    return true;
  }
  if (cell.entity === "PINE" /* PINE */) {
    return getNeighborKeys(key).some(
      (nk) => state.cells[nk]?.entity === "PINE" /* PINE */
    );
  }
  return false;
}
function countAdjacentFriendlyProvinces(state, targetKey, faction) {
  const provIds = /* @__PURE__ */ new Set();
  for (const nk of getNeighborKeys(targetKey)) {
    const n = state.cells[nk];
    if (n && n.faction === faction && n.provinceId) {
      provIds.add(n.provinceId);
    }
  }
  return provIds.size;
}
function countAdjacentFriendlyTradingPosts(state, key, faction) {
  const clusterIds = /* @__PURE__ */ new Set();
  for (const nk of getNeighborKeys(key)) {
    const n = state.cells[nk];
    if (!n || n.faction !== faction || n.entity !== "TRADING_POST" /* TRADING_POST */) {
      continue;
    }
    const cluster = getTradingPostClusterAt(state, nk);
    if (cluster) {
      clusterIds.add(cluster.id);
    }
  }
  return clusterIds.size;
}
function countAdjacentFriendlyFarms(state, key, faction) {
  let count = 0;
  for (const nk of getNeighborKeys(key)) {
    const n = state.cells[nk];
    if (n && n.faction === faction && n.entity === "FARM" /* FARM */) {
      count++;
    }
  }
  return count;
}
function computeProvinceSplitBonus(state, targetKey, enemyFaction) {
  const neighbors = getNeighborKeys(targetKey);
  const enemyFlags = [];
  let touchesTown = false;
  let touchesFarm = false;
  let touchesTradingPost = false;
  for (const nk of neighbors) {
    const n = state.cells[nk];
    const isEnemy = Boolean(n && n.faction === enemyFaction);
    enemyFlags.push(isEnemy);
    if (isEnemy && n) {
      if (n.entity === "TOWN" /* TOWN */) touchesTown = true;
      if (n.entity === "FARM" /* FARM */) touchesFarm = true;
      if (n.entity === "TRADING_POST" /* TRADING_POST */) touchesTradingPost = true;
    }
  }
  let transitions = 0;
  for (let i = 0; i < enemyFlags.length; i++) {
    if (enemyFlags[i] && !enemyFlags[(i + 1) % enemyFlags.length]) {
      transitions++;
    }
  }
  let bonus = 0;
  if (transitions >= 2) bonus += 20;
  if (touchesTown) bonus += 14;
  if (touchesTradingPost) bonus += 16;
  if (touchesFarm) bonus += 8;
  return bonus;
}
function computeFrontDistanceMap(state, province, faction) {
  const dist = /* @__PURE__ */ new Map();
  const queue = [];
  for (const key of province.hexKeys) {
    if (isHostileBorderHex(state, key, faction)) {
      dist.set(key, 0);
      queue.push(key);
    }
  }
  if (queue.length === 0) {
    for (const key of province.hexKeys) {
      if (isNeutralBorderHex(state, key, faction)) {
        dist.set(key, 0);
        queue.push(key);
      }
    }
  }
  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    const d = dist.get(curr);
    for (const nk of getNeighborKeys(curr)) {
      const n = state.cells[nk];
      if (!n || n.provinceId !== province.id || dist.has(nk)) continue;
      dist.set(nk, d + 1);
      queue.push(nk);
    }
  }
  return dist;
}
function isTownThreatened(state, province, faction) {
  return isHostileBorderHex(state, province.townKey, faction);
}
function scoreTargetHex(state, faction, targetKey, difficulty, world, provinceMoneyTight) {
  const cell = state.cells[targetKey];
  if (!cell) return -999;
  let score = 0;
  if (cell.faction !== faction) {
    const adjOwnProvs = countAdjacentFriendlyProvinces(state, targetKey, faction);
    if (adjOwnProvs >= 2 && difficulty !== "EASY" /* EASY */) {
      score += 36;
    }
    if (cell.faction === 0 /* NEUTRAL */) {
      score += state.turn <= 4 ? 22 : 18;
      if (isTree(cell.entity)) score += provinceMoneyTight ? 7 : 4;
      const ownNeighbors = getNeighborKeys(targetKey).filter(
        (nk) => state.cells[nk]?.faction === faction
      ).length;
      score += ownNeighbors * 2;
    } else {
      const enemyProfile = world.profiles[cell.faction];
      score += 35;
      if (cell.entity === "TOWN" /* TOWN */) score += 48;
      if (cell.entity === "TRADING_POST" /* TRADING_POST */) score += 52;
      if (cell.entity === "HEAVY_CATAPULT" /* HEAVY_CATAPULT */) score += 62;
      if (cell.entity === "CATAPULT" /* CATAPULT */) score += 44;
      if (cell.entity === "FARM" /* FARM */) score += 32;
      if (cell.entity === "STRONG_TOWER" /* STRONG_TOWER */) score += 30;
      if (cell.entity === "TOWER" /* TOWER */) score += 24;
      if (cell.entity === "BEACON" /* BEACON */) score += 16;
      if (isInfantryUnit(cell.entity)) {
        score += 20 + getUnitStrength(cell.entity) * 4;
      }
      if (difficulty !== "EASY" /* EASY */ && (world.hegemonFaction === cell.faction || world.diplomaticFrontrunner === cell.faction || enemyProfile?.isDiplomaticThreat)) {
        score += 11;
      }
      const threatensOurTown = getNeighborKeys(targetKey).some((nk) => {
        const n = state.cells[nk];
        return n && n.faction === faction && n.entity === "TOWN" /* TOWN */;
      });
      if (threatensOurTown) {
        score += 28;
      }
      if (difficulty !== "EASY" /* EASY */) {
        const enemyNeighbors = getNeighborKeys(targetKey).filter((nk) => {
          const n = state.cells[nk];
          return n && n.faction === cell.faction;
        }).length;
        score += enemyNeighbors * 3;
        score += computeProvinceSplitBonus(state, targetKey, cell.faction);
      }
    }
  } else {
    if (isTree(cell.entity)) {
      const spreading = isSpreadingTree(state, targetKey);
      score += spreading ? 25 : 16;
      if (provinceMoneyTight) score += 8;
    } else if (cell.entity === "GRAVE" /* GRAVE */) {
      score += 12;
    } else {
      score -= 8;
    }
  }
  return score;
}
function canSustainUpkeep(province, additionalUpkeep, difficulty) {
  const projectedNext = province.money + province.netIncome - additionalUpkeep;
  if (projectedNext < 0) return false;
  const buffer = difficulty === "HARD" /* HARD */ ? -1 : 0;
  return province.netIncome - additionalUpkeep >= buffer;
}
function hasHighDefenseThreatNearProvince(state, province, faction, minProtection) {
  for (const key of province.hexKeys) {
    for (const nk of getNeighborKeys(key)) {
      const n = state.cells[nk];
      if (!n || n.faction === faction || !canAttackFaction(state, faction, n.faction)) {
        continue;
      }
      if (getHexProtection(state, nk) >= minProtection) {
        return true;
      }
    }
  }
  return false;
}
function countCatapultTargetsFromHex(key, catapultEntity, visible, hostileDestructibleCells) {
  const origin = parseHexKey(key);
  const { min, max } = getCatapultRange(catapultEntity);
  let count = 0;
  for (let i = 0; i < hostileDestructibleCells.length; i++) {
    const cell = hostileDestructibleCells[i];
    if (visible && !visible.has(cell.key)) continue;
    const d = hexDistance(origin, cell);
    if (d >= min && d <= max) {
      count++;
    }
  }
  return count;
}
function scoreHeavyUpgradeTargetsFromHex(key, visible, hostileDestructibleCells) {
  const origin = parseHexKey(key);
  const { min, max } = getCatapultRange("HEAVY_CATAPULT" /* HEAVY_CATAPULT */);
  let count = 0;
  let value = 0;
  for (let i = 0; i < hostileDestructibleCells.length; i++) {
    const cell = hostileDestructibleCells[i];
    if (visible && !visible.has(cell.key)) continue;
    const d = hexDistance(origin, cell);
    if (d < min || d > max) continue;
    count++;
    switch (cell.entity) {
      case "STRONG_TOWER" /* STRONG_TOWER */:
      case "HEAVY_CATAPULT" /* HEAVY_CATAPULT */:
        value += 16;
        break;
      case "TRADING_POST" /* TRADING_POST */:
      case "KNIGHT" /* KNIGHT */:
        value += 14;
        break;
      case "TOWER" /* TOWER */:
      case "BARON" /* BARON */:
      case "CATAPULT" /* CATAPULT */:
      case "TOWN" /* TOWN */:
        value += 10;
        break;
      case "FARM" /* FARM */:
        value += 7;
        break;
      default:
        value += 4;
        break;
    }
  }
  return { count, value };
}
function minDistanceToHostile(key, hostileCells) {
  const origin = parseHexKey(key);
  let best = 999;
  for (let i = 0; i < hostileCells.length; i++) {
    const d = hexDistance(origin, hostileCells[i]);
    if (d < best) best = d;
  }
  return best;
}
function pickBestRegeneratorHex(state, province, faction) {
  const candidates = computeRegeneratorHexes(state, province.id);
  if (candidates.size === 0) return null;
  let best = null;
  for (const key of candidates) {
    if (isHexInRegeneratorRadius(state, faction, key)) continue;
    const center = parseHexKey(key);
    let farmCount = 0;
    let unitCount = 0;
    let catapultCount = 0;
    let heavyCatapultCount = 0;
    let frontlineCount = 0;
    for (const pk of province.hexKeys) {
      if (hexDistance(center, parseHexKey(pk)) > REGENERATOR_RADIUS) continue;
      const c = state.cells[pk];
      if (!c) continue;
      if (c.entity === "FARM" /* FARM */) farmCount++;
      if (isInfantryUnit(c.entity)) unitCount++;
      if (c.entity === "CATAPULT" /* CATAPULT */) catapultCount++;
      if (c.entity === "HEAVY_CATAPULT" /* HEAVY_CATAPULT */) {
        catapultCount++;
        heavyCatapultCount++;
      }
      if (isHostileBorderHex(state, pk, faction)) frontlineCount++;
    }
    const safeBonus = isHostileBorderHex(state, key, faction) ? -6 : 5;
    const score = farmCount * 16 + unitCount * 10 + catapultCount * 22 + heavyCatapultCount * 16 + frontlineCount * 4 + safeBonus;
    if (score > 0 && (!best || score > best.score)) {
      best = {
        key,
        farmCount,
        unitCount,
        catapultCount,
        heavyCatapultCount,
        score
      };
    }
  }
  return best;
}
function pickBestFlareTarget(state, faction, visible, difficulty) {
  const frontierFogged = [];
  for (const cell of Object.values(state.cells)) {
    if (visible.has(cell.key)) continue;
    if (getNeighborKeys(cell.key).some((nk) => visible.has(nk))) {
      frontierFogged.push(cell.key);
    }
  }
  if (frontierFogged.length === 0) return null;
  const allFoggedCoords = Object.values(state.cells).filter((c) => !visible.has(c.key)).map((c) => ({ key: c.key, q: c.q, r: c.r, faction: c.faction }));
  let bestKey = null;
  let bestScore = 0;
  for (const candidateKey of frontierFogged) {
    const center = parseHexKey(candidateKey);
    let revealedFog = 0;
    let enemyHint = 0;
    for (const f of allFoggedCoords) {
      if (hexDistance(center, f) <= FLARE_RADIUS) {
        revealedFog++;
        if (difficulty === "HARD" /* HARD */ && f.faction !== 0 /* NEUTRAL */ && canAttackFaction(state, faction, f.faction)) {
          enemyHint++;
        }
      }
    }
    const score = revealedFog * 2 + enemyHint * 3;
    if (revealedFog >= 5 && score > bestScore) {
      bestScore = score;
      bestKey = candidateKey;
    }
  }
  return bestKey;
}
function scoreDefenseTowerHex(state, key, faction, towerStrength) {
  const hostileCount = countHostileNeighbors(state, key, faction);
  const covers = [key, ...getNeighborKeys(key)];
  let score = hostileCount * 10;
  let shieldedFrontline = 0;
  for (const ck of covers) {
    const c = state.cells[ck];
    if (!c || c.faction !== faction) continue;
    const currentProt = getHexProtection(state, ck);
    if (currentProt >= towerStrength) continue;
    const gain = towerStrength - currentProt;
    if (c.entity === "TOWN" /* TOWN */) score += gain * 16;
    else if (c.entity === "TRADING_POST" /* TRADING_POST */) score += gain * 18;
    else if (c.entity === "FARM" /* FARM */) score += gain * 11;
    else if (c.entity === "HEAVY_CATAPULT" /* HEAVY_CATAPULT */) score += gain * 16;
    else if (c.entity === "CATAPULT" /* CATAPULT */) score += gain * 12;
    if (isHostileBorderHex(state, ck, faction)) {
      shieldedFrontline++;
      score += gain * 8;
    } else {
      score += gain * 2;
    }
  }
  if (shieldedFrontline === 0 && hostileCount === 0) return -1;
  return score;
}
function runSingleAiStep(state, precomputedWorld) {
  const faction = getActiveFaction(state);
  const difficulty = state.config.difficulty;
  const world = precomputedWorld ?? evaluateWorldPower(state);
  const visible = state.config.fogOfWar ? computeVisibleHexes(state, faction) : null;
  const hostileCells = [];
  const hostileDestructibleCells = [];
  const readyCatapults = [];
  const readyUnitKeys = [];
  let factionHasHeavyCatapult = false;
  for (const cell of Object.values(state.cells)) {
    if (cell.faction === faction) {
      if (cell.entity === "HEAVY_CATAPULT" /* HEAVY_CATAPULT */) {
        factionHasHeavyCatapult = true;
      }
      if (!cell.unitMoved && cell.provinceId && isUnit(cell.entity)) {
        if (isCatapult(cell.entity)) {
          readyCatapults.push(cell);
        } else {
          readyUnitKeys.push(cell.key);
        }
      }
    } else if (cell.faction !== 0 /* NEUTRAL */ && canAttackFaction(state, faction, cell.faction)) {
      hostileCells.push(cell);
      if (cell.entity !== "NONE" /* NONE */ && cell.entity !== "GRAVE" /* GRAVE */) {
        hostileDestructibleCells.push(cell);
      }
    }
  }
  readyCatapults.sort(
    (a, b) => getEffectiveCatapultDamage(state, faction, b.entity, b.key) - getEffectiveCatapultDamage(state, faction, a.entity, a.key)
  );
  for (const cat of readyCatapults) {
    const prov = cat.provinceId ? state.provinces[cat.provinceId] : null;
    if (!prov) continue;
    const availableAmmo = getAvailableCatapultAmmo(cat.entity);
    const scoreCellForAmmo = (k, effDmg, ammo) => {
      const cell = state.cells[k];
      if (!cell || cell.faction === faction || cell.faction === 0 /* NEUTRAL */ || !canAttackFaction(state, faction, cell.faction)) {
        return 0;
      }
      const e = cell.entity;
      if (e === "NONE" /* NONE */ || e === "GRAVE" /* GRAVE */ || isTree(e)) return 0;
      if (ammo === "ARROWS" /* ARROWS */ && e === "STRONG_TOWER" /* STRONG_TOWER */) {
        return 0;
      }
      let s = 12;
      if (e === "STRONG_TOWER" /* STRONG_TOWER */) s = effDmg >= 2 ? 78 : 56;
      else if (e === "HEAVY_CATAPULT" /* HEAVY_CATAPULT */) s = effDmg >= 2 ? 76 : 60;
      else if (e === "TRADING_POST" /* TRADING_POST */) s = 64;
      else if (e === "KNIGHT" /* KNIGHT */)
        s = effDmg >= 3 ? 72 : effDmg >= 2 ? 60 : 48;
      else if (e === "TOWER" /* TOWER */) s = 50;
      else if (e === "BARON" /* BARON */)
        s = effDmg >= 3 ? 62 : effDmg >= 2 ? 52 : 44;
      else if (e === "CATAPULT" /* CATAPULT */) s = 48;
      else if (e === "TOWN" /* TOWN */) s = effDmg >= 2 ? 46 : 30;
      else if (e === "FARM" /* FARM */) s = 38;
      else if (e === "SPEARMAN" /* SPEARMAN */) s = 28;
      else if (e === "BEACON" /* BEACON */) s = 24;
      const touchesUs = getNeighborKeys(k).some(
        (nk) => state.cells[nk]?.faction === faction
      );
      if (touchesUs) s += 10;
      return s;
    };
    let bestShot = null;
    for (const ammo of availableAmmo) {
      const cost = getCatapultAmmoCost(ammo);
      if (prov.money < cost) continue;
      if (ammo === "FIRE" /* FIRE */ && (prov.money + prov.netIncome - cost < 0 || difficulty === "EASY" /* EASY */ && prov.money < cost + 16)) {
        continue;
      }
      if (ammo === "ARROWS" /* ARROWS */ && prov.money + prov.netIncome - cost < -2) {
        continue;
      }
      const validTargetSet = computeCatapultTargets(state, cat.key, ammo);
      if (validTargetSet.size === 0) continue;
      const effDmg = getEffectiveCatapultAmmoDamage(
        state,
        faction,
        cat.entity,
        cat.key,
        ammo
      );
      const blastRadius = getCatapultAmmoBlastRadius(ammo);
      const fireTickMultiplier = ammo === "FIRE" /* FIRE */ ? 2 : 1;
      const costPenalty = cost * 1.45;
      const candidateCenters = /* @__PURE__ */ new Set();
      for (const hCell of hostileCells) {
        if (visible !== null && !visible.has(hCell.key)) continue;
        if (scoreCellForAmmo(hCell.key, effDmg, ammo) <= 0) continue;
        if (blastRadius <= 0) {
          if (validTargetSet.has(hCell.key)) {
            candidateCenters.add(hCell.key);
          }
        } else {
          for (const nearKey of getHexKeysInRadius(state, hCell.key, blastRadius)) {
            if (validTargetSet.has(nearKey)) {
              candidateCenters.add(nearKey);
            }
          }
        }
      }
      for (const tKey of candidateCenters) {
        const blastHexes = getHexKeysInRadius(state, tKey, blastRadius);
        let rawVal = 0;
        let hitTargets = 0;
        for (const bk of blastHexes) {
          if (visible !== null && !visible.has(bk)) continue;
          const v = scoreCellForAmmo(bk, effDmg, ammo);
          if (v > 0) {
            rawVal += v;
            hitTargets++;
          }
        }
        if (hitTargets === 0) continue;
        if (ammo === "ARROWS" /* ARROWS */ && hitTargets < 2) continue;
        if (ammo === "FIRE" /* FIRE */ && hitTargets < 3) continue;
        const netScore = rawVal * fireTickMultiplier - costPenalty;
        if (netScore > 14 && (!bestShot || netScore > bestShot.score)) {
          bestShot = { targetKey: tKey, ammo, score: netScore };
        }
      }
    }
    if (bestShot) {
      const events = executeCatapultFire(
        state,
        cat.key,
        bestShot.targetKey,
        bestShot.ammo
      );
      if (events.length > 0) return { events, performed: true };
    } else if (difficulty !== "EASY" /* EASY */ && hostileCells.length > 0 && getCatapultMoveSteps(cat.entity) > 0) {
      const { min: catMin, max: catMax } = getCatapultRange(cat.entity);
      const currDist = minDistanceToHostile(cat.key, hostileCells);
      const inRegenNow = isHexInRegeneratorRadius(state, faction, cat.key);
      if (currDist > catMax || currDist < catMin || !inRegenNow) {
        const reachable = computeReachableHexes(state, cat.key);
        let bestSpot = null;
        for (const toKey of reachable.keys()) {
          if (isHostileBorderHex(state, toKey, faction)) continue;
          const nextDist = minDistanceToHostile(toKey, hostileCells);
          const nextTargets = countCatapultTargetsFromHex(
            toKey,
            cat.entity,
            visible,
            hostileDestructibleCells
          );
          const nextInRegen = isHexInRegeneratorRadius(state, faction, toKey);
          let moveScore = 0;
          if (nextTargets > 0) {
            moveScore = 30 + nextTargets * 8 + (nextInRegen ? 22 : 0);
          } else if (currDist > catMax && nextDist < currDist) {
            moveScore = 15 + (currDist - nextDist) * 6 + (nextInRegen ? 10 : 0);
          } else if (currDist < catMin && nextDist >= catMin) {
            moveScore = 24 + (nextInRegen ? 12 : 0);
          } else if (!inRegenNow && nextInRegen && nextDist <= catMax) {
            moveScore = 18;
          }
          if (moveScore > 0 && (!bestSpot || moveScore > bestSpot.score)) {
            bestSpot = { key: toKey, score: moveScore };
          }
        }
        if (bestSpot) {
          const events = executeUnitMove(state, cat.key, bestSpot.key);
          if (events.length > 0) return { events, performed: true };
        }
      }
    }
  }
  const myProvinces = Object.values(state.provinces).filter((p) => p.faction === faction).sort((a, b) => {
    const aThreat = isTownThreatened(state, a, faction) ? 1e3 : 0;
    const bThreat = isTownThreatened(state, b, faction) ? 1e3 : 0;
    return bThreat + b.money + b.hexKeys.length - (aThreat + a.money + a.hexKeys.length);
  });
  const frontMaps = /* @__PURE__ */ new Map();
  for (const prov of myProvinces) {
    frontMaps.set(prov.id, computeFrontDistanceMap(state, prov, faction));
  }
  let bestMove = null;
  for (const unitKey of readyUnitKeys) {
    const unitCell = state.cells[unitKey];
    const prov = unitCell.provinceId ? state.provinces[unitCell.provinceId] : null;
    if (!prov) continue;
    const provTight = prov.money + prov.netIncome < 4 || prov.netIncome < 0;
    const reachable = computeReachableHexes(state, unitKey);
    const unitEffectiveStr = getEffectiveUnitStrength(
      state,
      faction,
      unitCell.entity,
      unitKey
    );
    const frontDistMap = frontMaps.get(prov.id);
    const fromFrontDist = frontDistMap?.get(unitKey) ?? 99;
    const guardingEndangeredTown = hexDistance(parseHexKey(unitKey), parseHexKey(prov.townKey)) <= 1 && isTownThreatened(state, prov, faction);
    for (const targetKey of reachable.keys()) {
      const targetCell = state.cells[targetKey];
      if (targetCell.faction === faction && isInfantryUnit(targetCell.entity)) {
        if (difficulty === "EASY" /* EASY */) continue;
        const merged = getMergedUnitType(unitCell.entity, targetCell.entity);
        if (!merged) continue;
        const mergedStrength = getUnitStrength(merged);
        const upkeepDelta = getEntityUpkeep(merged) - getEntityUpkeep(unitCell.entity) - getEntityUpkeep(targetCell.entity);
        if (canSustainUpkeep(prov, upkeepDelta, difficulty) && hasHighDefenseThreatNearProvince(
          state,
          prov,
          faction,
          Math.max(unitEffectiveStr, getUnitStrength(targetCell.entity))
        )) {
          const nearFrontBonus = (frontDistMap?.get(targetKey) ?? 99) <= 1 ? 8 : 0;
          const mergeScore = 18 + mergedStrength * 4 + nearFrontBonus;
          if (!bestMove || mergeScore > bestMove.score) {
            bestMove = { from: unitKey, to: targetKey, score: mergeScore };
          }
        }
        continue;
      }
      let score = scoreTargetHex(
        state,
        faction,
        targetKey,
        difficulty,
        world,
        provTight
      );
      if (targetCell.faction !== faction) {
        const prot = getHexProtection(state, targetKey);
        const overkill = Math.max(0, unitEffectiveStr - (prot + 1));
        score -= overkill * 4;
      } else if (targetCell.entity === "NONE" /* NONE */ && frontDistMap) {
        const toFrontDist = frontDistMap.get(targetKey) ?? 99;
        if (fromFrontDist > 0 && toFrontDist < fromFrontDist) {
          score = 8 + (fromFrontDist - toFrontDist) * 5;
          if (hexDistance(parseHexKey(targetKey), parseHexKey(prov.townKey)) <= 1 && isTownThreatened(state, prov, faction)) {
            score += 12;
          }
        } else {
          score = -20;
        }
      }
      if (guardingEndangeredTown && targetCell.faction === faction && !isTree(targetCell.entity)) {
        score -= 12;
      }
      if (score > 0 && (!bestMove || score > bestMove.score)) {
        bestMove = { from: unitKey, to: targetKey, score };
      }
    }
  }
  if (bestMove) {
    const events = executeUnitMove(state, bestMove.from, bestMove.to);
    if (events.length > 0) {
      return { events, performed: true };
    }
  }
  if (myProvinces.length >= 2) {
    const provFrontInfo = /* @__PURE__ */ new Map();
    for (const p of myProvinces) {
      provFrontInfo.set(p.id, {
        hasHostile: p.hexKeys.some((k) => isHostileBorderHex(state, k, faction)),
        hasNeutral: p.hexKeys.some((k) => isNeutralBorderHex(state, k, faction)),
        threatened: isTownThreatened(state, p, faction)
      });
    }
    const endangeredProvs = myProvinces.filter((p) => p.money + p.netIncome < 0).sort((a, b) => a.money + a.netIncome - (b.money + b.netIncome));
    for (const recipient of endangeredProvs) {
      const need = Math.max(1, -(recipient.money + recipient.netIncome) + 2);
      const donor = myProvinces.filter((d) => {
        if (d.id === recipient.id) return false;
        const safeSpare = Math.min(
          d.money,
          d.money + Math.min(0, d.netIncome) - 4
        );
        return safeSpare >= 1;
      }).sort((a, b) => b.money + b.netIncome - (a.money + a.netIncome))[0];
      if (donor) {
        const safeSpare = Math.min(
          donor.money,
          donor.money + Math.min(0, donor.netIncome) - 4
        );
        const amount = Math.min(need, safeSpare);
        if (amount >= 1) {
          const events = executeTransferProvinceMoney(
            state,
            donor.id,
            recipient.id,
            amount
          );
          if (events.length > 0) return { events, performed: true };
        }
      }
    }
    const frontlineRecipients = myProvinces.filter((p) => {
      const info = provFrontInfo.get(p.id);
      if (!info.hasHostile && !info.threatened) return false;
      const desired = info.threatened || difficulty === "HARD" /* HARD */ ? 36 : 26;
      return p.money < desired;
    }).sort((a, b) => {
      const aThr = provFrontInfo.get(a.id).threatened ? 100 : 0;
      const bThr = provFrontInfo.get(b.id).threatened ? 100 : 0;
      return bThr - aThr || a.money - b.money;
    });
    if (frontlineRecipients.length > 0) {
      const recipient = frontlineRecipients[0];
      const recInfo = provFrontInfo.get(recipient.id);
      const desired = recInfo.threatened || difficulty === "HARD" /* HARD */ ? 36 : 26;
      const donor = myProvinces.filter((d) => {
        if (d.id === recipient.id) return false;
        const dInfo = provFrontInfo.get(d.id);
        if (dInfo.hasHostile || dInfo.threatened) return false;
        if (d.netIncome < 0) return false;
        const keepReserve = dInfo.hasNeutral ? 14 : 10;
        return d.money - keepReserve >= 8;
      }).sort((a, b) => b.money - a.money)[0];
      if (donor) {
        const dInfo = provFrontInfo.get(donor.id);
        const keepReserve = dInfo.hasNeutral ? 14 : 10;
        const amount = Math.min(
          donor.money - keepReserve,
          desired - recipient.money
        );
        if (amount >= 8) {
          const events = executeTransferProvinceMoney(
            state,
            donor.id,
            recipient.id,
            amount
          );
          if (events.length > 0) return { events, performed: true };
        }
      }
    }
    const borderRecipients = myProvinces.filter((p) => {
      const info = provFrontInfo.get(p.id);
      return (info.hasHostile || info.hasNeutral) && p.money < 28;
    }).sort((a, b) => a.money - b.money);
    if (borderRecipients.length > 0) {
      const recipient = borderRecipients[0];
      const donor = myProvinces.filter((d) => {
        if (d.id === recipient.id) return false;
        const dInfo = provFrontInfo.get(d.id);
        return !dInfo.hasHostile && !dInfo.hasNeutral && !dInfo.threatened && d.netIncome >= 0 && d.money >= 28;
      }).sort((a, b) => b.money - a.money)[0];
      if (donor) {
        const amount = Math.min(donor.money - 16, 28 - recipient.money);
        if (amount >= 8) {
          const events = executeTransferProvinceMoney(
            state,
            donor.id,
            recipient.id,
            amount
          );
          if (events.length > 0) return { events, performed: true };
        }
      }
    }
  }
  for (const province of myProvinces) {
    const projectedNextMoney = province.money + province.netIncome;
    const isBankruptRisk = projectedNextMoney < 0;
    const hasHostileFront = province.hexKeys.some(
      (k) => isHostileBorderHex(state, k, faction)
    );
    const hasNeutralAdj = province.hexKeys.some(
      (k) => isNeutralBorderHex(state, k, faction)
    );
    if (isBankruptRisk || province.netIncome < 0 && province.money < 10 || difficulty === "HARD" /* HARD */ && province.netIncome <= 2) {
      const demolishable = [...computeDemolishableHexes(state, province.id)];
      const obsolete = demolishable.find((k) => {
        const ent = state.cells[k].entity;
        if (ent === "FARM" /* FARM */ || ent === "TRADING_POST" /* TRADING_POST */) {
          return false;
        }
        if (ent === "TOWER" /* TOWER */ || ent === "STRONG_TOWER" /* STRONG_TOWER */) {
          const shieldsFront = [k, ...getNeighborKeys(k)].some(
            (nk) => state.cells[nk]?.faction === faction && isHostileBorderHex(state, nk, faction)
          );
          return !shieldsFront;
        }
        return ent === "BEACON" /* BEACON */ && (isBankruptRisk || province.netIncome < -2);
      });
      if (obsolete) {
        const events = executeDemolishBuilding(state, province.id, obsolete);
        if (events.length > 0) return { events, performed: true };
      }
    }
    const farmCost = getProvincePurchaseCost(state, province.id, "FARM" /* FARM */);
    if (isBankruptRisk && province.money >= farmCost) {
      const farmHexes2 = [
        ...computeBuildableHexes(state, province.id, "FARM" /* FARM */)
      ];
      if (farmHexes2.length > 0) {
        farmHexes2.sort((a, b) => {
          const scoreFarm = (k) => (isHostileBorderHex(state, k, faction) ? -14 : 12) + getHexProtection(state, k) * 3 + countAdjacentFriendlyTradingPosts(state, k, faction) * 18 + countAdjacentFriendlyFarms(state, k, faction) * 4 + (isHexInRegeneratorRadius(state, faction, k) ? 10 : 0);
          return scoreFarm(b) - scoreFarm(a);
        });
        const events = executeBuyAndPlace(
          state,
          province.id,
          "FARM" /* FARM */,
          farmHexes2[0]
        );
        if (events.length > 0) return { events, performed: true };
      }
    }
    const activeProvRegenerators = (state.regenerators ?? []).filter(
      (r) => r.faction === faction && state.cells[r.centerKey]?.provinceId === province.id
    ).length;
    const maxRegenerators = difficulty === "HARD" /* HARD */ ? Math.max(1, Math.min(3, Math.floor(province.hexKeys.length / 10))) : 1;
    if (!isBankruptRisk && activeProvRegenerators < maxRegenerators && province.money >= REGENERATOR_COST) {
      const candidate = pickBestRegeneratorHex(state, province, faction);
      if (candidate) {
        const effectiveNetUpkeep = REGENERATOR_UPKEEP - candidate.farmCount * REGENERATOR_FARM_BONUS;
        const worthPlacing = candidate.farmCount >= 2 || candidate.heavyCatapultCount >= 1 && hostileDestructibleCells.length > 0 || candidate.catapultCount >= 1 && (candidate.farmCount >= 1 || difficulty !== "EASY" /* EASY */ && hostileDestructibleCells.length >= 2) || candidate.farmCount >= 1 && candidate.unitCount >= 1 || difficulty !== "EASY" /* EASY */ && candidate.unitCount >= 2 && hasHostileFront;
        if (worthPlacing && canSustainUpkeep(province, Math.max(0, effectiveNetUpkeep), difficulty)) {
          const events = executePlaceRegenerator(
            state,
            province.id,
            candidate.key
          );
          if (events.length > 0) return { events, performed: true };
        }
      }
    }
    const tradingPostCost = getProvincePurchaseCost(
      state,
      province.id,
      "TRADING_POST" /* TRADING_POST */
    );
    if (!isBankruptRisk && province.farmCount >= 1 && province.hexKeys.length >= 6 && province.money >= tradingPostCost) {
      const tpAnchors = [
        ...computeBuildableHexes(state, province.id, "TRADING_POST" /* TRADING_POST */)
      ];
      if (tpAnchors.length > 0) {
        const seenFootprints = /* @__PURE__ */ new Set();
        let bestTp = null;
        for (const anchorKey of tpAnchors) {
          const footprint = findBestTradingPostFootprint(
            state,
            province.id,
            anchorKey
          );
          if (!footprint) continue;
          const sig = [...footprint].sort().join("|");
          if (seenFootprints.has(sig)) continue;
          seenFootprints.add(sig);
          const exposedUnshielded = footprint.some(
            (k) => isHostileBorderHex(state, k, faction) && getHexProtection(state, k) < 2
          );
          if (exposedUnshielded && hasHostileFront) continue;
          const replacedInsideFarms = footprint.filter(
            (k) => state.cells[k]?.entity === "FARM" /* FARM */
          ).length;
          const adjOutsideFarms = countTradingPostAdjacentFarms(
            state,
            faction,
            footprint
          );
          const netGain = TRADING_POST_BASE_INCOME + adjOutsideFarms * TRADING_POST_FARM_SYNERGY - replacedInsideFarms * FARM_INCOME;
          if (netGain < 8) continue;
          const clusterSet = new Set(footprint);
          const ringEmpty = /* @__PURE__ */ new Set();
          for (const fk of footprint) {
            for (const nk of getNeighborKeys(fk)) {
              if (clusterSet.has(nk)) continue;
              const nc = state.cells[nk];
              if (nc && nc.provinceId === province.id && nc.entity === "NONE" /* NONE */ && !isHostileBorderHex(state, nk, faction)) {
                ringEmpty.add(nk);
              }
            }
          }
          const payback = tradingPostCost / Math.max(1, netGain);
          const safetyScore = footprint.reduce(
            (acc, k) => acc + (isHostileBorderHex(state, k, faction) ? -14 : 6) + getHexProtection(state, k) * 3,
            0
          );
          const score = netGain * 6 + ringEmpty.size * 2 + safetyScore;
          if (!bestTp || score > bestTp.score) {
            bestTp = { anchorKey, netGain, payback, score };
          }
        }
        const maxTpPayback = difficulty === "HARD" /* HARD */ ? 5.2 : difficulty === "BALANCED" /* BALANCED */ ? 4.4 : 3.6;
        if (bestTp && bestTp.payback <= maxTpPayback) {
          const events = executeBuyAndPlace(
            state,
            province.id,
            "TRADING_POST" /* TRADING_POST */,
            bestTp.anchorKey
          );
          if (events.length > 0) return { events, performed: true };
        }
      }
    }
    const farmHexes = province.money >= farmCost ? [...computeBuildableHexes(state, province.id, "FARM" /* FARM */)] : [];
    const earlyLandGrabPriority = state.turn <= 2 && hasNeutralAdj && province.money < farmCost + 10;
    const maxFarmCostForRoi = difficulty === "HARD" /* HARD */ ? 36 : difficulty === "BALANCED" /* BALANCED */ ? 28 : 22;
    if (farmHexes.length > 0 && !earlyLandGrabPriority && farmCost <= maxFarmCostForRoi && province.farmCount < Math.max(2, Math.floor(province.hexKeys.length * 0.55))) {
      farmHexes.sort((a, b) => {
        const scoreFarm = (k) => (isHostileBorderHex(state, k, faction) ? -16 : 14) + getHexProtection(state, k) * 3 + countAdjacentFriendlyTradingPosts(state, k, faction) * 18 + countAdjacentFriendlyFarms(state, k, faction) * 5 + (isHexInRegeneratorRadius(state, faction, k) ? 12 : 0);
        return scoreFarm(b) - scoreFarm(a);
      });
      const bestFarmHex = farmHexes[0];
      const safeSpot = !isHostileBorderHex(state, bestFarmHex, faction);
      const regenBoost = isHexInRegeneratorRadius(state, faction, bestFarmHex) ? REGENERATOR_FARM_BONUS : 0;
      const tpSynergyBoost = countAdjacentFriendlyTradingPosts(state, bestFarmHex, faction) * TRADING_POST_FARM_SYNERGY;
      const effectiveFarmIncome = FARM_INCOME + regenBoost + tpSynergyBoost;
      const paybackTurns = farmCost / effectiveFarmIncome;
      const shouldBuildFarm = (safeSpot || !hasHostileFront) && (paybackTurns <= (difficulty === "HARD" /* HARD */ ? 7.5 : 6) || province.netIncome < 4);
      if (shouldBuildFarm) {
        const events = executeBuyAndPlace(
          state,
          province.id,
          "FARM" /* FARM */,
          bestFarmHex
        );
        if (events.length > 0) return { events, performed: true };
      }
    }
    let bestPurchase = null;
    for (const unitType of BUYABLE_INFANTRY) {
      const cost = getProvincePurchaseCost(state, province.id, unitType);
      const upkeep = getEntityUpkeep(unitType);
      if (province.money < cost) continue;
      const buildable = computeBuildableHexes(state, province.id, unitType);
      for (const targetKey of buildable) {
        const target = state.cells[targetKey];
        if (target.faction === faction && isInfantryUnit(target.entity)) {
          if (difficulty === "EASY" /* EASY */) continue;
          const merged = getMergedUnitType(unitType, target.entity);
          if (!merged) continue;
          const upkeepDelta = getEntityUpkeep(merged) - getEntityUpkeep(target.entity);
          if (!canSustainUpkeep(province, upkeepDelta, difficulty)) continue;
          const curStr = getEffectiveUnitStrength(state, faction, target.entity, targetKey);
          if (!hasHighDefenseThreatNearProvince(state, province, faction, curStr)) {
            continue;
          }
          const nearFront = isHostileBorderHex(state, targetKey, faction) ? 10 : 0;
          const mergeBuyScore = 20 + getUnitStrength(merged) * 4 + nearFront - cost * 0.35;
          if (!bestPurchase || mergeBuyScore > bestPurchase.score) {
            bestPurchase = { entity: unitType, targetKey, score: mergeBuyScore };
          }
          continue;
        }
        if (target.faction === faction && !isTree(target.entity) && target.entity !== "GRAVE" /* GRAVE */) {
          continue;
        }
        const treeIncomeGain = target.faction === faction && isTree(target.entity) ? 1 : 0;
        const captureIncomeGain = target.faction !== faction ? target.entity === "FARM" /* FARM */ ? 5 : 1 : 0;
        const netUpkeepDelta = upkeep - treeIncomeGain - captureIncomeGain;
        if (!canSustainUpkeep(province, Math.max(0, netUpkeepDelta), difficulty)) {
          continue;
        }
        const prot = getHexProtection(state, targetKey);
        const strength = getEffectiveUnitStrength(
          state,
          faction,
          unitType,
          targetKey
        );
        const wastePenalty = Math.max(0, strength - (prot + 1)) * 16;
        const efficiencyPenalty = cost * 0.32 + upkeep * 0.85;
        const rawScore = scoreTargetHex(
          state,
          faction,
          targetKey,
          difficulty,
          world,
          isBankruptRisk
        );
        const score = rawScore - wastePenalty - efficiencyPenalty;
        if (score > 4 && (!bestPurchase || score > bestPurchase.score)) {
          bestPurchase = { entity: unitType, targetKey, score };
        }
      }
    }
    if (bestPurchase) {
      const events = executeBuyAndPlace(
        state,
        province.id,
        bestPurchase.entity,
        bestPurchase.targetKey
      );
      if (events.length > 0) return { events, performed: true };
    }
    if (!isBankruptRisk && hostileDestructibleCells.length > 0 && province.hexKeys.length >= 8) {
      const heavyCost = getProvincePurchaseCost(
        state,
        province.id,
        "HEAVY_CATAPULT" /* HEAVY_CATAPULT */
      );
      const heavyUpkeepDelta = getEntityUpkeep("HEAVY_CATAPULT" /* HEAVY_CATAPULT */) - getEntityUpkeep("CATAPULT" /* CATAPULT */);
      const existingHeavyCount = province.hexKeys.filter(
        (k) => state.cells[k].entity === "HEAVY_CATAPULT" /* HEAVY_CATAPULT */
      ).length;
      const maxHeavy = difficulty === "HARD" /* HARD */ && province.hexKeys.length >= 18 ? 2 : 1;
      if (existingHeavyCount < maxHeavy && province.money >= heavyCost + (difficulty === "EASY" /* EASY */ ? 16 : 6) && canSustainUpkeep(province, heavyUpkeepDelta, difficulty)) {
        const upgradeableCats = [
          ...computeBuildableHexes(
            state,
            province.id,
            "HEAVY_CATAPULT" /* HEAVY_CATAPULT */
          )
        ];
        let bestUpgrade = null;
        for (const catKey of upgradeableCats) {
          if (isHostileBorderHex(state, catKey, faction) && getHexProtection(state, catKey) < 3) {
            continue;
          }
          const targetEval = scoreHeavyUpgradeTargetsFromHex(
            catKey,
            visible,
            hostileDestructibleCells
          );
          if (targetEval.count === 0) continue;
          const regenBonus = isHexInRegeneratorRadius(state, faction, catKey) ? 24 : 0;
          const protBonus = getHexProtection(state, catKey) * 5;
          const safeRearBonus = isHostileBorderHex(state, catKey, faction) ? -18 : 12;
          const score = targetEval.value + regenBonus + protBonus + safeRearBonus;
          if (score >= 18 && (!bestUpgrade || score > bestUpgrade.score)) {
            bestUpgrade = { key: catKey, score };
          }
        }
        if (bestUpgrade) {
          const events = executeBuyAndPlace(
            state,
            province.id,
            "HEAVY_CATAPULT" /* HEAVY_CATAPULT */,
            bestUpgrade.key
          );
          if (events.length > 0) return { events, performed: true };
        }
      }
    }
    if (!isBankruptRisk && hostileDestructibleCells.length > 0 && province.hexKeys.length >= 6) {
      const siegeCount = province.hexKeys.filter(
        (k) => isCatapult(state.cells[k].entity)
      ).length;
      const maxSiege = difficulty === "HARD" /* HARD */ && province.hexKeys.length >= 13 ? 2 : 1;
      const catapultCost = getProvincePurchaseCost(
        state,
        province.id,
        "CATAPULT" /* CATAPULT */
      );
      if (siegeCount < maxSiege && province.money >= catapultCost + (difficulty === "EASY" /* EASY */ ? 12 : 3) && canSustainUpkeep(
        province,
        getEntityUpkeep("CATAPULT" /* CATAPULT */),
        difficulty
      )) {
        const spots = [
          ...computeBuildableHexes(state, province.id, "CATAPULT" /* CATAPULT */)
        ];
        let bestCatSpot = null;
        for (const k of spots) {
          if (isHostileBorderHex(state, k, faction)) continue;
          const targetsInRange = countCatapultTargetsFromHex(
            k,
            "CATAPULT" /* CATAPULT */,
            visible,
            hostileDestructibleCells
          );
          const heavyFutureTargets = targetsInRange === 0 && difficulty !== "EASY" /* EASY */ && province.netIncome >= 10 ? countCatapultTargetsFromHex(
            k,
            "HEAVY_CATAPULT" /* HEAVY_CATAPULT */,
            visible,
            hostileDestructibleCells
          ) : 0;
          if (targetsInRange <= 0 && heavyFutureTargets < 2) continue;
          const protBonus = getHexProtection(state, k) * 4;
          const regenBonus = isHexInRegeneratorRadius(state, faction, k) ? 18 : 0;
          const s = targetsInRange * 12 + heavyFutureTargets * 4 + protBonus + regenBonus;
          if (!bestCatSpot || s > bestCatSpot.score) {
            bestCatSpot = { key: k, score: s };
          }
        }
        if (bestCatSpot) {
          const events = executeBuyAndPlace(
            state,
            province.id,
            "CATAPULT" /* CATAPULT */,
            bestCatSpot.key
          );
          if (events.length > 0) return { events, performed: true };
        }
      }
    }
    const strongTowerCost = getProvincePurchaseCost(
      state,
      province.id,
      "STRONG_TOWER" /* STRONG_TOWER */
    );
    if (!isBankruptRisk && hasHostileFront && province.hexKeys.length >= 6 && province.money >= strongTowerCost && canSustainUpkeep(
      province,
      getEntityUpkeep("STRONG_TOWER" /* STRONG_TOWER */),
      difficulty
    )) {
      const strongHexes = [
        ...computeBuildableHexes(state, province.id, "STRONG_TOWER" /* STRONG_TOWER */)
      ];
      let bestStrong = null;
      const minHostile = difficulty === "EASY" /* EASY */ ? 3 : 2;
      for (const k of strongHexes) {
        if (countHostileNeighbors(state, k, faction) < minHostile && !isTownThreatened(state, province, faction)) {
          continue;
        }
        const s = scoreDefenseTowerHex(state, k, faction, 3);
        if (s >= 24 && (!bestStrong || s > bestStrong.score)) {
          bestStrong = { key: k, score: s };
        }
      }
      if (bestStrong) {
        const events = executeBuyAndPlace(
          state,
          province.id,
          "STRONG_TOWER" /* STRONG_TOWER */,
          bestStrong.key
        );
        if (events.length > 0) return { events, performed: true };
      }
    }
    const towerCost = getProvincePurchaseCost(
      state,
      province.id,
      "TOWER" /* TOWER */
    );
    if (!isBankruptRisk && hasHostileFront && province.money >= towerCost && canSustainUpkeep(province, getEntityUpkeep("TOWER" /* TOWER */), difficulty)) {
      const towerHexes = [
        ...computeBuildableHexes(state, province.id, "TOWER" /* TOWER */)
      ];
      let bestTower = null;
      for (const k of towerHexes) {
        if (getHexProtection(state, k) >= 2) continue;
        const s = scoreDefenseTowerHex(state, k, faction, 2);
        if (s >= 18 && (!bestTower || s > bestTower.score)) {
          bestTower = { key: k, score: s };
        }
      }
      if (bestTower) {
        const events = executeBuyAndPlace(
          state,
          province.id,
          "TOWER" /* TOWER */,
          bestTower.key
        );
        if (events.length > 0) return { events, performed: true };
      }
    }
    if (!isBankruptRisk && state.config.fogOfWar && visible && province.hexKeys.length >= 6) {
      const beaconCost = getProvincePurchaseCost(
        state,
        province.id,
        "BEACON" /* BEACON */
      );
      if (province.money >= beaconCost + 6 && canSustainUpkeep(province, getEntityUpkeep("BEACON" /* BEACON */), difficulty)) {
        const existingBeacons = province.hexKeys.filter((k) => state.cells[k].entity === "BEACON" /* BEACON */).map((k) => parseHexKey(k));
        if (existingBeacons.length < Math.max(1, Math.floor(province.hexKeys.length / 10))) {
          const beaconHexes = [
            ...computeBuildableHexes(state, province.id, "BEACON" /* BEACON */)
          ];
          const beaconRadius = ENTITY_META["BEACON" /* BEACON */].visionRadius;
          const goodBeaconSpot = beaconHexes.find((k) => {
            const coord = parseHexKey(k);
            if (existingBeacons.some((b) => hexDistance(b, coord) <= beaconRadius)) {
              return false;
            }
            return isHostileBorderHex(state, k, faction) || getNeighborKeys(k).some(
              (nk) => getNeighborKeys(nk).some(
                (nk2) => state.cells[nk2] && !visible.has(nk2)
              )
            );
          });
          if (goodBeaconSpot) {
            const events = executeBuyAndPlace(
              state,
              province.id,
              "BEACON" /* BEACON */,
              goodBeaconSpot
            );
            if (events.length > 0) return { events, performed: true };
          }
        }
      }
    }
    const flareMinReserve = factionHasHeavyCatapult ? 4 : 16;
    if (!isBankruptRisk && state.config.fogOfWar && visible && province.money >= FLARE_COST + flareMinReserve && province.netIncome >= (factionHasHeavyCatapult ? 1 : 4) && !state.flares.some((f) => f.faction === faction)) {
      const flareTarget = pickBestFlareTarget(state, faction, visible, difficulty);
      if (flareTarget) {
        const events = executeLaunchFlare(state, province.id, flareTarget);
        if (events.length > 0) return { events, performed: true };
      }
    }
  }
  return { events: [], performed: false };
}

// src/domain/multiplayer/roomNameGenerator.ts
var ROOM_ADJECTIVES = [
  "Epic",
  "Crimson",
  "Golden",
  "Iron",
  "Silent",
  "Azure",
  "Shadow",
  "Amber",
  "Frost",
  "Cobalt",
  "Emerald",
  "Solar",
  "Royal",
  "Silver",
  "Obsidian",
  "Noble",
  "Wild",
  "Crystal",
  "Ancient",
  "Northern",
  "Verdant",
  "Ashen",
  "Radiant",
  "Sunken",
  "Swift",
  "Misty",
  "Scarlet",
  "Gilded",
  "Stormy",
  "velvet".replace(/^./, (c) => c.toUpperCase()),
  "High",
  "Brave"
];
var ROOM_NOUNS = [
  "Peak",
  "Storm",
  "Ridge",
  "Crown",
  "Keep",
  "Fjord",
  "Vale",
  "Spire",
  "Citadel",
  "Harbor",
  "Crest",
  "Bastion",
  "Coast",
  "Isle",
  "Canyon",
  "Throne",
  "Glade",
  "Reach",
  "Watch",
  "Mesa",
  "Haven",
  "Forge",
  "Tower",
  "Bay",
  "Steppe",
  "Pass",
  "Cliff",
  "Grove",
  "Shores",
  "Stronghold",
  "Vanguard",
  "Frontier"
];
function generateRoomName(existingNames) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const adj2 = ROOM_ADJECTIVES[Math.floor(Math.random() * ROOM_ADJECTIVES.length)];
    const noun2 = ROOM_NOUNS[Math.floor(Math.random() * ROOM_NOUNS.length)];
    const candidate = `${adj2}-${noun2}`;
    if (!existingNames || !existingNames.has(candidate)) {
      return candidate;
    }
  }
  const adj = ROOM_ADJECTIVES[Math.floor(Math.random() * ROOM_ADJECTIVES.length)];
  const noun = ROOM_NOUNS[Math.floor(Math.random() * ROOM_NOUNS.length)];
  const suffix = Math.floor(10 + Math.random() * 90);
  return `${adj}-${noun}-${suffix}`;
}

// server/roomManager.ts
function parseNonNegativeIntEnv(raw, fallback) {
  if (raw === void 0 || raw.trim() === "") return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return fallback;
  return Math.floor(parsed);
}
var CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
var MAX_ROOMS_PER_CREATOR = parseNonNegativeIntEnv(
  process.env.MAX_ROOMS_PER_PLAYER ?? process.env.MAX_ROOMS_PER_CREATOR,
  3
);
var MAX_TOTAL_ROOMS = parseNonNegativeIntEnv(
  process.env.MAX_ROOMS ?? process.env.MAX_TOTAL_ROOMS,
  100
);
var EMPTY_ROOM_IDLE_TTL_MS = 60 * 60 * 1e3;
var CLEANUP_SWEEP_INTERVAL_MS = 60 * 1e3;
var VISITOR_ONLINE_TTL_MS = 60 * 1e3;
function generateRoomCode(existing) {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
    if (!existing.has(code)) return code;
  }
  return `R${Date.now().toString(36).slice(-5).toUpperCase()}`;
}
function generateId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}
function sanitizeNickname(raw, factionId) {
  const cleaned = raw.trim().replace(/\s+/g, " ").slice(0, 20);
  return cleaned || FACTION_PALETTES[factionId]?.name || "\u0418\u0433\u0440\u043E\u043A";
}
function sanitizePassword(raw) {
  return typeof raw === "string" ? raw.trim().slice(0, 32) : "";
}
function toPublicPlayer(p) {
  return {
    playerId: p.playerId,
    nickname: p.nickname,
    factionId: p.factionId,
    isHost: p.isHost,
    online: p.online,
    left: p.left
  };
}
function getRoomElapsedSeconds(room) {
  if (room.status === "WAITING" || room.status === "FINISHED" || room.isPaused || room.startedAtMs === null) {
    return room.accumulatedSeconds;
  }
  return room.accumulatedSeconds + Math.max(0, Math.floor((Date.now() - room.startedAtMs) / 1e3));
}
function getTurnRemainingSeconds(room) {
  const limit = getTurnTimeLimitSeconds(room.config);
  if (limit <= 0) {
    return 0;
  }
  if (room.isPaused && room.pausedTurnRemainingSeconds !== null) {
    return Math.max(0, Math.min(limit, room.pausedTurnRemainingSeconds));
  }
  if (room.status !== "PLAYING" || room.turnDeadlineMs === null) {
    return limit;
  }
  return Math.max(
    0,
    Math.min(limit, Math.ceil((room.turnDeadlineMs - Date.now()) / 1e3))
  );
}
function getWaitingForFactionId(room) {
  if (room.status !== "PLAYING" || !room.state || room.state.winner !== null) {
    return null;
  }
  const active = getActiveFaction(room.state);
  if (room.factionControllers[active] !== "ONLINE") {
    return null;
  }
  const occupied = room.players.some(
    (p) => !p.left && p.factionId === active
  );
  return occupied ? null : active;
}
function canPlayerControlFaction(room, player, factionId) {
  if (player.factionId === factionId) return true;
  if (player.isHost && room.factionControllers[factionId] === "HOTSEAT") {
    return true;
  }
  return false;
}
function sendJson(socket, payload) {
  if (!socket || socket.readyState !== 1) return;
  try {
    socket.send(JSON.stringify(payload));
  } catch {
  }
}
var RoomManager = class {
  rooms = /* @__PURE__ */ new Map();
  socketBindings = /* @__PURE__ */ new WeakMap();
  socketCookieIds = /* @__PURE__ */ new WeakMap();
  connectedSockets = /* @__PURE__ */ new Set();
  recentVisitors = /* @__PURE__ */ new Map();
  sweepInterval;
  constructor() {
    this.sweepInterval = setInterval(() => {
      this.cleanupStaleRooms();
    }, CLEANUP_SWEEP_INTERVAL_MS);
    if (typeof this.sweepInterval.unref === "function") {
      this.sweepInterval.unref();
    }
  }
  attachSocketCookie(socket, cookieId) {
    this.connectedSockets.add(socket);
    if (cookieId) {
      this.socketCookieIds.set(socket, cookieId);
      this.recordClientHeartbeat(cookieId);
    }
  }
  detachSocket(socket) {
    this.connectedSockets.delete(socket);
  }
  recordClientHeartbeat(clientId) {
    if (!clientId) return;
    this.recentVisitors.set(clientId, Date.now());
  }
  getServerStatus(visitorCookieId) {
    this.cleanupStaleRooms();
    const now = Date.now();
    if (visitorCookieId) {
      this.recentVisitors.set(visitorCookieId, now);
    }
    const activeIdentities = /* @__PURE__ */ new Set();
    for (const [id, lastSeen] of this.recentVisitors.entries()) {
      if (now - lastSeen <= VISITOR_ONLINE_TTL_MS) {
        activeIdentities.add(id);
      } else {
        this.recentVisitors.delete(id);
      }
    }
    for (const socket of this.connectedSockets) {
      if (socket.readyState !== 1) continue;
      const cid = this.socketCookieIds.get(socket);
      if (cid) {
        this.recentVisitors.set(cid, now);
        activeIdentities.add(cid);
      }
    }
    for (const room of this.rooms.values()) {
      for (const player of room.players) {
        if (player.online && !player.left && player.cookieId) {
          this.recentVisitors.set(player.cookieId, now);
          activeIdentities.add(player.cookieId);
        }
      }
    }
    const activeRooms = this.rooms.size;
    return {
      onlineUsers: activeIdentities.size,
      activeRooms,
      freeRooms: MAX_TOTAL_ROOMS > 0 ? Math.max(0, MAX_TOTAL_ROOMS - activeRooms) : 0,
      maxRooms: MAX_TOTAL_ROOMS
    };
  }
  getSocketCookieId(socket) {
    return this.socketCookieIds.get(socket) ?? null;
  }
  touchRoom(room) {
    room.lastActivityAtMs = Date.now();
  }
  cleanupStaleRooms() {
    const now = Date.now();
    for (const room of [...this.rooms.values()]) {
      const hasOnline = room.players.some((p) => p.online && !p.left);
      if (!hasOnline && now - room.lastActivityAtMs >= EMPTY_ROOM_IDLE_TTL_MS) {
        this.destroyRoom(room);
      }
    }
  }
  checkRoomCreationLimits(socket, cookieId) {
    this.cleanupStaleRooms();
    if (MAX_TOTAL_ROOMS > 0 && this.rooms.size >= MAX_TOTAL_ROOMS) {
      sendJson(socket, {
        type: "error",
        code: "ROOM_LIMIT_GLOBAL",
        message: `\u041D\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0435 \u0434\u043E\u0441\u0442\u0438\u0433\u043D\u0443\u0442 \u043B\u0438\u043C\u0438\u0442 \u0432 ${MAX_TOTAL_ROOMS} \u0430\u043A\u0442\u0438\u0432\u043D\u044B\u0445 \u043A\u043E\u043C\u043D\u0430\u0442. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u043F\u043E\u0437\u0436\u0435.`
      });
      return false;
    }
    if (cookieId) {
      let createdByPlayer = 0;
      for (const r of this.rooms.values()) {
        if (r.creatorCookieId === cookieId) {
          createdByPlayer++;
        }
      }
      if (MAX_ROOMS_PER_CREATOR > 0 && createdByPlayer >= MAX_ROOMS_PER_CREATOR) {
        sendJson(socket, {
          type: "error",
          code: "ROOM_LIMIT_PLAYER",
          message: `\u041C\u043E\u0436\u043D\u043E \u0441\u043E\u0437\u0434\u0430\u0442\u044C \u043D\u0435 \u0431\u043E\u043B\u0435\u0435 ${MAX_ROOMS_PER_CREATOR} \u0430\u043A\u0442\u0438\u0432\u043D\u044B\u0445 \u043A\u043E\u043C\u043D\u0430\u0442 \u043E\u0434\u043D\u043E\u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E. \u0417\u0430\u0439\u0434\u0438\u0442\u0435 \u0432 \u043E\u0434\u043D\u0443 \u0438\u0437 \u0441\u0432\u043E\u0438\u0445 \u043A\u043E\u043C\u043D\u0430\u0442 \u0447\u0435\u0440\u0435\u0437 \xAB\u0418\u0441\u0442\u043E\u0440\u0438\u044E\xBB \u0438 \u0440\u0430\u0441\u043F\u0443\u0441\u0442\u0438\u0442\u0435 \u0435\u0451.`
        });
        return false;
      }
    }
    return true;
  }
  findLatestPlayerByCookie(room, cookieId) {
    for (let i = room.players.length - 1; i >= 0; i--) {
      const p = room.players[i];
      if (!p.left && p.cookieId === cookieId) {
        return p;
      }
    }
    for (let i = room.players.length - 1; i >= 0; i--) {
      const p = room.players[i];
      if (p.cookieId === cookieId) {
        return p;
      }
    }
    return void 0;
  }
  recordParticipant(room, cookieId, factionId, nickname) {
    if (!cookieId) return;
    room.participants.set(cookieId, {
      factionId,
      nickname,
      joinedAtMs: Date.now()
    });
  }
  hasOpenJoinableSlot(room) {
    if (room.status === "FINISHED") return false;
    const activePlayers = room.players.filter((p) => !p.left);
    if (room.status === "WAITING") {
      return activePlayers.length < room.config.humanCount;
    }
    if (room.status === "PLAYING" && room.state) {
      const occupied = new Set(activePlayers.map((p) => p.factionId));
      for (const fId of room.state.turnOrder) {
        const info = room.state.factions[fId];
        if (!info || info.isEliminated) continue;
        const ctrl = room.factionControllers[fId] ?? (info.isHuman ? "ONLINE" : "AI");
        if (ctrl === "ONLINE" && !occupied.has(fId) || ctrl === "AI") {
          return true;
        }
      }
    }
    return false;
  }
  getPlayerRoomHistory(cookieId, extraKnownCodes) {
    this.cleanupStaleRooms();
    const entries = [];
    let createdCount = 0;
    const extraCodeSet = new Set(
      (extraKnownCodes ?? []).map((c) => c.trim().toUpperCase()).filter((c) => c.length >= 4 && c.length <= 12)
    );
    for (const room of this.rooms.values()) {
      const isCreator = room.creatorCookieId === cookieId;
      if (isCreator) {
        createdCount++;
      }
      const myPlayer = this.findLatestPlayerByCookie(room, cookieId);
      const participant = room.participants.get(cookieId);
      const isRememberedJoined = extraCodeSet.has(room.code);
      if (!isCreator && !myPlayer && !participant && !isRememberedJoined) {
        continue;
      }
      const onlineCount = room.players.filter((p) => p.online && !p.left).length;
      const totalPlayers = room.status === "WAITING" ? room.config.humanCount : room.state ? room.state.turnOrder.length : room.config.factionCount;
      const factionId = myPlayer?.factionId ?? participant?.factionId ?? room.players[0]?.factionId ?? 1 /* EMERALD */;
      const nickname = myPlayer?.nickname ?? participant?.nickname ?? FACTION_PALETTES[factionId]?.name ?? "\u0418\u0433\u0440\u043E\u043A";
      let hasDirectSeat = Boolean(myPlayer || participant);
      if (hasDirectSeat) {
        const seatFaction = myPlayer?.factionId ?? participant?.factionId;
        const isCurrentlyLeft = myPlayer ? myPlayer.left : true;
        if (isCurrentlyLeft && room.status === "WAITING") {
          const activePlayers = room.players.filter((p) => !p.left);
          if (activePlayers.length >= room.config.humanCount) {
            hasDirectSeat = false;
          }
        } else if (isCurrentlyLeft && room.status === "PLAYING" && room.state && seatFaction !== void 0) {
          const seatTaken = room.players.some(
            (p) => !p.left && p.factionId === seatFaction
          );
          const fInfo = room.state.factions[seatFaction];
          if (seatTaken && fInfo && !fInfo.isEliminated) {
            hasDirectSeat = false;
          }
        }
      }
      const canRejoin = hasDirectSeat || this.hasOpenJoinableSlot(room);
      entries.push({
        code: room.code,
        name: room.name,
        status: room.status,
        turn: room.state?.turn ?? 0,
        factionId,
        nickname,
        isHost: Boolean(myPlayer && !myPlayer.left && myPlayer.isHost),
        isCreator,
        isParticipant: !isCreator,
        hasDirectSeat,
        isPaused: room.isPaused,
        onlineCount,
        totalPlayers,
        lastActivityAt: room.lastActivityAtMs,
        canRejoin
      });
    }
    entries.sort((a, b) => b.lastActivityAt - a.lastActivityAt);
    return {
      rooms: entries,
      createdCount,
      maxCreatedRooms: MAX_ROOMS_PER_CREATOR
    };
  }
  getRoomPreview(rawCode) {
    this.cleanupStaleRooms();
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) return null;
    const activePlayers = room.players.filter((p) => !p.left);
    if (room.status === "PLAYING" && room.state) {
      const openOnlineFactions = [];
      const aiFactions = [];
      const occupiedFactions = new Set(activePlayers.map((p) => p.factionId));
      for (const fId of room.state.turnOrder) {
        const info = room.state.factions[fId];
        if (!info || info.isEliminated) continue;
        const ctrl = room.factionControllers[fId] ?? (info.isHuman ? "ONLINE" : "AI");
        if (ctrl === "ONLINE" && !occupiedFactions.has(fId)) {
          openOnlineFactions.push(fId);
        } else if (ctrl === "AI") {
          aiFactions.push(fId);
        }
      }
      const joinable = /* @__PURE__ */ new Set([...openOnlineFactions, ...aiFactions]);
      const takenFactions = PLAYABLE_FACTIONS.filter((f) => !joinable.has(f));
      return {
        code: room.code,
        name: room.name,
        status: room.status,
        hasPassword: room.password.length > 0,
        config: room.config,
        players: activePlayers.map(toPublicPlayer),
        allowedFactions: [...room.state.turnOrder],
        takenFactions,
        openOnlineFactions,
        aiFactions,
        slotsTotal: activePlayers.length + openOnlineFactions.length,
        slotsFilled: activePlayers.length
      };
    }
    return {
      code: room.code,
      name: room.name,
      status: room.status,
      hasPassword: room.password.length > 0,
      config: room.config,
      players: activePlayers.map(toPublicPlayer),
      allowedFactions: [...PLAYABLE_FACTIONS],
      takenFactions: activePlayers.map((p) => p.factionId),
      openOnlineFactions: [],
      aiFactions: [],
      slotsTotal: room.config.humanCount,
      slotsFilled: activePlayers.length
    };
  }
  verifyRoomPassword(rawCode, rawPassword) {
    this.cleanupStaleRooms();
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return {
        ok: false,
        statusCode: 404,
        error: "\u041A\u043E\u043C\u043D\u0430\u0442\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430."
      };
    }
    if (room.password.length > 0 && sanitizePassword(rawPassword) !== room.password) {
      return {
        ok: false,
        statusCode: 401,
        error: "\u041D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 \u043F\u0430\u0440\u043E\u043B\u044C \u043A\u043E\u043C\u043D\u0430\u0442\u044B."
      };
    }
    const preview = this.getRoomPreview(code);
    if (!preview) {
      return {
        ok: false,
        statusCode: 404,
        error: "\u041A\u043E\u043C\u043D\u0430\u0442\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430."
      };
    }
    return { ok: true, preview };
  }
  handleMessage(socket, raw) {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      sendJson(socket, {
        type: "error",
        code: "BAD_JSON",
        message: "\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0444\u043E\u0440\u043C\u0430\u0442 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F."
      });
      return;
    }
    this.recordClientHeartbeat(this.getSocketCookieId(socket));
    switch (msg.type) {
      case "ping":
        sendJson(socket, { type: "pong" });
        return;
      case "room:create":
        this.handleCreateRoom(
          socket,
          msg.config,
          msg.nickname,
          msg.factionId,
          msg.password
        );
        return;
      case "room:host_existing":
        this.handleHostExistingGame(
          socket,
          msg.state,
          msg.elapsedSeconds,
          msg.nickname,
          msg.primaryFactionId,
          msg.factionControllers,
          msg.password
        );
        return;
      case "room:join":
        this.handleJoinRoom(
          socket,
          msg.code,
          msg.nickname,
          msg.factionId,
          msg.password
        );
        return;
      case "room:reconnect":
        this.handleReconnect(socket, msg.code, msg.playerId);
        return;
      case "room:rejoin":
        this.handleRejoinByCookie(socket, msg.code);
        return;
      case "room:kick_player":
        this.handleKickPlayer(socket, msg.targetPlayerId);
        return;
      case "room:reassign_faction":
        this.handleReassignFaction(socket, msg.factionId, msg.controller);
        return;
      case "room:set_paused":
        this.handleSetPaused(socket, Boolean(msg.paused));
        return;
      case "room:disband":
        this.handleDisbandRoom(socket);
        return;
      case "room:leave":
        this.handleLeaveRoom(socket);
        return;
      case "game:action":
        this.handleGameAction(socket, msg.action);
        return;
      case "diplomacy:action":
        this.handleDiplomacyAction(socket, msg.action);
        return;
      case "chat:send":
        this.handleChatSend(socket, msg.text);
        return;
      default:
        break;
    }
  }
  handleDisconnect(socket) {
    const binding = this.socketBindings.get(socket);
    if (!binding) return;
    this.socketBindings.delete(socket);
    const room = this.rooms.get(binding.roomCode);
    if (!room) return;
    const player = room.players.find((p) => p.playerId === binding.playerId);
    if (!player) return;
    if (player.socket === socket) {
      player.socket = null;
      player.online = false;
      this.touchRoom(room);
      this.broadcastPresence(room);
      this.pauseRoomIfCompletelyEmpty(room);
    }
  }
  detachSocketFromCurrentRoom(socket) {
    const existing = this.socketBindings.get(socket);
    if (!existing) return;
    this.handleDisconnect(socket);
  }
  createSnapshot(room) {
    return {
      code: room.code,
      name: room.name,
      status: room.status,
      hasPassword: room.password.length > 0,
      config: room.config,
      players: room.players.map(toPublicPlayer),
      factionControllers: { ...room.factionControllers },
      waitingForFactionId: getWaitingForFactionId(room),
      chat: room.chat.slice(-100),
      state: room.state,
      elapsedSeconds: getRoomElapsedSeconds(room),
      turnRemainingSeconds: getTurnRemainingSeconds(room),
      canUndo: room.undoStack.length > 0,
      isPaused: room.isPaused,
      pausedByNickname: room.pausedByNickname
    };
  }
  destroyRoom(room) {
    room.aiRunToken++;
    room.isAiRunning = false;
    this.clearTurnTimer(room);
    this.rooms.delete(room.code);
  }
  pauseRoomIfCompletelyEmpty(room) {
    const hasOnline = room.players.some((p) => p.online && !p.left);
    if (hasOnline) return;
    if (room.status === "PLAYING" && !room.isPaused) {
      room.accumulatedSeconds = getRoomElapsedSeconds(room);
      room.startedAtMs = null;
      const rem = getTurnRemainingSeconds(room);
      this.clearTurnTimer(room);
      room.pausedTurnRemainingSeconds = rem;
      if (room.isAiRunning) {
        room.aiRunToken++;
        room.isAiRunning = false;
      }
    }
  }
  resumeRoomAfterReturn(room) {
    if (room.status === "PLAYING" && !room.isPaused && room.state && room.state.winner === null && room.startedAtMs === null) {
      room.startedAtMs = Date.now();
      const rem = room.pausedTurnRemainingSeconds;
      room.pausedTurnRemainingSeconds = null;
      const active = getActiveFaction(room.state);
      if (room.factionControllers[active] === "AI" && !room.isAiRunning) {
        void this.runServerAiTurns(room);
      } else {
        this.resetTurnTimer(room, rem ?? void 0);
      }
    }
  }
  broadcast(room, payload, excludePlayerId) {
    let serialized = null;
    for (const p of room.players) {
      if (p.left || !p.socket || p.socket.readyState !== 1) continue;
      if (excludePlayerId && p.playerId === excludePlayerId) continue;
      if (serialized === null) {
        serialized = JSON.stringify(payload);
      }
      try {
        p.socket.send(serialized);
      } catch {
      }
    }
  }
  broadcastPresence(room) {
    this.broadcast(room, {
      type: "room:presence",
      players: room.players.map(toPublicPlayer),
      factionControllers: { ...room.factionControllers },
      waitingForFactionId: getWaitingForFactionId(room),
      isPaused: room.isPaused,
      pausedByNickname: room.pausedByNickname
    });
  }
  clearTurnTimer(room) {
    if (room.turnTimer) {
      clearTimeout(room.turnTimer);
      room.turnTimer = null;
    }
    room.turnDeadlineMs = null;
  }
  resetTurnTimer(room, overrideSeconds) {
    this.clearTurnTimer(room);
    if (room.status !== "PLAYING" || room.isPaused || !room.state || room.state.winner !== null || room.isAiRunning) {
      return;
    }
    if (getWaitingForFactionId(room) !== null) {
      return;
    }
    const active = getActiveFaction(room.state);
    if (!room.state.factions[active]?.isHuman) {
      return;
    }
    const limit = getTurnTimeLimitSeconds(room.config);
    if (limit <= 0) {
      return;
    }
    const durationSec = typeof overrideSeconds === "number" && Number.isFinite(overrideSeconds) ? Math.max(1, Math.min(limit, Math.ceil(overrideSeconds))) : limit;
    room.turnDeadlineMs = Date.now() + durationSec * 1e3;
    room.turnTimer = setTimeout(() => {
      this.handleTurnTimeout(room);
    }, durationSec * 1e3);
  }
  handleTurnTimeout(room) {
    this.clearTurnTimer(room);
    if (room.status !== "PLAYING" || room.isPaused || !room.state || room.state.winner !== null || room.isAiRunning || getWaitingForFactionId(room) !== null) {
      return;
    }
    const timedOutFaction = getActiveFaction(room.state);
    const factionName = room.state.factions[timedOutFaction]?.name ?? FACTION_PALETTES[timedOutFaction]?.name ?? "\u0418\u0433\u0440\u043E\u043A";
    room.undoStack = [];
    const events = advanceTurn(room.state);
    if (room.state.winner !== null) {
      room.accumulatedSeconds = getRoomElapsedSeconds(room);
      room.status = "FINISHED";
    } else {
      this.resetTurnTimer(room);
    }
    const notification = {
      id: generateId("notif"),
      category: "SYSTEM",
      fromFaction: timedOutFaction,
      fromName: factionName,
      text: `\u0412\u0440\u0435\u043C\u044F \u0445\u043E\u0434\u0430 (${factionName}) \u0438\u0441\u0442\u0435\u043A\u043B\u043E \u2014 \u0445\u043E\u0434 \u043F\u0435\u0440\u0435\u0434\u0430\u043D \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438.`,
      turn: room.state.turn,
      timestamp: Date.now(),
      read: false
    };
    this.broadcast(room, { type: "notification:new", notification });
    this.broadcast(room, {
      type: "game:state_updated",
      state: room.state,
      events,
      elapsedSeconds: getRoomElapsedSeconds(room),
      turnRemainingSeconds: getTurnRemainingSeconds(room),
      waitingForFactionId: getWaitingForFactionId(room),
      factionControllers: { ...room.factionControllers },
      canUndo: false
    });
    this.clearTurnNoticesForActiveFaction(room);
    if (room.status === "PLAYING" && room.state.winner === null) {
      const nextFaction = getActiveFaction(room.state);
      if (room.factionControllers[nextFaction] === "AI") {
        void this.runServerAiTurns(room);
      }
    }
  }
  handleCreateRoom(socket, rawConfig, rawNickname, factionId, rawPassword) {
    const cookieId = this.getSocketCookieId(socket);
    if (!this.checkRoomCreationLimits(socket, cookieId)) {
      return;
    }
    this.detachSocketFromCurrentRoom(socket);
    const factionCount = Math.max(
      2,
      Math.min(PLAYABLE_FACTIONS.length, Number(rawConfig.factionCount) || 4)
    );
    const humanCount = Math.max(
      2,
      Math.min(factionCount, Number(rawConfig.humanCount) || 2)
    );
    if (!PLAYABLE_FACTIONS.includes(factionId)) {
      sendJson(socket, {
        type: "error",
        code: "INVALID_FACTION",
        message: "\u0412\u044B\u0431\u0440\u0430\u043D \u043D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0446\u0432\u0435\u0442 \u0434\u0435\u0440\u0436\u0430\u0432\u044B."
      });
      return;
    }
    const code = generateRoomCode(new Set(this.rooms.keys()));
    const config = {
      ...rawConfig,
      mode: "HOTSEAT" /* HOTSEAT */,
      factionCount,
      humanCount,
      riversAndLakes: true,
      seed: rawConfig.seed && Number.isFinite(rawConfig.seed) && rawConfig.seed > 0 ? Math.floor(rawConfig.seed) : Math.floor(Date.now() % 1e6) + Math.floor(Math.random() * 9999)
    };
    const playerId = generateId("p");
    const nickname = sanitizeNickname(rawNickname, factionId);
    const hostPlayer = {
      playerId,
      cookieId,
      nickname,
      factionId,
      isHost: true,
      online: true,
      left: false,
      socket
    };
    const now = Date.now();
    const existingNames = new Set(
      [...this.rooms.values()].map((r) => r.name)
    );
    const name = generateRoomName(existingNames);
    const room = {
      code,
      name,
      password: sanitizePassword(rawPassword),
      status: "WAITING",
      config,
      creatorCookieId: cookieId,
      participants: /* @__PURE__ */ new Map(),
      createdAtMs: now,
      lastActivityAtMs: now,
      players: [hostPlayer],
      factionControllers: { [factionId]: "ONLINE" },
      chat: [],
      state: null,
      undoStack: [],
      startedAtMs: null,
      accumulatedSeconds: 0,
      isPaused: false,
      pausedByNickname: null,
      pausedTurnRemainingSeconds: null,
      turnDeadlineMs: null,
      turnTimer: null,
      isAiRunning: false,
      aiRunToken: 0
    };
    this.recordParticipant(room, cookieId, factionId, nickname);
    this.rooms.set(code, room);
    this.socketBindings.set(socket, { roomCode: code, playerId });
    sendJson(socket, {
      type: "room:joined",
      credentials: {
        roomCode: code,
        roomName: name,
        playerId,
        nickname,
        factionId
      },
      snapshot: this.createSnapshot(room)
    });
  }
  handleHostExistingGame(socket, rawState, rawElapsedSeconds, rawNickname, primaryFactionId, rawControllers, rawPassword) {
    if (!rawState || !Array.isArray(rawState.turnOrder) || !rawState.cells) {
      sendJson(socket, {
        type: "error",
        code: "INVALID_STATE",
        message: "\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u043E\u0435 \u0441\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u043F\u0430\u0440\u0442\u0438\u0438."
      });
      return;
    }
    if (!rawState.turnOrder.includes(primaryFactionId)) {
      sendJson(socket, {
        type: "error",
        code: "INVALID_FACTION",
        message: "\u0412\u044B\u0431\u0440\u0430\u043D\u043D\u0430\u044F \u0434\u0435\u0440\u0436\u0430\u0432\u0430 \u043D\u0435 \u0443\u0447\u0430\u0441\u0442\u0432\u0443\u0435\u0442 \u0432 \u043F\u0430\u0440\u0442\u0438\u0438."
      });
      return;
    }
    const cookieId = this.getSocketCookieId(socket);
    if (!this.checkRoomCreationLimits(socket, cookieId)) {
      return;
    }
    this.detachSocketFromCurrentRoom(socket);
    const state = cloneGameState(rawState);
    if (!Array.isArray(state.flares)) state.flares = [];
    if (!Array.isArray(state.regenerators)) state.regenerators = [];
    if (!state.nextRegeneratorId) state.nextRegeneratorId = 1;
    const controllers = {};
    let humanSlots = 0;
    for (const fId of state.turnOrder) {
      const info = state.factions[fId];
      if (!info) continue;
      if (fId === primaryFactionId) {
        controllers[fId] = "ONLINE";
        info.isHuman = true;
        humanSlots++;
      } else {
        const req = rawControllers?.[fId];
        const ctrl = req === "HOTSEAT" || req === "ONLINE" || req === "AI" ? req : info.isHuman ? "HOTSEAT" : "AI";
        controllers[fId] = ctrl;
        info.isHuman = ctrl !== "AI";
        if (ctrl !== "AI") humanSlots++;
      }
    }
    const nickname = sanitizeNickname(rawNickname, primaryFactionId);
    if (state.factions[primaryFactionId]) {
      state.factions[primaryFactionId].name = nickname;
    }
    recalculateFactionSummaries(state);
    const code = generateRoomCode(new Set(this.rooms.keys()));
    const playerId = generateId("p");
    const hostPlayer = {
      playerId,
      cookieId,
      nickname,
      factionId: primaryFactionId,
      isHost: true,
      online: true,
      left: false,
      socket
    };
    const config = {
      ...state.config,
      mode: "HOTSEAT" /* HOTSEAT */,
      humanCount: Math.max(1, humanSlots)
    };
    state.config = config;
    const now = Date.now();
    const existingNames = new Set(
      [...this.rooms.values()].map((r) => r.name)
    );
    const name = generateRoomName(existingNames);
    const room = {
      code,
      name,
      password: sanitizePassword(rawPassword),
      status: state.winner !== null ? "FINISHED" : "PLAYING",
      config,
      creatorCookieId: cookieId,
      participants: /* @__PURE__ */ new Map(),
      createdAtMs: now,
      lastActivityAtMs: now,
      players: [hostPlayer],
      factionControllers: controllers,
      chat: [],
      state,
      undoStack: [],
      startedAtMs: now,
      accumulatedSeconds: Math.max(0, Math.floor(rawElapsedSeconds || 0)),
      isPaused: false,
      pausedByNickname: null,
      pausedTurnRemainingSeconds: null,
      turnDeadlineMs: null,
      turnTimer: null,
      isAiRunning: false,
      aiRunToken: 0
    };
    this.recordParticipant(room, cookieId, primaryFactionId, nickname);
    this.rooms.set(code, room);
    this.socketBindings.set(socket, { roomCode: code, playerId });
    if (room.status === "PLAYING") {
      this.resetTurnTimer(room);
    }
    sendJson(socket, {
      type: "room:joined",
      credentials: {
        roomCode: code,
        roomName: name,
        playerId,
        nickname,
        factionId: primaryFactionId
      },
      snapshot: this.createSnapshot(room)
    });
    if (room.status === "PLAYING" && room.state && room.state.winner === null) {
      const active = getActiveFaction(room.state);
      if (room.factionControllers[active] === "AI") {
        void this.runServerAiTurns(room);
      }
    }
  }
  handleJoinRoom(socket, rawCode, rawNickname, factionId, rawPassword) {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      sendJson(socket, {
        type: "error",
        code: "ROOM_NOT_FOUND",
        message: `\u041A\u043E\u043C\u043D\u0430\u0442\u0430 \xAB${code}\xBB \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430.`
      });
      return;
    }
    if (room.password.length > 0 && sanitizePassword(rawPassword) !== room.password) {
      sendJson(socket, {
        type: "error",
        code: "WRONG_PASSWORD",
        message: "\u041D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 \u043F\u0430\u0440\u043E\u043B\u044C \u043A\u043E\u043C\u043D\u0430\u0442\u044B."
      });
      return;
    }
    if (room.status === "FINISHED") {
      sendJson(socket, {
        type: "error",
        code: "ROOM_FINISHED",
        message: "\u041F\u0430\u0440\u0442\u0438\u044F \u0432 \u044D\u0442\u043E\u0439 \u043A\u043E\u043C\u043D\u0430\u0442\u0435 \u0443\u0436\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0430."
      });
      return;
    }
    if (!PLAYABLE_FACTIONS.includes(factionId)) {
      sendJson(socket, {
        type: "error",
        code: "INVALID_FACTION",
        message: "\u0412\u044B\u0431\u0440\u0430\u043D \u043D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0446\u0432\u0435\u0442."
      });
      return;
    }
    if (room.status === "PLAYING" && room.state) {
      if (!room.state.turnOrder.includes(factionId)) {
        sendJson(socket, {
          type: "error",
          code: "INVALID_FACTION",
          message: "\u042D\u0442\u0430 \u0444\u0440\u0430\u043A\u0446\u0438\u044F \u043D\u0435 \u0443\u0447\u0430\u0441\u0442\u0432\u0443\u0435\u0442 \u0432 \u043F\u0430\u0440\u0442\u0438\u0438."
        });
        return;
      }
      const fInfo = room.state.factions[factionId];
      if (!fInfo || fInfo.isEliminated) {
        sendJson(socket, {
          type: "error",
          code: "FACTION_ELIMINATED",
          message: "\u042D\u0442\u0430 \u0444\u0440\u0430\u043A\u0446\u0438\u044F \u0443\u0436\u0435 \u0432\u044B\u0431\u044B\u043B\u0430 \u0438\u0437 \u043F\u0430\u0440\u0442\u0438\u0438."
        });
        return;
      }
      const occupied = room.players.some(
        (p) => !p.left && p.factionId === factionId
      );
      const ctrl = room.factionControllers[factionId] ?? "AI";
      if (occupied || ctrl === "HOTSEAT") {
        sendJson(socket, {
          type: "error",
          code: "COLOR_TAKEN",
          message: "\u042D\u0442\u043E\u0442 \u0446\u0432\u0435\u0442 \u0443\u0436\u0435 \u0437\u0430\u043D\u044F\u0442 \u0438\u0433\u0440\u043E\u043A\u043E\u043C."
        });
        return;
      }
      this.detachSocketFromCurrentRoom(socket);
      const cookieId2 = this.getSocketCookieId(socket);
      const playerId2 = generateId("p");
      const nickname2 = sanitizeNickname(rawNickname, factionId);
      const hasExistingHost2 = room.players.some((p) => !p.left && p.isHost);
      const newPlayer2 = {
        playerId: playerId2,
        cookieId: cookieId2,
        nickname: nickname2,
        factionId,
        isHost: !hasExistingHost2,
        online: true,
        left: false,
        socket
      };
      const wasAi = ctrl === "AI";
      room.factionControllers[factionId] = "ONLINE";
      fInfo.isHuman = true;
      fInfo.name = nickname2;
      room.players.push(newPlayer2);
      this.recordParticipant(room, cookieId2, factionId, nickname2);
      this.socketBindings.set(socket, { roomCode: code, playerId: playerId2 });
      this.touchRoom(room);
      this.resumeRoomAfterReturn(room);
      const active = getActiveFaction(room.state);
      if (active === factionId && room.isAiRunning) {
        room.aiRunToken++;
        room.isAiRunning = false;
      }
      if (active === factionId) {
        this.resetTurnTimer(room);
      }
      const snapshot = this.createSnapshot(room);
      sendJson(socket, {
        type: "room:joined",
        credentials: {
          roomCode: code,
          roomName: room.name,
          playerId: playerId2,
          nickname: nickname2,
          factionId
        },
        snapshot
      });
      const notification = {
        id: generateId("notif"),
        category: "SYSTEM",
        fromFaction: factionId,
        fromName: nickname2,
        text: wasAi ? `${nickname2} \u0437\u0430\u043C\u0435\u043D\u0438\u043B \u0418\u0418 (${FACTION_PALETTES[factionId].name}).` : `${nickname2} \u043F\u0440\u0438\u0441\u043E\u0435\u0434\u0438\u043D\u0438\u043B\u0441\u044F (${FACTION_PALETTES[factionId].name}).`,
        turn: room.state.turn,
        timestamp: Date.now(),
        read: false
      };
      this.broadcast(room, { type: "notification:new", notification }, playerId2);
      this.broadcast(room, { type: "room:sync", snapshot }, playerId2);
      return;
    }
    const activePlayers = room.players.filter((p) => !p.left);
    if (activePlayers.length >= room.config.humanCount) {
      sendJson(socket, {
        type: "error",
        code: "ROOM_FULL",
        message: "\u041A\u043E\u043C\u043D\u0430\u0442\u0430 \u0443\u0436\u0435 \u0437\u0430\u043F\u043E\u043B\u043D\u0435\u043D\u0430."
      });
      return;
    }
    if (activePlayers.some((p) => p.factionId === factionId)) {
      sendJson(socket, {
        type: "error",
        code: "COLOR_TAKEN",
        message: "\u042D\u0442\u043E\u0442 \u0446\u0432\u0435\u0442 \u0443\u0436\u0435 \u0437\u0430\u043D\u044F\u0442 \u0434\u0440\u0443\u0433\u0438\u043C \u0438\u0433\u0440\u043E\u043A\u043E\u043C."
      });
      return;
    }
    this.detachSocketFromCurrentRoom(socket);
    const cookieId = this.getSocketCookieId(socket);
    const playerId = generateId("p");
    const nickname = sanitizeNickname(rawNickname, factionId);
    const hasExistingHost = room.players.some((p) => !p.left && p.isHost);
    const newPlayer = {
      playerId,
      cookieId,
      nickname,
      factionId,
      isHost: !hasExistingHost,
      online: true,
      left: false,
      socket
    };
    room.players.push(newPlayer);
    room.factionControllers[factionId] = "ONLINE";
    this.recordParticipant(room, cookieId, factionId, nickname);
    this.socketBindings.set(socket, { roomCode: code, playerId });
    this.touchRoom(room);
    sendJson(socket, {
      type: "room:joined",
      credentials: {
        roomCode: code,
        roomName: room.name,
        playerId,
        nickname,
        factionId
      },
      snapshot: this.createSnapshot(room)
    });
    const currentActive = room.players.filter((p) => !p.left);
    if (currentActive.length >= room.config.humanCount) {
      this.startRoomMatch(room);
    } else {
      this.broadcast(
        room,
        {
          type: "room:sync",
          snapshot: this.createSnapshot(room)
        },
        playerId
      );
    }
  }
  startRoomMatch(room) {
    const activePlayers = room.players.filter((p) => !p.left);
    room.state = createInitialGameState(
      room.config,
      activePlayers.map((p) => ({
        factionId: p.factionId,
        nickname: p.nickname
      }))
    );
    room.factionControllers = {};
    const playerFactions = new Set(activePlayers.map((p) => p.factionId));
    for (const fId of room.state.turnOrder) {
      room.factionControllers[fId] = playerFactions.has(fId) ? "ONLINE" : "AI";
    }
    room.status = "PLAYING";
    room.startedAtMs = Date.now();
    room.accumulatedSeconds = 0;
    room.undoStack = [];
    this.resetTurnTimer(room);
    const snapshot = this.createSnapshot(room);
    this.broadcast(room, {
      type: "room:started",
      snapshot
    });
  }
  handleReconnect(socket, rawCode, playerId) {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      sendJson(socket, {
        type: "room:left",
        reason: "\u041A\u043E\u043C\u043D\u0430\u0442\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430."
      });
      return;
    }
    const player = room.players.find(
      (p) => p.playerId === playerId && !p.left
    );
    if (!player) {
      sendJson(socket, {
        type: "room:left",
        reason: "\u0421\u0435\u0441\u0441\u0438\u044F \u0432 \u044D\u0442\u043E\u0439 \u043A\u043E\u043C\u043D\u0430\u0442\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0430."
      });
      return;
    }
    if (player.socket && player.socket !== socket) {
      this.socketBindings.delete(player.socket);
      try {
        player.socket.close();
      } catch {
      }
    }
    player.socket = socket;
    player.online = true;
    const cookieId = this.getSocketCookieId(socket);
    if (cookieId && !player.cookieId) {
      player.cookieId = cookieId;
    }
    this.recordParticipant(
      room,
      player.cookieId ?? cookieId,
      player.factionId,
      player.nickname
    );
    this.socketBindings.set(socket, { roomCode: code, playerId });
    this.touchRoom(room);
    this.resumeRoomAfterReturn(room);
    sendJson(socket, {
      type: "room:joined",
      credentials: {
        roomCode: code,
        roomName: room.name,
        playerId: player.playerId,
        nickname: player.nickname,
        factionId: player.factionId
      },
      snapshot: this.createSnapshot(room)
    });
    this.broadcastPresence(room);
  }
  handleRejoinByCookie(socket, rawCode) {
    this.cleanupStaleRooms();
    const cookieId = this.getSocketCookieId(socket);
    if (!cookieId) {
      sendJson(socket, {
        type: "error",
        code: "NO_IDENTITY",
        message: "\u0418\u0434\u0435\u043D\u0442\u0438\u0444\u0438\u043A\u0430\u0442\u043E\u0440 \u0438\u0433\u0440\u043E\u043A\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D. \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u0435 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443."
      });
      return;
    }
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      sendJson(socket, {
        type: "error",
        code: "ROOM_NOT_FOUND",
        message: "\u042D\u0442\u0430 \u043A\u043E\u043C\u043D\u0430\u0442\u0430 \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u0430\u043A\u0442\u0438\u0432\u043D\u0430."
      });
      return;
    }
    let player = this.findLatestPlayerByCookie(room, cookieId);
    if (!player) {
      const participant = room.participants.get(cookieId);
      if (participant) {
        player = {
          playerId: generateId("p"),
          cookieId,
          nickname: participant.nickname,
          factionId: participant.factionId,
          isHost: false,
          online: false,
          left: true,
          socket: null
        };
        room.players.push(player);
      }
    }
    if (!player) {
      sendJson(socket, {
        type: "error",
        code: "FORBIDDEN",
        message: "\u0412\u044B \u043D\u0435 \u0443\u0447\u0430\u0441\u0442\u0432\u043E\u0432\u0430\u043B\u0438 \u0432 \u044D\u0442\u043E\u0439 \u043A\u043E\u043C\u043D\u0430\u0442\u0435."
      });
      return;
    }
    this.detachSocketFromCurrentRoom(socket);
    if (player.left) {
      if (room.status === "WAITING") {
        const activePlayers = room.players.filter((p) => !p.left);
        if (activePlayers.length >= room.config.humanCount) {
          sendJson(socket, {
            type: "error",
            code: "ROOM_FULL",
            message: "\u041A\u043E\u043C\u043D\u0430\u0442\u0430 \u0443\u0436\u0435 \u0437\u0430\u043F\u043E\u043B\u043D\u0435\u043D\u0430."
          });
          return;
        }
        const taken = new Set(activePlayers.map((p) => p.factionId));
        if (taken.has(player.factionId)) {
          const fallback = PLAYABLE_FACTIONS.find((f) => !taken.has(f));
          if (fallback === void 0) {
            sendJson(socket, {
              type: "error",
              code: "ROOM_FULL",
              message: "\u041D\u0435\u0442 \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u044B\u0445 \u0446\u0432\u0435\u0442\u043E\u0432 \u0432 \u043A\u043E\u043C\u043D\u0430\u0442\u0435."
            });
            return;
          }
          player.factionId = fallback;
        }
        player.left = false;
        room.factionControllers[player.factionId] = "ONLINE";
      } else if (room.status === "PLAYING" && room.state) {
        const seatTaken = room.players.some(
          (p) => !p.left && p.factionId === player.factionId
        );
        const fInfo = room.state.factions[player.factionId];
        if (seatTaken && fInfo && !fInfo.isEliminated) {
          sendJson(socket, {
            type: "error",
            code: "COLOR_TAKEN",
            message: "\u0412\u0430\u0448\u0435 \u043C\u0435\u0441\u0442\u043E \u0443\u0436\u0435 \u0437\u0430\u043D\u044F\u043B \u0434\u0440\u0443\u0433\u043E\u0439 \u0438\u0433\u0440\u043E\u043A."
          });
          return;
        }
        player.left = false;
        if (fInfo && !fInfo.isEliminated) {
          room.factionControllers[player.factionId] = "ONLINE";
          fInfo.isHuman = true;
          fInfo.name = player.nickname;
          const active = getActiveFaction(room.state);
          if (active === player.factionId && room.isAiRunning) {
            room.aiRunToken++;
            room.isAiRunning = false;
          }
        }
      } else {
        player.left = false;
      }
    }
    const hasHost = room.players.some((p) => !p.left && p.isHost);
    if (!hasHost) {
      player.isHost = true;
    }
    if (player.socket && player.socket !== socket) {
      this.socketBindings.delete(player.socket);
      try {
        player.socket.close();
      } catch {
      }
    }
    player.socket = socket;
    player.online = true;
    this.recordParticipant(room, cookieId, player.factionId, player.nickname);
    this.socketBindings.set(socket, { roomCode: code, playerId: player.playerId });
    this.touchRoom(room);
    this.resumeRoomAfterReturn(room);
    const snapshot = this.createSnapshot(room);
    sendJson(socket, {
      type: "room:joined",
      credentials: {
        roomCode: code,
        roomName: room.name,
        playerId: player.playerId,
        nickname: player.nickname,
        factionId: player.factionId
      },
      snapshot
    });
    if (room.status === "WAITING" && room.players.filter((p) => !p.left).length >= room.config.humanCount) {
      this.startRoomMatch(room);
      return;
    }
    this.broadcast(room, { type: "room:sync", snapshot }, player.playerId);
  }
  evictPlayerToController(room, target, nextController, reason) {
    if (target.socket) {
      this.socketBindings.delete(target.socket);
      sendJson(target.socket, {
        type: "room:left",
        reason
      });
    }
    if (target.cookieId) {
      room.participants.delete(target.cookieId);
    }
    target.left = true;
    target.online = false;
    target.socket = null;
    target.cookieId = null;
    room.factionControllers[target.factionId] = nextController;
    if (room.state && room.state.factions[target.factionId]) {
      room.state.factions[target.factionId].isHuman = nextController !== "AI";
      room.state.factions[target.factionId].name = FACTION_PALETTES[target.factionId]?.name ?? "\u0414\u0435\u0440\u0436\u0430\u0432\u0430";
    }
  }
  handleKickPlayer(socket, targetPlayerId) {
    const ctx = this.getBoundContext(socket);
    if (!ctx) return;
    const { room, player } = ctx;
    if (!player.isHost) {
      sendJson(socket, {
        type: "error",
        code: "FORBIDDEN",
        message: "\u0422\u043E\u043B\u044C\u043A\u043E \u0445\u043E\u0441\u0442 \u043C\u043E\u0436\u0435\u0442 \u0438\u0441\u043A\u043B\u044E\u0447\u0430\u0442\u044C \u0438\u0433\u0440\u043E\u043A\u043E\u0432."
      });
      return;
    }
    const target = room.players.find(
      (p) => p.playerId === targetPlayerId && !p.left
    );
    if (!target || target.playerId === player.playerId) return;
    if (room.status === "WAITING") {
      if (target.socket) {
        this.socketBindings.delete(target.socket);
        sendJson(target.socket, {
          type: "room:left",
          reason: "\u0412\u044B \u0431\u044B\u043B\u0438 \u0438\u0441\u043A\u043B\u044E\u0447\u0435\u043D\u044B \u0438\u0437 \u043A\u043E\u043C\u043D\u0430\u0442\u044B."
        });
      }
      if (target.cookieId) {
        room.participants.delete(target.cookieId);
      }
      room.players = room.players.filter((p) => p.playerId !== targetPlayerId);
      delete room.factionControllers[target.factionId];
      this.broadcast(room, {
        type: "room:sync",
        snapshot: this.createSnapshot(room)
      });
      return;
    }
    this.evictPlayerToController(
      room,
      target,
      "AI",
      "\u0412\u044B \u0431\u044B\u043B\u0438 \u0438\u0441\u043A\u043B\u044E\u0447\u0435\u043D\u044B \u0445\u043E\u0441\u0442\u043E\u043C (\u0444\u0440\u0430\u043A\u0446\u0438\u044F \u043F\u0435\u0440\u0435\u0434\u0430\u043D\u0430 \u0418\u0418)."
    );
    const notification = {
      id: generateId("notif"),
      category: "SYSTEM",
      fromFaction: target.factionId,
      fromName: target.nickname,
      text: `${target.nickname} \u0438\u0441\u043A\u043B\u044E\u0447\u0451\u043D \u0438\u0437 \u043A\u043E\u043C\u043D\u0430\u0442\u044B (\u043F\u0435\u0440\u0435\u0434\u0430\u043D \u0418\u0418).`,
      turn: room.state?.turn ?? 1,
      timestamp: Date.now(),
      read: false
    };
    this.broadcast(room, { type: "notification:new", notification });
    this.broadcast(room, {
      type: "room:sync",
      snapshot: this.createSnapshot(room)
    });
    if (room.state && room.status === "PLAYING" && !room.isPaused && room.state.winner === null) {
      const activeF = getActiveFaction(room.state);
      if (activeF === target.factionId && !room.isAiRunning) {
        this.clearTurnTimer(room);
        void this.runServerAiTurns(room);
      }
    }
  }
  handleReassignFaction(socket, factionId, controller) {
    const ctx = this.getBoundContext(socket);
    if (!ctx) return;
    const { room, player } = ctx;
    if (!player.isHost || !room.state || room.status !== "PLAYING") {
      return;
    }
    if (!room.state.turnOrder.includes(factionId)) return;
    const info = room.state.factions[factionId];
    if (!info || info.isEliminated) return;
    if (factionId === player.factionId) return;
    const existingRemote = room.players.find(
      (p) => !p.left && p.factionId === factionId && p.playerId !== player.playerId
    );
    if (existingRemote && controller !== "ONLINE") {
      this.evictPlayerToController(
        room,
        existingRemote,
        controller,
        controller === "AI" ? "\u0425\u043E\u0441\u0442 \u043F\u0435\u0440\u0435\u0434\u0430\u043B \u0432\u0430\u0448\u0443 \u0444\u0440\u0430\u043A\u0446\u0438\u044E \u0418\u0418." : "\u0425\u043E\u0441\u0442 \u043F\u0435\u0440\u0435\u0432\u0451\u043B \u0432\u0430\u0448\u0443 \u0444\u0440\u0430\u043A\u0446\u0438\u044E \u0432 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u0445\u043E\u0442\u0441\u0438\u0442."
      );
    }
    room.factionControllers[factionId] = controller;
    info.isHuman = controller !== "AI";
    if (!existingRemote || controller !== "ONLINE") {
      info.name = FACTION_PALETTES[factionId]?.name ?? info.name;
    }
    const active = getActiveFaction(room.state);
    if (active === factionId) {
      if (controller === "AI") {
        this.clearTurnTimer(room);
      } else {
        if (room.isAiRunning) {
          room.aiRunToken++;
          room.isAiRunning = false;
        }
        this.resetTurnTimer(room);
      }
    }
    const label = controller === "AI" ? "\u0418\u0418" : controller === "HOTSEAT" ? "\u0425\u043E\u0442\u0441\u0438\u0442" : "\u041E\u043D\u043B\u0430\u0439\u043D (\u043E\u0436\u0438\u0434\u0430\u043D\u0438\u0435)";
    const notification = {
      id: generateId("notif"),
      category: "SYSTEM",
      fromFaction: factionId,
      fromName: FACTION_PALETTES[factionId]?.name,
      text: `${FACTION_PALETTES[factionId]?.name ?? "\u0424\u0440\u0430\u043A\u0446\u0438\u044F"} \u2192 ${label}.`,
      turn: room.state.turn,
      timestamp: Date.now(),
      read: false
    };
    this.broadcast(room, { type: "notification:new", notification });
    this.broadcast(room, {
      type: "room:sync",
      snapshot: this.createSnapshot(room)
    });
    if (active === factionId && controller === "AI" && !room.isPaused && room.state.winner === null && !room.isAiRunning) {
      void this.runServerAiTurns(room);
    }
  }
  handleSetPaused(socket, paused) {
    const ctx = this.getBoundContext(socket);
    if (!ctx) return;
    const { room, player } = ctx;
    if (!player.isHost) {
      sendJson(socket, {
        type: "error",
        code: "FORBIDDEN",
        message: "\u0422\u043E\u043B\u044C\u043A\u043E \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440 \u043A\u043E\u043C\u043D\u0430\u0442\u044B \u043C\u043E\u0436\u0435\u0442 \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0442\u044C \u043F\u0430\u0443\u0437\u043E\u0439."
      });
      return;
    }
    if (room.status !== "PLAYING" || !room.state || room.state.winner !== null) {
      return;
    }
    if (room.isPaused === paused) {
      return;
    }
    if (paused) {
      room.accumulatedSeconds = getRoomElapsedSeconds(room);
      room.startedAtMs = null;
      const remaining = getTurnRemainingSeconds(room);
      this.clearTurnTimer(room);
      room.pausedTurnRemainingSeconds = remaining;
      if (room.isAiRunning) {
        room.aiRunToken++;
        room.isAiRunning = false;
      }
      room.isPaused = true;
      room.pausedByNickname = player.nickname;
    } else {
      room.isPaused = false;
      room.pausedByNickname = null;
      room.startedAtMs = Date.now();
      const resumeRemaining = room.pausedTurnRemainingSeconds;
      room.pausedTurnRemainingSeconds = null;
      this.resetTurnTimer(room, resumeRemaining ?? void 0);
    }
    const notification = {
      id: generateId("notif"),
      category: "SYSTEM",
      fromFaction: player.factionId,
      fromName: player.nickname,
      text: paused ? `${player.nickname} \u043F\u043E\u0441\u0442\u0430\u0432\u0438\u043B \u0438\u0433\u0440\u0443 \u043D\u0430 \u043F\u0430\u0443\u0437\u0443.` : `${player.nickname} \u0432\u043E\u0437\u043E\u0431\u043D\u043E\u0432\u0438\u043B \u0438\u0433\u0440\u0443.`,
      turn: room.state.turn,
      timestamp: Date.now(),
      read: false
    };
    this.touchRoom(room);
    const snapshot = this.createSnapshot(room);
    this.broadcast(room, { type: "room:sync", snapshot });
    this.broadcast(room, { type: "notification:new", notification });
    if (!paused && room.status === "PLAYING" && room.state.winner === null) {
      const active = getActiveFaction(room.state);
      if (room.factionControllers[active] === "AI" && !room.isAiRunning) {
        void this.runServerAiTurns(room);
      }
    }
  }
  handleDisbandRoom(socket) {
    const ctx = this.getBoundContext(socket);
    if (!ctx) return;
    const { room, player } = ctx;
    if (!player.isHost) {
      sendJson(socket, {
        type: "error",
        code: "FORBIDDEN",
        message: "\u0422\u043E\u043B\u044C\u043A\u043E \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440 \u043C\u043E\u0436\u0435\u0442 \u0440\u0430\u0441\u043F\u0443\u0441\u0442\u0438\u0442\u044C \u043A\u043E\u043C\u043D\u0430\u0442\u0443."
      });
      return;
    }
    for (const p of room.players) {
      if (p.left) continue;
      if (p.socket) {
        this.socketBindings.delete(p.socket);
        sendJson(p.socket, {
          type: "room:left",
          reason: p.playerId === player.playerId ? "\u041A\u043E\u043C\u043D\u0430\u0442\u0430 \u0440\u0430\u0441\u043F\u0443\u0449\u0435\u043D\u0430 \u0438 \u0443\u0434\u0430\u043B\u0435\u043D\u0430." : `\u0410\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440 (${player.nickname}) \u0440\u0430\u0441\u043F\u0443\u0441\u0442\u0438\u043B \u043A\u043E\u043C\u043D\u0430\u0442\u0443.`
        });
      }
      p.left = true;
      p.online = false;
      p.isHost = false;
      p.socket = null;
    }
    this.destroyRoom(room);
  }
  handleLeaveRoom(socket) {
    const binding = this.socketBindings.get(socket);
    if (!binding) {
      sendJson(socket, { type: "room:left" });
      return;
    }
    this.socketBindings.delete(socket);
    const room = this.rooms.get(binding.roomCode);
    if (!room) {
      sendJson(socket, { type: "room:left" });
      return;
    }
    const idx = room.players.findIndex((p) => p.playerId === binding.playerId);
    if (idx === -1) {
      sendJson(socket, { type: "room:left" });
      return;
    }
    const leaving = room.players[idx];
    const wasHost = leaving.isHost;
    sendJson(socket, { type: "room:left" });
    this.touchRoom(room);
    if (room.status === "WAITING") {
      leaving.left = true;
      leaving.online = false;
      leaving.isHost = false;
      leaving.socket = null;
      delete room.factionControllers[leaving.factionId];
      const remainingWaiting = room.players.filter((p) => !p.left);
      if (remainingWaiting.length === 0) {
        return;
      }
      let nextHost2 = null;
      if (wasHost) {
        nextHost2 = remainingWaiting.find((p) => p.online) ?? remainingWaiting[0] ?? null;
        if (nextHost2) {
          for (const p of room.players) p.isHost = false;
          nextHost2.isHost = true;
        }
      }
      this.broadcast(room, {
        type: "room:sync",
        snapshot: this.createSnapshot(room)
      });
      if (nextHost2) {
        this.broadcast(room, {
          type: "notification:new",
          notification: {
            id: generateId("notif"),
            category: "SYSTEM",
            fromFaction: nextHost2.factionId,
            fromName: nextHost2.nickname,
            text: `${leaving.nickname} \u043F\u043E\u043A\u0438\u043D\u0443\u043B \u043A\u043E\u043C\u043D\u0430\u0442\u0443. \u041D\u043E\u0432\u044B\u0439 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440: ${nextHost2.nickname}.`,
            turn: 0,
            timestamp: Date.now(),
            read: false
          }
        });
      }
      return;
    }
    leaving.left = true;
    leaving.online = false;
    leaving.isHost = false;
    leaving.socket = null;
    room.factionControllers[leaving.factionId] = "AI";
    if (room.state && room.state.factions[leaving.factionId]) {
      room.state.factions[leaving.factionId].isHuman = false;
    }
    const remainingHumans = room.players.filter((p) => !p.left);
    if (remainingHumans.length === 0) {
      this.pauseRoomIfCompletelyEmpty(room);
      return;
    }
    let nextHost = null;
    if (wasHost) {
      nextHost = remainingHumans.find((p) => p.online) ?? remainingHumans[0] ?? null;
      if (nextHost) {
        for (const p of room.players) p.isHost = false;
        nextHost.isHost = true;
      }
      if (room.state) {
        for (const fId of room.state.turnOrder) {
          if (room.factionControllers[fId] === "HOTSEAT") {
            room.factionControllers[fId] = "AI";
            if (room.state.factions[fId]) {
              room.state.factions[fId].isHuman = false;
            }
          }
        }
      }
    }
    const notification = {
      id: generateId("notif"),
      category: "SYSTEM",
      fromFaction: leaving.factionId,
      fromName: leaving.nickname,
      text: nextHost ? `${leaving.nickname} \u043F\u043E\u043A\u0438\u043D\u0443\u043B \u043F\u0430\u0440\u0442\u0438\u044E (\u043F\u0435\u0440\u0435\u0434\u0430\u043D \u0418\u0418). \u041D\u043E\u0432\u044B\u0439 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440: ${nextHost.nickname}.` : `${leaving.nickname} \u043F\u043E\u043A\u0438\u043D\u0443\u043B \u043F\u0430\u0440\u0442\u0438\u044E (\u043F\u0435\u0440\u0435\u0434\u0430\u043D \u0418\u0418).`,
      turn: room.state?.turn ?? 1,
      timestamp: Date.now(),
      read: false
    };
    this.broadcast(room, {
      type: "room:sync",
      snapshot: this.createSnapshot(room)
    });
    this.broadcast(room, { type: "notification:new", notification });
    const anyOnline = remainingHumans.some((p) => p.online);
    if (!anyOnline) {
      this.pauseRoomIfCompletelyEmpty(room);
      return;
    }
    if (room.state && !room.isPaused) {
      const activeF = getActiveFaction(room.state);
      if (room.status === "PLAYING" && room.state.winner === null && room.factionControllers[activeF] === "AI" && !room.isAiRunning) {
        this.clearTurnTimer(room);
        void this.runServerAiTurns(room);
      }
    }
  }
  getBoundContext(socket) {
    const binding = this.socketBindings.get(socket);
    if (!binding) return null;
    const room = this.rooms.get(binding.roomCode);
    if (!room) return null;
    const player = room.players.find(
      (p) => p.playerId === binding.playerId && !p.left
    );
    if (!player) return null;
    return { room, player };
  }
  handleGameAction(socket, action) {
    const ctx = this.getBoundContext(socket);
    if (!ctx) return;
    const { room, player } = ctx;
    if (room.isPaused) {
      sendJson(socket, {
        type: "error",
        code: "GAME_PAUSED",
        message: "\u0418\u0433\u0440\u0430 \u043F\u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u0430 \u043D\u0430 \u043F\u0430\u0443\u0437\u0443 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u043E\u043C."
      });
      return;
    }
    if (room.status !== "PLAYING" || !room.state || room.state.winner !== null || room.isAiRunning || getWaitingForFactionId(room) !== null) {
      return;
    }
    const activeFaction = getActiveFaction(room.state);
    if (!canPlayerControlFaction(room, player, activeFaction)) {
      sendJson(socket, {
        type: "error",
        code: "NOT_YOUR_TURN",
        message: "\u0421\u0435\u0439\u0447\u0430\u0441 \u0445\u043E\u0434 \u0434\u0440\u0443\u0433\u043E\u0433\u043E \u0438\u0433\u0440\u043E\u043A\u0430."
      });
      return;
    }
    let events = [];
    switch (action.kind) {
      case "MOVE_UNIT": {
        const snap = cloneGameState(room.state);
        events = executeUnitMove(room.state, action.fromKey, action.toKey);
        if (events.length > 0) {
          room.undoStack = [...room.undoStack.slice(-19), snap];
        }
        break;
      }
      case "BUY_PLACE": {
        const snap = cloneGameState(room.state);
        events = executeBuyAndPlace(
          room.state,
          action.provinceId,
          action.entity,
          action.targetKey
        );
        if (events.length > 0) {
          room.undoStack = [...room.undoStack.slice(-19), snap];
        }
        break;
      }
      case "CATAPULT_FIRE": {
        const snap = cloneGameState(room.state);
        events = executeCatapultFire(
          room.state,
          action.catapultKey,
          action.targetKey,
          action.ammoType
        );
        if (events.length > 0) {
          room.undoStack = [...room.undoStack.slice(-19), snap];
        }
        break;
      }
      case "DEMOLISH": {
        const snap = cloneGameState(room.state);
        events = executeDemolishBuilding(
          room.state,
          action.provinceId,
          action.targetKey
        );
        if (events.length > 0) {
          room.undoStack = [...room.undoStack.slice(-19), snap];
        }
        break;
      }
      case "LAUNCH_FLARE": {
        events = executeLaunchFlare(
          room.state,
          action.provinceId,
          action.targetKey
        );
        if (events.length > 0) {
          room.undoStack = [];
        }
        break;
      }
      case "PLACE_REGENERATOR": {
        const snap = cloneGameState(room.state);
        events = executePlaceRegenerator(
          room.state,
          action.provinceId,
          action.targetKey
        );
        if (events.length > 0) {
          room.undoStack = [...room.undoStack.slice(-19), snap];
        }
        break;
      }
      case "TRANSFER_PROVINCE_MONEY": {
        const snap = cloneGameState(room.state);
        events = executeTransferProvinceMoney(
          room.state,
          action.fromProvinceId,
          action.toProvinceId,
          action.amount
        );
        if (events.length > 0) {
          room.undoStack = [...room.undoStack.slice(-19), snap];
        }
        break;
      }
      case "UNDO": {
        const prev = room.undoStack.pop();
        if (!prev) return;
        room.state = prev;
        break;
      }
      case "END_TURN": {
        room.undoStack = [];
        events = advanceTurn(room.state);
        break;
      }
    }
    this.touchRoom(room);
    if (room.state.winner !== null) {
      room.accumulatedSeconds = getRoomElapsedSeconds(room);
      room.status = "FINISHED";
      this.clearTurnTimer(room);
    } else if (action.kind === "END_TURN") {
      this.resetTurnTimer(room);
    }
    this.broadcast(room, {
      type: "game:state_updated",
      state: room.state,
      events,
      elapsedSeconds: getRoomElapsedSeconds(room),
      turnRemainingSeconds: getTurnRemainingSeconds(room),
      waitingForFactionId: getWaitingForFactionId(room),
      factionControllers: { ...room.factionControllers },
      canUndo: room.undoStack.length > 0
    });
    if (action.kind === "END_TURN") {
      this.clearTurnNoticesForActiveFaction(room);
    }
    if (action.kind === "END_TURN" && room.status === "PLAYING" && room.state.winner === null) {
      const nextFaction = getActiveFaction(room.state);
      if (room.factionControllers[nextFaction] === "AI") {
        this.clearTurnTimer(room);
        void this.runServerAiTurns(room);
      }
    }
  }
  /**
   * Clears deferred start-of-turn notices for the newly active human faction
   * right after broadcasting the turn-transition state so they are never
   * re-sent on subsequent turns.
   */
  clearTurnNoticesForActiveFaction(room) {
    if (!room.state) return;
    const nextFaction = getActiveFaction(room.state);
    if (room.factionControllers[nextFaction] === "AI" || getWaitingForFactionId(room) === nextFaction) {
      return;
    }
    if (room.state.diplomacy.pendingNotices[nextFaction]?.length) {
      room.state.diplomacy.pendingNotices[nextFaction] = [];
    }
  }
  dispatchNewPendingNotices(room, previousNoticeCounts) {
    if (!room.state) return;
    const activeFaction = getActiveFaction(room.state);
    const hostPlayer = room.players.find((p) => !p.left && p.isHost) ?? null;
    for (const fId of room.state.turnOrder) {
      const list = room.state.diplomacy.pendingNotices[fId] ?? [];
      const prevCount = previousNoticeCounts[fId] ?? 0;
      if (list.length <= prevCount) continue;
      const ownerPlayer = room.players.find((p) => !p.left && p.factionId === fId) ?? (room.factionControllers[fId] === "HOTSEAT" ? hostPlayer : null);
      const kept = list.slice(0, prevCount);
      const added = list.slice(prevCount);
      const immediate = [];
      const deferred = [];
      for (const notice of added) {
        const isTurnSummaryCategory = notice.category === "FRIEND" || notice.category === "WAR" || notice.category === "REJECTED";
        const deliverNow = notice.messageId !== void 0 || fId === activeFaction || !isTurnSummaryCategory;
        if (deliverNow) {
          immediate.push(notice);
        } else {
          deferred.push(notice);
        }
      }
      room.state.diplomacy.pendingNotices[fId] = [...kept, ...deferred];
      if (ownerPlayer) {
        for (const notice of immediate) {
          this.sendNoticeNotification(room, ownerPlayer, notice);
        }
      }
    }
  }
  sendNoticeNotification(room, recipient, notice) {
    const senderInfo = room.state?.factions[notice.fromFaction];
    const fromName = senderInfo?.name ?? FACTION_PALETTES[notice.fromFaction]?.name ?? "\u0414\u0435\u0440\u0436\u0430\u0432\u0430";
    const categoryMap = {
      WAR: "WAR",
      FRIEND: "FRIEND",
      NEUTRAL: "NEUTRAL",
      BLACK_MARK: "BLACK_MARK",
      EXCHANGE: "EXCHANGE",
      MESSAGE: "MESSAGE",
      REJECTED: "REJECTED"
    };
    const notification = {
      id: generateId("notif"),
      category: categoryMap[notice.category] ?? "MESSAGE",
      fromFaction: notice.fromFaction,
      fromName,
      text: notice.text,
      turn: notice.turn,
      timestamp: Date.now(),
      messageId: notice.messageId,
      actionKind: notice.messageId !== void 0 ? "DIPLOMACY_RESPONSE" : "OPEN_DIPLOMACY",
      read: false
    };
    sendJson(recipient.socket, {
      type: "notification:new",
      notification
    });
  }
  snapshotNoticeCounts(state) {
    const counts = {};
    for (const fId of state.turnOrder) {
      counts[fId] = state.diplomacy.pendingNotices[fId]?.length ?? 0;
    }
    return counts;
  }
  findRichestProvinceId(state, factionId, preferredId) {
    if (preferredId && state.provinces[preferredId]?.faction === factionId) {
      return preferredId;
    }
    const provs = Object.values(state.provinces).filter((p) => p.faction === factionId).sort((a, b) => b.money - a.money);
    return provs[0]?.id;
  }
  handleDiplomacyAction(socket, action) {
    const ctx = this.getBoundContext(socket);
    if (!ctx) return;
    const { room, player } = ctx;
    if (room.isPaused) {
      sendJson(socket, {
        type: "error",
        code: "GAME_PAUSED",
        message: "\u0418\u0433\u0440\u0430 \u043F\u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u0430 \u043D\u0430 \u043F\u0430\u0443\u0437\u0443 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u043E\u043C."
      });
      return;
    }
    if (room.status !== "PLAYING" || !room.state || room.state.winner !== null) {
      return;
    }
    if (action.kind !== "SURRENDER" && !room.state.config.diplomacyEnabled) {
      return;
    }
    const activeFaction = getActiveFaction(room.state);
    const beforeCounts = this.snapshotNoticeCounts(room.state);
    let events = [];
    let turnAdvancedBySurrender = false;
    if (action.kind === "RESPOND_MESSAGE") {
      const targetMsg = room.state.diplomacy.messages.find(
        (m) => m.id === action.messageId
      );
      if (!targetMsg || !canPlayerControlFaction(room, player, targetMsg.toFaction) || room.state.factions[targetMsg.toFaction]?.isEliminated) {
        return;
      }
      events = respondToDiplomaticMessage(
        room.state,
        action.messageId,
        action.accept
      );
    } else if (action.kind === "CANCEL_SUBSIDY") {
      const sub = room.state.diplomacy.subsidies.find(
        (s) => s.id === action.subsidyId
      );
      if (!sub) return;
      const actorFaction = canPlayerControlFaction(room, player, sub.fromFaction) ? sub.fromFaction : canPlayerControlFaction(room, player, sub.toFaction) ? sub.toFaction : null;
      if (actorFaction === null || room.state.factions[actorFaction]?.isEliminated) {
        return;
      }
      events = cancelDiplomaticSubsidy(room.state, actorFaction, action.subsidyId);
    } else if (action.kind === "SURRENDER") {
      const actorFaction = canPlayerControlFaction(room, player, activeFaction) ? activeFaction : player.factionId;
      if (!canPlayerControlFaction(room, player, actorFaction) || room.state.factions[actorFaction]?.isEliminated) {
        return;
      }
      const wasActive = activeFaction === actorFaction;
      if (wasActive) {
        room.undoStack = [];
      }
      events = surrenderFaction(room.state, actorFaction);
      turnAdvancedBySurrender = wasActive && room.state.winner === null && getActiveFaction(room.state) !== actorFaction;
    } else {
      if (room.isAiRunning || getWaitingForFactionId(room) !== null || !canPlayerControlFaction(room, player, activeFaction)) {
        sendJson(socket, {
          type: "error",
          code: "NOT_YOUR_TURN",
          message: "\u041E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u0442\u044C \u0437\u0430\u043F\u0440\u043E\u0441\u044B \u043C\u043E\u0436\u043D\u043E \u0442\u043E\u043B\u044C\u043A\u043E \u0432 \u0441\u0432\u043E\u0439 \u0445\u043E\u0434."
        });
        return;
      }
      const actorFaction = activeFaction;
      if (room.state.factions[actorFaction]?.isEliminated) return;
      switch (action.kind) {
        case "DECLARE_WAR":
          events = declareWar(room.state, actorFaction, action.target);
          break;
        case "PROPOSE_PEACE": {
          const provId = this.findRichestProvinceId(
            room.state,
            actorFaction,
            action.provinceId
          );
          events = proposePeace(
            room.state,
            actorFaction,
            action.target,
            action.goldOffer,
            provId
          );
          break;
        }
        case "PROPOSE_EXCHANGE": {
          const provId = this.findRichestProvinceId(
            room.state,
            actorFaction,
            action.provinceId
          );
          events = proposeExchangeDeal(
            room.state,
            actorFaction,
            action.target,
            action.offer,
            provId
          );
          break;
        }
        case "ISSUE_BLACK_MARK": {
          const provId = this.findRichestProvinceId(
            room.state,
            actorFaction,
            action.provinceId
          );
          events = issueBlackMark(
            room.state,
            actorFaction,
            action.target,
            provId
          );
          if (events.length === 0) {
            sendJson(socket, {
              type: "error",
              code: "INSUFFICIENT_GOLD",
              message: "\u041D\u0435\u0434\u043E\u0441\u0442\u0430\u0442\u043E\u0447\u043D\u043E \u0437\u043E\u043B\u043E\u0442\u0430 \u0434\u043B\u044F \u0427\u0451\u0440\u043D\u043E\u0439 \u043C\u0435\u0442\u043A\u0438 (\u043D\u0443\u0436\u043D\u043E 10 \u043C\u043E\u043D\u0435\u0442)."
            });
            return;
          }
          break;
        }
        case "SEND_GOLD": {
          const provId = this.findRichestProvinceId(
            room.state,
            actorFaction,
            action.provinceId
          );
          if (!provId) return;
          events = sendGoldExchange(
            room.state,
            provId,
            action.target,
            action.amount,
            action.note
          );
          break;
        }
        case "SEND_NOTE":
          events = sendDiplomaticNote(
            room.state,
            actorFaction,
            action.target,
            action.text
          );
          break;
      }
    }
    if (events.length === 0) return;
    this.touchRoom(room);
    if (room.state.winner !== null) {
      room.accumulatedSeconds = getRoomElapsedSeconds(room);
      room.status = "FINISHED";
      this.clearTurnTimer(room);
    } else if (turnAdvancedBySurrender) {
      this.resetTurnTimer(room);
    }
    this.dispatchNewPendingNotices(room, beforeCounts);
    this.broadcast(room, {
      type: "game:state_updated",
      state: room.state,
      events,
      elapsedSeconds: getRoomElapsedSeconds(room),
      turnRemainingSeconds: getTurnRemainingSeconds(room),
      waitingForFactionId: getWaitingForFactionId(room),
      factionControllers: { ...room.factionControllers },
      canUndo: room.undoStack.length > 0
    });
    if (turnAdvancedBySurrender && room.status === "PLAYING" && room.state.winner === null) {
      this.clearTurnNoticesForActiveFaction(room);
      const nextFaction = getActiveFaction(room.state);
      if (room.factionControllers[nextFaction] === "AI" && !room.isAiRunning) {
        this.clearTurnTimer(room);
        void this.runServerAiTurns(room);
      }
    }
  }
  handleChatSend(socket, rawText) {
    const ctx = this.getBoundContext(socket);
    if (!ctx) return;
    const { room, player } = ctx;
    const text = rawText.trim().slice(0, 240);
    if (!text) return;
    const message = {
      id: generateId("chat"),
      playerId: player.playerId,
      factionId: player.factionId,
      nickname: player.nickname,
      text,
      timestamp: Date.now(),
      turn: room.state?.turn ?? 0
    };
    this.touchRoom(room);
    room.chat = [...room.chat.slice(-99), message];
    this.broadcast(room, {
      type: "chat:message",
      message
    });
    const notification = {
      id: generateId("notif"),
      category: "CHAT",
      fromFaction: player.factionId,
      fromName: player.nickname,
      text: `${player.nickname}: ${text}`,
      turn: message.turn,
      timestamp: message.timestamp,
      actionKind: "OPEN_CHAT",
      read: false
    };
    this.broadcast(room, { type: "notification:new", notification }, player.playerId);
  }
  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
  computeOnlineHumanVisibleUnion(room) {
    if (!room.state || !room.config.fogOfWar) return null;
    const visibleUnion = /* @__PURE__ */ new Set();
    const checkedFactions = /* @__PURE__ */ new Set();
    for (const p of room.players) {
      if (p.left || !p.online) continue;
      if (room.state.factions[p.factionId]?.isEliminated) return null;
      if (!checkedFactions.has(p.factionId)) {
        checkedFactions.add(p.factionId);
        for (const k of computeVisibleHexes(room.state, p.factionId)) {
          visibleUnion.add(k);
        }
      }
      if (p.isHost) {
        for (const fId of room.state.turnOrder) {
          if (room.factionControllers[fId] === "HOTSEAT" && !checkedFactions.has(fId)) {
            if (room.state.factions[fId]?.isEliminated) return null;
            checkedFactions.add(fId);
            for (const k of computeVisibleHexes(room.state, fId)) {
              visibleUnion.add(k);
            }
          }
        }
      }
    }
    return visibleUnion;
  }
  areServerEventsVisible(events, visibleUnion) {
    if (visibleUnion === null) return true;
    for (const ev of events) {
      if (ev.type === "GAME_WON" /* GAME_WON */ || ev.type === "DIPLOMACY_UPDATED" /* DIPLOMACY_UPDATED */ || ev.type === "FLARE_LAUNCHED" /* FLARE_LAUNCHED */) {
        return true;
      }
      if (ev.toKey && visibleUnion.has(ev.toKey)) return true;
      if (ev.fromKey && visibleUnion.has(ev.fromKey)) return true;
    }
    return false;
  }
  hasServerStrategicChange(events) {
    for (const ev of events) {
      if (ev.type === "HEX_CAPTURED" /* HEX_CAPTURED */ || ev.type === "PROVINCE_BANKRUPT" /* PROVINCE_BANKRUPT */ || ev.type === "GAME_WON" /* GAME_WON */) {
        return true;
      }
    }
    return false;
  }
  async runServerAiTurns(room) {
    if (!room.state) return;
    const token = ++room.aiRunToken;
    room.isAiRunning = true;
    this.clearTurnTimer(room);
    try {
      while (token === room.aiRunToken && room.status === "PLAYING" && !room.isPaused && room.state && room.state.winner === null && room.factionControllers[getActiveFaction(room.state)] === "AI") {
        const aiFaction = getActiveFaction(room.state);
        const beforeCounts = this.snapshotNoticeCounts(room.state);
        const dipEvents = runAiDiplomacyTurn(room.state, aiFaction);
        if (dipEvents.length > 0) {
          this.dispatchNewPendingNotices(room, beforeCounts);
          if (room.state.winner !== null) {
            room.accumulatedSeconds = getRoomElapsedSeconds(room);
            room.status = "FINISHED";
          }
          this.broadcast(room, {
            type: "game:state_updated",
            state: room.state,
            events: dipEvents,
            elapsedSeconds: getRoomElapsedSeconds(room),
            turnRemainingSeconds: getTurnTimeLimitSeconds(room.config),
            waitingForFactionId: null,
            factionControllers: { ...room.factionControllers },
            canUndo: false,
            isAiStep: true
          });
          if (room.state.winner !== null) break;
          await this.delay(115);
        } else {
          await this.delay(40);
        }
        if (token !== room.aiRunToken || !room.state || room.isPaused) return;
        if (room.factionControllers[aiFaction] !== "AI") break;
        let worldPower = evaluateWorldPower(room.state);
        let visibleUnion = this.computeOnlineHumanVisibleUnion(room);
        const pendingHiddenEvents = [];
        let hiddenStepsSinceYield = 0;
        let safetySteps = 0;
        while (token === room.aiRunToken && room.state && !room.isPaused && safetySteps < 28) {
          if (room.factionControllers[aiFaction] !== "AI") break;
          safetySteps++;
          const step = runSingleAiStep(room.state, worldPower);
          if (!step.performed) break;
          const strategicChange = this.hasServerStrategicChange(step.events);
          if (safetySteps % 4 === 0 || strategicChange) {
            worldPower = evaluateWorldPower(room.state);
          }
          const isVisibleStep = this.areServerEventsVisible(
            step.events,
            visibleUnion
          );
          if (isVisibleStep || room.state.winner !== null) {
            const mergedEvents = pendingHiddenEvents.length > 0 ? [...pendingHiddenEvents, ...step.events] : step.events;
            pendingHiddenEvents.length = 0;
            hiddenStepsSinceYield = 0;
            this.broadcast(room, {
              type: "game:state_updated",
              state: room.state,
              events: mergedEvents,
              elapsedSeconds: getRoomElapsedSeconds(room),
              turnRemainingSeconds: getTurnTimeLimitSeconds(room.config),
              waitingForFactionId: null,
              factionControllers: { ...room.factionControllers },
              canUndo: false,
              isAiStep: true
            });
            if (room.state.winner !== null) break;
            if (strategicChange) {
              visibleUnion = this.computeOnlineHumanVisibleUnion(room);
            }
            await this.delay(110);
          } else {
            pendingHiddenEvents.push(...step.events);
            hiddenStepsSinceYield++;
            if (hiddenStepsSinceYield >= 6) {
              hiddenStepsSinceYield = 0;
              await this.delay(0);
            }
          }
        }
        if (token !== room.aiRunToken || !room.state || room.isPaused) return;
        if (room.factionControllers[aiFaction] !== "AI") break;
        if (room.state.winner !== null) {
          room.accumulatedSeconds = getRoomElapsedSeconds(room);
          room.status = "FINISHED";
          this.broadcast(room, {
            type: "game:state_updated",
            state: room.state,
            events: pendingHiddenEvents,
            elapsedSeconds: getRoomElapsedSeconds(room),
            turnRemainingSeconds: getTurnTimeLimitSeconds(room.config),
            waitingForFactionId: null,
            factionControllers: { ...room.factionControllers },
            canUndo: false
          });
          break;
        }
        const turnEvents = advanceTurn(room.state);
        if (room.state.winner !== null) {
          room.accumulatedSeconds = getRoomElapsedSeconds(room);
          room.status = "FINISHED";
        }
        const nextWaiting = getWaitingForFactionId(room);
        if (room.status === "PLAYING" && !room.isPaused && room.state.winner === null && room.factionControllers[getActiveFaction(room.state)] !== "AI" && nextWaiting === null) {
          this.resetTurnTimer(room);
        }
        this.broadcast(room, {
          type: "game:state_updated",
          state: room.state,
          events: pendingHiddenEvents.length > 0 ? [...pendingHiddenEvents, ...turnEvents] : turnEvents,
          elapsedSeconds: getRoomElapsedSeconds(room),
          turnRemainingSeconds: getTurnRemainingSeconds(room),
          waitingForFactionId: nextWaiting,
          factionControllers: { ...room.factionControllers },
          canUndo: false
        });
        this.clearTurnNoticesForActiveFaction(room);
      }
    } finally {
      if (token === room.aiRunToken) {
        room.isAiRunning = false;
        if (room.status === "PLAYING" && !room.isPaused && room.state && room.state.winner === null) {
          this.resetTurnTimer(room);
        }
      }
    }
  }
};
export {
  RoomManager
};
