<script setup lang="ts">
import {computed, ref} from 'vue';
import {
  Coins,
  HelpCircle,
  Map as MapIcon,
  Skull,
  Swords,
  TrendingUp,
} from 'lucide-vue-next';
import {
  DiplomaticRelation,
  FactionId,
} from '@/domain/game/types';
import {computeFactionArmyStats} from '@/domain/game/factionMetrics';
import {useGameStore} from '@/application/stores/useGameStore';
import ModalDialog from '@/components/ui/dialog/ModalDialog.vue';

type StatMetric = 'income' | 'territory' | 'army';

const store = useGameStore();
const activeMetric = ref<StatMetric>('income');

const NON_FRIEND_BAR_COLOR = '#64748b';

function selectMetric(metric: StatMetric): void {
  activeMetric.value = metric;
}

const isFullRevealMode = computed(
  () => store.isViewerEliminated || store.gameState.winner !== null,
);

function isRevealedCountry(
  fId: FactionId,
  rel: DiplomaticRelation,
): boolean {
  if (isFullRevealMode.value) return true;
  if (fId === store.viewerFactionId) return true;
  if (!store.gameState.config.diplomacyEnabled) return false;
  return rel === DiplomaticRelation.FRIEND;
}

const armyPowerByFaction = computed<Record<number, number>>(() => {
  if (!store.showCountriesDialog) return {};
  void store.boardVersion;
  return computeFactionArmyStats(store.gameState).powerByFaction;
});

const enrichedLeaderboard = computed(() => {
  if (!store.showCountriesDialog) return [];
  void store.boardVersion;
  const armyMap = armyPowerByFaction.value;
  return store.factionLeaderboard.map((entry) => ({
    ...entry,
    armyPower: entry.isEliminated ? 0 : (armyMap[entry.id] ?? 0),
  }));
});

const totalLivingLand = computed(() => {
  let sum = 0;
  for (const entry of enrichedLeaderboard.value) {
    if (!entry.isEliminated) sum += entry.hexCount;
  }
  return Math.max(1, sum);
});

const livingCount = computed(
  () => enrichedLeaderboard.value.filter((e) => !e.isEliminated).length,
);

const orderedCountries = computed(() => {
  if (!store.showCountriesDialog) return [];
  // When spectating / after surrender, sort living leaders first so charts are immediately legible
  if (isFullRevealMode.value) {
    return [...enrichedLeaderboard.value].sort((a, b) => {
      if (a.isEliminated !== b.isEliminated) return a.isEliminated ? 1 : -1;
      return b.hexCount - a.hexCount;
    });
  }
  const byId = new Map(enrichedLeaderboard.value.map((e) => [e.id, e]));
  const result = [];
  const seen = new Set<FactionId>();
  for (const id of store.countryStatsOrder) {
    const item = byId.get(id);
    if (item) {
      result.push(item);
      seen.add(id);
    }
  }
  for (const item of enrichedLeaderboard.value) {
    if (!seen.has(item.id)) {
      result.push(item);
    }
  }
  return result;
});

function displayCountryName(
  entry: (typeof enrichedLeaderboard.value)[number],
): string {
  const nick = entry.onlineSlot?.nickname;
  if (entry.id === store.viewerFactionId) {
    return isFullRevealMode.value ? `${entry.name} (Вы)` : 'Вы';
  }
  return nick ?? entry.name;
}

const viewerEntry = computed(() =>
  enrichedLeaderboard.value.find((c) => c.id === store.viewerFactionId),
);

function getViewerRank(metric: StatMetric): number | null {
  const viewer = viewerEntry.value;
  if (!viewer || viewer.isEliminated) return null;
  const living = enrichedLeaderboard.value.filter((e) => !e.isEliminated);
  const valOf = (e: (typeof living)[number]) =>
    metric === 'income'
      ? e.totalNetIncome
      : metric === 'territory'
        ? e.hexCount
        : e.armyPower;
  const myVal = valOf(viewer);
  let better = 0;
  for (const other of living) {
    if (valOf(other) > myVal) better++;
  }
  return better + 1;
}

const viewerIncomeRank = computed(() => getViewerRank('income'));
const viewerLandRank = computed(() => getViewerRank('territory'));
const viewerArmyRank = computed(() => getViewerRank('army'));

const viewerLandShare = computed(() => {
  if (!viewerEntry.value || viewerEntry.value.isEliminated) return 0;
  return Math.round((viewerEntry.value.hexCount / totalLivingLand.value) * 100);
});

function metricValue(
  entry: (typeof enrichedLeaderboard.value)[number],
): number {
  if (entry.isEliminated) return 0;
  if (activeMetric.value === 'territory') return entry.hexCount;
  if (activeMetric.value === 'army') return entry.armyPower;
  return entry.totalNetIncome;
}

const maxPositiveValue = computed(() => {
  let maxVal = activeMetric.value === 'income' ? 10 : 6;
  for (const entry of orderedCountries.value) {
    const val = metricValue(entry);
    if (!entry.isEliminated && val > maxVal) {
      maxVal = val;
    }
  }
  return maxVal;
});

const maxNegativeValue = computed(() => {
  if (activeMetric.value !== 'income') return 0;
  let maxNeg = 0;
  for (const entry of orderedCountries.value) {
    if (!entry.isEliminated && entry.totalNetIncome < 0) {
      maxNeg = Math.max(maxNeg, Math.abs(entry.totalNetIncome));
    }
  }
  return maxNeg;
});

const hasNegative = computed(() => maxNegativeValue.value > 0);

function isColoredCountry(
  fId: FactionId,
  rel: DiplomaticRelation,
  isEliminated: boolean,
): boolean {
  if (isEliminated) return false;
  return isRevealedCountry(fId, rel);
}

function barColor(
  fId: FactionId,
  rel: DiplomaticRelation,
  tileHex: string,
  isEliminated: boolean,
): string {
  return isColoredCountry(fId, rel, isEliminated)
    ? tileHex
    : NON_FRIEND_BAR_COLOR;
}

function positiveBarHeightPercent(val: number, isEliminated: boolean): number {
  if (isEliminated || val <= 0) return 0;
  return Math.max(8, Math.round((val / maxPositiveValue.value) * 100));
}

function negativeBarHeightPercent(val: number, isEliminated: boolean): number {
  if (isEliminated || val >= 0 || maxNegativeValue.value <= 0) return 0;
  return Math.max(
    14,
    Math.round((Math.abs(val) / maxNegativeValue.value) * 100),
  );
}

function formatMetricLabel(val: number, isEliminated: boolean): string {
  if (isEliminated) return '—';
  if (activeMetric.value === 'income') {
    return val > 0 ? `+${val}` : String(val);
  }
  return String(val);
}

const chartHeading = computed(() => {
  if (activeMetric.value === 'territory') return 'Территория (гексы)';
  if (activeMetric.value === 'army') return 'Боевая мощь армии';
  return 'Чистый доход за ход';
});
</script>

<template>
  <ModalDialog
    :open="store.showCountriesDialog"
    title="Статистика стран"
    content-class="w-[min(95vw,620px)] max-h-[88vh] overflow-y-auto"
    @update:open="(val) => (store.showCountriesDialog = val)"
  >
    <div class="space-y-4">
      <!-- Viewer's Own Empire Summary Grid -->
      <div
        v-if="viewerEntry"
        class="rounded-xl border border-border bg-secondary/35 p-3 space-y-2.5"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span
              class="inline-block size-3.5 shrink-0 rounded-xs border border-white/25"
              :style="{backgroundColor: viewerEntry.palette.tileHex}"
            />
            <span class="font-display text-sm font-bold text-foreground truncate">
              {{ viewerEntry.name }}
            </span>
          </div>
          <span class="font-mono text-[11px] tabular-nums text-muted-foreground shrink-0">
            Ход {{ store.gameState.turn }} · {{ livingCount }}/{{
              orderedCountries.length
            }} держ.
          </span>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div class="rounded-lg border border-border/70 bg-background/60 px-2.5 py-2">
            <div class="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Coins class="size-3 text-primary" />
              <span>Казна</span>
            </div>
            <div class="mt-0.5 font-mono text-base font-bold tabular-nums text-foreground">
              {{ viewerEntry.totalMoney }}
            </div>
          </div>

          <div class="rounded-lg border border-border/70 bg-background/60 px-2.5 py-2">
            <div class="flex items-center justify-between text-[10px] text-muted-foreground">
              <span class="inline-flex items-center gap-1">
                <TrendingUp class="size-3 text-emerald-400" />
                Доход
              </span>
              <span v-if="viewerIncomeRank" class="font-mono text-primary">
                #{{ viewerIncomeRank }}
              </span>
            </div>
            <div
              class="mt-0.5 font-mono text-base font-bold tabular-nums"
              :class="
                viewerEntry.totalNetIncome >= 0
                  ? 'text-emerald-400'
                  : 'text-rose-400'
              "
            >
              {{
                viewerEntry.totalNetIncome >= 0
                  ? `+${viewerEntry.totalNetIncome}`
                  : viewerEntry.totalNetIncome
              }}
            </div>
          </div>

          <div class="rounded-lg border border-border/70 bg-background/60 px-2.5 py-2">
            <div class="flex items-center justify-between text-[10px] text-muted-foreground">
              <span class="inline-flex items-center gap-1">
                <MapIcon class="size-3 text-sky-400" />
                Земли
              </span>
              <span v-if="viewerLandRank" class="font-mono text-primary">
                #{{ viewerLandRank }}
              </span>
            </div>
            <div class="mt-0.5 flex items-baseline gap-1 font-mono tabular-nums">
              <span class="text-base font-bold text-foreground">
                {{ viewerEntry.hexCount }}
              </span>
              <span class="text-[11px] text-muted-foreground">
                {{ viewerLandShare }}%
              </span>
            </div>
          </div>

          <div class="rounded-lg border border-border/70 bg-background/60 px-2.5 py-2">
            <div class="flex items-center justify-between text-[10px] text-muted-foreground">
              <span class="inline-flex items-center gap-1">
                <Swords class="size-3 text-amber-300" />
                Армия
              </span>
              <span v-if="viewerArmyRank" class="font-mono text-primary">
                #{{ viewerArmyRank }}
              </span>
            </div>
            <div class="mt-0.5 font-mono text-base font-bold tabular-nums text-foreground">
              {{ viewerEntry.armyPower }}
            </div>
          </div>
        </div>
      </div>

      <!-- Segmented Metric Switcher -->
      <div
        role="tablist"
        class="grid w-full grid-cols-3 gap-1 rounded-lg border border-border bg-secondary/45 p-1"
      >
        <button
          type="button"
          role="tab"
          data-gamepad-tab
          :aria-selected="activeMetric === 'income'"
          class="flex h-8 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-semibold transition-colors cursor-pointer"
          :class="
            activeMetric === 'income'
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          "
          @click="selectMetric('income')"
        >
          <TrendingUp class="size-3.5 shrink-0" />
          <span>Доход</span>
        </button>

        <button
          type="button"
          role="tab"
          data-gamepad-tab
          :aria-selected="activeMetric === 'territory'"
          class="flex h-8 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-semibold transition-colors cursor-pointer"
          :class="
            activeMetric === 'territory'
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          "
          @click="selectMetric('territory')"
        >
          <MapIcon class="size-3.5 shrink-0" />
          <span>Земли</span>
        </button>

        <button
          type="button"
          role="tab"
          data-gamepad-tab
          :aria-selected="activeMetric === 'army'"
          class="flex h-8 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-semibold transition-colors cursor-pointer"
          :class="
            activeMetric === 'army'
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          "
          @click="selectMetric('army')"
        >
          <Swords class="size-3.5 shrink-0" />
          <span>Армия</span>
        </button>
      </div>

      <!-- Bar Chart -->
      <div
        class="rounded-xl border border-border bg-secondary/35 p-3.5 sm:p-4 space-y-2.5"
      >
        <div class="text-[11px] font-medium text-muted-foreground">
          {{ chartHeading }}
        </div>

        <!-- Scrollable container for up to 10 countries -->
        <div class="overflow-x-auto pb-1 no-scrollbar">
          <div
            class="flex flex-col"
            :style="{
              minWidth:
                orderedCountries.length > 6
                  ? `${orderedCountries.length * 56}px`
                  : '100%',
            }"
          >
            <!-- Positive Section -->
            <div
              class="grid items-end gap-2 px-1"
              :class="hasNegative ? 'h-36' : 'h-44'"
              :style="{
                gridTemplateColumns: `repeat(${Math.max(1, orderedCountries.length)}, minmax(0, 1fr))`,
              }"
            >
              <div
                v-for="entry in orderedCountries"
                :key="`pos-${entry.id}`"
                class="flex h-full flex-col items-center justify-end gap-1"
              >
                <span
                  v-if="metricValue(entry) >= 0 || entry.isEliminated"
                  class="font-mono text-[11px] font-bold tabular-nums leading-none"
                  :class="
                    entry.isEliminated
                      ? 'text-muted-foreground/50'
                      : isColoredCountry(
                            entry.id,
                            entry.relationToViewer,
                            entry.isEliminated,
                          )
                        ? 'text-foreground'
                        : 'text-muted-foreground'
                  "
                >
                  {{ formatMetricLabel(metricValue(entry), entry.isEliminated) }}
                </span>

                <div class="flex w-full flex-1 items-end justify-center">
                  <div
                    v-if="!entry.isEliminated && metricValue(entry) > 0"
                    class="w-full max-w-[38px] rounded-t-md border border-white/15 transition-all duration-300"
                    :style="{
                      height: `${positiveBarHeightPercent(metricValue(entry), entry.isEliminated)}%`,
                      backgroundColor: barColor(
                        entry.id,
                        entry.relationToViewer,
                        entry.palette.tileHex,
                        entry.isEliminated,
                      ),
                    }"
                  />
                  <div
                    v-else-if="!entry.isEliminated && metricValue(entry) === 0"
                    class="h-1 w-full max-w-[38px] rounded-t bg-muted-foreground/35"
                  />
                </div>
              </div>
            </div>

            <!-- Baseline -->
            <div class="h-px w-full bg-border" />

            <!-- Negative Section (Income only when any country has negative income) -->
            <div
              v-if="hasNegative"
              class="grid h-20 items-start gap-2 px-1"
              :style="{
                gridTemplateColumns: `repeat(${Math.max(1, orderedCountries.length)}, minmax(0, 1fr))`,
              }"
            >
              <div
                v-for="entry in orderedCountries"
                :key="`neg-${entry.id}`"
                class="flex h-full flex-col items-center justify-start gap-1"
              >
                <div class="flex w-full flex-1 items-start justify-center">
                  <div
                    v-if="!entry.isEliminated && entry.totalNetIncome < 0"
                    class="w-full max-w-[38px] rounded-b-md border border-white/15 transition-all duration-300 opacity-85"
                    :style="{
                      height: `${negativeBarHeightPercent(entry.totalNetIncome, entry.isEliminated)}%`,
                      backgroundColor: barColor(
                        entry.id,
                        entry.relationToViewer,
                        entry.palette.tileHex,
                        entry.isEliminated,
                      ),
                    }"
                  />
                </div>
                <span
                  v-if="!entry.isEliminated && entry.totalNetIncome < 0"
                  class="font-mono text-[11px] font-bold tabular-nums leading-none text-rose-400"
                >
                  {{ entry.totalNetIncome }}
                </span>
              </div>
            </div>

            <!-- Country Labels Under Bars -->
            <div
              class="mt-2 grid gap-2 px-1"
              :style="{
                gridTemplateColumns: `repeat(${Math.max(1, orderedCountries.length)}, minmax(0, 1fr))`,
              }"
            >
              <div
                v-for="entry in orderedCountries"
                :key="`lbl-${entry.id}`"
                class="flex flex-col items-center gap-1 min-w-0"
              >
                <template v-if="entry.isEliminated">
                  <div class="flex items-center gap-1">
                    <span
                      v-if="isRevealedCountry(entry.id, entry.relationToViewer)"
                      class="inline-block size-2.5 shrink-0 rounded-xs border border-white/20 opacity-60"
                      :style="{backgroundColor: entry.palette.tileHex}"
                    />
                    <Skull class="size-3.5 text-muted-foreground/55" />
                  </div>
                  <span
                    class="max-w-full truncate text-[10px] text-muted-foreground/70 line-through"
                    :title="displayCountryName(entry)"
                  >
                    {{
                      isRevealedCountry(entry.id, entry.relationToViewer)
                        ? displayCountryName(entry)
                        : '???'
                    }}
                  </span>
                </template>

                <template
                  v-else-if="
                    isRevealedCountry(entry.id, entry.relationToViewer)
                  "
                >
                  <span
                    class="inline-block size-3 shrink-0 rounded-xs border border-white/25"
                    :style="{backgroundColor: entry.palette.tileHex}"
                  />
                  <span
                    class="max-w-full truncate text-[11px] font-semibold leading-tight text-center"
                    :class="
                      entry.id === store.viewerFactionId
                        ? 'text-primary'
                        : 'text-foreground'
                    "
                    :title="displayCountryName(entry)"
                  >
                    {{ displayCountryName(entry) }}
                  </span>
                  <span
                    v-if="isFullRevealMode && entry.id !== store.viewerFactionId"
                    class="text-[9.5px] leading-none text-muted-foreground/80"
                  >
                    {{ entry.isHuman ? 'Игрок' : 'ИИ' }}
                  </span>
                </template>

                <template v-else>
                  <HelpCircle class="size-3.5 text-muted-foreground/70" />
                  <span
                    class="text-[11px] font-medium leading-tight text-muted-foreground/75"
                  >
                    ???
                  </span>
                </template>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </ModalDialog>
</template>
