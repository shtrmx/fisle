import {EntityType, FactionId, type GameState} from '@/domain/game/types';
import {
  ENTITY_META,
  FACTION_PALETTES,
  isCatapult,
  isUnit,
} from '@/domain/game/rules';

export interface FactionMetricSnapshot {
  readonly factionId: FactionId;
  readonly name: string;
  readonly colorHex: string;
  readonly isEliminated: boolean;
  readonly isHuman: boolean;
  readonly netIncome: number;
  readonly totalMoney: number;
  readonly hexCount: number;
  readonly territorySharePct: number;
  readonly armyPower: number;
  readonly unitCount: number;
}

export interface SpectatorIncomeBar {
  readonly factionId: FactionId;
  readonly colorHex: string;
  readonly netIncome: number;
  readonly isNegative: boolean;
  readonly heightPct: number;
}

export interface SpectatorColumnBar {
  readonly factionId: FactionId;
  readonly label: string;
  readonly colorHex: string;
  readonly value: number;
  readonly sharePct: number;
  readonly heightPct: number;
}

export interface SpectatorShareSegment {
  readonly key: string;
  readonly label: string;
  readonly colorHex: string;
  readonly value: number;
  readonly widthPct: number;
  readonly sharePct: number;
}

export interface SpectatorMetricsSummary {
  readonly factions: readonly FactionMetricSnapshot[];
  readonly livingCount: number;
  readonly totalFactions: number;
  readonly totalLandHexes: number;
  readonly neutralHexCount: number;
  readonly totalArmyPower: number;
  readonly totalUnits: number;
  readonly incomeBars: readonly SpectatorIncomeBar[];
  readonly territoryBars: readonly SpectatorColumnBar[];
  readonly armyBars: readonly SpectatorColumnBar[];
  readonly unitBars: readonly SpectatorColumnBar[];
  readonly hasNegativeIncome: boolean;
  readonly territorySegments: readonly SpectatorShareSegment[];
  readonly armySegments: readonly SpectatorShareSegment[];
}

/**
 * Computes aggregate military combat power per faction across the board.
 * Siege weapons contribute weighted tactical power alongside standard units.
 */
export function computeFactionArmyStats(
  state: GameState,
): {powerByFaction: Record<number, number>; unitCountByFaction: Record<number, number>} {
  const powerByFaction: Record<number, number> = {};
  const unitCountByFaction: Record<number, number> = {};

  for (const cell of Object.values(state.cells)) {
    if (cell.faction === FactionId.NEUTRAL || cell.entity === EntityType.NONE) {
      continue;
    }
    if (!isUnit(cell.entity)) continue;

    const power = isCatapult(cell.entity)
      ? cell.entity === EntityType.HEAVY_CATAPULT
        ? 5
        : 3
      : Math.max(1, ENTITY_META[cell.entity].strength);

    powerByFaction[cell.faction] = (powerByFaction[cell.faction] ?? 0) + power;
    unitCountByFaction[cell.faction] =
      (unitCountByFaction[cell.faction] ?? 0) + 1;
  }

  return {powerByFaction, unitCountByFaction};
}

/**
 * Pure domain projection of income, territory ownership, and military strength
 * across all factions for live spectator charts and country analytics.
 */
export function computeSpectatorMetrics(
  state: GameState,
  nameOverrides?: Readonly<Record<number, string>>,
): SpectatorMetricsSummary {
  const {powerByFaction, unitCountByFaction} = computeFactionArmyStats(state);
  const allCells = Object.values(state.cells);
  const totalLandHexes = Math.max(1, allCells.length);

  let neutralHexCount = 0;
  for (const cell of allCells) {
    if (cell.faction === FactionId.NEUTRAL) neutralHexCount++;
  }

  const factions: FactionMetricSnapshot[] = state.turnOrder.map((factionId) => {
    const info = state.factions[factionId];
    const palette = FACTION_PALETTES[factionId];
    const isEliminated = Boolean(info?.isEliminated);
    const hexCount = isEliminated ? 0 : (info?.hexCount ?? 0);
    const netIncome = isEliminated ? 0 : (info?.totalNetIncome ?? 0);
    const totalMoney = isEliminated ? 0 : (info?.totalMoney ?? 0);
    const armyPower = isEliminated ? 0 : (powerByFaction[factionId] ?? 0);
    const unitCount = isEliminated ? 0 : (unitCountByFaction[factionId] ?? 0);

    return {
      factionId,
      name: nameOverrides?.[factionId] ?? info?.name ?? palette.name,
      colorHex: palette.tileHex,
      isEliminated,
      isHuman: Boolean(info?.isHuman),
      netIncome,
      totalMoney,
      hexCount,
      territorySharePct: Math.round((hexCount / totalLandHexes) * 100),
      armyPower,
      unitCount,
    };
  });

  const living = factions.filter((f) => !f.isEliminated);
  const maxAbsIncome = Math.max(
    6,
    ...living.map((f) => Math.abs(f.netIncome)),
  );
  const hasNegativeIncome = living.some((f) => f.netIncome < 0);

  const incomeBars: SpectatorIncomeBar[] = [...living]
    .sort((a, b) => b.netIncome - a.netIncome)
    .map((f) => ({
      factionId: f.factionId,
      colorHex: f.colorHex,
      netIncome: f.netIncome,
      isNegative: f.netIncome < 0,
      heightPct:
        f.netIncome === 0
          ? 12
          : Math.max(16, Math.round((Math.abs(f.netIncome) / maxAbsIncome) * 100)),
    }));

  const maxHexCount = Math.max(1, ...living.map((f) => f.hexCount));
  const territoryBars: SpectatorColumnBar[] = [...living]
    .sort((a, b) => b.hexCount - a.hexCount)
    .map((f) => ({
      factionId: f.factionId,
      label: f.name,
      colorHex: f.colorHex,
      value: f.hexCount,
      sharePct: f.territorySharePct,
      heightPct:
        f.hexCount <= 0
          ? 8
          : Math.max(16, Math.round((f.hexCount / maxHexCount) * 100)),
    }));

  const territorySegments: SpectatorShareSegment[] = [...living]
    .filter((f) => f.hexCount > 0)
    .sort((a, b) => b.hexCount - a.hexCount)
    .map((f) => ({
      key: `land-${f.factionId}`,
      label: f.name,
      colorHex: f.colorHex,
      value: f.hexCount,
      widthPct: (f.hexCount / totalLandHexes) * 100,
      sharePct: f.territorySharePct,
    }));

  if (neutralHexCount > 0) {
    territorySegments.push({
      key: 'land-neutral',
      label: 'Нейтральные',
      colorHex: '#475569',
      value: neutralHexCount,
      widthPct: (neutralHexCount / totalLandHexes) * 100,
      sharePct: Math.round((neutralHexCount / totalLandHexes) * 100),
    });
  }

  const totalArmyPower = living.reduce((acc, f) => acc + f.armyPower, 0);
  const armyDenom = Math.max(1, totalArmyPower);
  const maxArmyPower = Math.max(1, ...living.map((f) => f.armyPower));

  const armyBars: SpectatorColumnBar[] = [...living]
    .sort((a, b) => b.armyPower - a.armyPower)
    .map((f) => ({
      factionId: f.factionId,
      label: f.name,
      colorHex: f.colorHex,
      value: f.armyPower,
      sharePct: totalArmyPower > 0 ? Math.round((f.armyPower / armyDenom) * 100) : 0,
      heightPct:
        f.armyPower <= 0
          ? 8
          : Math.max(16, Math.round((f.armyPower / maxArmyPower) * 100)),
    }));

  const armySegments: SpectatorShareSegment[] = [...living]
    .filter((f) => f.armyPower > 0)
    .sort((a, b) => b.armyPower - a.armyPower)
    .map((f) => ({
      key: `army-${f.factionId}`,
      label: f.name,
      colorHex: f.colorHex,
      value: f.armyPower,
      widthPct: (f.armyPower / armyDenom) * 100,
      sharePct: Math.round((f.armyPower / armyDenom) * 100),
    }));

  const totalUnits = living.reduce((acc, f) => acc + f.unitCount, 0);
  const unitsDenom = Math.max(1, totalUnits);
  const maxUnitCount = Math.max(1, ...living.map((f) => f.unitCount));

  const unitBars: SpectatorColumnBar[] = [...living]
    .sort((a, b) => b.unitCount - a.unitCount || b.armyPower - a.armyPower)
    .map((f) => ({
      factionId: f.factionId,
      label: f.name,
      colorHex: f.colorHex,
      value: f.unitCount,
      sharePct: totalUnits > 0 ? Math.round((f.unitCount / unitsDenom) * 100) : 0,
      heightPct:
        f.unitCount <= 0
          ? 8
          : Math.max(16, Math.round((f.unitCount / maxUnitCount) * 100)),
    }));

  return {
    factions,
    livingCount: living.length,
    totalFactions: factions.length,
    totalLandHexes,
    neutralHexCount,
    totalArmyPower,
    totalUnits,
    incomeBars,
    territoryBars,
    armyBars,
    unitBars,
    hasNegativeIncome,
    territorySegments,
    armySegments,
  };
}
