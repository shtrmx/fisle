<script setup lang="ts">
import {Coins, Info, X} from 'lucide-vue-next';
import type {PreviewToolId} from '@/infrastructure/three/figurinePreviewRenderer';
import type {GroupButtonView} from '@/presentation/dock/dockTypes';

defineProps<{
  inspector: GroupButtonView;
}>();

const emit = defineEmits<{
  openInfo: [tool: PreviewToolId];
  clearSelection: [];
}>();
</script>

<template>
  <div
    class="pointer-events-auto mb-2 flex w-full max-w-[680px] items-center justify-between gap-2 rounded-2xl border border-border/80 bg-card/95 px-3 py-2 shadow-sm backdrop-blur-md"
  >
    <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
      <span class="truncate text-xs sm:text-sm font-semibold text-foreground">
        {{ inspector.meta.title }}
      </span>

      <span
        class="inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums"
        :class="
          inspector.meta.priceTone === 'emerald'
            ? 'text-emerald-400'
            : inspector.meta.affordable
              ? 'text-amber-300'
              : 'text-rose-400'
        "
      >
        <Coins class="size-3.5 shrink-0" />
        {{ inspector.meta.costLabel }}
      </span>

      <div
        v-if="inspector.meta.stats.length > 0"
        class="flex flex-wrap items-center gap-x-2.5 gap-y-0.5"
      >
        <span
          v-for="stat in inspector.meta.stats"
          :key="stat.key"
          :title="stat.title"
          class="inline-flex items-center gap-1 font-mono text-[11px] font-semibold tabular-nums"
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
          <component :is="stat.icon" class="size-3 shrink-0 opacity-85" />
          <span>{{ stat.value }}</span>
        </span>
      </div>
    </div>

    <div class="flex shrink-0 items-center gap-1">
      <button
        type="button"
        class="flex size-7 items-center justify-center rounded-lg border border-border/75 bg-secondary/65 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        aria-label="Подробнее"
        title="Подробнее"
        @click="emit('openInfo', inspector.currentTool)"
      >
        <Info class="size-3.5" />
      </button>

      <button
        type="button"
        class="flex size-7 items-center justify-center rounded-lg border border-border/75 bg-secondary/65 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        aria-label="Снять выбор"
        title="Снять выбор (Esc)"
        @click="emit('clearSelection')"
      >
        <X class="size-3.5" />
      </button>
    </div>
  </div>
</template>
