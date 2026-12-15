<script setup lang="ts">
import {computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref} from 'vue';
import {EntityType} from '@/domain/game/types';
import {getAvailableCatapultAmmo} from '@/domain/game/rules';
import {getNextCycleTool} from '@/domain/input/gamepad';
import {parseRoomCodeFromHash} from '@/infrastructure/multiplayer/wsClient';
import {useGameStore} from '@/application/stores/useGameStore';
import {useCameraKeyboardControls} from '@/application/composables/useCameraKeyboardControls';
import {
  useGamepadControls,
  useGamepadStatus,
} from '@/application/composables/useGamepadControls';
import GameViewport from '@/presentation/GameViewport.vue';
import TopHudBar from '@/presentation/TopHudBar.vue';
import TacticalDock from '@/presentation/TacticalDock.vue';
import SonnerBanner from '@/presentation/SonnerBanner.vue';
import LoadingOverlay from '@/presentation/LoadingOverlay.vue';
import WaitingLobbyOverlay from '@/presentation/WaitingLobbyOverlay.vue';
import MainMenuOverlay from '@/presentation/MainMenuOverlay.vue';
import OfflineIndicator from '@/presentation/OfflineIndicator.vue';

const NewGameDialog = defineAsyncComponent(
  () => import('@/presentation/NewGameDialog.vue'),
);
const PauseMenuDialog = defineAsyncComponent(
  () => import('@/presentation/PauseMenuDialog.vue'),
);
const DiplomacyDialog = defineAsyncComponent(
  () => import('@/presentation/DiplomacyDialog.vue'),
);
const CountriesDialog = defineAsyncComponent(
  () => import('@/presentation/CountriesDialog.vue'),
);
const IncomeBreakdownDialog = defineAsyncComponent(
  () => import('@/presentation/IncomeBreakdownDialog.vue'),
);
const VictoryDialog = defineAsyncComponent(
  () => import('@/presentation/VictoryDialog.vue'),
);
const NotificationsDialog = defineAsyncComponent(
  () => import('@/presentation/NotificationsDialog.vue'),
);
const ChatDialog = defineAsyncComponent(
  () => import('@/presentation/ChatDialog.vue'),
);
const MatchOverviewDialog = defineAsyncComponent(
  () => import('@/presentation/MatchOverviewDialog.vue'),
);
const SaveSlotsDialog = defineAsyncComponent(
  () => import('@/presentation/SaveSlotsDialog.vue'),
);
const MatchHistoryDialog = defineAsyncComponent(
  () => import('@/presentation/MatchHistoryDialog.vue'),
);
const ShortcutsHelpDialog = defineAsyncComponent(
  () => import('@/presentation/ShortcutsHelpDialog.vue'),
);

const store = useGameStore();
const viewportRef = ref<InstanceType<typeof GameViewport> | null>(null);

const {isGamepadModeActive} = useGamepadStatus();

function handleFocusNextUnit(): void {
  const key = store.selectNextReadyUnit();
  if (key) {
    viewportRef.value?.focusOnHex(key);
    if (isGamepadModeActive.value) {
      viewportRef.value?.setGamepadHoverHex(key);
    }
  }
}

function isAnyModalOpen(): boolean {
  return (
    store.showNewGameDialog ||
    store.showPauseDialog ||
    store.showRulesDialog ||
    store.showDiplomacyDialog ||
    store.showCountriesDialog ||
    store.showIncomeDialog ||
    store.showNotificationsDialog ||
    store.showChatDialog ||
    store.showMatchOverviewDialog ||
    store.showSaveLoadDialog ||
    store.showHistoryDialog ||
    store.showShortcutsDialog ||
    (store.gameState.winner !== null && !store.isReplayActive)
  );
}

function closeTopModal(): boolean {
  if (store.showShortcutsDialog) {
    store.showShortcutsDialog = false;
    return true;
  }
  if (store.showRulesDialog) {
    store.showRulesDialog = false;
    return true;
  }
  if (store.showPauseDialog) {
    store.showPauseDialog = false;
    return true;
  }
  if (store.showDiplomacyDialog) {
    store.showDiplomacyDialog = false;
    return true;
  }
  if (store.showCountriesDialog) {
    store.showCountriesDialog = false;
    return true;
  }
  if (store.showIncomeDialog) {
    store.showIncomeDialog = false;
    return true;
  }
  if (store.showNotificationsDialog) {
    store.showNotificationsDialog = false;
    return true;
  }
  if (store.showChatDialog) {
    store.showChatDialog = false;
    return true;
  }
  if (store.showMatchOverviewDialog) {
    store.showMatchOverviewDialog = false;
    return true;
  }
  if (store.showSaveLoadDialog) {
    store.showSaveLoadDialog = false;
    return true;
  }
  if (store.showHistoryDialog) {
    store.showHistoryDialog = false;
    return true;
  }
  if (store.showNewGameDialog) {
    store.showNewGameDialog = false;
    return true;
  }
  if (store.landPicker) {
    store.cancelLandPicker();
    return true;
  }
  if (store.isReplayActive) {
    store.exitReplay();
    return true;
  }
  return false;
}

function isInActiveGameBoard(): boolean {
  return (
    !store.isLoading &&
    !store.showMainMenu &&
    !(store.isOnlineMode && store.roomStatus === 'WAITING') &&
    !isAnyModalOpen()
  );
}

const showGamepadReticle = computed(
  () => isGamepadModeActive.value && isInActiveGameBoard(),
);

function isEditableElement(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLElement && target.isContentEditable)
  );
}

useCameraKeyboardControls({
  isEnabled: () => isInActiveGameBoard(),
  pan: (dxPx, dyPx) => viewportRef.value?.panCamera(dxPx, dyPx),
  orbit: (deltaRadians) => viewportRef.value?.orbitCamera(deltaRadians),
  zoom: (factor, immediate) => viewportRef.value?.zoomCamera(factor, immediate),
});

useGamepadControls({
  isInActiveGameBoard: () => isInActiveGameBoard(),
  isAnyModalOpen: () => isAnyModalOpen(),
  panCamera: (dxPx, dyPx) => viewportRef.value?.panCamera(dxPx, dyPx),
  orbitCamera: (deltaRadians) => viewportRef.value?.orbitCamera(deltaRadians),
  zoomCamera: (factor, immediate) =>
    viewportRef.value?.zoomCamera(factor, immediate),
  resetCameraView: () => viewportRef.value?.resetCameraView(),
  pickHexAtScreenCenter: () =>
    viewportRef.value?.pickHexAtScreenCenter() ?? null,
  setGamepadHoverHex: (key) => viewportRef.value?.setGamepadHoverHex(key),
  stepHexInDirection: (dirX, dirY) =>
    viewportRef.value?.stepHexInDirection(dirX, dirY) ?? null,
  onBoardConfirm: () => {
    if (store.pendingCatapultShot) {
      store.confirmPendingCatapultShot();
      return;
    }
    const targetKey =
      store.hoveredHexKey ?? viewportRef.value?.pickHexAtScreenCenter() ?? null;
    if (targetKey) {
      store.handleHexClick(targetKey);
    }
  },
  onBoardCancel: () => {
    if (store.landPicker) {
      store.cancelLandPicker();
    } else if (store.pendingCatapultShot) {
      store.cancelPendingCatapultShot();
    } else if (store.activeTool || store.selectedUnitKey) {
      store.clearSelection();
    } else {
      store.showPauseDialog = true;
    }
  },
  onUndo: () => {
    if (store.canUndo) {
      store.undoLastAction();
    }
  },
  onFocusNextUnit: () => handleFocusNextUnit(),
  onCycleTool: (delta) => {
    if (store.selectedCatapultCell && store.isHumanTurn) {
      const ammos = getAvailableCatapultAmmo(store.selectedCatapultCell.entity);
      if (ammos.length > 1) {
        const curIdx = ammos.indexOf(store.selectedCatapultAmmo);
        const nextIdx =
          ((curIdx === -1 ? 0 : curIdx) + delta + ammos.length) % ammos.length;
        store.selectCatapultAmmo(ammos[nextIdx]);
      }
      return;
    }
    if (store.isViewerEliminated) {
      store.showCountriesDialog = true;
      return;
    }
    const nextTool = getNextCycleTool(store.activeTool, delta);
    store.selectTool(nextTool, false);
  },
  onEndTurnOrSpectatorStats: () => {
    if (store.isViewerEliminated) {
      store.showCountriesDialog = !store.showCountriesDialog;
    } else if (store.pendingCatapultShot) {
      store.confirmPendingCatapultShot();
    } else if (store.isHumanTurn) {
      store.endTurn();
    }
  },
  onTogglePause: () => {
    if (!store.showMainMenu && !store.isLoading) {
      store.showPauseDialog = !store.showPauseDialog;
    }
  },
  onCycleCameraMode: () => store.cycleCameraMode(),
  onCloseTopModal: () => closeTopModal(),
  onGamepadConnected: (name) => {
    store.showToast(`Геймпад подключён: ${name}`, 'SYSTEM', 3200);
  },
  onGamepadDisconnected: () => {
    store.showToast('Геймпад отключён', 'SYSTEM', 2400);
  },
});

function toggleFullscreen(): void {
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
    webkitExitFullscreen?: () => Promise<void> | void;
  };
  const root = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  try {
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      const res = doc.exitFullscreen
        ? doc.exitFullscreen()
        : doc.webkitExitFullscreen?.();
      if (res instanceof Promise) void res.catch(() => {});
    } else {
      const res = root.requestFullscreen
        ? root.requestFullscreen()
        : root.webkitRequestFullscreen?.();
      if (res instanceof Promise) void res.catch(() => {});
    }
  } catch {
    // Fullscreen API may be blocked in restricted contexts
  }
}

function onKeyDown(e: KeyboardEvent): void {
  const code = e.code;

  // Ctrl + / (or Cmd + /) toggles Keyboard Shortcuts Cheatsheet on Main Menu & Game Screen
  if (
    (e.ctrlKey || e.metaKey) &&
    !e.altKey &&
    (code === 'Slash' || e.key === '/' || e.key === '?')
  ) {
    if (!isEditableElement(e.target)) {
      e.preventDefault();
      store.showShortcutsDialog = !store.showShortcutsDialog;
    }
    return;
  }

  // Ctrl + F (or Cmd + F) toggles Fullscreen mode (physical KeyF works in EN & RU layouts)
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && code === 'KeyF') {
    if (!isEditableElement(e.target)) {
      e.preventDefault();
      toggleFullscreen();
    }
    return;
  }

  if (store.showShortcutsDialog) {
    if (code === 'Escape') {
      store.showShortcutsDialog = false;
    }
    return;
  }

  if (store.landPicker) {
    if (code === 'Escape') {
      store.cancelLandPicker();
    }
    return;
  }

  if (store.showPauseDialog) {
    if (code === 'Escape' || code === 'KeyP') {
      store.showPauseDialog = false;
    }
    return;
  }

  if (!isInActiveGameBoard() || isEditableElement(e.target)) {
    return;
  }

  // Ctrl + Z / Cmd + Z undo
  if ((e.ctrlKey || e.metaKey) && !e.altKey) {
    if (code === 'KeyZ') {
      e.preventDefault();
      store.undoLastAction();
    }
    return;
  }

  if (e.altKey) return;

  if (store.isReplayActive) {
    switch (code) {
      case 'Escape':
        store.exitReplay();
        return;
      case 'Space':
        e.preventDefault();
        store.toggleReplayPlayback();
        return;
      case 'ArrowLeft':
        e.preventDefault();
        store.stepReplay(-1);
        return;
      case 'ArrowRight':
        e.preventDefault();
        store.stepReplay(1);
        return;
      case 'KeyV':
        store.cycleCameraMode();
        return;
      case 'Digit0':
      case 'Numpad0':
      case 'Home':
        viewportRef.value?.resetCameraView();
        return;
      default:
        return;
    }
  }

  switch (code) {
    case 'Escape':
      if (store.pendingCatapultShot) {
        store.cancelPendingCatapultShot();
      } else if (store.activeTool || store.selectedUnitKey) {
        store.clearSelection();
      } else {
        store.showPauseDialog = true;
      }
      break;
    case 'KeyP':
      store.showPauseDialog = true;
      break;
    case 'KeyH':
      store.hudCollapsed = !store.hudCollapsed;
      break;
    case 'KeyZ':
      store.undoLastAction();
      break;
    case 'KeyD':
      if (store.gameState.config.diplomacyEnabled) {
        store.showDiplomacyDialog = true;
      }
      break;
    case 'KeyN':
      store.showNotificationsDialog = true;
      break;
    case 'KeyC':
      if (store.isOnlineMode) {
        store.showChatDialog = true;
      }
      break;
    case 'KeyI':
      store.showMatchOverviewDialog = true;
      break;
    case 'KeyV':
      store.cycleCameraMode();
      break;
    case 'Digit0':
    case 'Numpad0':
    case 'Home':
      viewportRef.value?.resetCameraView();
      break;
    case 'Tab':
      e.preventDefault();
      handleFocusNextUnit();
      break;
    case 'KeyB':
      store.selectTool(EntityType.BEACON);
      break;
    case 'KeyF':
      store.selectTool('FLARE');
      break;
    case 'KeyR':
      store.selectTool('REGENERATOR');
      break;
    case 'KeyX':
      store.selectTool('DEMOLISH');
      break;
    case 'Enter':
      e.preventDefault();
      if (store.pendingCatapultShot) {
        store.confirmPendingCatapultShot();
      } else {
        store.endTurn();
      }
      break;
    case 'Digit1':
    case 'Numpad1':
      store.selectTool(EntityType.PEASANT);
      break;
    case 'Digit2':
    case 'Numpad2':
      store.selectTool(EntityType.SPEARMAN);
      break;
    case 'Digit3':
    case 'Numpad3':
      store.selectTool(EntityType.BARON);
      break;
    case 'Digit4':
    case 'Numpad4':
      store.selectTool(EntityType.KNIGHT);
      break;
    case 'Digit5':
    case 'Numpad5':
      store.selectTool(EntityType.CATAPULT);
      break;
    case 'KeyT':
      store.selectTool(EntityType.HEAVY_CATAPULT);
      break;
    case 'Digit6':
    case 'Numpad6':
      store.selectTool(EntityType.FARM);
      break;
    case 'Digit7':
    case 'Numpad7':
      store.selectTool(EntityType.TRADING_POST);
      break;
    case 'Digit8':
    case 'Numpad8':
      store.selectTool(EntityType.TOWER);
      break;
    case 'Digit9':
    case 'Numpad9':
      store.selectTool(EntityType.STRONG_TOWER);
      break;
    default:
      break;
  }
}

function handleHashChange(): void {
  const inviteCode = parseRoomCodeFromHash(window.location.hash);
  if (inviteCode) {
    store.openInviteRoom(inviteCode);
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('hashchange', handleHashChange);
  const initialInvite = parseRoomCodeFromHash(window.location.hash);
  if (initialInvite) {
    store.openInviteRoom(initialInvite);
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('hashchange', handleHashChange);
});
</script>

<template>
  <main class="relative h-screen w-screen overflow-hidden bg-background">
    <GameViewport ref="viewportRef" :show-gamepad-reticle="showGamepadReticle" />
    <template
      v-if="
        !store.showMainMenu &&
        !(store.isOnlineMode && store.roomStatus === 'WAITING')
      "
    >
      <TopHudBar />
      <TacticalDock @focus-next-unit="handleFocusNextUnit" />
    </template>
    <MainMenuOverlay />
    <NewGameDialog v-if="store.showNewGameDialog" />
    <PauseMenuDialog v-if="store.showPauseDialog || store.showRulesDialog" />
    <DiplomacyDialog
      v-if="store.showDiplomacyDialog || Boolean(store.landPicker)"
    />
    <CountriesDialog v-if="store.showCountriesDialog" />
    <IncomeBreakdownDialog v-if="store.showIncomeDialog" />
    <NotificationsDialog v-if="store.showNotificationsDialog" />
    <ChatDialog v-if="store.showChatDialog" />
    <MatchOverviewDialog v-if="store.showMatchOverviewDialog" />
    <SaveSlotsDialog v-if="store.showSaveLoadDialog" />
    <MatchHistoryDialog v-if="store.showHistoryDialog" />
    <ShortcutsHelpDialog v-if="store.showShortcutsDialog" />
    <VictoryDialog
      v-if="store.gameState.winner !== null && !store.isReplayActive"
    />
    <SonnerBanner />
    <WaitingLobbyOverlay />
    <LoadingOverlay />
    <OfflineIndicator />
  </main>
</template>
