import {onBeforeUnmount, onMounted, ref} from 'vue';
import type {HexKey} from '@/domain/hex/hexCoordinates';
import {
  applyRadialDeadzone,
  GAMEPAD_AXIS,
  GAMEPAD_BUTTON,
  selectBestDirectionalCandidate,
  type FocusCandidate,
  type RectBox,
} from '@/domain/input/gamepad';

export interface GamepadControllerCallbacks {
  readonly isInActiveGameBoard: () => boolean;
  readonly isAnyModalOpen: () => boolean;
  readonly panCamera: (dxPx: number, dyPx: number) => void;
  readonly orbitCamera: (deltaRadians: number) => void;
  readonly zoomCamera: (factor: number, immediate?: boolean) => void;
  readonly resetCameraView: () => void;
  readonly pickHexAtScreenCenter: () => HexKey | null;
  readonly setGamepadHoverHex: (key: HexKey | null) => void;
  readonly stepHexInDirection: (dirX: number, dirY: number) => HexKey | null;
  readonly onBoardConfirm: () => void;
  readonly onBoardCancel: () => void;
  readonly onUndo: () => void;
  readonly onFocusNextUnit: () => void;
  readonly onCycleTool: (delta: 1 | -1) => void;
  readonly onEndTurnOrSpectatorStats: () => void;
  readonly onTogglePause: () => void;
  readonly onCycleCameraMode: () => void;
  readonly onCloseTopModal: () => boolean;
  readonly onGamepadConnected?: (name: string) => void;
  readonly onGamepadDisconnected?: () => void;
}

const FOCUSABLE_SELECTOR = [
  'button:not([disabled]):not([tabindex="-1"])',
  'a[href]:not([tabindex="-1"])',
  'input:not([disabled]):not([type="hidden"]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  '[role="button"]:not([aria-disabled="true"]):not([tabindex="-1"])',
  '[role="tab"]:not([aria-disabled="true"]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

const INITIAL_REPEAT_MS = 320;
const REPEAT_INTERVAL_MS = 135;
const BUTTON_PRESS_THRESHOLD = 0.5;

const isGamepadConnectedState = ref(false);
const activeGamepadNameState = ref<string | null>(null);
const isGamepadModeActiveState = ref(false);

export function useGamepadStatus() {
  return {
    isGamepadConnected: isGamepadConnectedState,
    activeGamepadName: activeGamepadNameState,
    isGamepadModeActive: isGamepadModeActiveState,
  };
}

function isElementVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  const style = window.getComputedStyle(el);
  if (
    style.display === 'none' ||
    style.visibility === 'hidden' ||
    style.pointerEvents === 'none' ||
    Number(style.opacity) === 0
  ) {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width >= 4 && rect.height >= 4;
}

function getActiveUiScope(): HTMLElement {
  const dialogs = Array.from(
    document.querySelectorAll<HTMLElement>(
      '[data-slot="dialog-content"], [role="dialog"]',
    ),
  ).filter(isElementVisible);
  if (dialogs.length > 0) {
    return dialogs[dialogs.length - 1];
  }
  return document.body;
}

function collectFocusableCandidates(
  scope: HTMLElement,
): FocusCandidate<HTMLElement>[] {
  const nodes = Array.from(
    scope.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  );
  const candidates: FocusCandidate<HTMLElement>[] = [];

  for (const el of nodes) {
    if (!isElementVisible(el)) continue;
    if (el.closest('[aria-hidden="true"]')) continue;
    const r = el.getBoundingClientRect();
    candidates.push({
      item: el,
      rect: {
        left: r.left,
        top: r.top,
        right: r.right,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
      },
    });
  }
  return candidates;
}

function findScrollableContainer(scope: HTMLElement): HTMLElement | null {
  const check = (el: HTMLElement): boolean => {
    if (el.scrollHeight <= el.clientHeight + 8) return false;
    const style = window.getComputedStyle(el);
    return style.overflowY === 'auto' || style.overflowY === 'scroll';
  };
  if (check(scope)) return scope;
  const children = scope.querySelectorAll<HTMLElement>('*');
  for (const child of children) {
    if (isElementVisible(child) && check(child)) {
      return child;
    }
  }
  return null;
}

function setDocumentGamepadFlag(active: boolean): void {
  isGamepadModeActiveState.value = active;
  if (typeof document !== 'undefined') {
    if (active) {
      document.documentElement.dataset.gamepadActive = 'true';
    } else {
      delete document.documentElement.dataset.gamepadActive;
    }
  }
}

/**
 * Full HTML5 Gamepad API driver supporting both 3D hex map gameplay
 * and spatial focus navigation across all menus, overlays, and dialogs.
 * Idles with zero rAF overhead when no controller is connected.
 */
export function useGamepadControls(
  callbacks: GamepadControllerCallbacks,
): void {
  let rafId = 0;
  let lastFrameMs = 0;
  let lastCenterPickMs = 0;
  const prevButtons = new Map<number, boolean>();

  // Directional repeat state (for D-Pad & left stick UI/hex stepping)
  let heldDirKey = '';
  let nextDirRepeatAt = 0;

  function isButtonDown(gp: Gamepad, idx: number): boolean {
    const btn = gp.buttons[idx];
    if (!btn) return false;
    return btn.pressed || btn.value >= BUTTON_PRESS_THRESHOLD;
  }

  function buttonValue(gp: Gamepad, idx: number): number {
    const btn = gp.buttons[idx];
    if (!btn) return 0;
    return Math.max(0, Math.min(1, btn.value));
  }

  function wasJustPressed(gp: Gamepad, idx: number): boolean {
    const nowDown = isButtonDown(gp, idx);
    const wasDown = prevButtons.get(idx) ?? false;
    return nowDown && !wasDown;
  }

  function snapshotButtons(gp: Gamepad): void {
    for (let i = 0; i < gp.buttons.length; i++) {
      prevButtons.set(i, isButtonDown(gp, i));
    }
  }

  function getPrimaryGamepad(): Gamepad | null {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    for (const pad of pads) {
      if (pad && pad.connected) return pad;
    }
    return null;
  }

  function markGamepadActivity(): void {
    if (!isGamepadModeActiveState.value) {
      setDocumentGamepadFlag(true);
    }
  }

  function ensureFocusedInScope(scope: HTMLElement): HTMLElement | null {
    const active = document.activeElement as HTMLElement | null;
    if (
      active &&
      active !== document.body &&
      scope.contains(active) &&
      isElementVisible(active)
    ) {
      return active;
    }
    const candidates = collectFocusableCandidates(scope);
    if (candidates.length === 0) return null;
    // Prefer a non-close button first inside dialogs
    const preferred =
      candidates.find(
        (c) => c.item.getAttribute('data-slot') !== 'dialog-close',
      ) ?? candidates[0];
    preferred.item.focus({preventScroll: false});
    preferred.item.scrollIntoView({block: 'nearest', inline: 'nearest'});
    return preferred.item;
  }

  function moveUiFocus(dirX: number, dirY: number): void {
    const scope = getActiveUiScope();
    const candidates = collectFocusableCandidates(scope);
    if (candidates.length === 0) return;

    const current = document.activeElement as HTMLElement | null;
    if (
      !current ||
      current === document.body ||
      !scope.contains(current) ||
      !isElementVisible(current)
    ) {
      ensureFocusedInScope(scope);
      return;
    }

    // Allow Left/Right to step range inputs smoothly
    if (
      current instanceof HTMLInputElement &&
      current.type === 'range' &&
      dirX !== 0 &&
      dirY === 0
    ) {
      const step = Number(current.step) || 1;
      const min = current.min !== '' ? Number(current.min) : 0;
      const max = current.max !== '' ? Number(current.max) : 100;
      const nextVal = Math.max(
        min,
        Math.min(max, Number(current.value) + dirX * step),
      );
      current.value = String(nextVal);
      current.dispatchEvent(new Event('input', {bubbles: true}));
      current.dispatchEvent(new Event('change', {bubbles: true}));
      return;
    }

    const r = current.getBoundingClientRect();
    const origin: RectBox = {
      left: r.left,
      top: r.top,
      right: r.right,
      bottom: r.bottom,
      width: r.width,
      height: r.height,
    };

    const others = candidates.filter((c) => c.item !== current);
    let next = selectBestDirectionalCandidate(origin, others, dirX, dirY);

    // Linear wrap-around fallback if nothing found in directional cone
    if (!next && candidates.length > 1) {
      const curIdx = candidates.findIndex((c) => c.item === current);
      if (curIdx !== -1) {
        const step = dirY > 0 || dirX > 0 ? 1 : -1;
        next =
          candidates[(curIdx + step + candidates.length) % candidates.length]
            .item;
      }
    }

    if (next) {
      next.focus({preventScroll: false});
      next.scrollIntoView({block: 'nearest', inline: 'nearest'});
    }
  }

  function cycleScopeTabs(delta: 1 | -1): void {
    const scope = getActiveUiScope();
    const tabs = Array.from(
      scope.querySelectorAll<HTMLElement>(
        '[role="tab"]:not([disabled]), [data-gamepad-tab]:not([disabled])',
      ),
    ).filter(isElementVisible);
    if (tabs.length < 2) return;

    const activeIdx = tabs.findIndex(
      (t) =>
        t.getAttribute('aria-selected') === 'true' ||
        t.getAttribute('data-state') === 'active' ||
        t === document.activeElement,
    );
    const startIdx = activeIdx === -1 ? 0 : activeIdx;
    const nextTab = tabs[(startIdx + delta + tabs.length) % tabs.length];
    nextTab.click();
    nextTab.focus({preventScroll: true});
  }

  function activateFocusedUiElement(): void {
    const scope = getActiveUiScope();
    const target = ensureFocusedInScope(scope);
    if (!target) return;

    if (target instanceof HTMLSelectElement) {
      const nextIndex = (target.selectedIndex + 1) % Math.max(1, target.options.length);
      target.selectedIndex = nextIndex;
      target.dispatchEvent(new Event('change', {bubbles: true}));
      return;
    }

    target.click();
  }

  function processDirectionalStep(
    now: number,
    dirX: number,
    dirY: number,
    inBoard: boolean,
  ): void {
    if (dirX === 0 && dirY === 0) {
      heldDirKey = '';
      nextDirRepeatAt = 0;
      return;
    }

    markGamepadActivity();
    const key = `${dirX},${dirY}`;
    const shouldFire =
      key !== heldDirKey || (nextDirRepeatAt > 0 && now >= nextDirRepeatAt);

    if (!shouldFire) return;

    if (key !== heldDirKey) {
      heldDirKey = key;
      nextDirRepeatAt = now + INITIAL_REPEAT_MS;
    } else {
      nextDirRepeatAt = now + REPEAT_INTERVAL_MS;
    }

    if (inBoard) {
      callbacks.stepHexInDirection(dirX, dirY);
    } else {
      moveUiFocus(dirX, dirY);
    }
  }

  function tick(now: number): void {
    const gp = getPrimaryGamepad();
    if (!gp) {
      rafId = 0;
      lastFrameMs = 0;
      prevButtons.clear();
      if (isGamepadConnectedState.value) {
        isGamepadConnectedState.value = false;
        activeGamepadNameState.value = null;
        setDocumentGamepadFlag(false);
        callbacks.onGamepadDisconnected?.();
      }
      return;
    }

    const dt =
      lastFrameMs > 0 ? Math.min(0.05, (now - lastFrameMs) / 1000) : 0.016;
    lastFrameMs = now;

    const leftStick = applyRadialDeadzone(
      gp.axes[GAMEPAD_AXIS.LEFT_X] ?? 0,
      gp.axes[GAMEPAD_AXIS.LEFT_Y] ?? 0,
      0.2,
    );
    const rightStick = applyRadialDeadzone(
      gp.axes[GAMEPAD_AXIS.RIGHT_X] ?? 0,
      gp.axes[GAMEPAD_AXIS.RIGHT_Y] ?? 0,
      0.22,
    );

    const dpadX =
      (isButtonDown(gp, GAMEPAD_BUTTON.DPAD_RIGHT) ? 1 : 0) -
      (isButtonDown(gp, GAMEPAD_BUTTON.DPAD_LEFT) ? 1 : 0);
    const dpadY =
      (isButtonDown(gp, GAMEPAD_BUTTON.DPAD_DOWN) ? 1 : 0) -
      (isButtonDown(gp, GAMEPAD_BUTTON.DPAD_UP) ? 1 : 0);

    const anyButtonPressed = gp.buttons.some(
      (b) => b.pressed || b.value >= BUTTON_PRESS_THRESHOLD,
    );
    if (
      anyButtonPressed ||
      leftStick.magnitude > 0.05 ||
      rightStick.magnitude > 0.05
    ) {
      markGamepadActivity();
    }

    const inBoard = callbacks.isInActiveGameBoard();

    if (inBoard) {
      // 1. Continuous Left Stick camera pan + live center-reticle hex hover
      if (leftStick.magnitude > 0) {
        const panSpeedPx = 680;
        // Screen-delta convention: pushing stick right moves viewport right (dxPx < 0)
        callbacks.panCamera(
          -leftStick.x * panSpeedPx * dt,
          -leftStick.y * panSpeedPx * dt,
        );
        if (now - lastCenterPickMs >= 45) {
          lastCenterPickMs = now;
          const centerHex = callbacks.pickHexAtScreenCenter();
          callbacks.setGamepadHoverHex(centerHex);
        }
      }

      // 2. Continuous Right Stick camera orbit (X) & zoom (Y)
      if (Math.abs(rightStick.x) > 0.05) {
        callbacks.orbitCamera(rightStick.x * 1.9 * dt);
      }
      if (Math.abs(rightStick.y) > 0.05) {
        const factor = Math.exp(-rightStick.y * 1.25 * dt);
        callbacks.zoomCamera(factor, true);
      }

      // 3. Analog triggers LT / RT for smooth zoom out / in
      const lt = buttonValue(gp, GAMEPAD_BUTTON.LT);
      const rt = buttonValue(gp, GAMEPAD_BUTTON.RT);
      const triggerZoom = rt - lt;
      if (Math.abs(triggerZoom) > 0.12) {
        const factor = Math.exp(triggerZoom * 1.35 * dt);
        callbacks.zoomCamera(factor, true);
      }

      // 4. D-Pad steps cleanly between adjacent hexes in screen space
      processDirectionalStep(now, dpadX, dpadY, true);

      // 5. Discrete tactical actions
      if (wasJustPressed(gp, GAMEPAD_BUTTON.A)) {
        // Ensure reticle hovers center hex before confirming
        const centerHex = callbacks.pickHexAtScreenCenter();
        if (centerHex) {
          callbacks.setGamepadHoverHex(centerHex);
        }
        callbacks.onBoardConfirm();
      } else if (wasJustPressed(gp, GAMEPAD_BUTTON.B)) {
        callbacks.onBoardCancel();
      } else if (wasJustPressed(gp, GAMEPAD_BUTTON.X)) {
        callbacks.onUndo();
      } else if (wasJustPressed(gp, GAMEPAD_BUTTON.Y)) {
        callbacks.onFocusNextUnit();
      } else if (wasJustPressed(gp, GAMEPAD_BUTTON.LB)) {
        callbacks.onCycleTool(-1);
      } else if (wasJustPressed(gp, GAMEPAD_BUTTON.RB)) {
        callbacks.onCycleTool(1);
      } else if (wasJustPressed(gp, GAMEPAD_BUTTON.BACK)) {
        callbacks.onEndTurnOrSpectatorStats();
      } else if (wasJustPressed(gp, GAMEPAD_BUTTON.START)) {
        callbacks.onTogglePause();
      } else if (wasJustPressed(gp, GAMEPAD_BUTTON.L3)) {
        callbacks.onCycleCameraMode();
      } else if (wasJustPressed(gp, GAMEPAD_BUTTON.R3)) {
        callbacks.resetCameraView();
      }
    } else {
      // UI Navigation Mode (Main Menu, Waiting Lobby, or any Modal Dialog)
      let uiDirX = dpadX;
      let uiDirY = dpadY;
      if (uiDirX === 0 && uiDirY === 0 && leftStick.magnitude > 0.35) {
        if (Math.abs(leftStick.x) >= Math.abs(leftStick.y)) {
          uiDirX = leftStick.x > 0 ? 1 : -1;
        } else {
          uiDirY = leftStick.y > 0 ? 1 : -1;
        }
      }
      processDirectionalStep(now, uiDirX, uiDirY, false);

      // Right stick Y scrolls scrollable modal containers
      if (Math.abs(rightStick.y) > 0.12) {
        const scroller = findScrollableContainer(getActiveUiScope());
        if (scroller) {
          scroller.scrollTop += rightStick.y * 540 * dt;
        }
      }

      if (wasJustPressed(gp, GAMEPAD_BUTTON.A)) {
        activateFocusedUiElement();
      } else if (wasJustPressed(gp, GAMEPAD_BUTTON.B)) {
        callbacks.onCloseTopModal();
      } else if (wasJustPressed(gp, GAMEPAD_BUTTON.LB)) {
        cycleScopeTabs(-1);
      } else if (wasJustPressed(gp, GAMEPAD_BUTTON.RB)) {
        cycleScopeTabs(1);
      } else if (wasJustPressed(gp, GAMEPAD_BUTTON.START)) {
        if (callbacks.isAnyModalOpen()) {
          callbacks.onCloseTopModal();
        } else {
          callbacks.onTogglePause();
        }
      }
    }

    snapshotButtons(gp);
    rafId = window.requestAnimationFrame(tick);
  }

  function startPollingIfConnected(notify = false): void {
    const gp = getPrimaryGamepad();
    if (!gp) return;

    const cleanName = gp.id.replace(/\s*\(.*?\)\s*/g, '').trim() || 'Геймпад';
    const wasConnected = isGamepadConnectedState.value;
    isGamepadConnectedState.value = true;
    activeGamepadNameState.value = cleanName;

    if (notify && !wasConnected) {
      callbacks.onGamepadConnected?.(cleanName);
    }

    if (rafId === 0) {
      lastFrameMs = 0;
      snapshotButtons(gp);
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function onGamepadConnected(e: GamepadEvent): void {
    const cleanName =
      e.gamepad.id.replace(/\s*\(.*?\)\s*/g, '').trim() || 'Геймпад';
    isGamepadConnectedState.value = true;
    activeGamepadNameState.value = cleanName;
    callbacks.onGamepadConnected?.(cleanName);
    startPollingIfConnected(false);
  }

  function onGamepadDisconnected(): void {
    if (!getPrimaryGamepad()) {
      isGamepadConnectedState.value = false;
      activeGamepadNameState.value = null;
      setDocumentGamepadFlag(false);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      prevButtons.clear();
      callbacks.onGamepadDisconnected?.();
    }
  }

  function onMouseOrTouchPointer(): void {
    if (isGamepadModeActiveState.value) {
      setDocumentGamepadFlag(false);
    }
  }

  onMounted(() => {
    window.addEventListener('gamepadconnected', onGamepadConnected);
    window.addEventListener('gamepaddisconnected', onGamepadDisconnected);
    window.addEventListener('pointerdown', onMouseOrTouchPointer, {
      passive: true,
    });
    startPollingIfConnected(false);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('gamepadconnected', onGamepadConnected);
    window.removeEventListener('gamepaddisconnected', onGamepadDisconnected);
    window.removeEventListener('pointerdown', onMouseOrTouchPointer);
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    setDocumentGamepadFlag(false);
  });
}
