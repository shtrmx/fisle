<script setup lang="ts">
import {computed} from 'vue';
import {
  Box,
  Eye,
  Film,
  Globe2,
  LogOut,
  Map as MapIcon,
  Sparkles,
  Swords,
  TrendingUp,
  Users,
} from 'lucide-vue-next';
import {CameraMode} from '@/domain/game/types';
import {computeSpectatorMetrics} from '@/domain/game/factionMetrics';
import {useGameStore} from '@/application/stores/useGameStore';
import Tooltip from '@/components/ui/tooltip/Tooltip.vue';

const store = useGameStore();

const metrics = computed(() => {
  void store.boardVersion;
  const overrides: Record<number, string> = {};
  for (const [fIdStr, slot] of Object.entries(store.onlinePresenceByFaction)) {
    if (slot?.nickname) {
      overrides[Number(fIdStr)] = slot.nickname;
    }
  }
  return computeSpectatorMetrics(store.gameState, overrides);
});

const topTerritoryBar = computed(
  () => metrics.value.territoryBars[0] ?? null,
);

const canOpenReplay = computed(
  () => store.gameState.winner !== null && store.hasReplayFrames,
);

function onLeaveMatch(): void {
  if (store.isOnlineMode) {
    store.leaveOnlineGame();
  } else {
    store.exitCurrentMatch();
  }
}
</script>

<template>
  <div
    class="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-2.5 sm:px-5 pb-[max(0.65rem,env(safe-area-inset-bottom))] sm:pb-3"
  >
    <!-- Floating Controls Row Above Spectator Panel (Matches Gameplay DockUtilityBar) -->
    <div
      class="pointer-events-none mb-1.5 flex w-full max-w-[1060px] items-center justify-between gap-2"
    >
      <!-- Left Floating Cluster: Spectator Status + Players / Countries / Replay -->
      <div class="pointer-events-auto flex items-center gap-1.5 min-w-0">
        <div
          class="hidden md:flex h-9 items-center gap-2 rounded-xl border border-border/80 bg-card/90 px-3 text-xs shadow-sm backdrop-blur-md shrink-0"
        >
          <Eye class="size-3.5 text-primary shrink-0" />
          <span class="font-medium text-foreground whitespace-nowrap">
            {{ store.gameState.winner !== null ? 'Итоги' : 'Наблюдатель' }}
          </span>
          <span class="text-muted-foreground/70" aria-hidden="true">·</span>
          <span
            class="font-mono text-[11px] font-semibold tabular-nums text-muted-foreground whitespace-nowrap"
          >
            {{ metrics.livingCount }}/{{ metrics.totalFactions }}
          </span>
        </div>

        <div
          class="flex items-center gap-1 rounded-xl border border-border/80 bg-card/90 p-1 shadow-sm backdrop-blur-md"
        >
          <Tooltip>
            <template #trigger>
              <button
                type="button"
                class="flex h-7 sm:h-8 items-center gap-1.5 rounded-lg px-2 sm:px-2.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
                aria-label="Игроки и партия"
                @click="store.showMatchOverviewDialog = true"
              >
                <Users class="size-3.5 text-primary shrink-0" />
                <span class="hidden sm:inline">Игроки</span>
              </button>
            </template>
            <span>Игроки и обзор партии</span>
          </Tooltip>

          <Tooltip>
            <template #trigger>
              <button
                type="button"
                class="flex h-7 sm:h-8 items-center gap-1.5 rounded-lg px-2 sm:px-2.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
                aria-label="Статистика стран"
                @click="store.showCountriesDialog = true"
              >
                <Globe2 class="size-3.5 text-primary shrink-0" />
                <span class="hidden sm:inline">Страны</span>
              </button>
            </template>
            <span>Подробная статистика стран</span>
          </Tooltip>

          <Tooltip v-if="canOpenReplay">
            <template #trigger>
              <button
                type="button"
                class="flex h-7 sm:h-8 items-center gap-1.5 rounded-lg bg-secondary/80 px-2 sm:px-2.5 text-xs font-medium text-foreground hover:bg-accent transition-colors cursor-pointer"
                aria-label="Смотреть реплей партии"
                @click="store.openReplay()"
              >
                <Film class="size-3.5 text-primary shrink-0" />
                <span>Реплей</span>
              </button>
            </template>
            <span>Открыть запись партии</span>
          </Tooltip>
        </div>
      </div>

      <!-- Right Floating Cluster: Camera Switcher (Auto / 2D / 3D) + Exit to Menu -->
      <div class="pointer-events-auto flex items-center gap-1.5 shrink-0">
        <!-- Mobile Camera Cycle Button (< sm) -->
        <button
          type="button"
          class="flex sm:hidden h-9 items-center justify-center gap-1 rounded-xl border border-border/80 bg-card/90 px-2.5 text-foreground shadow-sm backdrop-blur-md active:scale-95 transition-transform cursor-pointer"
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

        <!-- Desktop Segmented Camera Switcher (sm+) -->
        <div
          class="hidden sm:flex items-center gap-0.5 rounded-xl border border-border/80 bg-card/90 p-1 shadow-sm backdrop-blur-md"
        >
          <Tooltip>
            <template #trigger>
              <button
                type="button"
                class="flex size-8 items-center justify-center rounded-lg transition-colors cursor-pointer"
                :class="
                  store.cameraMode === CameraMode.AUTO
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                "
                aria-label="Авторежим камеры"
                @click="store.setCameraMode(CameraMode.AUTO)"
              >
                <Sparkles class="size-3.5" />
              </button>
            </template>
            <span>Авто (2D → 3D)</span>
          </Tooltip>

          <Tooltip>
            <template #trigger>
              <button
                type="button"
                class="flex size-8 items-center justify-center rounded-lg transition-colors cursor-pointer"
                :class="
                  store.cameraMode === CameraMode.TOP_2D
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                "
                aria-label="Вид 2D сверху"
                @click="store.setCameraMode(CameraMode.TOP_2D)"
              >
                <MapIcon class="size-3.5" />
              </button>
            </template>
            <span>2D вид сверху</span>
          </Tooltip>

          <Tooltip>
            <template #trigger>
              <button
                type="button"
                class="flex size-8 items-center justify-center rounded-lg transition-colors cursor-pointer"
                :class="
                  store.cameraMode === CameraMode.ORTHO_3D
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                "
                aria-label="3D ортографический вид"
                @click="store.setCameraMode(CameraMode.ORTHO_3D)"
              >
                <Box class="size-3.5" />
              </button>
            </template>
            <span>3D ортографический вид</span>
          </Tooltip>
        </div>

        <Tooltip>
          <template #trigger>
            <button
              type="button"
              class="flex h-9 sm:h-10 items-center gap-1.5 rounded-xl border border-border/80 bg-card/90 px-2.5 sm:px-3 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground shadow-sm backdrop-blur-md transition-colors cursor-pointer"
              aria-label="Выйти в главное меню"
              @click="onLeaveMatch"
            >
              <LogOut class="size-3.5 shrink-0" />
              <span class="hidden sm:inline">В меню</span>
            </button>
          </template>
          <span>Выйти в главное меню</span>
        </Tooltip>
      </div>
    </div>

    <!-- Bottom Analytics Dock: All 3 Country Charts as Vertical Column Bar Charts -->
    <div
      class="pointer-events-auto w-full max-w-[1060px] rounded-2xl border border-border/80 bg-card/92 p-2.5 sm:px-4 sm:py-3 shadow-sm backdrop-blur-md"
    >
      <button
        type="button"
        class="grid w-full grid-cols-3 gap-2.5 sm:gap-4 text-left cursor-pointer group"
        title="Открыть подробную статистику стран"
        @click="store.showCountriesDialog = true"
      >
        <!-- 1. Income / Earnings Column Bar Chart (Strictly Color-Coded Only) -->
        <div
          class="flex flex-col justify-between gap-2 rounded-xl border border-border/60 bg-muted/40 p-2 sm:p-2.5 transition-colors group-hover:border-border min-w-0"
        >
          <div class="flex items-center justify-between gap-1 text-xs font-medium text-muted-foreground">
            <span class="inline-flex items-center gap-1.5 min-w-0">
              <TrendingUp class="size-3.5 text-emerald-400 shrink-0" />
              <span class="truncate">Доход</span>
            </span>
          </div>

          <div
            class="flex h-9 sm:h-10 w-full items-end gap-1 rounded-md border border-border/40 bg-background/70 px-1.5 py-1"
            aria-label="Столбчатый график дохода по странам"
          >
            <div
              v-for="bar in metrics.incomeBars"
              :key="`inc-${bar.factionId}`"
              class="flex h-full flex-1 flex-col justify-end"
              :title="bar.netIncome >= 0 ? `+${bar.netIncome}` : String(bar.netIncome)"
            >
              <div
                class="w-full rounded-xs transition-all duration-300"
                :class="bar.isNegative ? 'opacity-55 ring-1 ring-rose-400/70' : ''"
                :style="{
                  height: `${bar.heightPct}%`,
                  backgroundColor: bar.colorHex,
                }"
              />
            </div>
          </div>
        </div>

        <!-- 2. Territory Ownership Column Bar Chart -->
        <div
          class="flex flex-col justify-between gap-2 rounded-xl border border-border/60 bg-muted/40 p-2 sm:p-2.5 transition-colors group-hover:border-border min-w-0"
        >
          <div class="flex items-center justify-between gap-1 text-xs font-medium text-muted-foreground">
            <span class="inline-flex items-center gap-1.5 min-w-0">
              <MapIcon class="size-3.5 text-sky-400 shrink-0" />
              <span class="truncate">Земли</span>
            </span>
            <span
              v-if="topTerritoryBar"
              class="hidden sm:inline font-mono text-[11px] font-semibold tabular-nums text-foreground shrink-0"
            >
              {{ topTerritoryBar.sharePct }}%
            </span>
          </div>

          <div
            class="flex h-9 sm:h-10 w-full items-end gap-1 rounded-md border border-border/40 bg-background/70 px-1.5 py-1"
            aria-label="Столбчатый график территорий по странам"
          >
            <div
              v-for="bar in metrics.territoryBars"
              :key="`land-${bar.factionId}`"
              class="flex h-full flex-1 flex-col justify-end"
              :title="`${bar.label}: ${bar.value} гекс. (${bar.sharePct}%)`"
            >
              <div
                class="w-full rounded-xs transition-all duration-300"
                :style="{
                  height: `${bar.heightPct}%`,
                  backgroundColor: bar.colorHex,
                }"
              />
            </div>
          </div>
        </div>

        <!-- 3. Army Strength Column Bar Chart -->
        <div
          class="flex flex-col justify-between gap-2 rounded-xl border border-border/60 bg-muted/40 p-2 sm:p-2.5 transition-colors group-hover:border-border min-w-0"
        >
          <div class="flex items-center justify-between gap-1 text-xs font-medium text-muted-foreground">
            <span class="inline-flex items-center gap-1.5 min-w-0">
              <Swords class="size-3.5 text-amber-300 shrink-0" />
              <span class="truncate">Армия</span>
            </span>
            <span
              class="hidden sm:inline font-mono text-[11px] font-semibold tabular-nums text-foreground shrink-0"
            >
              {{ metrics.totalArmyPower }}
            </span>
          </div>

          <div
            class="flex h-9 sm:h-10 w-full items-end gap-1 rounded-md border border-border/40 bg-background/70 px-1.5 py-1"
            aria-label="Столбчатый график армии по странам"
          >
            <div
              v-for="bar in metrics.armyBars"
              :key="`army-${bar.factionId}`"
              class="flex h-full flex-1 flex-col justify-end"
              :title="`${bar.label}: мощь ${bar.value} (${bar.sharePct}%)`"
            >
              <div
                class="w-full rounded-xs transition-all duration-300"
                :class="bar.value === 0 ? 'opacity-25' : ''"
                :style="{
                  height: `${bar.heightPct}%`,
                  backgroundColor: bar.colorHex,
                }"
              />
            </div>
          </div>
        </div>
      </button>
    </div>
  </div>
</template>
