<script setup lang="ts">
import {computed, reactive, ref, watch} from 'vue';
import {
  CircleDot,
  Clock,
  Coins,
  Crosshair,
  Eye,
  Footprints,
  RotateCcw,
  Shield,
  SkipForward,
  Sparkles,
  Swords,
  TrendingUp,
  Undo2,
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
import ReplayControlBar from '@/presentation/dock/ReplayControlBar.vue';
import ActiveToolInspector from '@/presentation/dock/ActiveToolInspector.vue';
import SiegeControlPanel from '@/presentation/dock/SiegeControlPanel.vue';
import DockUtilityBar from '@/presentation/dock/DockUtilityBar.vue';
import EntityInfoDialog from '@/presentation/EntityInfoDialog.vue';
import Tooltip from '@/components/ui/tooltip/Tooltip.vue';

const emit = defineEmits<{
  focusNextUnit: [];
}>();

const store = useGameStore();

interface ToolGroupDef {
  readonly id: DockGroupId;
  readonly label: string;
  readonly shortcutHint: string;
  readonly tools: readonly Exclude<ActiveToolType, null>[];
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
    shortcutHint: '5 / T',
    tools: [EntityType.CATAPULT, EntityType.HEAVY_CATAPULT],
  },
  {
    id: 'economy',
    label: 'Экономика',
    shortcutHint: '6–7',
    tools: [EntityType.FARM, EntityType.TRADING_POST],
  },
  {
    id: 'defense',
    label: 'Оборона',
    shortcutHint: '8–9',
    tools: [EntityType.TOWER, EntityType.STRONG_TOWER],
  },
  {
    id: 'extra',
    label: 'Спец',
    shortcutHint: 'F/B/R',
    tools: ['FLARE', EntityType.BEACON, 'REGENERATOR'],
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
        'Снести своё здание (ферму, торговый посад, башню, цитадель, маяк) или осадное орудие и вернуть 25% стоимости в казну.',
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
      title: 'Свет (разведка)',
      shortTitle: 'Свет',
      costLabel: String(FLARE_COST),
      priceTone: 'gold',
      affordable: money >= FLARE_COST,
      description: `Временная вспышка радиусом ${FLARE_RADIUS} гекса на ${FLARE_DURATION_TURNS} хода — рассеивает туман войны в любой точке карты.`,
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
  } else if (tool === EntityType.BEACON) {
    stats.push({
      key: 'vis',
      title: 'Постоянный радиус обзора',
      icon: Eye,
      value: String(meta.visionRadius),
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
    [EntityType.TRADING_POST]: 'Посад',
    [EntityType.TOWER]: 'Башня',
    [EntityType.STRONG_TOWER]: 'Цитадель',
    [EntityType.BEACON]: 'Маяк',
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
    const variants = grp.tools.map((t) => {
      const m = getToolMeta(t);
      return {
        tool: t,
        shortTitle: m.shortTitle,
        costLabel: m.costLabel,
        affordable: m.affordable,
        isActive: store.activeTool === t,
      };
    });
    return {
      id: grp.id,
      groupLabel: grp.label,
      shortcutHint: grp.shortcutHint,
      currentTool,
      index: idx,
      total: grp.tools.length,
      isActive,
      meta: getToolMeta(currentTool),
      variants,
    };
  });
});

const activeInspector = computed<GroupButtonView | null>(() => {
  if (!store.activeTool) return null;
  return groupViews.value.find((g) => g.isActive) ?? null;
});

const suppressCardTooltips = computed(
  () =>
    Boolean(activeInspector.value) ||
    Boolean(store.selectedCatapultCell),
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

  <!-- Post-Match Interactive Replay Viewer Bar -->
  <ReplayControlBar v-if="store.isReplayActive" />

  <!-- Eliminated / Finished Match Spectator Bottom Bar -->
  <SpectatorLandBar
    v-else-if="isViewerSpectator || store.gameState.winner !== null"
  />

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

    <!-- Selected Tool Inspector (Clean single-row stats + price + info) -->
    <ActiveToolInspector
      v-else-if="activeInspector && !store.hudCollapsed"
      :inspector="activeInspector"
      @open-info="openInfoModal"
      @clear-selection="clearActiveTool"
    />

    <!-- Utility Bar: Mobile 2-tier + Tablet Turn Controls + Desktop Collapse & Camera -->
    <DockUtilityBar
      :show-turn-action-controls="showTurnActionControls"
      @focus-next-unit="emit('focusNextUnit')"
    />

    <!-- Main Dock Card: Compact 6-Card Mobile Grid + Informative Horizontal Desktop Cards with Inline Turn Actions (lg+) -->
    <div
      v-if="!store.hudCollapsed"
      class="pointer-events-auto relative w-full max-w-[1060px] lg:max-w-[1340px] rounded-2xl rounded-tl-none sm:rounded-tl-2xl border border-border/90 bg-card/92 p-1.5 sm:px-3 sm:py-2 lg:px-3 lg:py-2 shadow-2xl backdrop-blur-md"
    >
      <div class="flex items-stretch gap-2 lg:gap-2.5">
        <!-- 6 Tool Group Cards -->
        <div
          class="grid flex-1 grid-cols-6 gap-1 sm:flex sm:items-stretch sm:justify-center sm:gap-2 lg:grid lg:grid-cols-6 lg:gap-2 min-w-0"
        >
          <div
            v-for="grp in groupViews"
            :key="grp.id"
            class="relative flex min-w-0 flex-col items-stretch sm:shrink-0 lg:shrink"
          >
            <Tooltip side="top" :disabled="suppressCardTooltips">
              <template #trigger>
                <button
                  type="button"
                  class="group relative flex h-[76px] sm:h-[84px] lg:h-[68px] w-full sm:w-[96px] lg:w-full flex-col lg:flex-row items-center justify-between lg:justify-start lg:gap-2 rounded-xl border px-1 pt-1.5 pb-1.5 sm:px-2 sm:pt-1.5 sm:pb-1.5 lg:px-2 lg:py-1.5 transition-all duration-150 active:scale-[0.98] cursor-pointer overflow-hidden text-left"
                  :class="[
                    grp.isActive
                      ? 'border-primary bg-primary/15 ring-1 ring-primary/60 shadow-sm'
                      : 'border-border/75 bg-secondary/50 hover:border-border hover:bg-secondary/75',
                    !grp.meta.affordable && !grp.isActive
                      ? 'opacity-55 hover:opacity-85'
                      : '',
                  ]"
                  :aria-label="`${grp.meta.title} (${grp.meta.costLabel})`"
                  @click="onGroupButtonClick(grp.id)"
                >
                  <!-- Mobile & Tablet (< lg) Corner Shortcut & Price -->
                  <span
                    class="hidden sm:inline-block lg:hidden absolute top-1.5 left-2 font-mono text-[10px] font-semibold leading-none text-muted-foreground/75"
                  >
                    {{ grp.shortcutHint }}
                  </span>

                  <span
                    class="lg:hidden absolute top-1.5 right-1.5 sm:right-2 font-mono text-[11px] sm:text-xs font-black leading-none tabular-nums"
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

                  <!-- 3D Rotating Figurine Preview (Centered on <lg, Compact Left on lg+) -->
                  <div
                    class="mt-2 sm:mt-1.5 lg:mt-0 flex size-[50px] sm:size-[56px] lg:size-[42px] xl:size-[46px] shrink-0 items-center justify-center"
                  >
                    <FigurineCanvas3D
                      :tool="grp.currentTool"
                      :faction="store.viewerFactionId"
                      :size="56"
                      class="size-[50px] sm:size-[56px] lg:size-[42px] xl:size-[46px]"
                    />
                  </div>

                  <!-- Desktop (lg+) Compact Informative Card Content -->
                  <div
                    class="hidden lg:flex min-w-0 flex-1 flex-col justify-between h-full py-0.5"
                  >
                    <!-- Top Row: Clear Name + Crisp Unboxed Price -->
                    <div class="flex items-baseline justify-between gap-1 min-w-0">
                      <span
                        class="truncate text-[11.5px] xl:text-xs font-bold leading-tight text-foreground"
                      >
                        {{ grp.meta.shortTitle }}
                      </span>
                      <span
                        class="shrink-0 font-mono text-[11.5px] xl:text-xs font-black leading-none tabular-nums"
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
                    </div>

                    <!-- Middle Row: Key Stats (Strength / Move / Income / Defense / Upkeep) -->
                    <div
                      class="flex items-center gap-1.5 xl:gap-2 overflow-hidden font-mono text-[10px] xl:text-[10.5px] font-semibold leading-none tabular-nums"
                    >
                      <span
                        v-for="stat in grp.meta.stats.slice(0, 3)"
                        :key="stat.key"
                        class="inline-flex items-center gap-0.5 shrink-0"
                        :class="
                          stat.tone === 'emerald'
                            ? 'text-emerald-400'
                            : stat.tone === 'rose'
                              ? 'text-rose-400'
                              : stat.tone === 'gold'
                                ? 'text-amber-300'
                                : 'text-muted-foreground'
                        "
                      >
                        <component
                          :is="stat.icon"
                          class="size-2.5 xl:size-3 shrink-0 opacity-85"
                        />
                        <span>{{ stat.value }}</span>
                      </span>
                    </div>

                    <!-- Bottom Row: Hotkey Hint + Multi-Variant Dots -->
                    <div class="flex items-center justify-between gap-1">
                      <span
                        class="font-mono text-[9.5px] font-medium leading-none text-muted-foreground/70 truncate"
                      >
                        {{ grp.shortcutHint }}
                      </span>
                      <div
                        v-if="grp.total > 1"
                        class="flex items-center gap-0.5 shrink-0"
                      >
                        <span
                          v-for="dotIdx in grp.total"
                          :key="`lg-dot-${dotIdx}`"
                          class="h-[3px] rounded-full transition-all duration-150"
                          :class="
                            dotIdx - 1 === grp.index
                              ? 'w-2.5 bg-primary'
                              : 'w-1 bg-muted-foreground/45'
                          "
                        />
                      </div>
                    </div>
                  </div>

                  <!-- Mobile & Tablet (< lg) Multi-variant Dots Indicator -->
                  <div
                    v-if="grp.total > 1"
                    class="flex lg:hidden items-center justify-center gap-1"
                  >
                    <span
                      v-for="dotIdx in grp.total"
                      :key="dotIdx"
                      class="h-[3.5px] rounded-full transition-all duration-150"
                      :class="
                        dotIdx - 1 === grp.index
                          ? 'w-3 sm:w-3.5 bg-primary'
                          : 'w-1 bg-muted-foreground/45'
                      "
                    />
                  </div>
                  <div v-else class="lg:hidden h-[3.5px]" aria-hidden="true" />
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

        <!-- Desktop Inline Turn Actions (lg+): Free Unit, Undo, End Turn Right Inside the Dock Bar -->
        <div
          v-if="showTurnActionControls"
          class="hidden lg:flex items-center gap-1.5 border-l border-border/75 pl-2.5 shrink-0"
        >
          <Tooltip v-if="store.readyUnitsCount > 0" :disabled="suppressCardTooltips">
            <template #trigger>
              <button
                type="button"
                class="flex h-[54px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-xl border border-border/75 bg-secondary/55 px-2 text-foreground transition-colors hover:bg-accent cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                :disabled="!store.isHumanTurn"
                aria-label="Выбрать свободного воина"
                @click="emit('focusNextUnit')"
              >
                <Crosshair class="size-4 shrink-0 text-primary" />
                <span class="font-mono text-[11px] font-bold leading-none tabular-nums">
                  {{ store.readyUnitsCount }}
                </span>
              </button>
            </template>
            <span>Свободный юнит (Tab)</span>
          </Tooltip>

          <Tooltip :disabled="suppressCardTooltips">
            <template #trigger>
              <button
                type="button"
                class="flex h-[54px] min-w-[46px] xl:min-w-[68px] flex-col items-center justify-center gap-0.5 rounded-xl border border-border/75 bg-secondary/55 px-2.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                :disabled="!store.canUndo"
                aria-label="Отменить действие"
                @click="store.undoLastAction()"
              >
                <Undo2 class="size-4 shrink-0" />
                <span class="hidden xl:inline text-[10.5px] font-semibold leading-none">
                  Отмена
                </span>
              </button>
            </template>
            <span>Отменить ход (Z)</span>
          </Tooltip>

          <Tooltip :disabled="suppressCardTooltips">
            <template #trigger>
              <button
                type="button"
                class="flex h-[54px] items-center justify-center gap-2 rounded-xl bg-primary px-4 xl:px-5 text-xs xl:text-sm font-bold text-primary-foreground shadow-md transition-colors hover:bg-primary/90 active:scale-[0.98] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                :disabled="!store.isHumanTurn"
                aria-label="Конец хода"
                @click="store.endTurn()"
              >
                <span>Конец хода</span>
                <SkipForward class="size-4 shrink-0" />
              </button>
            </template>
            <span>Завершить ход (Enter)</span>
          </Tooltip>
        </div>
      </div>
    </div>
  </div>

  <!-- Detailed Unit / Building / Ammo Info Modal -->
  <EntityInfoDialog
    :open="infoModalTool !== null"
    :tool="infoModalTool"
    :faction="store.viewerFactionId"
    @update:open="(val) => { if (!val) infoModalTool = null; }"
  />
</template>
