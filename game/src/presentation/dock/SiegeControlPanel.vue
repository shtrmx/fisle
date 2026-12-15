<script setup lang="ts">
import {computed} from 'vue';
import {
  AlertTriangle,
  CircleDot,
  Clock,
  Coins,
  Crosshair,
  Flame,
  Info,
  Sparkles,
  Swords,
  X,
} from 'lucide-vue-next';
import {CatapultAmmoType, EntityType} from '@/domain/game/types';
import {
  CATAPULT_AMMO_META,
  CATAPULT_REGENERATOR_DAMAGE_BONUS,
  ENTITY_META,
  getAvailableCatapultAmmo,
  getCatapultAmmoBlastRadius,
  getCatapultAmmoCost,
  getCatapultAmmoRange,
  getEffectiveCatapultAmmoDamage,
  isHexInRegeneratorRadius,
} from '@/domain/game/rules';
import type {
  AmmoPreviewId,
  PreviewToolId,
} from '@/infrastructure/three/figurinePreviewRenderer';
import type {AmmoOptionView} from '@/presentation/dock/dockTypes';
import {useGameStore} from '@/application/stores/useGameStore';
import FigurineCanvas3D from '@/presentation/FigurineCanvas3D.vue';
import {Button} from '@/components/ui/button';
import Tooltip from '@/components/ui/tooltip/Tooltip.vue';

const emit = defineEmits<{
  openInfo: [tool: PreviewToolId];
}>();

const store = useGameStore();

function ammoTypeToPreviewTool(ammoType: CatapultAmmoType): AmmoPreviewId {
  if (ammoType === CatapultAmmoType.ARROWS) return 'AMMO_ARROWS';
  if (ammoType === CatapultAmmoType.FIRE) return 'AMMO_FIRE';
  return 'AMMO_STONE';
}

function ammoShortLabel(ammoType: CatapultAmmoType): string {
  if (ammoType === CatapultAmmoType.ARROWS) return 'Стрелы';
  if (ammoType === CatapultAmmoType.FIRE) return 'Огонь';
  return 'Камень';
}

const siegeContext = computed(() => {
  void store.boardVersion;
  const cat = store.selectedCatapultCell;
  if (!cat) return null;

  const prov = cat.provinceId ? store.gameState.provinces[cat.provinceId] : null;
  const money = prov?.money ?? 0;
  const ammoTypes = getAvailableCatapultAmmo(cat.entity);
  const inRegenerator = isHexInRegeneratorRadius(
    store.gameState,
    cat.faction,
    cat.key,
  );

  const options: AmmoOptionView[] = ammoTypes.map((type) => {
    const meta = CATAPULT_AMMO_META[type];
    const range = getCatapultAmmoRange(cat.entity, type);
    const dmg = getEffectiveCatapultAmmoDamage(
      store.gameState,
      cat.faction,
      cat.entity,
      cat.key,
      type,
    );
    const radius = getCatapultAmmoBlastRadius(type);
    return {
      type,
      previewTool: ammoTypeToPreviewTool(type),
      label: meta.label,
      shortLabel: ammoShortLabel(type),
      cost: meta.cost,
      affordable: money >= meta.cost,
      active: store.selectedCatapultAmmo === type,
      maxRange: range.max,
      blastRadius: radius,
      durationTurns: meta.durationTurns,
      damage: dmg,
      boosted: inRegenerator && type !== CatapultAmmoType.FIRE,
    };
  });

  return {
    unitTitle:
      cat.entity === EntityType.HEAVY_CATAPULT
        ? ENTITY_META[EntityType.HEAVY_CATAPULT].label
        : ENTITY_META[EntityType.CATAPULT].label,
    inRegenerator,
    provinceMoney: money,
    options,
  };
});

const pendingShot = computed(() => {
  const pending = store.pendingCatapultShot;
  if (!pending) return null;
  const meta = CATAPULT_AMMO_META[pending.ammoType];
  return {
    label: meta.label,
    previewTool: ammoTypeToPreviewTool(pending.ammoType),
    cost: getCatapultAmmoCost(pending.ammoType),
    blastRadius: getCatapultAmmoBlastRadius(pending.ammoType),
    hitCount: store.pendingCatapultHitCount,
    friendlyHitCount: store.pendingCatapultFriendlyHitCount,
  };
});
</script>

<template>
  <div
    v-if="siegeContext"
    class="pointer-events-auto mb-2 w-full max-w-[660px] rounded-2xl border bg-card/95 p-2 sm:p-2.5 shadow-2xl backdrop-blur-md space-y-2 transition-colors"
    :class="pendingShot ? 'border-rose-500/65' : 'border-primary/50'"
  >
    <!-- Top Tactical Bar: Either Aiming Prompt OR Target Locked Confirmation -->
    <div
      v-if="pendingShot"
      class="flex items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-2.5 py-2 sm:px-3"
    >
      <div class="flex items-center gap-2 sm:gap-3 min-w-0">
        <div
          class="size-10 shrink-0 overflow-hidden rounded-lg bg-background/75 border border-border/60"
        >
          <FigurineCanvas3D
            :tool="pendingShot.previewTool"
            :faction="store.viewerFactionId"
          />
        </div>

        <div class="min-w-0 flex flex-col gap-0.5">
          <div class="flex items-center gap-2 text-xs font-semibold text-foreground">
            <span class="truncate">{{ pendingShot.label }}</span>
            <span
              class="inline-flex items-center gap-1 font-mono text-sm font-black tabular-nums text-amber-300 shrink-0"
              title="Стоимость залпа"
            >
              <Coins class="size-3.5 shrink-0" />
              -{{ pendingShot.cost }}
            </span>
          </div>

          <div class="flex items-center gap-2.5 font-mono text-[11px] tabular-nums text-muted-foreground">
            <span
              class="inline-flex items-center gap-1 font-semibold"
              :class="
                pendingShot.hitCount > 0 ? 'text-rose-300' : 'text-muted-foreground'
              "
              title="Целей в зоне поражения"
            >
              <Crosshair class="size-3.5 shrink-0 text-rose-400" />
              {{
                pendingShot.hitCount > 0
                  ? `${pendingShot.hitCount} цел.`
                  : 'Пустой гекс'
              }}
            </span>
            <span
              v-if="pendingShot.friendlyHitCount > 0"
              class="inline-flex items-center gap-1 font-semibold text-amber-300"
              title="Огонь по своим! В зоне поражения находятся ваши силы"
            >
              <AlertTriangle class="size-3.5 shrink-0 text-amber-400" />
              Свои: {{ pendingShot.friendlyHitCount }}
            </span>
            <span
              v-if="pendingShot.blastRadius > 0"
              class="inline-flex items-center gap-1 text-amber-300"
              title="Радиус поражения"
            >
              <CircleDot class="size-3.5 shrink-0" />
              {{ pendingShot.blastRadius }}
            </span>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-1.5 shrink-0">
        <Button
          variant="outline"
          size="icon"
          class="size-10 sm:size-10 cursor-pointer"
          aria-label="Отменить прицел"
          @click="store.cancelPendingCatapultShot()"
        >
          <X class="size-4" />
        </Button>

        <Button
          variant="destructive"
          size="sm"
          class="h-10 min-w-[92px] sm:min-w-[112px] gap-1.5 px-3.5 text-sm font-bold shadow-md cursor-pointer"
          aria-label="Подтвердить выстрел"
          @click="store.confirmPendingCatapultShot()"
        >
          <Flame class="size-4 shrink-0" />
          <span>Огонь</span>
        </Button>
      </div>
    </div>

    <div
      v-else
      class="flex items-center justify-between gap-2 px-1 text-xs text-muted-foreground"
    >
      <div class="flex items-center gap-2 min-w-0">
        <Crosshair class="size-3.5 shrink-0 text-primary" />
        <span class="font-display font-bold text-foreground truncate">
          {{ siegeContext.unitTitle }}
        </span>
        <span class="hidden sm:inline" aria-hidden="true">·</span>
        <span class="hidden sm:inline truncate">
          Без лимита выстрелов · выберите снаряд и цель
        </span>
        <span
          v-if="siegeContext.inRegenerator"
          class="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-400 shrink-0"
          title="Усиление от Регенератора"
        >
          <Sparkles class="size-3 shrink-0" />
          +{{ CATAPULT_REGENERATOR_DAMAGE_BONUS }} урон
        </span>
      </div>

      <button
        type="button"
        class="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer shrink-0"
        aria-label="Снять выбор орудия"
        title="Отмена (Esc)"
        @click="store.clearSelection()"
      >
        <X class="size-4" />
      </button>
    </div>

    <!-- Single-Row Ammo Selector Grid (Guaranteed 1 Row on Mobile & Desktop) -->
    <div
      class="grid items-stretch gap-1.5 sm:gap-2"
      :class="
        siegeContext.options.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
      "
    >
      <div
        v-for="opt in siegeContext.options"
        :key="opt.type"
        role="button"
        tabindex="0"
        :aria-label="opt.label"
        :aria-pressed="opt.active"
        class="group relative flex flex-col justify-between sm:flex-row sm:items-center gap-1 sm:gap-2.5 rounded-xl border px-1.5 py-1.5 sm:px-2.5 sm:py-2 transition-colors duration-150 cursor-pointer select-none min-w-0 active:scale-[0.98]"
        :class="
          opt.active
            ? 'border-primary bg-primary/15 ring-1 ring-primary/60 shadow-sm'
            : opt.affordable
              ? 'border-border/75 bg-secondary/50 hover:border-border hover:bg-secondary/75'
              : 'border-border/45 bg-muted/30 opacity-55 hover:opacity-80'
        "
        @click="store.selectCatapultAmmo(opt.type)"
        @keydown.enter.prevent="store.selectCatapultAmmo(opt.type)"
        @keydown.space.prevent="store.selectCatapultAmmo(opt.type)"
      >
        <!-- Mobile Top Bar: Subtle Info Icon (Left) + Crisp Cost (Right) -->
        <div class="flex sm:hidden w-full items-center justify-between gap-1">
          <button
            type="button"
            class="flex size-5 items-center justify-center rounded-md text-muted-foreground/80 hover:text-foreground active:bg-accent/70 transition-colors cursor-pointer shrink-0"
            :aria-label="`Подробнее: ${opt.label}`"
            @click.stop="emit('openInfo', opt.previewTool)"
          >
            <Info class="size-3.5" />
          </button>

          <div
            class="inline-flex items-center gap-0.5 font-mono text-xs font-black leading-none tabular-nums"
            :class="opt.affordable ? 'text-amber-300' : 'text-rose-400'"
          >
            <Coins class="size-3 shrink-0" />
            <span>{{ opt.cost }}</span>
          </div>
        </div>

        <!-- 3D Rotating Ammo Showcase (Centered & Larger on Mobile, Left on Desktop) -->
        <div class="flex flex-col items-center sm:contents">
          <div
            class="relative flex size-[52px] sm:size-[56px] shrink-0 items-center justify-center -my-0.5 sm:my-0"
          >
            <FigurineCanvas3D
              :tool="opt.previewTool"
              :faction="store.viewerFactionId"
              :size="56"
              class="size-[52px] sm:size-[56px]"
            />
          </div>

          <span
            class="sm:hidden text-[11px] font-semibold leading-tight text-foreground truncate max-w-full"
          >
            {{ opt.shortLabel }}
          </span>
        </div>

        <!-- Metrics Column -->
        <div
          class="flex w-full sm:flex-1 flex-col justify-between gap-1.5 border-t border-border/45 pt-1 sm:border-t-0 sm:pt-0 min-w-0"
        >
          <!-- Desktop Top Row: Short Title + Prominent Cost + Info Button -->
          <div class="hidden sm:flex items-center justify-between gap-1.5 min-w-0">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="text-xs font-semibold text-foreground truncate">
                {{ opt.shortLabel }}
              </span>
              <span
                class="inline-flex items-center gap-0.5 font-mono text-sm font-black leading-none tabular-nums shrink-0"
                :class="opt.affordable ? 'text-amber-300' : 'text-rose-400'"
                title="Стоимость выстрела"
              >
                <Coins class="size-3.5 shrink-0" />
                {{ opt.cost }}
              </span>
            </div>

            <Tooltip>
              <template #trigger>
                <button
                  type="button"
                  class="flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer shrink-0"
                  :aria-label="`Подробнее: ${opt.label}`"
                  @click.stop="emit('openInfo', opt.previewTool)"
                >
                  <Info class="size-3.5" />
                </button>
              </template>
              <span>{{ opt.label }}</span>
            </Tooltip>
          </div>

          <!-- Clean Uncramped Stats (2x2 Mini-Grid on Mobile When 4 Stats, Single Airy Row Otherwise) -->
          <div
            class="font-mono text-[10.5px] sm:text-xs font-semibold leading-tight tabular-nums whitespace-nowrap"
            :class="
              opt.durationTurns > 1 && opt.blastRadius > 0
                ? 'grid grid-cols-2 justify-items-center gap-x-1 gap-y-0.5 sm:flex sm:items-center sm:justify-start sm:gap-2'
                : 'flex items-center justify-center sm:justify-start gap-2'
            "
          >
            <span
              class="inline-flex items-center gap-0.5"
              :class="opt.boosted ? 'text-emerald-400' : 'text-foreground'"
              title="Урон"
            >
              <Swords class="size-3 sm:size-3.5 shrink-0 opacity-80" />
              {{ opt.damage }}
            </span>

            <span
              class="inline-flex items-center gap-0.5 text-foreground"
              title="Макс. дальность"
            >
              <Crosshair class="size-3 sm:size-3.5 shrink-0 opacity-80" />
              {{ opt.maxRange }}
            </span>

            <span
              v-if="opt.blastRadius > 0"
              class="inline-flex items-center gap-0.5 text-amber-300"
              title="Радиус поражения"
            >
              <CircleDot class="size-3 sm:size-3.5 shrink-0 opacity-80" />
              {{ opt.blastRadius }}
            </span>

            <span
              v-if="opt.durationTurns > 1"
              class="inline-flex items-center gap-0.5 text-orange-400"
              title="Длительность (ходы)"
            >
              <Clock class="size-3 sm:size-3.5 shrink-0 opacity-80" />
              {{ opt.durationTurns }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
