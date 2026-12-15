<script setup lang="ts">
import {computed, ref} from 'vue';
import {
  BarChart3,
  Box,
  ChevronLeft,
  ChevronRight,
  Film,
  LogOut,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-vue-next';
import {CameraMode} from '@/domain/game/types';
import type {ReplaySpeed} from '@/domain/game/replay';
import {useGameStore} from '@/application/stores/useGameStore';
import ReplayStatsCards from '@/presentation/dock/ReplayStatsCards.vue';
import {Button} from '@/components/ui/button';
import Tooltip from '@/components/ui/tooltip/Tooltip.vue';

const store = useGameStore();
const showStatsCards = ref(true);

const SPEEDS: readonly ReplaySpeed[] = [1, 2, 4];

const currentFrame = computed(
  () => store.replayFrames[store.replayIndex] ?? null,
);

const totalFrames = computed(() => store.replayFrames.length);
const maxFrameIndex = computed(() => Math.max(0, totalFrames.value - 1));

function onScrub(event: Event): void {
  const input = event.target as HTMLInputElement;
  store.setReplayFrame(Number(input.value), {animate: false});
}
</script>

<template>
  <div
    class="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center px-2.5 sm:px-5 pb-[max(0.65rem,env(safe-area-inset-bottom))] sm:pb-3"
  >
    <!-- Floating Nation Statistics Cards (Lands, Units, Income) -->
    <ReplayStatsCards v-if="showStatsCards" />

    <!-- Floating Utility Row Above Replay Bar: Stats Toggle + Camera Switcher -->
    <div
      class="pointer-events-none mb-1.5 flex w-full max-w-[920px] items-center justify-between gap-2"
    >
      <div class="pointer-events-auto flex items-center gap-1.5">
        <Tooltip>
          <template #trigger>
            <button
              type="button"
              class="flex h-8 sm:h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium shadow-sm backdrop-blur-md transition-colors cursor-pointer"
              :class="
                showStatsCards
                  ? 'border-primary/60 bg-card/95 text-foreground'
                  : 'border-border/80 bg-card/90 text-muted-foreground hover:bg-accent hover:text-foreground'
              "
              :aria-pressed="showStatsCards"
              @click="showStatsCards = !showStatsCards"
            >
              <BarChart3 class="size-3.5 text-primary shrink-0" />
              <span>Статистика</span>
            </button>
          </template>
          <span>
            {{
              showStatsCards
                ? 'Скрыть карточки статистик государств'
                : 'Показать карточки статистик государств'
            }}
          </span>
        </Tooltip>
      </div>

      <div
        class="pointer-events-auto flex items-center gap-0.5 rounded-xl border border-border/80 bg-card/95 p-1 shadow-sm backdrop-blur-md"
      >
        <Tooltip>
          <template #trigger>
            <button
              type="button"
              class="flex size-8 sm:size-9 items-center justify-center rounded-lg transition-colors cursor-pointer"
              :class="
                store.cameraMode === CameraMode.AUTO
                  ? 'bg-primary text-primary-foreground'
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
              class="flex size-8 sm:size-9 items-center justify-center rounded-lg transition-colors cursor-pointer"
              :class="
                store.cameraMode === CameraMode.TOP_2D
                  ? 'bg-primary text-primary-foreground'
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
              class="flex size-8 sm:size-9 items-center justify-center rounded-lg transition-colors cursor-pointer"
              :class="
                store.cameraMode === CameraMode.ORTHO_3D
                  ? 'bg-primary text-primary-foreground'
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

    <!-- Main Flat Replay Control Bar -->
    <div
      class="pointer-events-auto flex w-full max-w-[920px] flex-col gap-2 rounded-2xl border border-border/80 bg-card/95 px-3 py-2.5 sm:px-4 shadow-sm backdrop-blur-md"
    >
      <!-- Top Row: Replay Identity + Current Animated Action + Exit -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0 text-xs">
          <Film class="size-4 text-primary shrink-0" />
          <span class="font-semibold text-foreground shrink-0">Реплей</span>
          <template v-if="currentFrame">
            <span class="text-muted-foreground/60" aria-hidden="true">·</span>
            <span
              class="inline-block size-2.5 shrink-0 rounded-xs border border-border"
              :style="{backgroundColor: currentFrame.factionColorHex}"
            />
            <span class="font-medium text-foreground truncate max-w-[130px]">
              {{ currentFrame.factionName }}
            </span>
            <span class="text-muted-foreground/60 hidden sm:inline" aria-hidden="true">·</span>
            <span class="hidden sm:inline text-muted-foreground truncate max-w-[180px]">
              {{ currentFrame.label }}
            </span>
          </template>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <span
            class="font-mono text-xs font-semibold tabular-nums text-muted-foreground"
          >
            {{ store.replayIndex + 1 }} / {{ Math.max(1, totalFrames) }}
          </span>
          <Button
            variant="outline"
            size="sm"
            class="h-8 gap-1.5 px-2.5 text-xs cursor-pointer"
            @click="store.exitReplay()"
          >
            <LogOut class="size-3.5" />
            <span>Выйти</span>
          </Button>
        </div>
      </div>

      <!-- Bottom Row: Playback Buttons + Timeline Scrubber + Speed Toggle -->
      <div class="flex items-center gap-2 sm:gap-3">
        <div class="flex items-center gap-1 shrink-0">
          <Button
            variant="secondary"
            size="icon"
            class="size-8 cursor-pointer"
            aria-label="В начало"
            :disabled="store.replayIndex <= 0"
            @click="store.setReplayFrame(0, {animate: false})"
          >
            <RotateCcw class="size-3.5" />
          </Button>

          <Button
            variant="secondary"
            size="icon"
            class="size-8 cursor-pointer"
            aria-label="Предыдущий шаг"
            :disabled="store.replayIndex <= 0"
            @click="store.stepReplay(-1)"
          >
            <ChevronLeft class="size-4" />
          </Button>

          <Button
            variant="default"
            size="icon"
            class="size-8 cursor-pointer"
            :aria-label="store.replayPlaying ? 'Пауза' : 'Воспроизвести'"
            @click="store.toggleReplayPlayback()"
          >
            <Pause v-if="store.replayPlaying" class="size-4" />
            <Play v-else class="size-4" />
          </Button>

          <Button
            variant="secondary"
            size="icon"
            class="size-8 cursor-pointer"
            aria-label="Следующий шаг"
            :disabled="store.replayIndex >= maxFrameIndex"
            @click="store.stepReplay(1)"
          >
            <ChevronRight class="size-4" />
          </Button>
        </div>

        <!-- Scrubber -->
        <input
          type="range"
          min="0"
          :max="maxFrameIndex"
          :value="store.replayIndex"
          aria-label="Шкала времени реплея"
          class="h-2 flex-1 min-w-0 cursor-pointer accent-primary bg-secondary rounded-lg"
          @input="onScrub"
        />

        <!-- Speed Selector -->
        <div
          class="flex items-center gap-0.5 rounded-lg border border-border bg-secondary/45 p-0.5 shrink-0"
        >
          <button
            v-for="spd in SPEEDS"
            :key="spd"
            type="button"
            class="h-7 rounded-md px-2 font-mono text-[11px] font-semibold tabular-nums transition-colors cursor-pointer"
            :class="
              store.replaySpeed === spd
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            "
            @click="store.setReplaySpeed(spd)"
          >
            {{ spd }}×
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
