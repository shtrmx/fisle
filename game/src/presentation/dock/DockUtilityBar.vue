<script setup lang="ts">
import {
  Bell,
  Box,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Handshake,
  Map as MapIcon,
  MessageSquare,
  SkipForward,
  Sparkles,
  Undo2,
} from 'lucide-vue-next';
import {CameraMode} from '@/domain/game/types';
import {useGameStore} from '@/application/stores/useGameStore';
import Tooltip from '@/components/ui/tooltip/Tooltip.vue';

defineProps<{
  showTurnActionControls: boolean;
}>();

const emit = defineEmits<{
  focusNextUnit: [];
}>();

const store = useGameStore();
</script>

<template>
  <!-- Mobile Floating Controls (< sm): Ultra-Compact Single Row Directly Above Dock -->
  <div
    class="pointer-events-none flex sm:hidden w-full items-end justify-between gap-1"
    :class="store.hudCollapsed ? 'mb-1' : 'mb-0'"
  >
    <!-- Left Cluster: Flush Collapse Tab + Diplomacy / Bell / Chat Aligned on One Row -->
    <div class="flex items-end gap-1 min-w-0">
      <button
        type="button"
        class="pointer-events-auto relative z-10 flex w-9 shrink-0 items-center justify-center border border-border/90 bg-card/92 text-muted-foreground active:text-foreground transition-colors cursor-pointer backdrop-blur-md"
        :class="
          store.hudCollapsed
            ? 'h-10 mb-1 rounded-xl shadow-lg'
            : 'h-[45px] -mb-px rounded-t-xl border-b-0'
        "
        :aria-label="store.hudCollapsed ? 'Показать панель' : 'Скрыть панель'"
        @click="store.hudCollapsed = !store.hudCollapsed"
      >
        <ChevronDown v-if="!store.hudCollapsed" class="size-4" />
        <ChevronUp v-else class="size-4" />
      </button>

      <div class="pointer-events-auto mb-1 flex items-center gap-1">
        <button
          v-if="store.gameState.config.diplomacyEnabled"
          type="button"
          class="relative flex h-10 w-9 items-center justify-center rounded-xl border border-border/90 bg-card/95 text-primary shadow-md active:scale-95 transition-transform cursor-pointer"
          aria-label="Дипломатия"
          @click="store.showDiplomacyDialog = true"
        >
          <Handshake class="size-4" />
          <span
            v-if="store.pendingMessagesCount > 0"
            class="absolute -top-1 -right-1 flex min-w-4 h-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[10px] font-bold text-primary-foreground tabular-nums"
          >
            {{ store.pendingMessagesCount }}
          </span>
        </button>

        <button
          type="button"
          class="relative flex h-10 w-9 items-center justify-center rounded-xl border border-border/90 bg-card/95 shadow-md active:scale-95 transition-transform cursor-pointer"
          aria-label="Уведомления"
          @click="store.showNotificationsDialog = true"
        >
          <Bell
            class="size-4"
            :class="
              store.unreadNotificationCount > 0
                ? 'text-primary'
                : 'text-muted-foreground'
            "
          />
          <span
            v-if="store.unreadNotificationCount > 0"
            class="absolute -top-1 -right-1 flex min-w-4 h-4 items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[10px] font-bold leading-none text-white tabular-nums"
          >
            {{
              store.unreadNotificationCount > 9
                ? '9+'
                : store.unreadNotificationCount
            }}
          </span>
        </button>

        <button
          v-if="store.isOnlineMode"
          type="button"
          class="relative flex h-10 w-9 items-center justify-center rounded-xl border border-border/90 bg-card/95 text-sky-400 shadow-md active:scale-95 transition-transform cursor-pointer"
          aria-label="Чат комнаты"
          @click="store.showChatDialog = true"
        >
          <MessageSquare class="size-4" />
        </button>
      </div>
    </div>

    <!-- Right Cluster: Camera Mode Cycle + Turn Controls in ONE Single Row -->
    <div class="pointer-events-auto mb-1 flex items-center gap-1 shrink-0">
      <button
        type="button"
        class="flex h-10 items-center justify-center gap-1 rounded-xl border border-border/90 bg-card/95 px-2 text-foreground shadow-lg active:scale-95 transition-transform cursor-pointer"
        aria-label="Переключить вид камеры"
        @click="store.cycleCameraMode()"
      >
        <Sparkles
          v-if="store.cameraMode === CameraMode.AUTO"
          class="size-3.5 text-primary shrink-0"
        />
        <MapIcon
          v-else-if="store.cameraMode === CameraMode.TOP_2D"
          class="size-3.5 text-primary shrink-0"
        />
        <Box v-else class="size-3.5 text-primary shrink-0" />
        <span class="font-mono text-[11px] font-bold leading-none">
          {{
            store.cameraMode === CameraMode.AUTO
              ? 'А'
              : store.cameraMode === CameraMode.TOP_2D
                ? '2D'
                : '3D'
          }}
        </span>
      </button>

      <div
        v-if="showTurnActionControls"
        class="flex h-10 items-center gap-1 rounded-xl border border-border/90 bg-card/95 p-0.5 shadow-xl"
      >
        <button
          v-if="store.readyUnitsCount > 0"
          type="button"
          class="flex h-[34px] min-w-[34px] items-center justify-center gap-0.5 rounded-lg bg-secondary/70 px-1.5 text-foreground active:scale-95 transition-transform cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          :disabled="!store.isHumanTurn"
          aria-label="Выбрать свободного воина"
          @click="emit('focusNextUnit')"
        >
          <Crosshair class="size-3.5 shrink-0 text-primary" />
          <span class="font-mono text-xs font-bold tabular-nums">
            {{ store.readyUnitsCount }}
          </span>
        </button>

        <button
          type="button"
          class="flex size-[34px] items-center justify-center rounded-lg bg-secondary/60 text-foreground active:scale-95 transition-transform cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          :disabled="!store.canUndo"
          aria-label="Отменить действие"
          @click="store.undoLastAction()"
        >
          <Undo2 class="size-4" />
        </button>

        <button
          type="button"
          class="flex h-[34px] min-w-[66px] items-center justify-center gap-1 rounded-lg bg-primary px-2.5 text-xs font-bold text-primary-foreground shadow-md active:scale-95 transition-transform cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
          :disabled="!store.isHumanTurn"
          aria-label="Конец хода"
          @click="store.endTurn()"
        >
          <span>Ход</span>
          <SkipForward class="size-3.5 shrink-0" />
        </button>
      </div>
    </div>
  </div>

  <!-- Tablet & Desktop Floating Row (sm+): Flush Collapse Tab (Center) + Camera Controls (and Turn Actions on <lg or when collapsed) -->
  <div
    class="pointer-events-none relative hidden sm:flex min-h-10 w-full max-w-[1060px] lg:max-w-[1340px] items-end justify-center"
    :class="store.hudCollapsed ? 'mb-1' : 'mb-0'"
  >
    <!-- Flush Collapse / Expand Dock Handle -->
    <button
      type="button"
      class="pointer-events-auto relative z-10 flex items-center gap-1.5 border border-border/90 bg-card/92 px-3.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer backdrop-blur-md"
      :class="
        store.hudCollapsed
          ? 'rounded-lg shadow-lg'
          : '-mb-px rounded-t-lg border-b-0'
      "
      @click="store.hudCollapsed = !store.hudCollapsed"
    >
      <ChevronDown v-if="!store.hudCollapsed" class="size-3.5" />
      <ChevronUp v-else class="size-3.5" />
      <span>{{ store.hudCollapsed ? 'Показать' : 'Скрыть' }}</span>
    </button>

    <!-- Right Floating Cluster: Turn Action Controls (sm..lg or collapsed) + Camera Mode Switcher -->
    <div
      class="pointer-events-auto absolute right-0 bottom-1.5 flex items-center gap-2"
    >
      <!-- Turn Action Controls: visible on sm..lg, or on lg+ when dock is collapsed -->
      <div
        v-if="showTurnActionControls"
        class="items-center gap-1 rounded-xl border border-border/90 bg-card/95 p-1 shadow-lg backdrop-blur-md"
        :class="store.hudCollapsed ? 'flex' : 'flex lg:hidden'"
      >
        <Tooltip v-if="store.readyUnitsCount > 0">
          <template #trigger>
            <button
              type="button"
              class="flex h-9 items-center justify-center gap-1.5 rounded-lg px-2.5 text-foreground transition-colors hover:bg-accent cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
              :disabled="!store.isHumanTurn"
              aria-label="Выбрать свободного воина"
              @click="emit('focusNextUnit')"
            >
              <Crosshair class="size-4 shrink-0 text-primary" />
              <span class="font-mono text-xs font-bold tabular-nums">
                {{ store.readyUnitsCount }}
              </span>
            </button>
          </template>
          <span>Выбрать свободного воина (Tab)</span>
        </Tooltip>

        <Tooltip>
          <template #trigger>
            <button
              type="button"
              class="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              :disabled="!store.canUndo"
              aria-label="Отменить действие"
              @click="store.undoLastAction()"
            >
              <Undo2 class="size-4" />
            </button>
          </template>
          <span>Отменить действие (Z)</span>
        </Tooltip>

        <Tooltip>
          <template #trigger>
            <button
              type="button"
              class="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 md:px-3.5 text-xs font-bold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
              :disabled="!store.isHumanTurn"
              aria-label="Конец хода"
              @click="store.endTurn()"
            >
              <span class="hidden md:inline">Конец хода</span>
              <SkipForward class="size-4 shrink-0" />
            </button>
          </template>
          <span>Завершить ход (Enter)</span>
        </Tooltip>
      </div>

      <!-- Camera Mode Switcher (Auto / 2D / 3D) -->
      <div
        class="flex items-center gap-0.5 rounded-xl border border-border/90 bg-card/95 p-1 shadow-lg backdrop-blur-md"
      >
        <Tooltip>
          <template #trigger>
            <button
              type="button"
              class="flex size-9 items-center justify-center rounded-lg transition-colors cursor-pointer"
              :class="
                store.cameraMode === CameraMode.AUTO
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              "
              aria-label="Авторежим камеры"
              @click="store.setCameraMode(CameraMode.AUTO)"
            >
              <Sparkles class="size-4" />
            </button>
          </template>
          <span>Авто (2D → 3D при приближении)</span>
        </Tooltip>

        <Tooltip>
          <template #trigger>
            <button
              type="button"
              class="flex size-9 items-center justify-center rounded-lg transition-colors cursor-pointer"
              :class="
                store.cameraMode === CameraMode.TOP_2D
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              "
              aria-label="Вид 2D сверху"
              @click="store.setCameraMode(CameraMode.TOP_2D)"
            >
              <MapIcon class="size-4" />
            </button>
          </template>
          <span>2D вид сверху</span>
        </Tooltip>

        <Tooltip>
          <template #trigger>
            <button
              type="button"
              class="flex size-9 items-center justify-center rounded-lg transition-colors cursor-pointer"
              :class="
                store.cameraMode === CameraMode.ORTHO_3D
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              "
              aria-label="3D ортографический вид"
              @click="store.setCameraMode(CameraMode.ORTHO_3D)"
            >
              <Box class="size-4" />
            </button>
          </template>
          <span>3D ортографический вид</span>
        </Tooltip>
      </div>
    </div>
  </div>
</template>
