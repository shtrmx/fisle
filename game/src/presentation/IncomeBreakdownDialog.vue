<script setup lang="ts">
import {computed, ref, watch} from 'vue';
import {
  ArrowRightLeft,
  Ban,
  Coins,
  Handshake,
  Trees,
  TrendingDown,
  TrendingUp,
} from 'lucide-vue-next';
import {FACTION_PALETTES} from '@/domain/game/rules';
import {useGameStore} from '@/application/stores/useGameStore';
import ModalDialog from '@/components/ui/dialog/ModalDialog.vue';
import {Button} from '@/components/ui/button';
import Separator from '@/components/ui/separator/Separator.vue';
import Slider from '@/components/ui/slider/Slider.vue';

const store = useGameStore();
const breakdown = computed(() => store.selectedProvinceBreakdown);
const confirmCancelId = ref<number | null>(null);

const targetProvinceId = ref<string | null>(null);
const transferAmount = ref<number>(0);

const ownProvinces = computed(() => {
  void store.boardVersion;
  return store.activeFactionProvinces;
});

const otherProvinces = computed(() => {
  const currentId = store.selectedProvince?.id ?? null;
  return ownProvinces.value.filter((p) => p.id !== currentId);
});

const provinceIndexById = computed<Record<string, number>>(() => {
  const map: Record<string, number> = {};
  ownProvinces.value.forEach((p, idx) => {
    map[p.id] = idx + 1;
  });
  return map;
});

const maxTransferAmount = computed(() =>
  Math.max(0, Math.floor(store.selectedProvince?.money ?? 0)),
);

const selectedTargetProvince = computed(
  () =>
    otherProvinces.value.find((p) => p.id === targetProvinceId.value) ??
    otherProvinces.value[0] ??
    null,
);

const canTransferMoney = computed(
  () =>
    store.isHumanTurn &&
    Boolean(store.selectedProvince) &&
    Boolean(selectedTargetProvince.value) &&
    transferAmount.value > 0 &&
    transferAmount.value <= maxTransferAmount.value,
);

function syncTransferDefaults(): void {
  const others = otherProvinces.value;
  if (others.length === 0) {
    targetProvinceId.value = null;
    transferAmount.value = 0;
    return;
  }
  if (!others.some((p) => p.id === targetProvinceId.value)) {
    // Prefer an endangered province if one exists, otherwise the first sibling
    const endangered = others.find((p) => p.money + p.netIncome < 0);
    targetProvinceId.value = (endangered ?? others[0]).id;
  }
  const max = maxTransferAmount.value;
  if (max <= 0) {
    transferAmount.value = 0;
  } else if (transferAmount.value <= 0 || transferAmount.value > max) {
    transferAmount.value = Math.max(1, Math.min(max, Math.round(max / 2)));
  }
}

watch(
  () => [
    store.showIncomeDialog,
    store.selectedProvince?.id,
    maxTransferAmount.value,
    otherProvinces.value.length,
  ],
  ([isOpen]) => {
    if (!isOpen) {
      confirmCancelId.value = null;
      return;
    }
    syncTransferDefaults();
  },
  {immediate: true},
);

const canBreakTreaty = computed(
  () =>
    store.gameState.winner === null &&
    !store.isViewerEliminated &&
    (!store.isOnlineMode ||
      (store.roomStatus === 'PLAYING' && !store.isRoomPaused)),
);

const activeSubsidyRows = computed(() => {
  const subs = store.viewerActiveSubsidies;
  const rows: Array<{
    id: number;
    direction: 'incoming' | 'outgoing';
    partnerName: string;
    partnerColor: string;
    amountPerTurn: number;
    turnsRemaining: number;
  }> = [];

  for (const sub of subs.incoming) {
    rows.push({
      id: sub.id,
      direction: 'incoming',
      partnerName:
        store.gameState.factions[sub.fromFaction]?.name ??
        FACTION_PALETTES[sub.fromFaction]?.name ??
        'Держава',
      partnerColor: FACTION_PALETTES[sub.fromFaction]?.tileHex ?? '#94a3b8',
      amountPerTurn: sub.amountPerTurn,
      turnsRemaining: sub.turnsRemaining,
    });
  }

  for (const sub of subs.outgoing) {
    rows.push({
      id: sub.id,
      direction: 'outgoing',
      partnerName:
        store.gameState.factions[sub.toFaction]?.name ??
        FACTION_PALETTES[sub.toFaction]?.name ??
        'Держава',
      partnerColor: FACTION_PALETTES[sub.toFaction]?.tileHex ?? '#94a3b8',
      amountPerTurn: sub.amountPerTurn,
      turnsRemaining: sub.turnsRemaining,
    });
  }

  return rows;
});

function selectSourceProvince(provinceId: string): void {
  store.selectedProvinceId = provinceId;
  syncTransferDefaults();
}

function setTransferFraction(fraction: number): void {
  const max = maxTransferAmount.value;
  if (max <= 0) {
    transferAmount.value = 0;
    return;
  }
  transferAmount.value = Math.max(1, Math.min(max, Math.round(max * fraction)));
}

function handleTransferMoney(): void {
  if (
    !canTransferMoney.value ||
    !store.selectedProvince ||
    !selectedTargetProvince.value
  ) {
    return;
  }
  store.transferMoneyBetweenProvinces(
    store.selectedProvince.id,
    selectedTargetProvince.value.id,
    transferAmount.value,
  );
  syncTransferDefaults();
}

function handleConfirmCancel(subsidyId: number): void {
  confirmCancelId.value = null;
  store.cancelSubsidy(subsidyId);
}
</script>

<template>
  <ModalDialog
    :open="store.showIncomeDialog"
    title="Экономика"
    content-class="w-[min(94vw,540px)] max-h-[88vh] overflow-y-auto"
    @update:open="(val) => (store.showIncomeDialog = val)"
  >
    <div v-if="breakdown" class="space-y-4">
      <!-- Province Switcher when player owns 2+ provinces -->
      <div v-if="ownProvinces.length >= 2" class="space-y-1.5">
        <div class="text-[11px] font-medium text-muted-foreground">
          Провинции ({{ ownProvinces.length }})
        </div>
        <div class="flex flex-wrap gap-1.5">
          <Button
            v-for="prov in ownProvinces"
            :key="prov.id"
            :variant="
              store.selectedProvince?.id === prov.id ? 'default' : 'outline'
            "
            size="sm"
            class="h-7 gap-1.5 px-2.5 text-xs font-mono tabular-nums"
            @click="selectSourceProvince(prov.id)"
          >
            <span class="font-sans font-semibold">
              #{{ provinceIndexById[prov.id] }}
            </span>
            <span>{{ prov.money }} з.</span>
            <span
              class="text-[10px]"
              :class="
                store.selectedProvince?.id === prov.id
                  ? 'opacity-85'
                  : prov.money + prov.netIncome < 0
                    ? 'text-rose-400'
                    : prov.netIncome >= 0
                      ? 'text-emerald-400'
                      : 'text-rose-300'
              "
            >
              ({{ prov.netIncome >= 0 ? `+${prov.netIncome}` : prov.netIncome }})
            </span>
          </Button>
        </div>
      </div>

      <!-- Top Summary KPIs -->
      <div class="grid grid-cols-3 gap-2">
        <div class="rounded-lg border border-border bg-secondary/50 p-2.5">
          <div class="text-[11px] text-muted-foreground">В казне</div>
          <div class="mt-0.5 flex items-center gap-1 font-mono text-base font-bold text-primary tabular-nums">
            <Coins class="size-4" />
            {{ breakdown.money }}
          </div>
        </div>
        <div class="rounded-lg border border-border bg-secondary/50 p-2.5">
          <div class="text-[11px] text-muted-foreground">Баланс / ход</div>
          <div
            class="mt-0.5 font-mono text-base font-bold tabular-nums"
            :class="
              breakdown.netIncome >= 0 ? 'text-emerald-400' : 'text-rose-400'
            "
          >
            {{
              breakdown.netIncome >= 0
                ? `+${breakdown.netIncome}`
                : breakdown.netIncome
            }}
          </div>
        </div>
        <div class="rounded-lg border border-border bg-secondary/50 p-2.5">
          <div class="text-[11px] text-muted-foreground">Следующий ход</div>
          <div
            class="mt-0.5 font-mono text-base font-bold tabular-nums"
            :class="
              breakdown.projectedMoney >= 0 ? 'text-foreground' : 'text-rose-400'
            "
          >
            {{ breakdown.projectedMoney }}
            <span
              v-if="breakdown.projectedMoney < 0"
              class="text-[10px] font-normal text-rose-300"
            >
              (банкрот!)
            </span>
          </div>
        </div>
      </div>

      <!-- Inter-Province Gold Transfer (shown when player has 2+ provinces) -->
      <div
        v-if="otherProvinces.length > 0 && store.selectedProvince"
        class="space-y-2.5 rounded-lg border border-border bg-secondary/35 p-3"
      >
        <div class="flex items-center justify-between text-xs font-semibold text-foreground">
          <span class="flex items-center gap-1.5">
            <ArrowRightLeft class="size-3.5 text-primary" />
            Перевод между провинциями
          </span>
          <span class="font-mono text-[11px] text-muted-foreground tabular-nums">
            Из #{{ provinceIndexById[store.selectedProvince.id] }} ({{ maxTransferAmount }} з.)
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          <button
            v-for="prov in otherProvinces"
            :key="prov.id"
            type="button"
            class="flex items-center justify-between rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer"
            :class="
              selectedTargetProvince?.id === prov.id
                ? 'border-primary bg-primary/15 text-foreground'
                : 'border-border/70 bg-background/40 text-muted-foreground hover:bg-secondary/60'
            "
            @click="targetProvinceId = prov.id"
          >
            <span class="font-medium text-foreground">
              Провинция #{{ provinceIndexById[prov.id] }}
              <span class="text-[11px] text-muted-foreground">
                ({{ prov.hexKeys.length }} г.)
              </span>
            </span>
            <span class="font-mono text-[11px] tabular-nums">
              <span class="text-primary">{{ prov.money }}</span>
              <span
                class="ml-1"
                :class="
                  prov.money + prov.netIncome < 0
                    ? 'text-rose-400 font-semibold'
                    : prov.netIncome >= 0
                      ? 'text-emerald-400'
                      : 'text-rose-300'
                "
              >
                {{
                  prov.money + prov.netIncome < 0
                    ? 'банкрот!'
                    : prov.netIncome >= 0
                      ? `+${prov.netIncome}`
                      : prov.netIncome
                }}
              </span>
            </span>
          </button>
        </div>

        <div v-if="maxTransferAmount > 0" class="space-y-2">
          <div class="flex items-center justify-between text-xs">
            <span class="text-muted-foreground">Сумма перевода</span>
            <span class="flex items-center gap-1 font-mono font-bold text-primary tabular-nums">
              <Coins class="size-3.5" />
              {{ transferAmount }}
            </span>
          </div>

          <Slider
            :model-value="[transferAmount]"
            :min="1"
            :max="maxTransferAmount"
            :step="1"
            :disabled="!store.isHumanTurn"
            @update:model-value="(vals) => (transferAmount = vals[0] ?? 1)"
          />

          <div class="flex items-center justify-between gap-2 pt-0.5">
            <div class="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                class="h-7 px-2 text-[11px] font-mono"
                :disabled="!store.isHumanTurn"
                @click="setTransferFraction(0.25)"
              >
                25%
              </Button>
              <Button
                variant="outline"
                size="sm"
                class="h-7 px-2 text-[11px] font-mono"
                :disabled="!store.isHumanTurn"
                @click="setTransferFraction(0.5)"
              >
                50%
              </Button>
              <Button
                variant="outline"
                size="sm"
                class="h-7 px-2 text-[11px]"
                :disabled="!store.isHumanTurn"
                @click="setTransferFraction(1)"
              >
                Всё
              </Button>
            </div>

            <Button
              variant="default"
              size="sm"
              class="h-7 gap-1.5 px-3 text-xs"
              :disabled="!canTransferMoney"
              @click="handleTransferMoney"
            >
              <ArrowRightLeft class="size-3.5" />
              <span>Перевести</span>
            </Button>
          </div>
          <div v-if="!store.isHumanTurn" class="text-[11px] text-muted-foreground">
            Перевод доступен только во время вашего хода.
          </div>
        </div>
        <div v-else class="text-[11px] text-muted-foreground">
          В казне выбранной провинции нет золота для перевода.
        </div>
      </div>

      <!-- Income Section -->
      <div class="space-y-1.5">
        <div class="flex items-center justify-between text-xs font-semibold text-emerald-400">
          <span class="flex items-center gap-1.5">
            <TrendingUp class="size-3.5" />
            Доход
          </span>
          <span class="font-mono tabular-nums">+{{ breakdown.totalIncome }}</span>
        </div>
        <div class="divide-y divide-border/60 rounded-lg border border-border bg-secondary/35">
          <div
            v-for="item in breakdown.incomeItems"
            :key="item.label"
            class="flex items-center justify-between px-3 py-2 text-xs"
          >
            <div>
              <span class="font-medium text-foreground">{{ item.label }}</span>
              <span class="ml-2 font-mono text-muted-foreground tabular-nums">
                {{ item.count }} × +{{ item.perUnit }}
              </span>
            </div>
            <span class="font-mono font-semibold text-emerald-400 tabular-nums">
              +{{ item.total }}
            </span>
          </div>
          <div
            v-if="breakdown.incomeItems.length === 0"
            class="px-3 py-2 text-xs text-muted-foreground"
          >
            Нет
          </div>
        </div>
      </div>

      <!-- Upkeep / Expenses Section -->
      <div class="space-y-1.5">
        <div class="flex items-center justify-between text-xs font-semibold text-rose-400">
          <span class="flex items-center gap-1.5">
            <TrendingDown class="size-3.5" />
            Содержание
          </span>
          <span class="font-mono tabular-nums">-{{ breakdown.totalUpkeep }}</span>
        </div>
        <div class="divide-y divide-border/60 rounded-lg border border-border bg-secondary/35">
          <div
            v-for="item in breakdown.upkeepItems"
            :key="item.label"
            class="flex items-center justify-between px-3 py-2 text-xs"
          >
            <div>
              <span class="font-medium text-foreground">{{ item.label }}</span>
              <span class="ml-2 font-mono text-muted-foreground tabular-nums">
                {{ item.count }} × {{ item.perUnit }}
              </span>
            </div>
            <span class="font-mono font-semibold text-rose-400 tabular-nums">
              {{ item.total }}
            </span>
          </div>
          <div
            v-if="breakdown.upkeepItems.length === 0"
            class="px-3 py-2 text-xs text-muted-foreground"
          >
            Нет
          </div>
        </div>
      </div>

      <!-- Active Subsidy Treaties (cancellable at any time by either party) -->
      <div v-if="activeSubsidyRows.length > 0" class="space-y-1.5">
        <div class="flex items-center justify-between text-xs font-semibold text-sky-300">
          <span class="flex items-center gap-1.5">
            <Handshake class="size-3.5" />
            Договоры о дотациях
          </span>
          <span class="font-mono text-[11px] text-muted-foreground tabular-nums">
            {{ activeSubsidyRows.length }}
          </span>
        </div>
        <div class="divide-y divide-border/60 rounded-lg border border-border bg-secondary/35">
          <div
            v-for="row in activeSubsidyRows"
            :key="row.id"
            class="flex items-center justify-between gap-2 px-3 py-2 text-xs"
          >
            <div class="flex items-center gap-2 min-w-0">
              <span
                class="inline-block size-2.5 shrink-0 rounded-xs border border-white/25"
                :style="{backgroundColor: row.partnerColor}"
              />
              <div class="min-w-0">
                <div class="truncate font-medium text-foreground">
                  {{
                    row.direction === 'incoming'
                      ? `От «${row.partnerName}»`
                      : `Для «${row.partnerName}»`
                  }}
                </div>
                <div class="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
                  <span
                    :class="
                      row.direction === 'incoming'
                        ? 'text-emerald-400 font-semibold'
                        : 'text-rose-400 font-semibold'
                    "
                  >
                    {{
                      row.direction === 'incoming'
                        ? `+${row.amountPerTurn}`
                        : `-${row.amountPerTurn}`
                    }}
                    / ход
                  </span>
                  <span class="text-muted-foreground">
                    · {{ row.turnsRemaining }} х.
                  </span>
                </div>
              </div>
            </div>

            <div v-if="canBreakTreaty" class="flex items-center gap-1 shrink-0">
              <template v-if="confirmCancelId === row.id">
                <Button
                  variant="ghost"
                  size="sm"
                  class="h-7 px-2 text-[11px]"
                  @click="confirmCancelId = null"
                >
                  Нет
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  class="h-7 px-2 text-[11px]"
                  @click="handleConfirmCancel(row.id)"
                >
                  Разорвать
                </Button>
              </template>
              <Button
                v-else
                variant="outline"
                size="sm"
                class="h-7 gap-1 border-rose-500/35 px-2 text-[11px] text-rose-300 hover:bg-rose-500/15 hover:text-rose-200"
                @click="confirmCancelId = row.id"
              >
                <Ban class="size-3 shrink-0" />
                <span>Прервать</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <!-- Blocked Hexes (Trees / Graves) -->
      <div v-if="breakdown.blockedItems.length > 0" class="space-y-1.5">
        <div class="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
          <Trees class="size-3.5" />
          Заблокировано
        </div>
        <div class="divide-y divide-border/60 rounded-lg border border-border bg-secondary/25">
          <div
            v-for="item in breakdown.blockedItems"
            :key="item.label"
            class="flex items-center justify-between px-3 py-1.5 text-xs text-muted-foreground"
          >
            <span>{{ item.label }}</span>
            <span class="font-mono tabular-nums">{{ item.count }}</span>
          </div>
        </div>
      </div>

      <Separator />

      <div class="flex items-center justify-between text-xs">
        <span class="text-muted-foreground">
          Гексов:
          <strong class="font-mono text-foreground">{{ breakdown.hexCount }}</strong>
        </span>
        <Button variant="default" size="sm" @click="store.showIncomeDialog = false">
          Ок
        </Button>
      </div>
    </div>

    <div v-else class="py-4 text-center text-xs text-muted-foreground">
      Выберите провинцию
    </div>
  </ModalDialog>
</template>
