import {
  getNeighborKeys,
  hexDistance,
  parseHexKey,
  type HexKey,
} from '@/domain/hex/hexCoordinates';
import {
  computeBuildableHexes,
  computeCatapultTargets,
  computeDemolishableHexes,
  computeReachableHexes,
  computeRegeneratorHexes,
  executeBuyAndPlace,
  executeCatapultFire,
  executeDemolishBuilding,
  executeLaunchFlare,
  executePlaceRegenerator,
  executeTransferProvinceMoney,
  executeUnitMove,
  getActiveFaction,
  getHexKeysInRadius,
  isSiegeDamageableCell,
} from '@/domain/game/gameEngine';
import {
  ENTITY_META,
  FARM_INCOME,
  FLARE_COST,
  FLARE_RADIUS,
  REGENERATOR_COST,
  REGENERATOR_FARM_BONUS,
  REGENERATOR_RADIUS,
  REGENERATOR_UPKEEP,
  TRADING_POST_BASE_INCOME,
  TRADING_POST_FARM_SYNERGY,
  canAttackFaction,
  computeVisibleHexes,
  countTradingPostAdjacentFarms,
  findBestTradingPostFootprint,
  getAvailableCatapultAmmo,
  getCatapultAmmoBlastRadius,
  getCatapultAmmoCost,
  getCatapultMoveSteps,
  getCatapultRange,
  getEffectiveCatapultAmmoDamage,
  getEffectiveCatapultDamage,
  getEffectiveUnitStrength,
  getEntityUpkeep,
  getHexProtection,
  getMergedUnitType,
  getProvincePurchaseCost,
  getTradingPostClusterAt,
  getUnitStrength,
  isCatapult,
  isHexInRegeneratorRadius,
  isInfantryUnit,
  isTree,
  isUnit,
} from '@/domain/game/rules';
import {
  AiDifficulty,
  CatapultAmmoType,
  EntityType,
  FactionId,
  type GameEvent,
  type GameState,
  type HexCell,
  type Province,
  type PurchasableEntity,
} from '@/domain/game/types';
import {evaluateWorldPower, type WorldPowerAssessment} from '@/domain/ai/aiStrategy';

export interface AiActionStep {
  events: GameEvent[];
  performed: boolean;
}

const BUYABLE_INFANTRY: readonly PurchasableEntity[] = [
  EntityType.PEASANT,
  EntityType.SPEARMAN,
  EntityType.BARON,
  EntityType.KNIGHT,
];

function isHostileBorderHex(
  state: GameState,
  key: HexKey,
  faction: FactionId,
): boolean {
  return getNeighborKeys(key).some((nk) => {
    const n = state.cells[nk];
    return (
      n &&
      n.faction !== FactionId.NEUTRAL &&
      !state.factions[n.faction]?.isEliminated &&
      canAttackFaction(state, faction, n.faction)
    );
  });
}

function isNeutralBorderHex(
  state: GameState,
  key: HexKey,
  faction: FactionId,
): boolean {
  return getNeighborKeys(key).some((nk) => {
    const n = state.cells[nk];
    return (
      n &&
      n.faction !== faction &&
      (n.faction === FactionId.NEUTRAL ||
        Boolean(state.factions[n.faction]?.isEliminated))
    );
  });
}

function countHostileNeighbors(
  state: GameState,
  key: HexKey,
  faction: FactionId,
): number {
  let count = 0;
  for (const nk of getNeighborKeys(key)) {
    const n = state.cells[nk];
    if (
      n &&
      n.faction !== FactionId.NEUTRAL &&
      !state.factions[n.faction]?.isEliminated &&
      canAttackFaction(state, faction, n.faction)
    ) {
      count++;
    }
  }
  return count;
}

function isSpreadingTree(state: GameState, key: HexKey): boolean {
  const cell = state.cells[key];
  if (!cell) return false;
  if (cell.entity === EntityType.PALM) {
    // Palms spread every turn onto coastal tiles!
    return true;
  }
  if (cell.entity === EntityType.PINE) {
    // Pines spread when 2+ pines are adjacent
    return getNeighborKeys(key).some(
      (nk) => state.cells[nk]?.entity === EntityType.PINE,
    );
  }
  return false;
}

/**
 * Counts how many distinct friendly provinces border `targetKey`.
 * Capturing a hex touching >= 2 friendly provinces merges them into one stronger treasury!
 */
function countAdjacentFriendlyProvinces(
  state: GameState,
  targetKey: HexKey,
  faction: FactionId,
): number {
  const provIds = new Set<string>();
  for (const nk of getNeighborKeys(targetKey)) {
    const n = state.cells[nk];
    if (n && n.faction === faction && n.provinceId) {
      provIds.add(n.provinceId);
    }
  }
  return provIds.size;
}

function countAdjacentFriendlyTradingPosts(
  state: GameState,
  key: HexKey,
  faction: FactionId,
): number {
  const clusterIds = new Set<number>();
  for (const nk of getNeighborKeys(key)) {
    const n = state.cells[nk];
    if (!n || n.faction !== faction || n.entity !== EntityType.TRADING_POST) {
      continue;
    }
    const cluster = getTradingPostClusterAt(state, nk);
    if (cluster) {
      clusterIds.add(cluster.id);
    }
  }
  return clusterIds.size;
}

function countAdjacentFriendlyFarms(
  state: GameState,
  key: HexKey,
  faction: FactionId,
): number {
  let count = 0;
  for (const nk of getNeighborKeys(key)) {
    const n = state.cells[nk];
    if (n && n.faction === faction && n.entity === EntityType.FARM) {
      count++;
    }
  }
  return count;
}

/**
 * Detects whether capturing an enemy hex splits/cuts their province.
 * On HARD difficulty, runs a fast BFS over the enemy province whenever a local pinch
 * point is detected to compute the exact severed hexes, farms, trading posts, and units!
 */
function computeProvinceSplitBonus(
  state: GameState,
  targetKey: HexKey,
  enemyFaction: FactionId,
  difficulty: AiDifficulty = AiDifficulty.BALANCED,
): number {
  const neighbors = getNeighborKeys(targetKey);
  const enemyFlags: boolean[] = [];
  let touchesTown = false;
  let touchesFarm = false;
  let touchesTradingPost = false;

  for (const nk of neighbors) {
    const n = state.cells[nk];
    const isEnemy = Boolean(n && n.faction === enemyFaction);
    enemyFlags.push(isEnemy);
    if (isEnemy && n) {
      if (n.entity === EntityType.TOWN) touchesTown = true;
      if (n.entity === EntityType.FARM) touchesFarm = true;
      if (n.entity === EntityType.TRADING_POST) touchesTradingPost = true;
    }
  }

  // Count disconnected arcs of enemy neighbors around the hex (2+ arcs = pinch/cut point!)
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

  // Master AI: exact articulation/cut BFS to hunt province-splitting bankruptcy traps!
  if (difficulty === AiDifficulty.HARD && transitions >= 2) {
    const targetCell = state.cells[targetKey];
    const enemyProv = targetCell?.provinceId
      ? state.provinces[targetCell.provinceId]
      : null;
    if (enemyProv && enemyProv.hexKeys.length >= 4) {
      const provSet = new Set(enemyProv.hexKeys);
      const startKey =
        enemyProv.townKey !== targetKey && provSet.has(enemyProv.townKey)
          ? enemyProv.townKey
          : enemyProv.hexKeys.find((k) => k !== targetKey);
      if (startKey) {
        const visited = new Set<HexKey>([startKey]);
        const q: HexKey[] = [startKey];
        let head = 0;
        while (head < q.length) {
          const cur = q[head++];
          for (const nk of getNeighborKeys(cur)) {
            if (nk === targetKey || visited.has(nk) || !provSet.has(nk)) {
              continue;
            }
            visited.add(nk);
            q.push(nk);
          }
        }
        const severedCount = enemyProv.hexKeys.length - 1 - visited.size;
        if (severedCount > 0) {
          let severedValue = Math.min(48, severedCount * 11);
          for (const k of enemyProv.hexKeys) {
            if (k === targetKey || visited.has(k)) continue;
            const sc = state.cells[k];
            if (!sc) continue;
            if (sc.entity === EntityType.FARM) severedValue += 14;
            else if (sc.entity === EntityType.TRADING_POST) severedValue += 20;
            else if (isCatapult(sc.entity)) severedValue += 22;
            else if (isInfantryUnit(sc.entity)) {
              severedValue += 10 + getUnitStrength(sc.entity) * 4;
            }
          }
          bonus += Math.min(90, severedValue);
        }
      }
    }
  }

  return bonus;
}

/**
 * Computes the highest enemy infantry attack strength adjacent to `targetKey`
 * (or within 2 hexes via enemy border threat) to help Master AI avoid feeding
 * expensive Barons/Knights on low-value tiles without cover.
 */
function maxAdjacentEnemyUnitStrength(
  state: GameState,
  targetKey: HexKey,
  faction: FactionId,
): number {
  let maxStr = 0;
  for (const nk of getNeighborKeys(targetKey)) {
    const n = state.cells[nk];
    if (
      !n ||
      n.faction === faction ||
      n.faction === FactionId.NEUTRAL ||
      !canAttackFaction(state, faction, n.faction)
    ) {
      continue;
    }
    if (isInfantryUnit(n.entity)) {
      const s = getEffectiveUnitStrength(state, n.faction, n.entity, nk);
      if (s > maxStr) maxStr = s;
    }
  }
  return maxStr;
}

/**
 * Evaluates how much defensive shielding placing a unit of defense `unitDef`
 * on `hexKey` adds to neighboring valuable friendly structures (Town, Farms,
 * Trading Posts, Artillery) that face hostile borders.
 */
function scoreDefensiveAnchorBonus(
  state: GameState,
  hexKeyForPos: HexKey,
  faction: FactionId,
  unitDef: number,
): number {
  if (unitDef < 2) return 0;
  let bonus = 0;
  for (const nk of getNeighborKeys(hexKeyForPos)) {
    const n = state.cells[nk];
    if (!n || n.faction !== faction) continue;
    const curProt = getHexProtection(state, nk);
    if (curProt >= unitDef) continue;
    const exposed = isHostileBorderHex(state, nk, faction);
    if (!exposed && n.entity !== EntityType.TOWN && !isCatapult(n.entity)) {
      continue;
    }
    const gain = unitDef - curProt;
    if (n.entity === EntityType.TOWN) bonus += gain * 12;
    else if (n.entity === EntityType.TRADING_POST) bonus += gain * 11;
    else if (isCatapult(n.entity)) bonus += gain * 10;
    else if (n.entity === EntityType.FARM) bonus += gain * 7;
    else if (exposed) bonus += gain * 3;
  }
  return Math.min(28, bonus);
}

/**
 * Computes BFS distance from every hex in `province` to the nearest hostile or
 * neutral expansion frontier. Prevents interior units from idling forever.
 */
function computeFrontDistanceMap(
  state: GameState,
  province: Province,
  faction: FactionId,
): Map<HexKey, number> {
  const dist = new Map<HexKey, number>();
  const queue: HexKey[] = [];

  for (const key of province.hexKeys) {
    if (isHostileBorderHex(state, key, faction)) {
      dist.set(key, 0);
      queue.push(key);
    }
  }
  // If no hostile front, march toward neutral land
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
    const d = dist.get(curr)!;
    for (const nk of getNeighborKeys(curr)) {
      const n = state.cells[nk];
      if (!n || n.provinceId !== province.id || dist.has(nk)) continue;
      dist.set(nk, d + 1);
      queue.push(nk);
    }
  }
  return dist;
}

/**
 * Checks whether the province's Town is currently threatened by an adjacent hostile hex.
 */
function isTownThreatened(
  state: GameState,
  province: Province,
  faction: FactionId,
): boolean {
  return isHostileBorderHex(state, province.townKey, faction);
}

function scoreTargetHex(
  state: GameState,
  faction: FactionId,
  targetKey: HexKey,
  difficulty: AiDifficulty,
  world: WorldPowerAssessment,
  provinceMoneyTight: boolean,
): number {
  const cell = state.cells[targetKey];
  if (!cell) return -999;

  let score = 0;
  if (cell.faction !== faction) {
    // Connecting two of our own separate provinces is a massive strategic win
    const adjOwnProvs = countAdjacentFriendlyProvinces(state, targetKey, faction);
    if (adjOwnProvs >= 2 && difficulty !== AiDifficulty.EASY) {
      score += 36;
    }

    if (cell.faction === FactionId.NEUTRAL) {
      score += state.turn <= 4 ? 22 : 18;
      if (isTree(cell.entity)) score += provinceMoneyTight ? 7 : 4;
      // Prefer neutral hexes bordering more of our own hexes (compact territory, easy to defend)
      const ownNeighbors = getNeighborKeys(targetKey).filter(
        (nk) => state.cells[nk]?.faction === faction,
      ).length;
      score += ownNeighbors * 2;
    } else {
      const enemyProfile = world.profiles[cell.faction];
      score += 35;
      if (cell.entity === EntityType.TOWN) score += 48;
      if (cell.entity === EntityType.TRADING_POST) score += 52;
      if (cell.entity === EntityType.HEAVY_CATAPULT) score += 62;
      if (cell.entity === EntityType.CATAPULT) score += 44;
      if (cell.entity === EntityType.FARM) score += 32;
      if (cell.entity === EntityType.STRONG_TOWER) score += 30;
      if (cell.entity === EntityType.TOWER) score += 24;
      if (cell.entity === EntityType.BEACON) score += 16;
      if (isInfantryUnit(cell.entity)) {
        score += 20 + getUnitStrength(cell.entity) * 4;
      }

      // Prioritize striking the world Hegemon or Diplomatic Frontrunner!
      if (
        difficulty !== AiDifficulty.EASY &&
        (world.hegemonFaction === cell.faction ||
          world.diplomaticFrontrunner === cell.faction ||
          enemyProfile?.isDiplomaticThreat)
      ) {
        score += 11;
      }

      // Bonus for killing enemy threats adjacent to our Town
      const threatensOurTown = getNeighborKeys(targetKey).some((nk) => {
        const n = state.cells[nk];
        return n && n.faction === faction && n.entity === EntityType.TOWN;
      });
      if (threatensOurTown) {
        score += 28;
      }

      if (difficulty !== AiDifficulty.EASY) {
        const enemyNeighbors = getNeighborKeys(targetKey).filter((nk) => {
          const n = state.cells[nk];
          return n && n.faction === cell.faction;
        }).length;
        score += enemyNeighbors * (difficulty === AiDifficulty.HARD ? 4 : 2);
        if (difficulty === AiDifficulty.HARD) {
          score += computeProvinceSplitBonus(
            state,
            targetKey,
            cell.faction,
            difficulty,
          );
        }
      }
    }
  } else {
    if (isTree(cell.entity)) {
      // Actively stop tree plagues (palms & pine clusters) + gain +3 instant gold!
      const spreading = isSpreadingTree(state, targetKey);
      score += spreading ? 25 : 16;
      if (provinceMoneyTight) score += 8;
    } else if (cell.entity === EntityType.GRAVE) {
      // Clear graves before they sprout trees next turn
      score += 12;
    } else {
      score -= 8;
    }
  }

  return score;
}

function canSustainUpkeep(
  province: Province,
  additionalUpkeep: number,
  _difficulty: AiDifficulty,
): boolean {
  const projectedNext = province.money + province.netIncome - additionalUpkeep;
  if (projectedNext < 0) return false;
  return province.netIncome - additionalUpkeep >= 0;
}

function hasHighDefenseThreatNearProvince(
  state: GameState,
  province: Province,
  faction: FactionId,
  minProtection: number,
): boolean {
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

/**
 * Counts how many hostile-at-war destructible targets lie within a catapult's range of `key`.
 * Uses a pre-filtered `hostileDestructibleCells` array to avoid scanning all map cells per candidate.
 */
function countCatapultTargetsFromHex(
  key: HexKey,
  catapultEntity: EntityType,
  visible: Set<HexKey> | null,
  hostileDestructibleCells: readonly HexCell[],
): number {
  const origin = parseHexKey(key);
  const {min, max} = getCatapultRange(catapultEntity);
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

/**
 * Counts high-value targets (citadels, trading posts, knights, artillery) in range for Heavy Catapult upgrade evaluation.
 */
function scoreHeavyUpgradeTargetsFromHex(
  key: HexKey,
  visible: Set<HexKey> | null,
  hostileDestructibleCells: readonly HexCell[],
): {count: number; value: number} {
  const origin = parseHexKey(key);
  const {min, max} = getCatapultRange(EntityType.HEAVY_CATAPULT);
  let count = 0;
  let value = 0;
  for (let i = 0; i < hostileDestructibleCells.length; i++) {
    const cell = hostileDestructibleCells[i];
    if (visible && !visible.has(cell.key)) continue;
    const d = hexDistance(origin, cell);
    if (d < min || d > max) continue;
    count++;
    switch (cell.entity) {
      case EntityType.STRONG_TOWER:
      case EntityType.HEAVY_CATAPULT:
        value += 16;
        break;
      case EntityType.TRADING_POST:
      case EntityType.KNIGHT:
        value += 14;
        break;
      case EntityType.TOWER:
      case EntityType.BARON:
      case EntityType.CATAPULT:
      case EntityType.TOWN:
        value += 10;
        break;
      case EntityType.FARM:
        value += 7;
        break;
      default:
        value += 4;
        break;
    }
  }
  return {count, value};
}

/**
 * Minimum hex distance from `key` to any hostile-at-war cell.
 */
function minDistanceToHostile(
  key: HexKey,
  hostileCells: readonly HexCell[],
): number {
  const origin = parseHexKey(key);
  let best = 999;
  for (let i = 0; i < hostileCells.length; i++) {
    const d = hexDistance(origin, hostileCells[i]);
    if (d < best) best = d;
  }
  return best;
}

function pickBestRegeneratorHex(
  state: GameState,
  province: Province,
  faction: FactionId,
): {
  key: HexKey;
  farmCount: number;
  unitCount: number;
  catapultCount: number;
  heavyCatapultCount: number;
  score: number;
} | null {
  const candidates = computeRegeneratorHexes(state, province.id);
  if (candidates.size === 0) return null;

  let best: {
    key: HexKey;
    farmCount: number;
    unitCount: number;
    catapultCount: number;
    heavyCatapultCount: number;
    score: number;
  } | null = null;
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
      if (c.entity === EntityType.FARM) farmCount++;
      if (isInfantryUnit(c.entity)) unitCount++;
      if (c.entity === EntityType.CATAPULT) catapultCount++;
      if (c.entity === EntityType.HEAVY_CATAPULT) {
        catapultCount++;
        heavyCatapultCount++;
      }
      if (isHostileBorderHex(state, pk, faction)) frontlineCount++;
    }

    // Prefer placing the Regenerator itself on a safe interior hex; strongly value x2 siege artillery synergy!
    const safeBonus = isHostileBorderHex(state, key, faction) ? -6 : 5;
    const score =
      farmCount * 16 +
      unitCount * 10 +
      catapultCount * 22 +
      heavyCatapultCount * 16 +
      frontlineCount * 4 +
      safeBonus;
    if (score > 0 && (!best || score > best.score)) {
      best = {
        key,
        farmCount,
        unitCount,
        catapultCount,
        heavyCatapultCount,
        score,
      };
    }
  }
  return best;
}

/**
 * Picks a fogged hex whose FLARE_RADIUS illuminates the most unexplored frontier tiles.
 * On HARD difficulty, also biases toward active war directions; on EASY/BALANCED,
 * uses only visible-frontier geometry without peeking through Fog of War.
 */
function pickBestFlareTarget(
  state: GameState,
  faction: FactionId,
  visible: Set<HexKey>,
  difficulty: AiDifficulty,
): HexKey | null {
  const frontierFogged: HexKey[] = [];
  for (const cell of Object.values(state.cells)) {
    if (visible.has(cell.key)) continue;
    if (getNeighborKeys(cell.key).some((nk) => visible.has(nk))) {
      frontierFogged.push(cell.key);
    }
  }
  if (frontierFogged.length === 0) return null;

  const allFoggedCoords = Object.values(state.cells)
    .filter((c) => !visible.has(c.key))
    .map((c) => ({key: c.key, q: c.q, r: c.r, faction: c.faction}));

  let bestKey: HexKey | null = null;
  let bestScore = 0;

  for (const candidateKey of frontierFogged) {
    const center = parseHexKey(candidateKey);
    let revealedFog = 0;
    let enemyHint = 0;
    for (const f of allFoggedCoords) {
      if (hexDistance(center, f) <= FLARE_RADIUS) {
        revealedFog++;
        if (
          difficulty === AiDifficulty.HARD &&
          f.faction !== FactionId.NEUTRAL &&
          canAttackFaction(state, faction, f.faction)
        ) {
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

/**
 * Scores a Tower or Strong Tower placement hex by how many under-protected
 * friendly hexes (especially Town, Farms, and frontline border tiles) it shields!
 */
function scoreDefenseTowerHex(
  state: GameState,
  key: HexKey,
  faction: FactionId,
  towerStrength: number,
): number {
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
    if (c.entity === EntityType.TOWN) score += gain * 16;
    else if (c.entity === EntityType.TRADING_POST) score += gain * 18;
    else if (c.entity === EntityType.FARM) score += gain * 11;
    else if (c.entity === EntityType.HEAVY_CATAPULT) score += gain * 16;
    else if (c.entity === EntityType.CATAPULT) score += gain * 12;

    if (isHostileBorderHex(state, ck, faction)) {
      shieldedFrontline++;
      score += gain * 8;
    } else {
      score += gain * 2;
    }
  }

  // Must actually protect at least 1 contested frontline hex (or threatened Town)
  if (shieldedFrontline === 0 && hostileCount === 0) return -1;
  return score;
}

export function runSingleAiStep(
  state: GameState,
  precomputedWorld?: WorldPowerAssessment,
): AiActionStep {
  const faction = getActiveFaction(state);
  const difficulty = state.config.difficulty;
  const world = precomputedWorld ?? evaluateWorldPower(state);
  const visible = state.config.fogOfWar
    ? computeVisibleHexes(state, faction)
    : null;

  // Pre-filter hostile cells once per step for O(1)-overhead artillery queries
  const hostileCells: HexCell[] = [];
  const hostileDestructibleCells: HexCell[] = [];
  const ownedCatapults: HexCell[] = [];
  const readyUnitKeys: HexKey[] = [];
  let factionHasHeavyCatapult = false;

  for (const cell of Object.values(state.cells)) {
    if (cell.faction === faction) {
      if (cell.entity === EntityType.HEAVY_CATAPULT) {
        factionHasHeavyCatapult = true;
      }
      if (cell.provinceId && isCatapult(cell.entity)) {
        // Paid shots have no per-turn limit: every owned catapult/trebuchet can fire while gold permits
        ownedCatapults.push(cell);
      } else if (!cell.unitMoved && cell.provinceId && isUnit(cell.entity)) {
        readyUnitKeys.push(cell.key);
      }
    } else if (
      cell.faction !== FactionId.NEUTRAL &&
      canAttackFaction(state, faction, cell.faction)
    ) {
      hostileCells.push(cell);
      if (cell.entity !== EntityType.NONE && cell.entity !== EntityType.GRAVE) {
        hostileDestructibleCells.push(cell);
      }
    }
  }

  // BALANCED & HARD AI: if Fog of War hides targets from our artillery, launch a recon Flare BEFORE shooting!
  if (
    difficulty !== AiDifficulty.EASY &&
    state.config.fogOfWar &&
    visible &&
    ownedCatapults.length > 0 &&
    !state.flares.some((f) => f.faction === faction)
  ) {
    const anyVisibleTarget = ownedCatapults.some(
      (c) =>
        countCatapultTargetsFromHex(
          c.key,
          c.entity,
          visible,
          hostileDestructibleCells,
        ) > 0,
    );
    if (!anyVisibleTarget) {
      const artilleryProv = ownedCatapults
        .map((c) => (c.provinceId ? state.provinces[c.provinceId] : null))
        .find((p): p is Province => Boolean(p && p.money >= FLARE_COST + 6));
      if (artilleryProv) {
        const flareTarget = pickBestFlareTarget(
          state,
          faction,
          visible,
          difficulty,
        );
        if (flareTarget) {
          const events = executeLaunchFlare(
            state,
            artilleryProv.id,
            flareTarget,
          );
          if (events.length > 0) return {events, performed: true};
        }
      }
    }
  }

  // Master AI: track enemy hexes near our ready infantry so artillery cracks blockers before infantry pushes!
  const breachPriorityHexes = new Set<HexKey>();
  if (
    difficulty === AiDifficulty.HARD &&
    readyUnitKeys.length > 0 &&
    ownedCatapults.length > 0
  ) {
    for (const uKey of readyUnitKeys) {
      for (const nk of getNeighborKeys(uKey)) {
        const n = state.cells[nk];
        if (
          n &&
          n.faction !== faction &&
          n.faction !== FactionId.NEUTRAL &&
          canAttackFaction(state, faction, n.faction)
        ) {
          breachPriorityHexes.add(nk);
          for (const nk2 of getNeighborKeys(nk)) {
            const n2 = state.cells[nk2];
            if (n2 && n2.faction === n.faction) {
              breachPriorityHexes.add(nk2);
            }
          }
        }
      }
    }
  }

  // Track hexes already burning from our active Fire zones so AI does not stack redundant Fire volleys
  const activeOwnFireHexes = new Set<HexKey>();
  if (state.fireZones && state.fireZones.length > 0) {
    for (const zone of state.fireZones) {
      if (zone.faction !== faction || zone.turnsRemaining <= 0) continue;
      for (const bk of getHexKeysInRadius(state, zone.centerKey, zone.radius)) {
        activeOwnFireHexes.add(bk);
      }
    }
  }

  // ===== 1. Catapults & Trebuchets: Multi-shot smart barrage (Stone/Arrows/Fire with friendly-fire awareness) OR relocate =====
  // Fire heavier/boosted artillery first so they crack citadels & knights cleanly
  ownedCatapults.sort(
    (a, b) =>
      getEffectiveCatapultDamage(state, faction, b.entity, b.key) -
      getEffectiveCatapultDamage(state, faction, a.entity, a.key),
  );

  for (const cat of ownedCatapults) {
    const prov = cat.provinceId ? state.provinces[cat.provinceId] : null;
    if (!prov) continue;
    const availableAmmo = getAvailableCatapultAmmo(cat.entity);

    const scoreEnemyCellForAmmo = (
      k: HexKey,
      effDmg: number,
      ammo: CatapultAmmoType,
    ): number => {
      const cell = state.cells[k];
      if (
        !cell ||
        cell.faction === faction ||
        cell.faction === FactionId.NEUTRAL ||
        !canAttackFaction(state, faction, cell.faction)
      ) {
        return 0;
      }
      const e = cell.entity;
      if (e === EntityType.NONE || e === EntityType.GRAVE || isTree(e)) return 0;
      // Ground-truth check: Arrows only damage units (no buildings); Fire skips Towns/Trading Posts/Towers & protected buildings
      if (!isSiegeDamageableCell(state, faction, cell, ammo)) {
        return 0;
      }
      let s = 14;
      if (e === EntityType.STRONG_TOWER) s = effDmg >= 2 ? 86 : 60;
      else if (e === EntityType.HEAVY_CATAPULT) s = effDmg >= 2 ? 82 : 64;
      else if (e === EntityType.TOWN) {
        const targetProv = cell.provinceId ? state.provinces[cell.provinceId] : null;
        const drainBonus = targetProv && targetProv.money >= 12 ? 22 : 8;
        s = 54 + drainBonus;
      } else if (e === EntityType.TRADING_POST) s = 70;
      else if (e === EntityType.KNIGHT)
        s = effDmg >= 3 ? 76 : effDmg >= 2 ? 64 : 50;
      else if (e === EntityType.TOWER) s = 56;
      else if (e === EntityType.BARON)
        s = effDmg >= 3 ? 66 : effDmg >= 2 ? 56 : 44;
      else if (e === EntityType.CATAPULT) s = 54;
      else if (e === EntityType.FARM) s = 42;
      else if (e === EntityType.SPEARMAN) s = 32;
      else if (e === EntityType.BEACON) s = 26;
      else if (e === EntityType.PEASANT) s = 16;

      const touchesUs = getNeighborKeys(k).some(
        (nk) => state.cells[nk]?.faction === faction,
      );
      if (touchesUs) s += 10;
      // Master AI: big bonus for cracking defenses/units blocking our ready infantry assault!
      if (
        difficulty === AiDifficulty.HARD &&
        breachPriorityHexes.has(k) &&
        (e === EntityType.STRONG_TOWER ||
          e === EntityType.TOWER ||
          e === EntityType.KNIGHT ||
          e === EntityType.BARON ||
          e === EntityType.SPEARMAN)
      ) {
        s += 28;
      }
      return s;
    };

    const scoreFriendlyFirePenalty = (
      k: HexKey,
      effDmg: number,
      ammo: CatapultAmmoType,
    ): {penalty: number; critical: boolean} => {
      if (k === cat.key) return {penalty: 0, critical: false};
      const cell = state.cells[k];
      if (!cell || cell.faction !== faction || isTree(cell.entity)) {
        return {penalty: 0, critical: false};
      }
      if (!isSiegeDamageableCell(state, faction, cell, ammo)) {
        return {penalty: 0, critical: false};
      }
      const e = cell.entity;
      let penalty = 26;
      let critical = false;
      if (e === EntityType.HEAVY_CATAPULT) {
        penalty = 140;
        critical = true;
      } else if (e === EntityType.KNIGHT) {
        penalty = effDmg >= 2 ? 120 : 95;
        critical = true;
      } else if (e === EntityType.BARON) {
        penalty = effDmg >= 2 ? 96 : 74;
        critical = true;
      } else if (e === EntityType.CATAPULT) {
        penalty = 85;
        critical = true;
      } else if (e === EntityType.SPEARMAN) {
        penalty = 46;
      } else if (e === EntityType.FARM) {
        penalty = 52;
      } else if (e === EntityType.BEACON) {
        penalty = 34;
      } else if (e === EntityType.PEASANT) {
        penalty = 24;
      }
      return {penalty, critical};
    };

    let bestShot: {
      targetKey: HexKey;
      ammo: CatapultAmmoType;
      score: number;
    } | null = null;

    for (const ammo of availableAmmo) {
      const cost = getCatapultAmmoCost(ammo);
      if (prov.money < cost) continue;
      // Avoid bankrupting the province on paid volleys
      if (
        ammo === CatapultAmmoType.FIRE &&
        (prov.money + prov.netIncome - cost < 0 ||
          (difficulty === AiDifficulty.EASY && prov.money < cost + 16))
      ) {
        continue;
      }
      if (
        ammo === CatapultAmmoType.ARROWS &&
        prov.money + prov.netIncome - cost < -2
      ) {
        continue;
      }
      if (
        ammo === CatapultAmmoType.STONE &&
        prov.money + prov.netIncome - cost < -4
      ) {
        continue;
      }

      const validTargetSet = computeCatapultTargets(state, cat.key, ammo);
      if (validTargetSet.size === 0) continue;

      const effDmg = getEffectiveCatapultAmmoDamage(
        state,
        faction,
        cat.entity,
        cat.key,
        ammo,
      );
      const blastRadius = getCatapultAmmoBlastRadius(ammo);
      const fireTickMultiplier = ammo === CatapultAmmoType.FIRE ? 2.2 : 1.0;
      // Calibrated for rebalanced unlimited-shot prices (STONE 12, ARROWS 24, FIRE 38)
      const costPenalty = cost * 1.15;

      // Only evaluate valid target centers that can actually hit >= 1 damageable enemy unit/building
      const candidateCenters = new Set<HexKey>();
      for (const hCell of hostileCells) {
        if (visible !== null && !visible.has(hCell.key)) continue;
        if (scoreEnemyCellForAmmo(hCell.key, effDmg, ammo) <= 0) continue;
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
        let rawEnemyVal = 0;
        let hitTargets = 0;
        let friendlyPenaltyTotal = 0;
        let hasCriticalFriendlyHit = false;
        let newlyBurnedTargets = 0;

        for (const bk of blastHexes) {
          if (visible !== null && !visible.has(bk)) continue;
          const cell = state.cells[bk];
          if (!cell) continue;

          if (cell.faction === faction) {
            const ff = scoreFriendlyFirePenalty(bk, effDmg, ammo);
            if (ff.penalty > 0) {
              friendlyPenaltyTotal += ff.penalty;
              if (ff.critical) hasCriticalFriendlyHit = true;
            }
            continue;
          }

          const v = scoreEnemyCellForAmmo(bk, effDmg, ammo);
          if (v > 0) {
            // Discount targets already burning inside an active Fire zone
            const fireOverlapScale =
              ammo === CatapultAmmoType.FIRE && activeOwnFireHexes.has(bk)
                ? 0.25
                : 1.0;
            rawEnemyVal += v * fireOverlapScale;
            hitTargets++;
            if (ammo === CatapultAmmoType.FIRE && !activeOwnFireHexes.has(bk)) {
              newlyBurnedTargets++;
            }
          }
        }
        if (hitTargets === 0) continue;
        // Never bomb our own elite units / siege engines on HARD/BALANCED
        if (hasCriticalFriendlyHit && difficulty !== AiDifficulty.EASY) {
          continue;
        }
        // Require multi-target value for expensive AoE ammo
        if (ammo === CatapultAmmoType.ARROWS && hitTargets < 2) continue;
        if (ammo === CatapultAmmoType.FIRE && newlyBurnedTargets < 2) continue;

        const netScore =
          (rawEnemyVal - friendlyPenaltyTotal * 1.25) * fireTickMultiplier -
          costPenalty;
        // Keep treasury reserve for lower-impact poke shots so AI still funds frontline & economy
        const minThreshold =
          prov.money < cost + 12 ? 24 : difficulty === AiDifficulty.HARD ? 16 : 18;
        if (netScore > minThreshold && (!bestShot || netScore > bestShot.score)) {
          bestShot = {targetKey: tKey, ammo, score: netScore};
        }
      }
    }

    if (bestShot) {
      const events = executeCatapultFire(
        state,
        cat.key,
        bestShot.targetKey,
        bestShot.ammo,
      );
      if (events.length > 0) return {events, performed: true};
    } else if (
      !cat.unitMoved &&
      difficulty !== AiDifficulty.EASY &&
      hostileCells.length > 0 &&
      getCatapultMoveSteps(cat.entity) > 0
    ) {
      // Relocate an idle catapult toward safe rear firing range (or into a Regenerator aura!)
      const {min: catMin, max: catMax} = getCatapultRange(cat.entity);
      const currDist = minDistanceToHostile(cat.key, hostileCells);
      const inRegenNow = isHexInRegeneratorRadius(state, faction, cat.key);
      if (currDist > catMax || currDist < catMin || !inRegenNow) {
        const reachable = computeReachableHexes(state, cat.key);
        let bestSpot: {key: HexKey; score: number} | null = null;
        for (const toKey of reachable.keys()) {
          if (isHostileBorderHex(state, toKey, faction)) continue;
          const nextDist = minDistanceToHostile(toKey, hostileCells);
          const nextTargets = countCatapultTargetsFromHex(
            toKey,
            cat.entity,
            visible,
            hostileDestructibleCells,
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
            bestSpot = {key: toKey, score: moveScore};
          }
        }
        if (bestSpot) {
          const events = executeUnitMove(state, cat.key, bestSpot.key);
          if (events.length > 0) return {events, performed: true};
        }
      }
    }
  }

  // Precompute front-distance maps per province so stranded interior units march forward
  const myProvinces = Object.values(state.provinces)
    .filter((p) => p.faction === faction)
    .sort((a, b) => {
      // Prioritize threatened provinces and richer provinces first
      const aThreat = isTownThreatened(state, a, faction) ? 1000 : 0;
      const bThreat = isTownThreatened(state, b, faction) ? 1000 : 0;
      return bThreat + b.money + b.hexKeys.length - (aThreat + a.money + a.hexKeys.length);
    });

  const frontMaps = new Map<string, Map<HexKey, number>>();
  for (const prov of myProvinces) {
    frontMaps.set(prov.id, computeFrontDistanceMap(state, prov, faction));
  }

  // ===== 2. Move Ready Infantry Units (Captures, Tree Clearing, Tactical Merges, Front Marching) =====
  // (readyUnitKeys pre-collected above in the single pass over state.cells)

  let bestMove: {from: HexKey; to: HexKey; score: number} | null = null;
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
      unitKey,
    );
    const frontDistMap = frontMaps.get(prov.id);
    const fromFrontDist = frontDistMap?.get(unitKey) ?? 99;

    // Slight stay-bonus if this unit is currently defending a threatened Town or frontline
    const guardingEndangeredTown =
      hexDistance(parseHexKey(unitKey), parseHexKey(prov.townKey)) <= 1 &&
      isTownThreatened(state, prov, faction);

    for (const targetKey of reachable.keys()) {
      const targetCell = state.cells[targetKey];

      // 2a. Tactical merge when enemy defenses require a stronger tier
      if (targetCell.faction === faction && isInfantryUnit(targetCell.entity)) {
        if (difficulty === AiDifficulty.EASY) continue;
        const merged = getMergedUnitType(unitCell.entity, targetCell.entity);
        if (!merged) continue;
        const mergedStrength = getUnitStrength(merged);
        const upkeepDelta =
          getEntityUpkeep(merged) -
          getEntityUpkeep(unitCell.entity) -
          getEntityUpkeep(targetCell.entity);
        if (
          canSustainUpkeep(prov, upkeepDelta, difficulty) &&
          hasHighDefenseThreatNearProvince(
            state,
            prov,
            faction,
            Math.max(unitEffectiveStr, getUnitStrength(targetCell.entity)),
          )
        ) {
          const nearFrontBonus =
            (frontDistMap?.get(targetKey) ?? 99) <= 1 ? 5 : 0;
          // Master AI: moderate bonus for creating a Tower/Citadel breaker on the front without outranking real captures!
          const breakthroughBonus =
            difficulty === AiDifficulty.HARD &&
            mergedStrength >= 3 &&
            isHostileBorderHex(state, targetKey, faction)
              ? 6
              : 0;
          const mergeScore =
            10 + mergedStrength * 3 + nearFrontBonus + breakthroughBonus;
          if (!bestMove || mergeScore > bestMove.score) {
            bestMove = {from: unitKey, to: targetKey, score: mergeScore};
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
        provTight,
      );

      // Avoid wasting a Knight/Baron on a 0-protection tile if a weaker unit can do it
      if (targetCell.faction !== faction) {
        const prot = getHexProtection(state, targetKey);
        const overkill = Math.max(0, unitEffectiveStr - (prot + 1));
        score -= overkill * 4;

        // Master AI: evaluate counter-attack risk & defensive anchoring without halting offensive tempo!
        if (difficulty === AiDifficulty.HARD) {
          const unitDef = ENTITY_META[unitCell.entity].defense;
          const enemyThreat = maxAdjacentEnemyUnitStrength(
            state,
            targetKey,
            faction,
          );
          const highValueStrike =
            targetCell.entity === EntityType.TOWN ||
            targetCell.entity === EntityType.TRADING_POST ||
            targetCell.entity === EntityType.FARM ||
            targetCell.entity === EntityType.STRONG_TOWER ||
            isCatapult(targetCell.entity) ||
            isInfantryUnit(targetCell.entity);
          if (
            unitEffectiveStr >= 3 &&
            enemyThreat > unitDef &&
            !highValueStrike &&
            score < 50
          ) {
            score -= 8;
          }
          score += Math.min(
            12,
            Math.round(
              scoreDefensiveAnchorBonus(state, targetKey, faction, unitDef) * 0.45,
            ),
          );
        }
      } else if (
        targetCell.entity === EntityType.NONE &&
        frontDistMap
      ) {
        // March stranded interior units toward the frontline without outranking captures!
        const toFrontDist = frontDistMap.get(targetKey) ?? 99;
        if (fromFrontDist > 0 && toFrontDist < fromFrontDist) {
          score = 6 + (fromFrontDist - toFrontDist) * 4;
          if (difficulty === AiDifficulty.HARD) {
            score += Math.min(
              6,
              Math.round(
                scoreDefensiveAnchorBonus(
                  state,
                  targetKey,
                  faction,
                  ENTITY_META[unitCell.entity].defense,
                ) * 0.25,
              ),
            );
          } else if (
            hexDistance(parseHexKey(targetKey), parseHexKey(prov.townKey)) <= 1 &&
            isTownThreatened(state, prov, faction)
          ) {
            score += 6;
          }
        } else {
          // Do not shuffle between two already-frontline empty hexes
          score = -20;
        }
      }

      if (guardingEndangeredTown && targetCell.faction === faction && !isTree(targetCell.entity)) {
        score -= 14;
      }

      if (score > 0 && (!bestMove || score > bestMove.score)) {
        bestMove = {from: unitKey, to: targetKey, score};
      }
    }
  }

  if (bestMove) {
    const events = executeUnitMove(state, bestMove.from, bestMove.to);
    if (events.length > 0) {
      return {events, performed: true};
    }
  }

  // ===== 2b. Inter-Province Gold Transfer (Bankruptcy Rescue & Frontline War Chest) =====
  if (myProvinces.length >= 2) {
    const provFrontInfo = new Map<
      string,
      {hasHostile: boolean; hasNeutral: boolean; threatened: boolean}
    >();
    for (const p of myProvinces) {
      provFrontInfo.set(p.id, {
        hasHostile: p.hexKeys.some((k) => isHostileBorderHex(state, k, faction)),
        hasNeutral: p.hexKeys.some((k) => isNeutralBorderHex(state, k, faction)),
        threatened: isTownThreatened(state, p, faction),
      });
    }

    // 2b-1: Rescue any friendly province facing bankruptcy from a richer sibling province
    const endangeredProvs = myProvinces
      .filter((p) => p.money + p.netIncome < 0)
      .sort((a, b) => a.money + a.netIncome - (b.money + b.netIncome));
    for (const recipient of endangeredProvs) {
      const need = Math.max(1, -(recipient.money + recipient.netIncome) + 2);
      const donor = myProvinces
        .filter((d) => {
          if (d.id === recipient.id) return false;
          const safeSpare = Math.min(
            d.money,
            d.money + Math.min(0, d.netIncome) - 4,
          );
          return safeSpare >= 1;
        })
        .sort((a, b) => b.money + b.netIncome - (a.money + a.netIncome))[0];
      if (donor) {
        const safeSpare = Math.min(
          donor.money,
          donor.money + Math.min(0, donor.netIncome) - 4,
        );
        const amount = Math.min(need, safeSpare);
        if (amount >= 1) {
          const events = executeTransferProvinceMoney(
            state,
            donor.id,
            recipient.id,
            amount,
          );
          if (events.length > 0) return {events, performed: true};
        }
      }
    }

    // 2b-2: Funnel surplus gold from safe rear provinces to threatened/frontline provinces
    const frontlineRecipients = myProvinces
      .filter((p) => {
        const info = provFrontInfo.get(p.id)!;
        if (!info.hasHostile && !info.threatened) return false;
        const desired =
          info.threatened || difficulty === AiDifficulty.HARD ? 36 : 26;
        return p.money < desired;
      })
      .sort((a, b) => {
        const aThr = provFrontInfo.get(a.id)!.threatened ? 100 : 0;
        const bThr = provFrontInfo.get(b.id)!.threatened ? 100 : 0;
        return bThr - aThr || a.money - b.money;
      });
    if (frontlineRecipients.length > 0) {
      const recipient = frontlineRecipients[0];
      const recInfo = provFrontInfo.get(recipient.id)!;
      const desired =
        recInfo.threatened || difficulty === AiDifficulty.HARD ? 36 : 26;
      const donor = myProvinces
        .filter((d) => {
          if (d.id === recipient.id) return false;
          const dInfo = provFrontInfo.get(d.id)!;
          if (dInfo.hasHostile || dInfo.threatened) return false;
          if (d.netIncome < 0) return false;
          const keepReserve = dInfo.hasNeutral ? 14 : 10;
          return d.money - keepReserve >= 8;
        })
        .sort((a, b) => b.money - a.money)[0];
      if (donor) {
        const dInfo = provFrontInfo.get(donor.id)!;
        const keepReserve = dInfo.hasNeutral ? 14 : 10;
        const amount = Math.min(
          donor.money - keepReserve,
          desired - recipient.money,
        );
        if (amount >= 8) {
          const events = executeTransferProvinceMoney(
            state,
            donor.id,
            recipient.id,
            amount,
          );
          if (events.length > 0) return {events, performed: true};
        }
      }
    }

    // 2b-3: Funnel gold from landlocked interior provinces to expansion-capable border provinces
    const borderRecipients = myProvinces
      .filter((p) => {
        const info = provFrontInfo.get(p.id)!;
        return (info.hasHostile || info.hasNeutral) && p.money < 28;
      })
      .sort((a, b) => a.money - b.money);
    if (borderRecipients.length > 0) {
      const recipient = borderRecipients[0];
      const donor = myProvinces
        .filter((d) => {
          if (d.id === recipient.id) return false;
          const dInfo = provFrontInfo.get(d.id)!;
          return (
            !dInfo.hasHostile &&
            !dInfo.hasNeutral &&
            !dInfo.threatened &&
            d.netIncome >= 0 &&
            d.money >= 28
          );
        })
        .sort((a, b) => b.money - a.money)[0];
      if (donor) {
        const amount = Math.min(donor.money - 16, 28 - recipient.money);
        if (amount >= 8) {
          const events = executeTransferProvinceMoney(
            state,
            donor.id,
            recipient.id,
            amount,
          );
          if (events.length > 0) return {events, performed: true};
        }
      }
    }
  }

  // ===== 3. Province Economy, Anti-Bankruptcy, Fortifications & Recruitment =====
  for (const province of myProvinces) {
    const projectedNextMoney = province.money + province.netIncome;
    const isBankruptRisk = projectedNextMoney < 0;
    const hasHostileFront = province.hexKeys.some((k) =>
      isHostileBorderHex(state, k, faction),
    );
    const hasNeutralAdj = province.hexKeys.some((k) =>
      isNeutralBorderHex(state, k, faction),
    );

    // 3a. Anti-Bankruptcy & Obsolete Building Demolition (reclaim 25% gold & cut dead upkeep)
    if (
      isBankruptRisk ||
      (province.netIncome < 0 && province.money < 10) ||
      (difficulty === AiDifficulty.HARD && province.netIncome <= 2)
    ) {
      const demolishable = [...computeDemolishableHexes(state, province.id)];
      const obsolete = demolishable.find((k) => {
        const ent = state.cells[k].entity;
        if (ent === EntityType.FARM || ent === EntityType.TRADING_POST) {
          return false;
        }
        if (ent === EntityType.TOWER || ent === EntityType.STRONG_TOWER) {
          // Demolish interior towers that no longer shield any hostile border!
          const shieldsFront = [k, ...getNeighborKeys(k)].some(
            (nk) =>
              state.cells[nk]?.faction === faction &&
              isHostileBorderHex(state, nk, faction),
          );
          return !shieldsFront;
        }
        return (
          ent === EntityType.BEACON &&
          (isBankruptRisk || province.netIncome < -2)
        );
      });
      if (obsolete) {
        const events = executeDemolishBuilding(state, province.id, obsolete);
        if (events.length > 0) return {events, performed: true};
      }
    }

    // 3b. Emergency Safe Farm when facing deficit/bankruptcy (immediate +4 netIncome/turn, +6 next to Trading Post!)
    const farmCost = getProvincePurchaseCost(state, province.id, EntityType.FARM);
    if (isBankruptRisk && province.money >= farmCost) {
      const farmHexes = [
        ...computeBuildableHexes(state, province.id, EntityType.FARM),
      ];
      if (farmHexes.length > 0) {
        farmHexes.sort((a, b) => {
          const scoreFarm = (k: HexKey) =>
            (isHostileBorderHex(state, k, faction) ? -14 : 12) +
            getHexProtection(state, k) * 3 +
            countAdjacentFriendlyTradingPosts(state, k, faction) * 18 +
            countAdjacentFriendlyFarms(state, k, faction) * 4 +
            (isHexInRegeneratorRadius(state, faction, k) ? 10 : 0);
          return scoreFarm(b) - scoreFarm(a);
        });
        const events = executeBuyAndPlace(
          state,
          province.id,
          EntityType.FARM,
          farmHexes[0],
        );
        if (events.length > 0) return {events, performed: true};
      }
    }

    // 3c. Place green Regenerator beacon when it boosts farms (+4 each) or frontline units (+1 str)
    const activeProvRegenerators = (state.regenerators ?? []).filter(
      (r) =>
        r.faction === faction &&
        state.cells[r.centerKey]?.provinceId === province.id,
    ).length;
    const provinceInfantryCount = province.hexKeys.filter((k) =>
      isInfantryUnit(state.cells[k].entity),
    ).length;
    const minFrontlineInfantry = Math.max(
      2,
      Math.floor(province.hexKeys.length / 5),
    );
    const economyAlreadyStrong =
      hasHostileFront &&
      province.netIncome >= (difficulty === AiDifficulty.HARD ? 48 : 42);
    const maxRegenerators =
      difficulty === AiDifficulty.HARD &&
      province.hexKeys.length >= 26 &&
      !economyAlreadyStrong
        ? 2
        : 1;
    if (
      !isBankruptRisk &&
      !economyAlreadyStrong &&
      activeProvRegenerators < maxRegenerators &&
      province.money >= REGENERATOR_COST
    ) {
      const candidate = pickBestRegeneratorHex(state, province, faction);
      if (candidate) {
        const effectiveNetUpkeep =
          REGENERATOR_UPKEEP - candidate.farmCount * REGENERATOR_FARM_BONUS;
        const worthPlacing =
          candidate.farmCount >= 2 ||
          (candidate.heavyCatapultCount >= 1 && hostileDestructibleCells.length > 0) ||
          (candidate.catapultCount >= 1 &&
            (candidate.farmCount >= 1 ||
              (difficulty !== AiDifficulty.EASY &&
                hostileDestructibleCells.length >= 2))) ||
          (candidate.farmCount >= 1 && candidate.unitCount >= 1) ||
          (difficulty === AiDifficulty.HARD &&
            candidate.unitCount >= 2 &&
            hasHostileFront);
        if (
          worthPlacing &&
          canSustainUpkeep(province, Math.max(0, effectiveNetUpkeep), difficulty)
        ) {
          const events = executePlaceRegenerator(
            state,
            province.id,
            candidate.key,
          );
          if (events.length > 0) return {events, performed: true};
        }
      }
    }

    // Master AI: when our capital is directly threatened, skip greedy economy investments and defend first!
    const capitalUnderAttack =
      difficulty === AiDifficulty.HARD &&
      isTownThreatened(state, province, faction);

    const frontNeedsArmyFirst =
      hasHostileFront &&
      province.netIncome >= 8 &&
      provinceInfantryCount < minFrontlineInfantry;

    // 3c-1. Proactive Siege Procurement & Trebuchet Upgrades (BEFORE infantry/farm spending drains treasury!)
    // With low upkeep (Catapult 3, Trebuchet 8) and unlimited paid shots, artillery is a primary win condition.
    if (
      !isBankruptRisk &&
      !capitalUnderAttack &&
      hostileDestructibleCells.length >= 1 &&
      province.hexKeys.length >= 6
    ) {
      const existingCats = province.hexKeys.filter(
        (k) => state.cells[k].entity === EntityType.CATAPULT,
      ).length;
      const existingHeavy = province.hexKeys.filter(
        (k) => state.cells[k].entity === EntityType.HEAVY_CATAPULT,
      ).length;
      const existingSiege = existingCats + existingHeavy;

      const maxHeavyEarly =
        difficulty === AiDifficulty.HARD && province.hexKeys.length >= 16
          ? 2
          : 1;
      const heavyCost = getProvincePurchaseCost(
        state,
        province.id,
        EntityType.HEAVY_CATAPULT,
      );
      const heavyUpkeepDelta =
        getEntityUpkeep(EntityType.HEAVY_CATAPULT) -
        getEntityUpkeep(EntityType.CATAPULT);

      // Priority A: Upgrade an existing rear Catapult into an Assault Trebuchet (range 4..16, dmg 2, Fire ammo)
      const stoneShotCost = getCatapultAmmoCost(CatapultAmmoType.STONE);
      if (
        existingCats > 0 &&
        existingHeavy < maxHeavyEarly &&
        province.hexKeys.length >= 7 &&
        province.money >=
          heavyCost + (difficulty === AiDifficulty.EASY ? stoneShotCost + 6 : stoneShotCost) &&
        canSustainUpkeep(province, heavyUpkeepDelta, difficulty)
      ) {
        const upgradeableCats = [
          ...computeBuildableHexes(
            state,
            province.id,
            EntityType.HEAVY_CATAPULT,
          ),
        ];
        let bestEarlyUpgrade: {key: HexKey; score: number} | null = null;
        for (const catKey of upgradeableCats) {
          if (
            isHostileBorderHex(state, catKey, faction) &&
            getHexProtection(state, catKey) < 2
          ) {
            continue;
          }
          const targetEval = scoreHeavyUpgradeTargetsFromHex(
            catKey,
            visible,
            hostileDestructibleCells,
          );
          if (targetEval.count === 0) continue;
          const regenBonus = isHexInRegeneratorRadius(state, faction, catKey)
            ? 24
            : 0;
          const protBonus = getHexProtection(state, catKey) * 5;
          const safeRearBonus = isHostileBorderHex(state, catKey, faction)
            ? -14
            : 14;
          const s = targetEval.value + regenBonus + protBonus + safeRearBonus;
          if (s >= 16 && (!bestEarlyUpgrade || s > bestEarlyUpgrade.score)) {
            bestEarlyUpgrade = {key: catKey, score: s};
          }
        }
        if (bestEarlyUpgrade) {
          const events = executeBuyAndPlace(
            state,
            province.id,
            EntityType.HEAVY_CATAPULT,
            bestEarlyUpgrade.key,
          );
          if (events.length > 0) return {events, performed: true};
        }
      }

      // Priority B: Deploy a Catapult onto a safe rear hex (ready to bombard OR upgrade to Trebuchet!)
      const maxSiegeEarly =
        difficulty === AiDifficulty.HARD && province.hexKeys.length >= 13
          ? 2
          : 1;
      const catCost = getProvincePurchaseCost(
        state,
        province.id,
        EntityType.CATAPULT,
      );
      const hasBasicFrontScreen =
        !frontNeedsArmyFirst ||
        provinceInfantryCount >= Math.max(1, minFrontlineInfantry - 1);
      const minIncomeForEarlyCat =
        difficulty === AiDifficulty.HARD
          ? 8
          : difficulty === AiDifficulty.BALANCED
            ? 10
            : 14;
      const needsSiegeUrgently = hasHighDefenseThreatNearProvince(
        state,
        province,
        faction,
        2,
      );

      if (
        hasBasicFrontScreen &&
        existingSiege < maxSiegeEarly &&
        (province.netIncome >= minIncomeForEarlyCat || needsSiegeUrgently) &&
        province.money >=
          catCost + (difficulty === AiDifficulty.EASY ? stoneShotCost + 6 : stoneShotCost) &&
        canSustainUpkeep(
          province,
          getEntityUpkeep(EntityType.CATAPULT),
          difficulty,
        )
      ) {
        const spots = [
          ...computeBuildableHexes(state, province.id, EntityType.CATAPULT),
        ];
        let bestEarlyCat: {key: HexKey; score: number} | null = null;
        for (const k of spots) {
          if (isHostileBorderHex(state, k, faction)) continue;
          const tCount = countCatapultTargetsFromHex(
            k,
            EntityType.CATAPULT,
            visible,
            hostileDestructibleCells,
          );
          // Also allow safe rear battery positions destined for Trebuchet upgrade (range 4..16)
          const heavyFutureTargets =
            difficulty !== AiDifficulty.EASY
              ? countCatapultTargetsFromHex(
                  k,
                  EntityType.HEAVY_CATAPULT,
                  visible,
                  hostileDestructibleCells,
                )
              : 0;
          if (tCount <= 0 && heavyFutureTargets < 2) continue;
          const regenBonus = isHexInRegeneratorRadius(state, faction, k)
            ? 18
            : 0;
          const s =
            tCount * 15 +
            heavyFutureTargets * 5 +
            getHexProtection(state, k) * 4 +
            regenBonus;
          if (!bestEarlyCat || s > bestEarlyCat.score) {
            bestEarlyCat = {key: k, score: s};
          }
        }
        if (bestEarlyCat) {
          const events = executeBuyAndPlace(
            state,
            province.id,
            EntityType.CATAPULT,
            bestEarlyCat.key,
          );
          if (events.length > 0) return {events, performed: true};
        }
      }
    }

    // 3c-2. Build Trading Post (3-hex farm agglomeration hub: +10 base + 2 per adjacent farm)
    const tradingPostCost = getProvincePurchaseCost(
      state,
      province.id,
      EntityType.TRADING_POST,
    );
    const existingTradingPosts = new Set<number>();
    for (const k of province.hexKeys) {
      if (state.cells[k]?.entity !== EntityType.TRADING_POST) continue;
      const cluster = getTradingPostClusterAt(state, k);
      if (cluster) existingTradingPosts.add(cluster.id);
    }
    const maxTradingPostsForProv =
      difficulty === AiDifficulty.HARD &&
      !hasHostileFront &&
      province.hexKeys.length >= 26
        ? 2
        : 1;
    if (
      !isBankruptRisk &&
      !capitalUnderAttack &&
      !frontNeedsArmyFirst &&
      !economyAlreadyStrong &&
      existingTradingPosts.size < maxTradingPostsForProv &&
      province.farmCount >= 1 &&
      province.hexKeys.length >= 6 &&
      province.money >= tradingPostCost
    ) {
      const tpAnchors = [
        ...computeBuildableHexes(state, province.id, EntityType.TRADING_POST),
      ];
      if (tpAnchors.length > 0) {
        const seenFootprints = new Set<string>();
        let bestTp: {
          anchorKey: HexKey;
          netGain: number;
          payback: number;
          score: number;
        } | null = null;

        for (const anchorKey of tpAnchors) {
          const footprint = findBestTradingPostFootprint(
            state,
            province.id,
            anchorKey,
          );
          if (!footprint) continue;
          const sig = [...footprint].sort().join('|');
          if (seenFootprints.has(sig)) continue;
          seenFootprints.add(sig);

          const exposedUnshielded = footprint.some(
            (k) =>
              isHostileBorderHex(state, k, faction) &&
              getHexProtection(state, k) < 2,
          );
          if (exposedUnshielded && hasHostileFront) continue;

          const replacedInsideFarms = footprint.filter(
            (k) => state.cells[k]?.entity === EntityType.FARM,
          ).length;
          const adjOutsideFarms = countTradingPostAdjacentFarms(
            state,
            faction,
            footprint,
          );
          const netGain =
            TRADING_POST_BASE_INCOME +
            adjOutsideFarms * TRADING_POST_FARM_SYNERGY -
            replacedInsideFarms * FARM_INCOME;
          if (netGain < 8) continue;

          // Reward footprints surrounded by safe empty tiles for future farm agglomeration
          const clusterSet = new Set<HexKey>(footprint);
          const ringEmpty = new Set<HexKey>();
          for (const fk of footprint) {
            for (const nk of getNeighborKeys(fk)) {
              if (clusterSet.has(nk)) continue;
              const nc = state.cells[nk];
              if (
                nc &&
                nc.provinceId === province.id &&
                nc.entity === EntityType.NONE &&
                !isHostileBorderHex(state, nk, faction)
              ) {
                ringEmpty.add(nk);
              }
            }
          }

          const payback = tradingPostCost / Math.max(1, netGain);
          const safetyScore = footprint.reduce(
            (acc, k) =>
              acc +
              (isHostileBorderHex(state, k, faction) ? -14 : 6) +
              getHexProtection(state, k) * 3,
            0,
          );
          const score = netGain * 6 + ringEmpty.size * 2 + safetyScore;
          if (!bestTp || score > bestTp.score) {
            bestTp = {anchorKey, netGain, payback, score};
          }
        }

        const maxTpPayback =
          difficulty === AiDifficulty.HARD
            ? 3.6
            : difficulty === AiDifficulty.BALANCED
              ? 3.4
              : 2.8;
        if (bestTp && bestTp.payback <= maxTpPayback) {
          const events = executeBuyAndPlace(
            state,
            province.id,
            EntityType.TRADING_POST,
            bestTp.anchorKey,
          );
          if (events.length > 0) return {events, performed: true};
        }
      }
    }

    // 3d. ROI-Driven Farm Building (prefers safe rear agglomerations & Trading Post synergy!)
    const farmWarReserve =
      hasHostileFront && provinceInfantryCount < minFrontlineInfantry + 1
        ? 10
        : 0;
    const farmHexes =
      !capitalUnderAttack &&
      !frontNeedsArmyFirst &&
      !economyAlreadyStrong &&
      province.money >= farmCost + farmWarReserve
        ? [...computeBuildableHexes(state, province.id, EntityType.FARM)]
        : [];
    const earlyLandGrabPriority =
      state.turn <= 2 &&
      hasNeutralAdj &&
      province.money < farmCost + ENTITY_META[EntityType.PEASANT].cost;
    const maxFarmCostForRoi =
      difficulty === AiDifficulty.HARD
        ? 20
        : difficulty === AiDifficulty.BALANCED
          ? 18
          : 16;

    if (
      farmHexes.length > 0 &&
      !earlyLandGrabPriority &&
      farmCost <= maxFarmCostForRoi &&
      province.farmCount < Math.max(2, Math.floor(province.hexKeys.length * 0.4))
    ) {
      farmHexes.sort((a, b) => {
        const scoreFarm = (k: HexKey) =>
          (isHostileBorderHex(state, k, faction) ? -16 : 14) +
          getHexProtection(state, k) * 3 +
          countAdjacentFriendlyTradingPosts(state, k, faction) * 18 +
          countAdjacentFriendlyFarms(state, k, faction) * 5 +
          (isHexInRegeneratorRadius(state, faction, k) ? 12 : 0);
        return scoreFarm(b) - scoreFarm(a);
      });
      const bestFarmHex = farmHexes[0];
      const safeSpot = !isHostileBorderHex(state, bestFarmHex, faction);
      const regenBoost = isHexInRegeneratorRadius(state, faction, bestFarmHex)
        ? REGENERATOR_FARM_BONUS
        : 0;
      const tpSynergyBoost =
        countAdjacentFriendlyTradingPosts(state, bestFarmHex, faction) *
        TRADING_POST_FARM_SYNERGY;
      const effectiveFarmIncome = FARM_INCOME + regenBoost + tpSynergyBoost;
      const paybackTurns = farmCost / effectiveFarmIncome;
      const shouldBuildFarm =
        (safeSpot || !hasHostileFront) &&
        (paybackTurns <= (difficulty === AiDifficulty.HARD ? 4.8 : 4.4) ||
          province.netIncome < 6);

      if (shouldBuildFarm) {
        const events = executeBuyAndPlace(
          state,
          province.id,
          EntityType.FARM,
          bestFarmHex,
        );
        if (events.length > 0) return {events, performed: true};
      }
    }

    // 3d-2. Master AI: emergency capital defense Tower ONLY when the Town itself is directly exposed!
    if (
      capitalUnderAttack &&
      !isBankruptRisk &&
      getHexProtection(state, province.townKey) < 2
    ) {
      const emergencyTowerCost = getProvincePurchaseCost(
        state,
        province.id,
        EntityType.TOWER,
      );
      if (
        province.money >= emergencyTowerCost &&
        canSustainUpkeep(
          province,
          getEntityUpkeep(EntityType.TOWER),
          difficulty,
        )
      ) {
        const towerHexes = computeBuildableHexes(
          state,
          province.id,
          EntityType.TOWER,
        );
        const townAdjTower = getNeighborKeys(province.townKey).find((nk) =>
          towerHexes.has(nk),
        );
        if (townAdjTower) {
          const events = executeBuyAndPlace(
            state,
            province.id,
            EntityType.TOWER,
            townAdjTower,
          );
          if (events.length > 0) return {events, performed: true};
        }
      }
    }

    // 3e. Buy Infantry (or Merge-on-Buy Upgrade!) onto highest-value border target, tree, or grave
    // On EASY difficulty, keep a gentle army pacing cap so beginners are not overwhelmed by zerg swarms.
    const easyArmySoftCap =
      difficulty === AiDifficulty.EASY &&
      provinceInfantryCount >= Math.max(3, Math.floor(province.hexKeys.length / 4)) &&
      province.money < 36;

    let bestPurchase: {
      entity: PurchasableEntity;
      targetKey: HexKey;
      score: number;
    } | null = null;

    const richEconomyFactor =
      difficulty === AiDifficulty.HARD
        ? province.netIncome >= 45
          ? 0.14
          : province.netIncome >= 24
            ? 0.34
            : province.netIncome >= 12
              ? 0.6
              : 0.9
        : difficulty === AiDifficulty.BALANCED
          ? province.netIncome >= 55
            ? 0.42
            : province.netIncome >= 30
              ? 0.68
              : 1.0
          : 1.0;

    for (const unitType of BUYABLE_INFANTRY) {
      if (easyArmySoftCap) break;
      const cost = getProvincePurchaseCost(state, province.id, unitType);
      const upkeep = getEntityUpkeep(unitType);
      const reserve =
        difficulty === AiDifficulty.EASY && provinceInfantryCount >= 2
          ? 6
          : difficulty === AiDifficulty.BALANCED &&
              provinceInfantryCount >= Math.max(4, Math.floor(province.hexKeys.length / 4)) &&
              province.money < 28
            ? 4
            : 0;
      if (province.money < cost + reserve) continue;

      const buildable = computeBuildableHexes(state, province.id, unitType);
      for (const targetKey of buildable) {
        const target = state.cells[targetKey];

        // Merge-on-buy upgrade: buying a Peasant onto an existing friendly unit!
        if (target.faction === faction && isInfantryUnit(target.entity)) {
          if (difficulty !== AiDifficulty.HARD) continue;
          const merged = getMergedUnitType(unitType, target.entity);
          if (!merged) continue;
          const upkeepDelta = getEntityUpkeep(merged) - getEntityUpkeep(target.entity);
          if (!canSustainUpkeep(province, upkeepDelta, difficulty)) continue;
          const curStr = getEffectiveUnitStrength(state, faction, target.entity, targetKey);
          if (!hasHighDefenseThreatNearProvince(state, province, faction, curStr)) {
            continue;
          }
          const nearFront = isHostileBorderHex(state, targetKey, faction) ? 6 : 0;
          const mergeBuyScore =
            10 + getUnitStrength(merged) * 2 + nearFront - cost * 0.2 * richEconomyFactor;
          if (!bestPurchase || mergeBuyScore > bestPurchase.score) {
            bestPurchase = {entity: unitType, targetKey, score: mergeBuyScore};
          }
          continue;
        }

        if (
          target.faction === faction &&
          !isTree(target.entity) &&
          target.entity !== EntityType.GRAVE
        ) {
          continue;
        }

        // Check upkeep sustainability (allow tree-chopping Peasant even when slightly tight if net gain helps!)
        const treeIncomeGain = target.faction === faction && isTree(target.entity) ? 1 : 0;
        const captureIncomeGain =
          target.faction !== faction
            ? target.entity === EntityType.FARM
              ? 5
              : 1
            : 0;
        const netUpkeepDelta = upkeep - treeIncomeGain - captureIncomeGain;
        if (!canSustainUpkeep(province, Math.max(0, netUpkeepDelta), difficulty)) {
          continue;
        }

        const prot = getHexProtection(state, targetKey);
        const strength = getEffectiveUnitStrength(
          state,
          faction,
          unitType,
          targetKey,
        );
        const wastePenalty = Math.max(0, strength - (prot + 1)) * 14;
        const efficiencyPenalty =
          (cost * 0.26 + upkeep * 0.62) * richEconomyFactor;
        const rawScore = scoreTargetHex(
          state,
          faction,
          targetKey,
          difficulty,
          world,
          isBankruptRisk,
        );
        let score = rawScore - wastePenalty - efficiencyPenalty;

        // Master AI: defensive anchor tie-breaker + avoid needlessly feeding expensive recruits when tight
        if (difficulty === AiDifficulty.HARD && target.faction !== faction) {
          const unitDef = ENTITY_META[unitType].defense;
          score += Math.min(
            12,
            Math.round(
              scoreDefensiveAnchorBonus(state, targetKey, faction, unitDef) * 0.45,
            ),
          );
          const enemyThreat = maxAdjacentEnemyUnitStrength(
            state,
            targetKey,
            faction,
          );
          const highValueStrike =
            target.entity === EntityType.TOWN ||
            target.entity === EntityType.TRADING_POST ||
            target.entity === EntityType.FARM ||
            target.entity === EntityType.STRONG_TOWER ||
            isCatapult(target.entity) ||
            isInfantryUnit(target.entity);
          if (
            strength >= 3 &&
            enemyThreat > unitDef &&
            !highValueStrike &&
            province.money < 65 &&
            rawScore < 50
          ) {
            score -= 6;
          }
        }

        if (score > 4 && (!bestPurchase || score > bestPurchase.score)) {
          bestPurchase = {entity: unitType, targetKey, score};
        }
      }
    }

    if (bestPurchase) {
      const events = executeBuyAndPlace(
        state,
        province.id,
        bestPurchase.entity,
        bestPurchase.targetKey,
      );
      if (events.length > 0) return {events, performed: true};
    }

    // 3f. Upgrade an existing Catapult into a stationary long-range Heavy Catapult (range 4..16, dmg 2, upkeep 22)
    if (
      !isBankruptRisk &&
      hostileDestructibleCells.length > 0 &&
      province.hexKeys.length >= 8
    ) {
      const heavyCost = getProvincePurchaseCost(
        state,
        province.id,
        EntityType.HEAVY_CATAPULT,
      );
      const heavyUpkeepDelta =
        getEntityUpkeep(EntityType.HEAVY_CATAPULT) -
        getEntityUpkeep(EntityType.CATAPULT);
      const existingHeavyCount = province.hexKeys.filter(
        (k) => state.cells[k].entity === EntityType.HEAVY_CATAPULT,
      ).length;
      const maxHeavy =
        difficulty === AiDifficulty.HARD && province.hexKeys.length >= 18
          ? 2
          : 1;
      if (
        existingHeavyCount < maxHeavy &&
        province.money >=
          heavyCost + (difficulty === AiDifficulty.EASY ? 16 : 6) &&
        canSustainUpkeep(province, heavyUpkeepDelta, difficulty)
      ) {
        const upgradeableCats = [
          ...computeBuildableHexes(
            state,
            province.id,
            EntityType.HEAVY_CATAPULT,
          ),
        ];
        let bestUpgrade: {key: HexKey; score: number} | null = null;
        for (const catKey of upgradeableCats) {
          // Stationary Trebuchet has a 3-hex blind zone and cannot retreat — never upgrade exposed frontline catapults
          if (
            isHostileBorderHex(state, catKey, faction) &&
            getHexProtection(state, catKey) < 3
          ) {
            continue;
          }
          const targetEval = scoreHeavyUpgradeTargetsFromHex(
            catKey,
            visible,
            hostileDestructibleCells,
          );
          if (targetEval.count === 0) continue;
          const regenBonus = isHexInRegeneratorRadius(state, faction, catKey)
            ? 24
            : 0;
          const protBonus = getHexProtection(state, catKey) * 5;
          const safeRearBonus = isHostileBorderHex(state, catKey, faction)
            ? -18
            : 12;
          const score =
            targetEval.value + regenBonus + protBonus + safeRearBonus;
          if (score >= 18 && (!bestUpgrade || score > bestUpgrade.score)) {
            bestUpgrade = {key: catKey, score};
          }
        }
        if (bestUpgrade) {
          const events = executeBuyAndPlace(
            state,
            province.id,
            EntityType.HEAVY_CATAPULT,
            bestUpgrade.key,
          );
          if (events.length > 0) return {events, performed: true};
        }
      }
    }

    // 3f-2. Recruit Catapult onto a SAFE REAR HEX (range 2..5 from enemy, NOT directly on frontline!)
    if (
      !isBankruptRisk &&
      hostileDestructibleCells.length > 0 &&
      province.hexKeys.length >= 6
    ) {
      const siegeCount = province.hexKeys.filter((k) =>
        isCatapult(state.cells[k].entity),
      ).length;
      const maxSiege =
        difficulty === AiDifficulty.HARD && province.hexKeys.length >= 13
          ? 2
          : 1;
      const catapultCost = getProvincePurchaseCost(
        state,
        province.id,
        EntityType.CATAPULT,
      );
      if (
        siegeCount < maxSiege &&
        province.money >=
          catapultCost + (difficulty === AiDifficulty.EASY ? 12 : 3) &&
        canSustainUpkeep(
          province,
          getEntityUpkeep(EntityType.CATAPULT),
          difficulty,
        )
      ) {
        const spots = [
          ...computeBuildableHexes(state, province.id, EntityType.CATAPULT),
        ];
        let bestCatSpot: {key: HexKey; score: number} | null = null;
        for (const k of spots) {
          if (isHostileBorderHex(state, k, faction)) continue;
          const targetsInRange = countCatapultTargetsFromHex(
            k,
            EntityType.CATAPULT,
            visible,
            hostileDestructibleCells,
          );
          // Also allow placing a catapult in rear if we can soon upgrade it to Heavy Catapult targeting distant enemies!
          const heavyFutureTargets =
            targetsInRange === 0 &&
            difficulty !== AiDifficulty.EASY &&
            province.netIncome >= 10
              ? countCatapultTargetsFromHex(
                  k,
                  EntityType.HEAVY_CATAPULT,
                  visible,
                  hostileDestructibleCells,
                )
              : 0;
          if (targetsInRange <= 0 && heavyFutureTargets < 2) continue;
          const protBonus = getHexProtection(state, k) * 4;
          const regenBonus = isHexInRegeneratorRadius(state, faction, k)
            ? 18
            : 0;
          const s =
            targetsInRange * 12 +
            heavyFutureTargets * 4 +
            protBonus +
            regenBonus;
          if (!bestCatSpot || s > bestCatSpot.score) {
            bestCatSpot = {key: k, score: s};
          }
        }
        if (bestCatSpot) {
          const events = executeBuyAndPlace(
            state,
            province.id,
            EntityType.CATAPULT,
            bestCatSpot.key,
          );
          if (events.length > 0) return {events, performed: true};
        }
      }
    }

    // 3g. Build Strong Tower on highest-coverage contested frontline hex (or upgrade Tower)
    const strongTowerCost = getProvincePurchaseCost(
      state,
      province.id,
      EntityType.STRONG_TOWER,
    );
    if (
      !isBankruptRisk &&
      hasHostileFront &&
      province.hexKeys.length >= 6 &&
      province.money >= strongTowerCost &&
      canSustainUpkeep(
        province,
        getEntityUpkeep(EntityType.STRONG_TOWER),
        difficulty,
      )
    ) {
      const strongHexes = [
        ...computeBuildableHexes(state, province.id, EntityType.STRONG_TOWER),
      ];
      let bestStrong: {key: HexKey; score: number} | null = null;
      const minHostile = difficulty === AiDifficulty.EASY ? 3 : 2;
      for (const k of strongHexes) {
        if (
          countHostileNeighbors(state, k, faction) < minHostile &&
          !isTownThreatened(state, province, faction)
        ) {
          continue;
        }
        const s = scoreDefenseTowerHex(state, k, faction, 3);
        if (s >= 24 && (!bestStrong || s > bestStrong.score)) {
          bestStrong = {key: k, score: s};
        }
      }
      if (bestStrong) {
        const events = executeBuyAndPlace(
          state,
          province.id,
          EntityType.STRONG_TOWER,
          bestStrong.key,
        );
        if (events.length > 0) return {events, performed: true};
      }
    }

    // 3h. Build regular defensive Tower on cluster-optimal exposed border hex
    const towerCost = getProvincePurchaseCost(
      state,
      province.id,
      EntityType.TOWER,
    );
    if (
      !isBankruptRisk &&
      hasHostileFront &&
      province.money >= towerCost &&
      canSustainUpkeep(province, getEntityUpkeep(EntityType.TOWER), difficulty)
    ) {
      const towerHexes = [
        ...computeBuildableHexes(state, province.id, EntityType.TOWER),
      ];
      let bestTower: {key: HexKey; score: number} | null = null;
      for (const k of towerHexes) {
        if (getHexProtection(state, k) >= 2) continue;
        const s = scoreDefenseTowerHex(state, k, faction, 2);
        if (s >= 18 && (!bestTower || s > bestTower.score)) {
          bestTower = {key: k, score: s};
        }
      }
      if (bestTower) {
        const events = executeBuyAndPlace(
          state,
          province.id,
          EntityType.TOWER,
          bestTower.key,
        );
        if (events.length > 0) return {events, performed: true};
      }
    }

    // 3i. Build Vision Beacon when Fog of War is enabled near fogged borders
    if (
      !isBankruptRisk &&
      state.config.fogOfWar &&
      visible &&
      province.hexKeys.length >= 6
    ) {
      const beaconCost = getProvincePurchaseCost(
        state,
        province.id,
        EntityType.BEACON,
      );
      if (
        province.money >= beaconCost + 6 &&
        canSustainUpkeep(province, getEntityUpkeep(EntityType.BEACON), difficulty)
      ) {
        const existingBeacons = province.hexKeys
          .filter((k) => state.cells[k].entity === EntityType.BEACON)
          .map((k) => parseHexKey(k));
        if (
          existingBeacons.length <
          Math.max(1, Math.floor(province.hexKeys.length / 10))
        ) {
          const beaconHexes = [
            ...computeBuildableHexes(state, province.id, EntityType.BEACON),
          ];
          const beaconRadius = ENTITY_META[EntityType.BEACON].visionRadius;
          const goodBeaconSpot = beaconHexes.find((k) => {
            const coord = parseHexKey(k);
            if (
              existingBeacons.some((b) => hexDistance(b, coord) <= beaconRadius)
            ) {
              return false;
            }
            return (
              isHostileBorderHex(state, k, faction) ||
              getNeighborKeys(k).some((nk) =>
                getNeighborKeys(nk).some(
                  (nk2) => state.cells[nk2] && !visible.has(nk2),
                ),
              )
            );
          });
          if (goodBeaconSpot) {
            const events = executeBuyAndPlace(
              state,
              province.id,
              EntityType.BEACON,
              goodBeaconSpot,
            );
            if (events.length > 0) return {events, performed: true};
          }
        }
      }
    }

    // 3j. Launch Illumination Flare when Fog of War is enabled (extra eager to spot targets for Trebuchets!)
    const flareMinReserve = factionHasHeavyCatapult ? 4 : 16;
    if (
      !isBankruptRisk &&
      state.config.fogOfWar &&
      visible &&
      province.money >= FLARE_COST + flareMinReserve &&
      province.netIncome >= (factionHasHeavyCatapult ? 1 : 4) &&
      !state.flares.some((f) => f.faction === faction)
    ) {
      const flareTarget = pickBestFlareTarget(state, faction, visible, difficulty);
      if (flareTarget) {
        const events = executeLaunchFlare(state, province.id, flareTarget);
        if (events.length > 0) return {events, performed: true};
      }
    }
  }

  return {events: [], performed: false};
}
