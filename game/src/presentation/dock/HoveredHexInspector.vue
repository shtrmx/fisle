<script setup lang="ts">
import {computed} from 'vue';
import {Coins, Shield} from 'lucide-vue-next';
import {EntityType, FactionId} from '@/domain/game/types';
import {ENTITY_META, FACTION_PALETTES} from '@/domain/game/rules';
import {useGameStore} from '@/application/stores/useGameStore';

const store = useGameStore();

const hoveredInfo = computed(() => {
  void store.boardVersion;
  const cell = store.hoveredCell;
  if (!cell) return null;

  const isNeutral = cell.faction === FactionId.NEUTRAL;
  const factionMeta = store.gameState.factions[cell.faction];
  const palette = FACTION_PALETTES[cell.faction];
  const factionName = isNeutral
    ? 'Нейтральная земля'
    : (factionMeta?.name ?? palette.name);

  const entityLabel =
    cell.entity === EntityType.NONE
      ? 'Пустой гекс'
      : (ENTITY_META[cell.entity]?.label ?? cell.entity);

  const canInspectProvince =
    store.isViewerEliminated ||
    store.gameState.winner !== null ||
    cell.faction === store.viewerFactionId;

  const province =
    cell.provinceId && canInspectProvince
      ? store.gameState.provinces[cell.provinceId]
      : null;

  return {
    color: palette.color,
    factionName,
    entityLabel,
    protection: store.hoveredProtection,
    provinceMoney: province ? province.money : null,
  };
});
</script>

<template>
  <Transition
    enter-active-class="transition-opacity duration-120 ease-out"
    leave-active-class="transition-opacity duration-120 ease-in"
    enter-from-class="opacity-0"
    leave-to-class="opacity-0"
  >
    <div
      v-if="hoveredInfo && store.sonnerItems.length === 0"
      class="pointer-events-none fixed left-4 sm:left-6 top-[4.25rem] z-20 hidden md:flex items-center gap-2.5 rounded-xl border border-border/85 bg-card/92 px-3 py-2 text-xs shadow-lg backdrop-blur-md"
    >
      <span
        class="size-2.5 shrink-0 rounded-full ring-1 ring-white/20"
        :style="{backgroundColor: hoveredInfo.color}"
      />

      <div class="flex flex-col leading-tight">
        <span class="font-semibold text-foreground">
          {{ hoveredInfo.factionName }}
        </span>
        <span class="text-[11px] text-muted-foreground">
          {{ hoveredInfo.entityLabel }}
        </span>
      </div>

      <div
        v-if="hoveredInfo.protection > 0"
        class="ml-1 inline-flex items-center gap-1 rounded-md bg-secondary/75 px-1.5 py-0.5 font-mono text-[11px] font-bold text-sky-300 tabular-nums"
        title="Уровень защиты гекса"
      >
        <Shield class="size-3 shrink-0" />
        <span>{{ hoveredInfo.protection }}</span>
      </div>

      <div
        v-if="hoveredInfo.provinceMoney !== null"
        class="inline-flex items-center gap-1 rounded-md bg-secondary/75 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-300 tabular-nums"
        title="Казна провинции"
      >
        <Coins class="size-3 shrink-0" />
        <span>{{ hoveredInfo.provinceMoney }}</span>
      </div>
    </div>
  </Transition>
</template>
