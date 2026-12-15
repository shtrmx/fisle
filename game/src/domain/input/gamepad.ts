import {EntityType, type ActiveToolType} from '@/domain/game/types';

/**
 * Standard W3C Gamepad API button indices (Xbox / PlayStation / Switch Pro).
 */
export const GAMEPAD_BUTTON = {
  A: 0, // Cross / Bottom face button (Confirm / Select)
  B: 1, // Circle / Right face button (Cancel / Back)
  X: 2, // Square / Left face button (Undo)
  Y: 3, // Triangle / Top face button (Next Ready Unit)
  LB: 4, // L1 (Previous Tool / Ammo / Tab)
  RB: 5, // R1 (Next Tool / Ammo / Tab)
  LT: 6, // L2 (Zoom Out)
  RT: 7, // R2 (Zoom In)
  BACK: 8, // View / Share / Select (End Turn / Countries)
  START: 9, // Menu / Options (Pause)
  L3: 10, // Left Stick Press (Cycle Camera Mode)
  R3: 11, // Right Stick Press (Reset Camera)
  DPAD_UP: 12,
  DPAD_DOWN: 13,
  DPAD_LEFT: 14,
  DPAD_RIGHT: 15,
} as const;

export const GAMEPAD_AXIS = {
  LEFT_X: 0,
  LEFT_Y: 1,
  RIGHT_X: 2,
  RIGHT_Y: 3,
} as const;

export interface StickVector {
  readonly x: number;
  readonly y: number;
  readonly magnitude: number;
}

/**
 * Applies a smooth radial deadzone with a responsive non-linear curve
 * (fine precision near center, full speed at outer rim).
 */
export function applyRadialDeadzone(
  rawX: number,
  rawY: number,
  deadzone = 0.18,
): StickVector {
  const safeX = Number.isFinite(rawX) ? rawX : 0;
  const safeY = Number.isFinite(rawY) ? rawY : 0;
  const rawMag = Math.hypot(safeX, safeY);

  if (rawMag <= deadzone || rawMag === 0) {
    return {x: 0, y: 0, magnitude: 0};
  }

  const clampedMag = Math.min(1, rawMag);
  const normalizedMag = (clampedMag - deadzone) / (1 - deadzone);
  // Subtle quadratic-linear blend for precise micro-aiming + smooth full-speed panning
  const curvedMag = normalizedMag * (0.35 + 0.65 * normalizedMag);
  const scale = curvedMag / rawMag;

  return {
    x: safeX * scale,
    y: safeY * scale,
    magnitude: curvedMag,
  };
}

export interface RectBox {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
}

export interface FocusCandidate<T> {
  readonly item: T;
  readonly rect: RectBox;
}

/**
 * Spatial directional nearest-neighbor focus selector for Gamepad UI navigation.
 * Selects the best interactive element in the given (dirX, dirY) direction
 * while heavily favoring aligned elements and avoiding perpendicular jumps.
 */
export function selectBestDirectionalCandidate<T>(
  origin: RectBox,
  candidates: readonly FocusCandidate<T>[],
  dirX: number,
  dirY: number,
): T | null {
  if (candidates.length === 0) return null;
  const dirLen = Math.hypot(dirX, dirY);
  if (dirLen === 0) return null;
  const ux = dirX / dirLen;
  const uy = dirY / dirLen;

  const originCx = origin.left + origin.width * 0.5;
  const originCy = origin.top + origin.height * 0.5;

  let bestItem: T | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const cand of candidates) {
    const cx = cand.rect.left + cand.rect.width * 0.5;
    const cy = cand.rect.top + cand.rect.height * 0.5;
    const dx = cx - originCx;
    const dy = cy - originCy;

    // Primary projection along desired navigation vector
    const primary = dx * ux + dy * uy;
    if (primary <= 4) continue;

    // Perpendicular distance from navigation ray
    const perp = Math.abs(-dx * uy + dy * ux);

    // Reject candidates far outside a generous directional cone (~65°)
    if (perp > primary * 2.2 + 48) continue;

    const score = primary + perp * 2.6;
    if (score < bestScore) {
      bestScore = score;
      bestItem = cand.item;
    }
  }

  return bestItem;
}

/**
 * Ordered list of all build & tactical tools cycled by LB / RB on the board.
 */
export const CYCLEABLE_TACTICAL_TOOLS: readonly Exclude<ActiveToolType, null>[] =
  [
    EntityType.PEASANT,
    EntityType.SPEARMAN,
    EntityType.BARON,
    EntityType.KNIGHT,
    EntityType.CATAPULT,
    EntityType.HEAVY_CATAPULT,
    EntityType.FARM,
    EntityType.TRADING_POST,
    EntityType.TOWER,
    EntityType.STRONG_TOWER,
    'FLARE',
    EntityType.BEACON,
    'REGENERATOR',
    'DEMOLISH',
  ];

export function getNextCycleTool(
  current: ActiveToolType,
  delta: 1 | -1,
): Exclude<ActiveToolType, null> {
  const list = CYCLEABLE_TACTICAL_TOOLS;
  if (!current) {
    return delta > 0 ? list[0] : list[list.length - 1];
  }
  const idx = list.indexOf(current);
  if (idx === -1) {
    return list[0];
  }
  const nextIdx = (idx + delta + list.length) % list.length;
  return list[nextIdx];
}

export interface GamepadBindingItem {
  readonly id: string;
  readonly buttons: readonly string[];
  readonly label: string;
}

export interface GamepadBindingGroup {
  readonly id: 'board' | 'actions' | 'ui';
  readonly title: string;
  readonly items: readonly GamepadBindingItem[];
}

export const GAMEPAD_BINDING_GROUPS: readonly GamepadBindingGroup[] = [
  {
    id: 'board',
    title: 'Карта и камера',
    items: [
      {id: 'gp-pan', buttons: ['L-Стик'], label: 'Движение камеры и прицела'},
      {id: 'gp-dpad', buttons: ['Крестовина'], label: 'Шаг по соседним гексам'},
      {id: 'gp-orbit', buttons: ['R-Стик ←/→'], label: 'Поворот камеры'},
      {id: 'gp-zoom', buttons: ['LT', 'RT'], label: 'Отдалить / приблизить'},
      {id: 'gp-cam-mode', buttons: ['L3'], label: 'Режим камеры (Авто / 2D / 3D)'},
      {id: 'gp-cam-reset', buttons: ['R3'], label: 'Сброс вида карты'},
    ],
  },
  {
    id: 'actions',
    title: 'Действия в бою',
    items: [
      {id: 'gp-confirm', buttons: ['A / ✕'], label: 'Выбрать гекс / ход / выстрел'},
      {id: 'gp-cancel', buttons: ['B / ○'], label: 'Снять выбор / Пауза'},
      {id: 'gp-undo', buttons: ['X / □'], label: 'Отменить действие'},
      {id: 'gp-next-unit', buttons: ['Y / △'], label: 'Следующий свободный воин'},
      {id: 'gp-tools', buttons: ['LB', 'RB'], label: 'Выбор постройки, юнита или снаряда'},
      {id: 'gp-end-turn', buttons: ['Back / View'], label: 'Завершить ход (или Страны)'},
      {id: 'gp-pause', buttons: ['Start / Menu'], label: 'Меню паузы'},
    ],
  },
  {
    id: 'ui',
    title: 'Меню и окна',
    items: [
      {id: 'gp-ui-nav', buttons: ['Крестовина', 'L-Стик'], label: 'Навигация по кнопкам и полям'},
      {id: 'gp-ui-click', buttons: ['A / ✕'], label: 'Нажать выбранный элемент'},
      {id: 'gp-ui-back', buttons: ['B / ○'], label: 'Закрыть окно / назад'},
      {id: 'gp-ui-tabs', buttons: ['LB', 'RB'], label: 'Переключение вкладок'},
      {id: 'gp-ui-scroll', buttons: ['R-Стик ↑/↓'], label: 'Прокрутка длинных окон'},
    ],
  },
];
