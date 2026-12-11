<script setup lang="ts">
import {computed, reactive, ref, watch} from 'vue';
import {
  CircleDot,
  Clock,
  Coins,
  Crosshair,
  Eye,
  Footprints,
  Info,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  TrendingUp,
} from 'lucide-vue-next';
import {
  CatapultAmmoType,
  EntityType,
  type ActiveToolType,
} from '@/domain/game/types';
import {
  CATAPULT_AMMO_META,
  CATAPULT_MOVE_STEPS,
  CATAPULT_REGENERATOR_DAMAGE_BONUS,
  DEMOLISH_REFUND_RATE,
  ENTITY_META,
  FARM_INCOME,
  FLARE_COST,
  FLARE_DURATION_TURNS,
  FLARE_RADIUS,
  HEAVY_CATAPULT_MOVE_STEPS,
  MAX_UNIT_MOVE_STEPS,
  REGENERATOR_COST,
  REGENERATOR_DURATION_TURNS,
  REGENERATOR_FARM_BONUS,
  REGENERATOR_RADIUS,
  REGENERATOR_STRENGTH_BONUS,
  REGENERATOR_UPKEEP,
  TRADING_POST_BASE_INCOME,
  TRADING_POST_FARM_SYNERGY,
  getCatapultAmmoBlastRadius,
  getCatapultAmmoCost,
  getCatapultAmmoRange,
  getEffectiveCatapultAmmoDamage,
  isHexInRegeneratorRadius,
} from '@/domain/game/rules';
import type {PreviewToolId} from '@/infrastructure/three/figurinePreviewRenderer';
import type {
  DockGroupId,
  GroupButtonView,
  StatChip,
  ToolBadgeMeta,
} from '@/presentation/dock/dockTypes';
import {useGameStore} from '@/application/stores/useGameStore';
import FigurineCanvas3D from '@/presentation/FigurineCanvas3D.vue';
import HoveredHexInspector from '@/presentation/dock/HoveredHexInspector.vue';
import SpectatorLandBar from '@/presentation/dock/SpectatorLandBar.vue';
import ActiveToolInspector from '@/presentation/dock/ActiveToolInspector.vue';
import SiegeControlPanel from '@/presentation/dock/SiegeControlPanel.vue';
import DockUtilityBar from '@/presentation/dock/DockUtilityBar.vue';
import ModalDialog from '@/components/ui/dialog/ModalDialog.vue';
import {Button} from '@/components/ui/button';
import Tooltip from '@/components/ui/tooltip/Tooltip.vue';

const emit = defineEmits<{
  focusNextUnit: [];
}>();

const store = useGameStore();

interface ToolGroupDef {
  readonly id: DockGroupId;
  readonly label: string;
  readonly shortcutHint: string;
  readonly tools: readonly ActiveToolType[];
}

const TOOL_GROUPS: readonly ToolGroupDef[] = [
  {
    id: 'units',
    label: 'Войска',
    shortcutHint: '1–4',
    tools: [
      EntityType.PEASANT,
      EntityType.SPEARMAN,
      EntityType.BARON,
      EntityType.KNIGHT,
    ],
  },
  {
    id: 'siege',
    label: 'Осада',
    shortcutHint: '8–9',
    tools: [EntityType.CATAPULT, EntityType.HEAVY_CATAPULT],
  },
  {
    id: 'economy',
    label: 'Экономика',
    shortcutHint: '5 / T',
    tools: [EntityType.FARM, EntityType.TRADING_POST],
  },
  {
    id: 'defense',
    label: 'Оборона',
    shortcutHint: '6–7',
    tools: [EntityType.TOWER, EntityType.STRONG_TOWER],
  },
  {
    id: 'extra',
    label: 'Спец',
    shortcutHint: 'F / R',
    tools: ['FLARE', 'REGENERATOR'],
  },
  {
    id: 'demolish',
    label: 'Снос',
    shortcutHint: 'X',
    tools: ['DEMOLISH'],
  },
];

const groupIndex = reactive<Record<DockGroupId, number>>({
  units: 0,
  siege: 0,
  economy: 0,
  defense: 0,
  extra: 0,
  demolish: 0,
});

const infoModalTool = ref<PreviewToolId | null>(null);

watch(
  () => store.activeTool,
  (tool) => {
    if (!tool) return;
    for (const grp of TOOL_GROUPS) {
      const idx = grp.tools.indexOf(tool);
      if (idx !== -1) {
        groupIndex[grp.id] = idx;
        break;
      }
    }
  },
);

const isViewerSpectator = computed(() => {
  void store.boardVersion;
  const info = store.viewerFactionInfo;
  return Boolean(info && info.isEliminated);
});

const showTurnActionControls = computed(
  () =>
    !isViewerSpectator.value &&
    store.isHumanTurn &&
    store.gameState.winner === null &&
    store.waitingForFactionId === null &&
    !(store.isOnlineMode && store.isRoomPaused),
);

function getToolMeta(tool: PreviewToolId): ToolBadgeMeta {
  const money = store.selectedProvince?.money ?? 0;

  if (tool === 'AMMO_STONE' || tool === 'AMMO_ARROWS' || tool === 'AMMO_FIRE') {
    const ammoType =
      tool === 'AMMO_ARROWS'
        ? CatapultAmmoType.ARROWS
        : tool === 'AMMO_FIRE'
          ? CatapultAmmoType.FIRE
          : CatapultAmmoType.STONE;
    const ammoMeta = CATAPULT_AMMO_META[ammoType];
    const cat = store.selectedCatapultCell;
    const catEntity = cat?.entity ?? EntityType.HEAVY_CATAPULT;
    const boosted = cat
      ? isHexInRegeneratorRadius(store.gameState, cat.faction, cat.key)
      : false;
    const cost = getCatapultAmmoCost(ammoType);
    const range = getCatapultAmmoRange(catEntity, ammoType);
    const blast = getCatapultAmmoBlastRadius(ammoType);
    const damage = getEffectiveCatapultAmmoDamage(
      store.gameState,
      cat?.faction ?? store.viewerFactionId,
      catEntity,
      cat?.key ?? '0,0',
      ammoType,
    );
    const provMoney =
      cat && cat.provinceId
        ? (store.gameState.provinces[cat.provinceId]?.money ?? 0)
        : money;

    const stats: StatChip[] = [
      {
        key: 'dmg',
        title: boosted
          ? `Урон (усилен регенератором +${CATAPULT_REGENERATOR_DAMAGE_BONUS})`
          : 'Урон за попадание',
        icon: Swords,
        value:
          ammoMeta.durationTurns > 0
            ? `${damage}×${ammoMeta.durationTurns}`
            : String(damage),
        tone: boosted ? 'emerald' : 'default',
      },
      {
        key: 'range',
        title: 'Максимальная дальность',
        icon: Crosshair,
        value: String(range.max),
      },
    ];
    if (blast > 0) {
      stats.push({
        key: 'aoe',
        title: 'Радиус поражения (гексы)',
        icon: CircleDot,
        value: String(blast),
        tone: 'gold',
      });
    }
    if (ammoMeta.durationTurns > 0) {
      stats.push({
        key: 'dur',
        title: 'Длительность горения (ходы)',
        icon: Clock,
        value: `${ammoMeta.durationTurns}х`,
        tone: 'rose',
      });
    }

    return {
      title: ammoMeta.label,
      shortTitle: ammoMeta.label,
      costLabel: String(cost),
      priceTone: 'gold',
      affordable: provMoney >= cost,
      description: ammoMeta.description,
      stats,
    };
  }

  if (tool === 'DEMOLISH') {
    return {
      title: 'Снос',
      shortTitle: 'Снос',
      costLabel: `+${Math.round(DEMOLISH_REFUND_RATE * 100)}%`,
      priceTone: 'emerald',
      affordable: true,
      description:
        'Снести своё здание (ферму, торговый пост, башню, крепость) или свою катапульту / требушет и вернуть 25% базовой стоимости в казну.',
      stats: [
        {
          key: 'refund',
          title: 'Возврат в казну',
          icon: RotateCcw,
          value: `+${Math.round(DEMOLISH_REFUND_RATE * 100)}%`,
          tone: 'emerald',
        },
      ],
    };
  }

  if (tool === 'FLARE') {
    return {
      title: 'Маяк',
      shortTitle: 'Маяк',
      costLabel: String(FLARE_COST),
      priceTone: 'gold',
      affordable: money >= FLARE_COST,
      description: `Освещает область радиусом ${FLARE_RADIUS} гекса на ${FLARE_DURATION_TURNS} хода, раскрывая туман войны в выбранной точке.`,
      stats: [
        {
          key: 'rad',
          title: 'Радиус обзора',
          icon: Eye,
          value: String(FLARE_RADIUS),
          tone: 'gold',
        },
        {
          key: 'dur',
          title: 'Длительность (ходы)',
          icon: Clock,
          value: `${FLARE_DURATION_TURNS}х`,
        },
      ],
    };
  }

  if (tool === 'REGENERATOR') {
    return {
      title: 'Регенератор',
      shortTitle: 'Реген.',
      costLabel: String(REGENERATOR_COST),
      priceTone: 'gold',
      affordable: money >= REGENERATOR_COST,
      description: `Поле радиусом ${REGENERATOR_RADIUS} гекса на ${REGENERATOR_DURATION_TURNS} хода: +${REGENERATOR_FARM_BONUS} золота к фермам, +${REGENERATOR_STRENGTH_BONUS} к силе войск и урону осадных орудий. Содержание −${REGENERATOR_UPKEEP}/ход.`,
      stats: [
        {
          key: 'rad',
          title: 'Радиус ауры',
          icon: Sparkles,
          value: String(REGENERATOR_RADIUS),
          tone: 'emerald',
        },
        {
          key: 'dur',
          title: 'Длительность (ходы)',
          icon: Clock,
          value: `${REGENERATOR_DURATION_TURNS}х`,
        },
        {
          key: 'upkeep',
          title: 'Содержание в ход',
          icon: Coins,
          value: `−${REGENERATOR_UPKEEP}`,
          tone: 'rose',
        },
      ],
    };
  }

  const meta = ENTITY_META[tool];
  const cost = store.getToolCost(tool);
  const stats: StatChip[] = [];

  if (tool === EntityType.FARM) {
    stats.push({
      key: 'inc',
      title: 'Доход в ход',
      icon: TrendingUp,
      value: `+${FARM_INCOME}`,
      tone: 'emerald',
    });
  } else if (tool === EntityType.TRADING_POST) {
    stats.push({
      key: 'inc',
      title: 'Базовый доход (+2 за ферму рядом)',
      icon: TrendingUp,
      value: `+${TRADING_POST_BASE_INCOME}+`,
      tone: 'emerald',
    });
    stats.push({
      key: 'syn',
      title: 'Бонус за каждую соседнюю ферму',
      icon: Sparkles,
      value: `+${TRADING_POST_FARM_SYNERGY}/ф`,
      tone: 'gold',
    });
  } else if (tool === EntityType.TOWER || tool === EntityType.STRONG_TOWER) {
    stats.push({
      key: 'def',
      title: 'Уровень защиты',
      icon: Shield,
      value: String(meta.defense),
      tone: 'gold',
    });
    if (meta.upkeep > 0) {
      stats.push({
        key: 'upkeep',
        title: 'Содержание в ход',
        icon: Coins,
        value: `−${meta.upkeep}`,
        tone: 'rose',
      });
    }
  } else if (tool === EntityType.CATAPULT) {
    stats.push({
      key: 'move',
      title: 'Дальность хода',
      icon: Footprints,
      value: String(CATAPULT_MOVE_STEPS),
    });
    stats.push({
      key: 'range',
      title: 'Макс. дальность стрельбы (камень)',
      icon: Crosshair,
      value: String(
        getCatapultAmmoRange(EntityType.CATAPULT, CatapultAmmoType.STONE).max,
      ),
      tone: 'gold',
    });
    stats.push({
      key: 'upkeep',
      title: 'Содержание в ход',
      icon: Coins,
      value: `−${meta.upkeep}`,
      tone: 'rose',
    });
  } else if (tool === EntityType.HEAVY_CATAPULT) {
    stats.push({
      key: 'move',
      title: 'Неподвижен после постройки',
      icon: Footprints,
      value: String(HEAVY_CATAPULT_MOVE_STEPS),
    });
    stats.push({
      key: 'range',
      title: 'Макс. дальность стрельбы (камень)',
      icon: Crosshair,
      value: String(
        getCatapultAmmoRange(EntityType.HEAVY_CATAPULT, CatapultAmmoType.STONE)
          .max,
      ),
      tone: 'gold',
    });
    stats.push({
      key: 'upkeep',
      title: 'Содержание в ход',
      icon: Coins,
      value: `−${meta.upkeep}`,
      tone: 'rose',
    });
  } else {
    stats.push({
      key: 'str',
      title: 'Сила юнита',
      icon: Swords,
      value: String(meta.strength),
    });
    stats.push({
      key: 'move',
      title: 'Дальность хода',
      icon: Footprints,
      value: String(MAX_UNIT_MOVE_STEPS),
    });
    if (meta.upkeep > 0) {
      stats.push({
        key: 'upkeep',
        title: 'Содержание в ход',
        icon: Coins,
        value: `−${meta.upkeep}`,
        tone: 'rose',
      });
    }
  }

  const shortTitles: Partial<Record<EntityType, string>> = {
    [EntityType.PEASANT]: 'Крестьянин',
    [EntityType.SPEARMAN]: 'Копейщик',
    [EntityType.BARON]: 'Барон',
    [EntityType.KNIGHT]: 'Рыцарь',
    [EntityType.CATAPULT]: 'Катапульта',
    [EntityType.HEAVY_CATAPULT]: 'Требушет',
    [EntityType.FARM]: 'Ферма',
    [EntityType.TRADING_POST]: 'Торг. пост',
    [EntityType.TOWER]: 'Башня',
    [EntityType.STRONG_TOWER]: 'Крепость',
  };

  return {
    title: meta.label,
    shortTitle: shortTitles[tool] ?? meta.label,
    costLabel: String(cost),
    priceTone: 'gold',
    affordable: money >= cost,
    description: meta.description,
    stats,
  };
}

const groupViews = computed<GroupButtonView[]>(() => {
  void store.boardVersion;
  return TOOL_GROUPS.map((grp) => {
    const idx = groupIndex[grp.id] % grp.tools.length;
    const currentTool = grp.tools[idx];
    const isActive = store.activeTool === currentTool;
    return {
      id: grp.id,
      groupLabel: grp.label,
      shortcutHint: grp.shortcutHint,
      currentTool,
      index: idx,
      total: grp.tools.length,
      isActive,
      meta: getToolMeta(currentTool),
    };
  });
});

const activeInspector = computed<GroupButtonView | null>(() => {
  if (!store.activeTool) return null;
  return groupViews.value.find((g) => g.isActive) ?? null;
});

const infoModalMeta = computed(() =>
  infoModalTool.value ? getToolMeta(infoModalTool.value) : null,
);

function onGroupButtonClick(grpId: DockGroupId): void {
  const def = TOOL_GROUPS.find((g) => g.id === grpId);
  if (!def) return;
  const idx = groupIndex[grpId] % def.tools.length;
  const currentTool = def.tools[idx];

  if (store.activeTool === currentTool && def.tools.length > 1) {
    const nextIdx = (idx + 1) % def.tools.length;
    groupIndex[grpId] = nextIdx;
    store.selectTool(def.tools[nextIdx], false);
    return;
  }

  store.selectTool(currentTool, true);
}

function openInfoModal(tool: PreviewToolId): void {
  infoModalTool.value = tool;
}

function clearActiveTool(): void {
  store.selectTool(null, false);
}
</script>

<template>
  <!-- Desktop Bottom-Left Hovered Hex Inspector (Isolated Reactivity) -->
  <HoveredHexInspector />

  <!-- Eliminated Spectator Bottom Bar -->
  <SpectatorLandBar v-if="isViewerSpectator" />

  <!-- Bottom Tactical Dock -->
  <div
    v-else
    class="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-2 sm:px-5 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:pb-3"
  >
    <!-- Redesigned Siege Firing Panel (1-Row Mobile Ammo + Target Lock Confirm) -->
    <SiegeControlPanel
      v-if="store.selectedCatapultCell && store.isHumanTurn"
      @open-info="openInfoModal"
    />

    <!-- Selected Tool Inspector (Clean stats + prominent price + Info) -->
    <ActiveToolInspector
      v-else-if="activeInspector && !store.hudCollapsed"
      :inspector="activeInspector"
      @open-info="openInfoModal"
      @clear-selection="clearActiveTool"
    />

    <!-- Utility Bar: Mobile 2-tier (44px Thumb-Zone Turn Controls) + Desktop Bar -->
    <DockUtilityBar
      :show-turn-action-controls="showTurnActionControls"
      @focus-next-unit="emit('focusNextUnit')"
    />

    <!-- Main Dock Card: Uniform 6-Card Mobile Grid + Crisp Desktop Row -->
    <div
      v-if="!store.hudCollapsed"
      class="pointer-events-auto relative w-full max-w-[1060px] rounded-2xl rounded-tl-none sm:rounded-tl-2xl border border-border/90 bg-card/92 p-1.5 sm:px-3.5 sm:py-2.5 shadow-2xl backdrop-blur-md"
    >
      <div
        class="grid grid-cols-6 gap-1 sm:flex sm:items-stretch sm:justify-center sm:gap-2.5"
      >
        <div
          v-for="grp in groupViews"
          :key="grp.id"
          class="relative flex min-w-0 flex-col items-stretch sm:shrink-0"
        >
          <Tooltip side="top">
            <template #trigger>
              <button
                type="button"
                class="group relative flex h-[76px] sm:h-[88px] w-full sm:w-[98px] lg:w-[108px] flex-col items-center justify-between rounded-xl border px-1 pt-1.5 pb-1.5 sm:px-2 sm:pt-2 sm:pb-2 transition-all duration-150 active:scale-[0.97] cursor-pointer overflow-hidden"
                :class="[
                  grp.isActive
                    ? 'border-primary bg-gradient-to-b from-primary/22 via-primary/10 to-background/85 ring-1 ring-primary/65 shadow-[0_0_14px_rgba(234,179,8,0.2)]'
                    : 'border-border/75 bg-gradient-to-b from-secondary/60 to-background/85 ring-1 ring-inset ring-white/[0.05] hover:border-border hover:from-secondary/80',
                  !grp.meta.affordable && !grp.isActive
                    ? 'opacity-55 hover:opacity-85'
                    : '',
                ]"
                :aria-label="grp.meta.title"
                @click="onGroupButtonClick(grp.id)"
              >
                <!-- Desktop Keyboard Shortcut Hint (Subtle Unboxed Corner) -->
                <span
                  class="hidden sm:inline-block absolute top-1.5 left-2 font-mono text-[10px] font-semibold leading-none text-muted-foreground/75"
                >
                  {{ grp.shortcutHint }}
                </span>

                <!-- Unboxed Crisp Price (Top-Right, Never Clips 3D Figurine) -->
                <span
                  class="absolute top-1.5 right-1.5 sm:right-2 font-mono text-[11px] sm:text-xs font-black leading-none tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
                  :class="
                    grp.meta.priceTone === 'emerald'
                      ? 'text-emerald-400'
                      : grp.meta.affordable
                        ? 'text-amber-300'
                        : 'text-rose-400'
                  "
                >
                  {{ grp.meta.costLabel }}
                </span>

                <!-- Larger Centered 3D Rotating Figurine Preview -->
                <div
                  class="mt-2 sm:mt-1.5 flex size-[50px] sm:size-[60px] items-center justify-center"
                >
                  <FigurineCanvas3D
                    :tool="grp.currentTool"
                    :faction="store.viewerFactionId"
                    :size="60"
                    class="size-[50px] sm:size-[60px]"
                  />
                </div>

                <!-- Multi-variant Dots Indicator -->
                <div
                  v-if="grp.total > 1"
                  class="flex items-center justify-center gap-1"
                >
                  <span
                    v-for="dotIdx in grp.total"
                    :key="dotIdx"
                    class="h-[3.5px] rounded-full transition-all duration-150"
                    :class="
                      dotIdx - 1 === grp.index
                        ? 'w-3 sm:w-3.5 bg-primary shadow-[0_0_6px_rgba(234,179,8,0.55)]'
                        : 'w-1 bg-muted-foreground/45'
                    "
                  />
                </div>
                <div v-else class="h-[3.5px]" aria-hidden="true" />
              </button>
            </template>
            <div class="space-y-0.5 text-left">
              <div class="font-semibold text-foreground">
                {{ grp.meta.title }}
                <span class="font-mono text-primary ml-1">
                  {{ grp.meta.costLabel }}
                </span>
              </div>
              <div class="text-[11px] text-muted-foreground">
                {{
                  grp.total > 1
                    ? 'Нажмите повторно для переключения варианта'
                    : grp.groupLabel
                }}
              </div>
            </div>
          </Tooltip>
        </div>
      </div>
    </div>
  </div>

  <!-- Unit / Building / Ammo Info Modal -->
  <ModalDialog
    :open="infoModalTool !== null"
    :title="infoModalMeta?.title ?? 'Информация'"
    content-class="w-[min(92vw,380px)]"
    @update:open="(val) => { if (!val) infoModalTool = null; }"
  >
    <div v-if="infoModalTool && infoModalMeta" class="space-y-4">
      <div class="flex items-center gap-3.5">
        <div
          class="flex size-20 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/45"
        >
          <FigurineCanvas3D
            :tool="infoModalTool"
            :faction="store.viewerFactionId"
            :size="76"
            class="size-[76px]"
          />
        </div>

        <div class="min-w-0 flex-1 space-y-2">
          <div class="flex items-center gap-2">
            <span
              class="inline-flex items-center gap-1 font-mono text-lg font-black tabular-nums"
              :class="
                infoModalMeta.priceTone === 'emerald'
                  ? 'text-emerald-400'
                  : 'text-primary'
              "
            >
              <Coins class="size-4 shrink-0" />
              {{ infoModalMeta.costLabel }}
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span
              v-for="stat in infoModalMeta.stats"
              :key="stat.key"
              :title="stat.title"
              class="inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums"
              :class="
                stat.tone === 'emerald'
                  ? 'text-emerald-400'
                  : stat.tone === 'rose'
                    ? 'text-rose-400'
                    : stat.tone === 'gold'
                      ? 'text-amber-300'
                      : 'text-foreground'
              "
            >
              <component :is="stat.icon" class="size-3.5 shrink-0 opacity-85" />
              <span>{{ stat.value }}</span>
            </span>
          </div>
        </div>
      </div>

      <p class="text-xs leading-relaxed text-muted-foreground">
        {{ infoModalMeta.description }}
      </p>

      <div class="flex justify-end">
        <Button
          variant="secondary"
          size="sm"
          class="gap-1.5 text-xs"
          @click="infoModalTool = null"
        >
          <Info class="size-3.5" />
          Понятно
        </Button>
      </div>
    </div>
  </ModalDialog>
</template>
