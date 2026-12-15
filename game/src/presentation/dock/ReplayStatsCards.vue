<script setup lang="ts">
import {computed} from 'vue';
import {Map as MapIcon, Swords, TrendingUp} from 'lucide-vue-next';
import {computeSpectatorMetrics} from '@/domain/game/factionMetrics';
import {useGameStore} from '@/application/stores/useGameStore';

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
</script>

<template>
  <!-- 3 Separate Floating Nation Analytics Cards: Lands, Units, Income -->
  <div
    class="pointer-events-none mb-1.5 grid w-full max-w-[920px] grid-cols-3 gap-1.5 sm:gap-2.5"
  >
    <!-- Floating Card 1: Земли (Territory) -->
    <button
      type="button"
      class="pointer-events-auto flex flex-col justify-between gap-2 rounded-xl border border-border/80 bg-card/90 p-2 sm:p-2.5 text-left shadow-sm backdrop-blur-md transition-colors hover:border-border hover:bg-card cursor-pointer min-w-0"
      title="Территории государств · Нажмите для подробной таблицы"
      @click="store.showCountriesDialog = true"
    >
      <div class="flex items-center justify-between gap-1 text-xs font-medium text-muted-foreground">
        <span class="inline-flex items-center gap-1.5 min-w-0">
          <MapIcon class="size-3.5 text-sky-400 shrink-0" />
          <span class="truncate text-foreground/90">Земли</span>
        </span>
        <span
          v-if="topTerritoryBar"
          class="hidden sm:inline font-mono text-[11px] font-semibold tabular-nums text-muted-foreground shrink-0"
        >
          {{ topTerritoryBar.sharePct }}%
        </span>
      </div>

      <div
        class="flex h-9 sm:h-11 w-full items-end gap-1 rounded-md border border-border/40 bg-background/70 px-1.5 py-1"
        aria-label="Столбчатый график земель по государствам"
      >
        <div
          v-for="bar in metrics.territoryBars"
          :key="`r-land-${bar.factionId}`"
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

      <div
        class="hidden sm:flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10.5px] font-semibold tabular-nums text-muted-foreground"
      >
        <span
          v-for="bar in metrics.territoryBars"
          :key="`rl-land-${bar.factionId}`"
          class="inline-flex items-center gap-1"
          :title="`${bar.label}: ${bar.value} гекс.`"
        >
          <span
            class="inline-block size-2 rounded-xs shrink-0"
            :style="{backgroundColor: bar.colorHex}"
          />
          <span class="text-foreground/90">{{ bar.value }}</span>
        </span>
      </div>
    </button>

    <!-- Floating Card 2: Юниты (Units) -->
    <button
      type="button"
      class="pointer-events-auto flex flex-col justify-between gap-2 rounded-xl border border-border/80 bg-card/90 p-2 sm:p-2.5 text-left shadow-sm backdrop-blur-md transition-colors hover:border-border hover:bg-card cursor-pointer min-w-0"
      title="Юниты государств · Нажмите для подробной таблицы"
      @click="store.showCountriesDialog = true"
    >
      <div class="flex items-center justify-between gap-1 text-xs font-medium text-muted-foreground">
        <span class="inline-flex items-center gap-1.5 min-w-0">
          <Swords class="size-3.5 text-amber-300 shrink-0" />
          <span class="truncate text-foreground/90">Юниты</span>
        </span>
        <span
          class="hidden sm:inline font-mono text-[11px] font-semibold tabular-nums text-muted-foreground shrink-0"
        >
          {{ metrics.totalUnits }}
        </span>
      </div>

      <div
        v-if="metrics.totalUnits > 0"
        class="flex h-9 sm:h-11 w-full items-end gap-1 rounded-md border border-border/40 bg-background/70 px-1.5 py-1"
        aria-label="Столбчатый график юнитов по государствам"
      >
        <div
          v-for="bar in metrics.unitBars"
          :key="`r-unit-${bar.factionId}`"
          class="flex h-full flex-1 flex-col justify-end"
          :title="`${bar.label}: ${bar.value} юн. (${bar.sharePct}%)`"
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

      <div
        v-else
        class="flex h-9 sm:h-11 w-full items-center justify-center rounded-md border border-dashed border-border/60 bg-background/50 text-[11px] text-muted-foreground"
      >
        Нет юнитов
      </div>

      <div
        class="hidden sm:flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10.5px] font-semibold tabular-nums text-muted-foreground"
      >
        <span
          v-for="bar in metrics.unitBars"
          :key="`rl-unit-${bar.factionId}`"
          class="inline-flex items-center gap-1"
          :title="`${bar.label}: ${bar.value} юн.`"
        >
          <span
            class="inline-block size-2 rounded-xs shrink-0"
            :style="{backgroundColor: bar.colorHex}"
          />
          <span class="text-foreground/90">{{ bar.value }}</span>
        </span>
      </div>
    </button>

    <!-- Floating Card 3: Доход (Income) -->
    <button
      type="button"
      class="pointer-events-auto flex flex-col justify-between gap-2 rounded-xl border border-border/80 bg-card/90 p-2 sm:p-2.5 text-left shadow-sm backdrop-blur-md transition-colors hover:border-border hover:bg-card cursor-pointer min-w-0"
      title="Доход государств · Нажмите для подробной таблицы"
      @click="store.showCountriesDialog = true"
    >
      <div class="flex items-center justify-between gap-1 text-xs font-medium text-muted-foreground">
        <span class="inline-flex items-center gap-1.5 min-w-0">
          <TrendingUp class="size-3.5 text-emerald-400 shrink-0" />
          <span class="truncate text-foreground/90">Доход</span>
        </span>
        <span
          class="hidden sm:inline font-mono text-[11px] font-semibold tabular-nums text-muted-foreground shrink-0"
        >
          {{ metrics.livingCount }}/{{ metrics.totalFactions }}
        </span>
      </div>

      <div
        class="flex h-9 sm:h-11 w-full items-end gap-1 rounded-md border border-border/40 bg-background/70 px-1.5 py-1"
        aria-label="Столбчатый график дохода по государствам"
      >
        <div
          v-for="bar in metrics.incomeBars"
          :key="`r-inc-${bar.factionId}`"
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

      <div
        class="hidden sm:flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10.5px] font-semibold tabular-nums text-muted-foreground"
      >
        <span
          v-for="bar in metrics.incomeBars"
          :key="`rl-inc-${bar.factionId}`"
          class="inline-flex items-center gap-1"
          :title="bar.netIncome >= 0 ? `+${bar.netIncome}/ход` : `${bar.netIncome}/ход`"
        >
          <span
            class="inline-block size-2 rounded-xs shrink-0"
            :style="{backgroundColor: bar.colorHex}"
          />
          <span
            :class="
              bar.isNegative ? 'text-rose-400' : 'text-foreground/90'
            "
          >
            {{ bar.netIncome >= 0 ? `+${bar.netIncome}` : bar.netIncome }}
          </span>
        </span>
      </div>
    </button>
  </div>
</template>
