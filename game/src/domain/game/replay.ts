import {cloneGameState, getActiveFaction} from '@/domain/game/gameEngine';
import {
  FACTION_PALETTES,
  isBuilding,
  isTree,
  isUnit,
} from '@/domain/game/rules';
import {
  EntityType,
  FactionId,
  GameEventType,
  type GameEvent,
  type GameState,
} from '@/domain/game/types';
import {
  hexDistance,
  parseHexKey,
  type HexKey,
} from '@/domain/hex/hexCoordinates';

export type ReplaySpeed = 1 | 2 | 4;
export type ReplayFrameKind = 'INIT' | 'ACTION' | 'TURN' | 'FINAL';

export interface ReplayFrame {
  readonly index: number;
  readonly turn: number;
  readonly kind: ReplayFrameKind;
  readonly activeFaction: FactionId;
  readonly factionName: string;
  readonly factionColorHex: string;
  readonly label: string;
  readonly elapsedSeconds: number;
  readonly events: readonly GameEvent[];
  readonly state: GameState;
}

export const MAX_REPLAY_FRAMES = 720;

const VISUAL_EVENT_TYPES = new Set<GameEventType>([
  GameEventType.UNIT_MOVED,
  GameEventType.UNIT_BOUGHT,
  GameEventType.UNIT_MERGED,
  GameEventType.BUILDING_BUILT,
  GameEventType.HEX_CAPTURED,
  GameEventType.CATAPULT_FIRED,
  GameEventType.BUILDING_DEMOLISHED,
  GameEventType.FLARE_LAUNCHED,
  GameEventType.REGENERATOR_PLACED,
  GameEventType.TREE_CHOPPED,
  GameEventType.TREE_GROWN,
  GameEventType.FIRE_ZONE_DAMAGE,
  GameEventType.PROVINCE_BANKRUPT,
]);

function cloneReplayEvents(events: readonly GameEvent[]): GameEvent[] {
  return events.map((ev) => ({
    ...ev,
    path: ev.path ? [...ev.path] : undefined,
  }));
}

/**
 * Returns true when an event batch includes at least one board-visible
 * action worth capturing as an animated replay frame.
 */
export function hasReplayableVisualEvent(
  events: readonly GameEvent[],
): boolean {
  for (const ev of events) {
    if (VISUAL_EVENT_TYPES.has(ev.type)) return true;
  }
  return false;
}

/**
 * Produces a concise Russian action label for the replay HUD bar.
 */
export function summarizeReplayEvents(
  events: readonly GameEvent[],
  fallbackLabel: string,
): string {
  if (events.length === 0) return fallbackLabel;
  if (events.some((e) => e.type === GameEventType.CATAPULT_FIRED)) {
    return 'Залп осады';
  }
  if (events.some((e) => e.type === GameEventType.HEX_CAPTURED)) {
    return 'Захват гекса';
  }
  if (events.some((e) => e.type === GameEventType.UNIT_MERGED)) {
    return 'Улучшение воина';
  }
  if (events.some((e) => e.type === GameEventType.UNIT_MOVED)) {
    return 'Перемещение';
  }
  if (events.some((e) => e.type === GameEventType.UNIT_BOUGHT)) {
    return 'Наём воина';
  }
  if (events.some((e) => e.type === GameEventType.BUILDING_BUILT)) {
    return 'Постройка';
  }
  if (events.some((e) => e.type === GameEventType.FLARE_LAUNCHED)) {
    return 'Освещение';
  }
  if (events.some((e) => e.type === GameEventType.REGENERATOR_PLACED)) {
    return 'Регенератор';
  }
  if (events.some((e) => e.type === GameEventType.BUILDING_DEMOLISHED)) {
    return 'Снос постройки';
  }
  if (events.some((e) => e.type === GameEventType.FIRE_ZONE_DAMAGE)) {
    return 'Пожар';
  }
  if (events.some((e) => e.type === GameEventType.PROVINCE_BANKRUPT)) {
    return 'Банкротство';
  }
  return fallbackLabel;
}

/**
 * Captures an immutable snapshot of the match state alongside the events
 * that produced it so playback can animate every move, build, and volley.
 */
export function createReplayFrame(
  index: number,
  state: GameState,
  elapsedSeconds: number,
  label: string,
  events: readonly GameEvent[] = [],
  kind: ReplayFrameKind = 'TURN',
): ReplayFrame {
  const activeFaction = getActiveFaction(state);
  const palette = FACTION_PALETTES[activeFaction];
  const factionName = state.factions[activeFaction]?.name ?? palette.name;

  return {
    index,
    turn: state.turn,
    kind,
    activeFaction,
    factionName,
    factionColorHex: palette.tileHex,
    label,
    elapsedSeconds: Math.max(0, Math.floor(elapsedSeconds)),
    events: cloneReplayEvents(events),
    state: cloneGameState(state),
  };
}

/**
 * Appends a frame to a bounded replay timeline, deduplicating identical
 * consecutive turn frames and thinning older non-siege action frames first
 * when a marathon match exceeds `MAX_REPLAY_FRAMES`.
 */
export function appendReplayFrame(
  frames: readonly ReplayFrame[],
  state: GameState,
  elapsedSeconds: number,
  label: string,
  events: readonly GameEvent[] = [],
  kind: ReplayFrameKind = 'TURN',
): ReplayFrame[] {
  const activeFaction = getActiveFaction(state);
  const last = frames[frames.length - 1];
  if (
    last &&
    kind !== 'ACTION' &&
    events.length === 0 &&
    last.turn === state.turn &&
    last.activeFaction === activeFaction &&
    last.label === label &&
    last.state.winner === state.winner &&
    last.state.stats.catapultShots === state.stats.catapultShots &&
    last.state.stats.unitsRecruited === state.stats.unitsRecruited
  ) {
    return [...frames];
  }

  let nextFrames = [...frames];
  if (nextFrames.length >= MAX_REPLAY_FRAMES) {
    // Keep opening frame and thin older non-catapult ACTION frames first
    const kept: ReplayFrame[] = [nextFrames[0]];
    const splitPoint = Math.floor(nextFrames.length * 0.65);
    let dropped = 0;

    for (let i = 1; i < nextFrames.length; i++) {
      const f = nextFrames[i];
      const hasCatapult = f.events.some(
        (e) => e.type === GameEventType.CATAPULT_FIRED,
      );
      if (i < splitPoint && f.kind === 'ACTION' && !hasCatapult && i % 2 === 1) {
        dropped++;
        continue;
      }
      kept.push(f);
    }

    // Fallback: if still at capacity, thin every second older non-FINAL frame
    if (dropped === 0 && kept.length >= MAX_REPLAY_FRAMES) {
      const fallback: ReplayFrame[] = [kept[0]];
      for (let i = 1; i < kept.length; i++) {
        if (i < splitPoint && kept[i].kind !== 'FINAL' && i % 2 === 1) {
          continue;
        }
        fallback.push(kept[i]);
      }
      nextFrames = fallback;
    } else {
      nextFrames = kept;
    }
  }

  nextFrames.push(
    createReplayFrame(
      nextFrames.length,
      state,
      elapsedSeconds,
      label,
      events,
      kind,
    ),
  );
  return nextFrames.map((frame, idx) =>
    frame.index === idx ? frame : {...frame, index: idx},
  );
}

/**
 * Resolves the events to feed into the 3D scene when advancing from `prevState`
 * to `nextState`. Uses recorded events directly when available, and synthesizes
 * smooth move / spawn / capture transition events by diffing board cells when
 * recorded events are absent (e.g., thinned marathon frames or synced states).
 */
export function deriveReplayTransitionEvents(
  prevState: GameState | null,
  nextState: GameState,
  recordedEvents?: readonly GameEvent[],
): GameEvent[] {
  if (recordedEvents && recordedEvents.length > 0) {
    return cloneReplayEvents(recordedEvents);
  }
  if (!prevState) return [];

  const events: GameEvent[] = [];
  let synthId = -1;
  const activeFaction = getActiveFaction(nextState);

  const disappearedUnits: Array<{
    key: HexKey;
    faction: FactionId;
    entity: EntityType;
  }> = [];
  const appearedUnits: Array<{
    key: HexKey;
    faction: FactionId;
    entity: EntityType;
  }> = [];
  const appearedOther: Array<{
    key: HexKey;
    faction: FactionId;
    entity: EntityType;
  }> = [];

  for (const [key, nextCell] of Object.entries(nextState.cells)) {
    const prevCell = prevState.cells[key];
    if (!prevCell) continue;

    if (prevCell.faction !== nextCell.faction) {
      events.push({
        id: synthId--,
        type: GameEventType.HEX_CAPTURED,
        faction: nextCell.faction,
        toKey: key,
      });
    }

    const entityChanged =
      prevCell.entity !== nextCell.entity || prevCell.faction !== nextCell.faction;
    if (!entityChanged) continue;

    if (
      prevCell.entity !== EntityType.NONE &&
      prevCell.faction !== FactionId.NEUTRAL &&
      isUnit(prevCell.entity)
    ) {
      disappearedUnits.push({
        key,
        faction: prevCell.faction,
        entity: prevCell.entity,
      });
    }

    if (nextCell.entity !== EntityType.NONE) {
      if (nextCell.faction !== FactionId.NEUTRAL && isUnit(nextCell.entity)) {
        appearedUnits.push({
          key,
          faction: nextCell.faction,
          entity: nextCell.entity,
        });
      } else {
        appearedOther.push({
          key,
          faction: nextCell.faction,
          entity: nextCell.entity,
        });
      }
    }
  }

  // Greedy nearest-neighbor matching (<= 4 hexes) to turn unit deltas into smooth hops
  const matchedFrom = new Set<HexKey>();
  for (const dest of appearedUnits) {
    let bestSrcIdx = -1;
    let bestDist = 5;
    const destCoord = parseHexKey(dest.key);
    for (let i = 0; i < disappearedUnits.length; i++) {
      const src = disappearedUnits[i];
      if (matchedFrom.has(src.key)) continue;
      if (src.faction !== dest.faction || src.entity !== dest.entity) continue;
      const d = hexDistance(parseHexKey(src.key), destCoord);
      if (d >= 1 && d < bestDist) {
        bestDist = d;
        bestSrcIdx = i;
      }
    }

    if (bestSrcIdx !== -1) {
      const src = disappearedUnits[bestSrcIdx];
      matchedFrom.add(src.key);
      events.push({
        id: synthId--,
        type: GameEventType.UNIT_MOVED,
        faction: dest.faction,
        fromKey: src.key,
        toKey: dest.key,
        entity: dest.entity,
      });
    } else {
      events.push({
        id: synthId--,
        type: GameEventType.UNIT_BOUGHT,
        faction: dest.faction,
        toKey: dest.key,
        entity: dest.entity,
      });
    }
  }

  for (const item of appearedOther) {
    if (isTree(item.entity)) {
      events.push({
        id: synthId--,
        type: GameEventType.TREE_GROWN,
        faction: activeFaction,
        toKey: item.key,
        entity: item.entity,
      });
    } else if (isBuilding(item.entity)) {
      events.push({
        id: synthId--,
        type: GameEventType.BUILDING_BUILT,
        faction: item.faction,
        toKey: item.key,
        entity: item.entity,
      });
    }
  }

  return events;
}

/**
 * Returns the pacing delay before advancing to the next replay frame so 3D
 * unit hops, builds, and parabolic siege shots complete gracefully.
 */
export function getReplayFrameDelayMs(
  frame: ReplayFrame | null,
  speed: ReplaySpeed,
): number {
  if (!frame) return Math.round(520 / speed);
  const hasCatapultShot = frame.events.some(
    (e) => e.type === GameEventType.CATAPULT_FIRED,
  );
  if (hasCatapultShot) {
    return Math.max(160, Math.round(780 / speed));
  }
  if (frame.kind === 'ACTION') {
    return Math.max(95, Math.round(360 / speed));
  }
  return Math.max(140, Math.round(560 / speed));
}

export function getReplayProgressPct(index: number, total: number): number {
  if (total <= 1) return 100;
  return Math.max(0, Math.min(100, Math.round((index / (total - 1)) * 100)));
}
