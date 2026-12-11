<script setup lang="ts">
import {computed, ref} from 'vue';
import {
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Crown,
  Link2,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  Minus,
  Play,
  Plus,
  Settings2,
  ShieldOff,
  Trash2,
  UserX,
  Users,
} from 'lucide-vue-next';
import {
  FACTION_PALETTES,
  PLAYABLE_FACTIONS,
  TURN_TIME_LIMIT_OPTIONS,
  getTurnTimeLimitSeconds,
} from '@/domain/game/rules';
import {
  AiDifficulty,
  MapSize,
  ScenarioId,
  TreeSpawnRate,
} from '@/domain/game/types';
import {buildRoomInviteUrl} from '@/infrastructure/multiplayer/wsClient';
import {useGameStore} from '@/application/stores/useGameStore';
import {Button} from '@/components/ui/button';
import Select, {type SelectOption} from '@/components/ui/select/Select.vue';

const store = useGameStore();
const copied = ref(false);
const copiedLink = ref(false);
const confirmDisband = ref(false);
const showHostSettings = ref(true);
let copyTimer = 0;
let copyLinkTimer = 0;

const MAP_SIZE_LABELS: Record<MapSize, string> = {
  [MapSize.SMALL]: 'Малая',
  [MapSize.MEDIUM]: 'Средняя',
  [MapSize.LARGE]: 'Большая',
  [MapSize.GIANT]: 'Гигантская',
};

const SCENARIO_LABELS: Record<ScenarioId, string> = {
  [ScenarioId.ARCHIPELAGO]: 'Архипелаг',
  [ScenarioId.TWIN_CONTINENTS]: 'Два материка',
  [ScenarioId.CITADEL_RING]: 'Кольцо цитаделей',
  [ScenarioId.RANDOM]: 'Случайный материк',
};

const DIFFICULTY_LABELS: Record<AiDifficulty, string> = {
  [AiDifficulty.EASY]: 'Спокойный',
  [AiDifficulty.BALANCED]: 'Тактик',
  [AiDifficulty.HARD]: 'Мастер',
};

const TREE_RATE_LABELS: Record<TreeSpawnRate, string> = {
  [TreeSpawnRate.NONE]: 'Выкл',
  [TreeSpawnRate.LOW]: 'Мало',
  [TreeSpawnRate.NORMAL]: 'Обычно',
  [TreeSpawnRate.HIGH]: 'Много',
};

const MAP_SIZE_OPTIONS: readonly SelectOption[] = [
  {value: MapSize.SMALL, label: MAP_SIZE_LABELS[MapSize.SMALL]},
  {value: MapSize.MEDIUM, label: MAP_SIZE_LABELS[MapSize.MEDIUM]},
  {value: MapSize.LARGE, label: MAP_SIZE_LABELS[MapSize.LARGE]},
  {value: MapSize.GIANT, label: MAP_SIZE_LABELS[MapSize.GIANT]},
];

const SCENARIO_OPTIONS: readonly SelectOption[] = [
  {value: ScenarioId.ARCHIPELAGO, label: SCENARIO_LABELS[ScenarioId.ARCHIPELAGO]},
  {
    value: ScenarioId.TWIN_CONTINENTS,
    label: SCENARIO_LABELS[ScenarioId.TWIN_CONTINENTS],
  },
  {
    value: ScenarioId.CITADEL_RING,
    label: SCENARIO_LABELS[ScenarioId.CITADEL_RING],
  },
  {value: ScenarioId.RANDOM, label: SCENARIO_LABELS[ScenarioId.RANDOM]},
];

const DIFFICULTY_OPTIONS: readonly SelectOption[] = [
  {value: AiDifficulty.EASY, label: DIFFICULTY_LABELS[AiDifficulty.EASY]},
  {
    value: AiDifficulty.BALANCED,
    label: DIFFICULTY_LABELS[AiDifficulty.BALANCED],
  },
  {value: AiDifficulty.HARD, label: DIFFICULTY_LABELS[AiDifficulty.HARD]},
];

const TREE_OPTIONS: readonly SelectOption[] = [
  {value: TreeSpawnRate.NONE, label: TREE_RATE_LABELS[TreeSpawnRate.NONE]},
  {value: TreeSpawnRate.LOW, label: TREE_RATE_LABELS[TreeSpawnRate.LOW]},
  {value: TreeSpawnRate.NORMAL, label: TREE_RATE_LABELS[TreeSpawnRate.NORMAL]},
  {value: TreeSpawnRate.HIGH, label: TREE_RATE_LABELS[TreeSpawnRate.HIGH]},
];

const TURN_LIMIT_OPTIONS: readonly SelectOption[] = TURN_TIME_LIMIT_OPTIONS.map(
  (opt) => ({
    value: String(opt.seconds),
    label: opt.label,
  }),
);

const MAX_FACTIONS = PLAYABLE_FACTIONS.length;

const isVisible = computed(
  () => store.isOnlineMode && store.roomStatus === 'WAITING',
);

const cfg = computed(() => store.roomConfig);
const totalHumans = computed(() => cfg.value?.humanCount ?? 2);
const totalFactions = computed(() => cfg.value?.factionCount ?? 2);
const botCount = computed(() =>
  Math.max(0, totalFactions.value - totalHumans.value),
);

const activePlayers = computed(() =>
  store.onlinePlayers.filter((p) => !p.left),
);

const remainingSlots = computed(() =>
  Math.max(0, totalHumans.value - activePlayers.value.length),
);

const allHumansJoined = computed(
  () => activePlayers.value.length >= totalHumans.value,
);

const canStartMatch = computed(
  () =>
    store.isLocalHost &&
    allHumansJoined.value &&
    totalFactions.value >= 2 &&
    !store.onlineBusy,
);

const minHumans = computed(() => Math.max(1, activePlayers.value.length));
const maxHumans = computed(() => MAX_FACTIONS);
const minBots = computed(() => (totalHumans.value < 2 ? 1 : 0));
const maxBots = computed(() => Math.max(0, MAX_FACTIONS - totalHumans.value));

const currentTurnLimitStr = computed(() =>
  String(cfg.value ? getTurnTimeLimitSeconds(cfg.value) : 600),
);

function adjustHumans(delta: number): void {
  if (!store.isLocalHost) return;
  const nextHumans = Math.max(
    minHumans.value,
    Math.min(maxHumans.value, totalHumans.value + delta),
  );
  if (nextHumans === totalHumans.value) return;
  const nextFactions = Math.max(
    Math.max(2, nextHumans),
    Math.min(MAX_FACTIONS, nextHumans + botCount.value),
  );
  store.updateOnlineRoomConfig({
    factionCount: nextFactions,
    humanCount: nextHumans,
  });
}

function adjustBots(delta: number): void {
  if (!store.isLocalHost) return;
  const nextBots = Math.max(
    minBots.value,
    Math.min(maxBots.value, botCount.value + delta),
  );
  if (nextBots === botCount.value) return;
  store.updateOnlineRoomConfig({
    factionCount: totalHumans.value + nextBots,
    humanCount: totalHumans.value,
  });
}

async function copyToClipboard(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }
}

async function copyRoomCode(): Promise<void> {
  if (!store.roomCode) return;
  await copyToClipboard(store.roomCode);
  copied.value = true;
  window.clearTimeout(copyTimer);
  copyTimer = window.setTimeout(() => {
    copied.value = false;
  }, 1800);
}

async function copyInviteLink(): Promise<void> {
  if (!store.roomCode) return;
  await copyToClipboard(buildRoomInviteUrl(store.roomCode));
  copiedLink.value = true;
  window.clearTimeout(copyLinkTimer);
  copyLinkTimer = window.setTimeout(() => {
    copiedLink.value = false;
  }, 1800);
}
</script>

<template>
  <div
    v-if="isVisible"
    class="fixed inset-0 z-30 flex items-center justify-center bg-background/95 p-3 sm:p-4"
  >
    <div
      class="flex max-h-[92dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl"
    >
      <!-- Header -->
      <div
        class="flex items-center justify-between gap-2 border-b border-border/70 px-4 py-3 sm:px-5"
      >
        <div class="flex items-center gap-2 min-w-0">
          <Users class="size-5 shrink-0 text-primary" />
          <h2 class="font-display text-base sm:text-lg font-bold text-foreground truncate">
            {{ store.roomName || 'Комната' }}
          </h2>
          <Lock
            v-if="store.roomHasPassword"
            class="size-3.5 shrink-0 text-amber-300"
            title="Защищена паролем"
          />
        </div>
        <span
          class="font-mono text-xs font-semibold tabular-nums text-foreground shrink-0"
        >
          {{ activePlayers.length }}/{{ totalHumans }} чел.
          <template v-if="botCount > 0">
            <span class="text-muted-foreground">· {{ botCount }} ИИ</span>
          </template>
        </span>
      </div>

      <!-- Scrollable Body -->
      <div class="flex-1 overflow-y-auto px-4 py-3.5 sm:px-5 space-y-3.5">
        <!-- Shareable Room Code -->
        <div
          class="rounded-lg border border-border bg-secondary/40 p-3 space-y-2"
        >
          <div
            class="flex items-center justify-between gap-2 text-xs text-muted-foreground"
          >
            <span>Код комнаты</span>
            <span v-if="cfg" class="font-mono tabular-nums truncate">
              {{ SCENARIO_LABELS[cfg.scenario] }} ·
              {{ MAP_SIZE_LABELS[cfg.mapSize] }} · {{ totalFactions }} фр.
            </span>
          </div>

          <div class="flex items-center gap-1.5">
            <code
              class="flex-1 rounded-md border border-border bg-background px-2.5 py-2 text-center font-mono text-lg sm:text-xl font-black tracking-[0.2em] text-primary select-all"
            >
              {{ store.roomCode }}
            </code>
            <Button
              variant="secondary"
              size="sm"
              class="h-11 px-2.5 shrink-0 gap-1"
              title="Копировать код комнаты"
              @click="copyRoomCode"
            >
              <Check v-if="copied" class="size-4 text-emerald-400" />
              <Copy v-else class="size-4" />
              <span class="text-xs">{{ copied ? 'Готово' : 'Код' }}</span>
            </Button>
            <Button
              variant="default"
              size="sm"
              class="h-11 px-2.5 shrink-0 gap-1"
              title="Копировать ссылку-приглашение"
              @click="copyInviteLink"
            >
              <Check v-if="copiedLink" class="size-4" />
              <Link2 v-else class="size-4" />
              <span class="text-xs">{{ copiedLink ? 'Готово' : 'Ссылка' }}</span>
            </Button>
          </div>
        </div>

        <!-- Connected Players + Empty Human Slots -->
        <div class="space-y-1.5">
          <div
            v-for="player in activePlayers"
            :key="player.playerId"
            class="flex items-center justify-between gap-2 rounded-lg border border-border bg-secondary/45 px-3 py-2 text-xs"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <span
                class="inline-block size-3.5 shrink-0 rounded-xs border border-white/25"
                :style="{
                  backgroundColor:
                    FACTION_PALETTES[player.factionId]?.tileHex ?? '#94a3b8',
                }"
              />
              <span class="font-semibold text-foreground truncate">
                {{ player.nickname }}
              </span>
              <span
                v-if="player.playerId === store.localPlayerId"
                class="text-[11px] font-semibold text-primary shrink-0"
              >
                Вы
              </span>
              <Crown
                v-if="player.isHost"
                class="size-3.5 text-amber-400 shrink-0"
                title="Лидер комнаты"
              />
            </div>

            <div class="flex items-center gap-1.5 shrink-0 text-[11px]">
              <span
                class="inline-block size-2 rounded-full"
                :class="player.online ? 'bg-emerald-400' : 'bg-zinc-500'"
              />
              <span
                :class="
                  player.online ? 'text-emerald-400' : 'text-muted-foreground'
                "
              >
                {{ player.online ? 'В сети' : 'Офлайн' }}
              </span>
              <button
                v-if="
                  store.isLocalHost && player.playerId !== store.localPlayerId
                "
                type="button"
                class="ml-1 inline-flex size-6 items-center justify-center rounded border border-border/80 bg-background/70 text-muted-foreground hover:border-rose-500/50 hover:text-rose-400 transition-colors cursor-pointer"
                title="Выгнать игрока"
                @click="store.kickOnlinePlayer(player.playerId)"
              >
                <UserX class="size-3.5" />
              </button>
            </div>
          </div>

          <div
            v-for="slot in remainingSlots"
            :key="`empty-${slot}`"
            class="flex items-center justify-between gap-2 rounded-lg border border-dashed border-border bg-secondary/20 px-3 py-2 text-xs text-muted-foreground"
          >
            <div class="flex items-center gap-2">
              <Loader2 class="size-3.5 animate-spin opacity-70" />
              <span>Ожидание игрока...</span>
            </div>
          </div>

          <div
            v-if="botCount > 0 && cfg"
            class="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-secondary/25 px-3 py-2 text-xs text-muted-foreground"
          >
            <div class="flex items-center gap-2">
              <Bot class="size-3.5 text-primary shrink-0" />
              <span>ИИ-державы: <strong class="font-mono tabular-nums text-foreground">{{ botCount }}</strong></span>
            </div>
            <span class="text-[11px] text-foreground/85">
              {{ DIFFICULTY_LABELS[cfg.difficulty] }}
            </span>
          </div>
        </div>

        <!-- Live Match Settings (Editable by Host, Read-Only Summary for Guests) -->
        <div
          v-if="cfg && store.isLocalHost"
          class="rounded-lg border border-border bg-secondary/30 overflow-hidden"
        >
          <button
            type="button"
            class="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs font-semibold text-foreground hover:bg-secondary/50 transition-colors cursor-pointer"
            @click="showHostSettings = !showHostSettings"
          >
            <span class="inline-flex items-center gap-2">
              <Settings2 class="size-3.5 text-primary shrink-0" />
              <span>Настройки партии</span>
            </span>
            <ChevronUp
              v-if="showHostSettings"
              class="size-4 text-muted-foreground shrink-0"
            />
            <ChevronDown
              v-else
              class="size-4 text-muted-foreground shrink-0"
            />
          </button>

          <div
            v-if="showHostSettings"
            class="border-t border-border/60 p-3 space-y-3"
          >
            <!-- Players & AI Steppers -->
            <div class="grid grid-cols-2 gap-2">
              <div
                class="flex items-center justify-between rounded-md border border-border bg-background/70 px-2 py-1.5"
              >
                <div class="min-w-0">
                  <div class="text-[10px] text-muted-foreground leading-tight">
                    Игроки
                  </div>
                  <div
                    class="font-mono text-sm font-bold tabular-nums text-foreground"
                  >
                    {{ totalHumans }}
                  </div>
                </div>
                <div class="flex items-center gap-1">
                  <button
                    type="button"
                    :disabled="totalHumans <= minHumans"
                    class="flex size-7 items-center justify-center rounded border border-border bg-secondary/70 text-foreground hover:bg-accent disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    aria-label="Уменьшить число игроков"
                    @click="adjustHumans(-1)"
                  >
                    <Minus class="size-3.5" />
                  </button>
                  <button
                    type="button"
                    :disabled="totalHumans >= maxHumans"
                    class="flex size-7 items-center justify-center rounded border border-border bg-secondary/70 text-foreground hover:bg-accent disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    aria-label="Добавить слот игрока"
                    @click="adjustHumans(1)"
                  >
                    <Plus class="size-3.5" />
                  </button>
                </div>
              </div>

              <div
                class="flex items-center justify-between rounded-md border border-border bg-background/70 px-2 py-1.5"
              >
                <div class="min-w-0">
                  <div class="text-[10px] text-muted-foreground leading-tight">
                    Боты (ИИ)
                  </div>
                  <div
                    class="font-mono text-sm font-bold tabular-nums text-foreground"
                  >
                    {{ botCount }}
                  </div>
                </div>
                <div class="flex items-center gap-1">
                  <button
                    type="button"
                    :disabled="botCount <= minBots"
                    class="flex size-7 items-center justify-center rounded border border-border bg-secondary/70 text-foreground hover:bg-accent disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    aria-label="Убрать ИИ"
                    @click="adjustBots(-1)"
                  >
                    <Minus class="size-3.5" />
                  </button>
                  <button
                    type="button"
                    :disabled="botCount >= maxBots"
                    class="flex size-7 items-center justify-center rounded border border-border bg-secondary/70 text-foreground hover:bg-accent disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    aria-label="Добавить ИИ"
                    @click="adjustBots(1)"
                  >
                    <Plus class="size-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <!-- Map Scenario & Map Size -->
            <div class="grid grid-cols-2 gap-2">
              <div class="min-w-0 space-y-1">
                <label class="text-[11px] font-medium text-muted-foreground">
                  Карта
                </label>
                <Select
                  :model-value="cfg.scenario"
                  :options="SCENARIO_OPTIONS"
                  @update:model-value="
                    (v) =>
                      store.updateOnlineRoomConfig({scenario: v as ScenarioId})
                  "
                />
              </div>

              <div class="min-w-0 space-y-1">
                <label class="text-[11px] font-medium text-muted-foreground">
                  Размер
                </label>
                <Select
                  :model-value="cfg.mapSize"
                  :options="MAP_SIZE_OPTIONS"
                  @update:model-value="
                    (v) => store.updateOnlineRoomConfig({mapSize: v as MapSize})
                  "
                />
              </div>
            </div>

            <!-- AI Difficulty, Trees & Turn Timer -->
            <div class="grid grid-cols-2 gap-2">
              <div class="min-w-0 space-y-1">
                <label class="text-[11px] font-medium text-muted-foreground">
                  Сложность ИИ
                </label>
                <Select
                  :model-value="cfg.difficulty"
                  :options="DIFFICULTY_OPTIONS"
                  @update:model-value="
                    (v) =>
                      store.updateOnlineRoomConfig({
                        difficulty: v as AiDifficulty,
                      })
                  "
                />
              </div>

              <div class="min-w-0 space-y-1">
                <label class="text-[11px] font-medium text-muted-foreground">
                  Деревья
                </label>
                <Select
                  :model-value="cfg.treeSpawnRate"
                  :options="TREE_OPTIONS"
                  @update:model-value="
                    (v) =>
                      store.updateOnlineRoomConfig({
                        treeSpawnRate: v as TreeSpawnRate,
                      })
                  "
                />
              </div>
            </div>

            <div class="min-w-0 space-y-1">
              <label class="text-[11px] font-medium text-muted-foreground">
                Лимит времени на ход
              </label>
              <Select
                :model-value="currentTurnLimitStr"
                :options="TURN_LIMIT_OPTIONS"
                @update:model-value="
                  (v) =>
                    store.updateOnlineRoomConfig({
                      turnTimeLimitSeconds: Number.parseInt(v, 10) || 0,
                    })
                "
              />
            </div>

            <!-- Diplomacy & Fog of War -->
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                role="checkbox"
                :aria-checked="cfg.diplomacyEnabled"
                class="flex h-9 items-center justify-between gap-2 rounded-md border px-2.5 text-xs font-medium transition-colors cursor-pointer"
                :class="
                  cfg.diplomacyEnabled
                    ? 'border-primary/50 bg-primary/10 text-foreground'
                    : 'border-border bg-background/60 text-muted-foreground hover:text-foreground'
                "
                @click="
                  store.updateOnlineRoomConfig({
                    diplomacyEnabled: !cfg.diplomacyEnabled,
                  })
                "
              >
                <span class="truncate">Дипломатия</span>
                <span
                  class="flex size-4 shrink-0 items-center justify-center rounded border"
                  :class="
                    cfg.diplomacyEnabled
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background'
                  "
                >
                  <Check v-if="cfg.diplomacyEnabled" class="size-3 stroke-[2.75]" />
                </span>
              </button>

              <button
                type="button"
                role="checkbox"
                :aria-checked="cfg.fogOfWar"
                class="flex h-9 items-center justify-between gap-2 rounded-md border px-2.5 text-xs font-medium transition-colors cursor-pointer"
                :class="
                  cfg.fogOfWar
                    ? 'border-primary/50 bg-primary/10 text-foreground'
                    : 'border-border bg-background/60 text-muted-foreground hover:text-foreground'
                "
                @click="
                  store.updateOnlineRoomConfig({fogOfWar: !cfg.fogOfWar})
                "
              >
                <span class="truncate">Туман войны</span>
                <span
                  class="flex size-4 shrink-0 items-center justify-center rounded border"
                  :class="
                    cfg.fogOfWar
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background'
                  "
                >
                  <Check v-if="cfg.fogOfWar" class="size-3 stroke-[2.75]" />
                </span>
              </button>
            </div>

            <!-- Forbid Player Saves Toggle -->
            <button
              type="button"
              role="checkbox"
              :aria-checked="Boolean(cfg.forbidPlayerSaves)"
              class="flex w-full items-center justify-between gap-2.5 rounded-md border px-2.5 py-2 text-left transition-colors cursor-pointer"
              :class="
                cfg.forbidPlayerSaves
                  ? 'border-amber-500/50 bg-amber-500/10 text-foreground'
                  : 'border-border bg-background/60 text-muted-foreground hover:text-foreground'
              "
              @click="
                store.updateOnlineRoomConfig({
                  forbidPlayerSaves: !cfg.forbidPlayerSaves,
                })
              "
            >
              <div class="flex items-center gap-2 min-w-0">
                <ShieldOff
                  class="size-4 shrink-0"
                  :class="
                    cfg.forbidPlayerSaves
                      ? 'text-amber-300'
                      : 'text-muted-foreground'
                  "
                />
                <div class="min-w-0">
                  <div class="text-xs font-semibold text-foreground leading-tight">
                    Запретить сохранение игрокам
                  </div>
                  <div class="text-[10px] text-muted-foreground leading-snug">
                    Только лидер сможет сохранять партию
                  </div>
                </div>
              </div>
              <span
                class="flex size-4 shrink-0 items-center justify-center rounded border"
                :class="
                  cfg.forbidPlayerSaves
                    ? 'border-amber-400 bg-amber-400 text-zinc-950'
                    : 'border-border bg-background'
                "
              >
                <Check
                  v-if="cfg.forbidPlayerSaves"
                  class="size-3 stroke-[2.75]"
                />
              </span>
            </button>
          </div>
        </div>

        <!-- Guest Read-Only Settings Summary -->
        <div
          v-else-if="cfg"
          class="rounded-lg border border-border/70 bg-secondary/25 px-3 py-2.5 text-xs space-y-1"
        >
          <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-foreground">
            <span class="font-medium">{{ SCENARIO_LABELS[cfg.scenario] }}</span>
            <span class="text-muted-foreground">·</span>
            <span>{{ MAP_SIZE_LABELS[cfg.mapSize] }}</span>
            <span class="text-muted-foreground">·</span>
            <span>Деревья: {{ TREE_RATE_LABELS[cfg.treeSpawnRate] }}</span>
            <template v-if="botCount > 0">
              <span class="text-muted-foreground">·</span>
              <span>ИИ: {{ DIFFICULTY_LABELS[cfg.difficulty] }}</span>
            </template>
          </div>
          <div
            class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground"
          >
            <span>{{ cfg.diplomacyEnabled ? 'Дипломатия вкл.' : 'Без дипломатии' }}</span>
            <span>·</span>
            <span>{{ cfg.fogOfWar ? 'Туман войны' : 'Открытая карта' }}</span>
            <template v-if="cfg.forbidPlayerSaves">
              <span>·</span>
              <span class="text-amber-300 font-medium">
                Сохранение запрещено
              </span>
            </template>
          </div>
        </div>

        <div
          v-if="store.onlineError"
          class="rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
        >
          {{ store.onlineError }}
        </div>
      </div>

      <!-- Footer: Leader Start CTA + Chat / Leave / Disband -->
      <div class="border-t border-border/70 bg-card/95 px-4 py-3 sm:px-5 space-y-2.5">
        <!-- Leader Start Button or Guest Waiting Status -->
        <template v-if="store.isLocalHost">
          <Button
            variant="default"
            size="lg"
            class="h-11 w-full justify-center gap-2 text-sm font-bold"
            :disabled="!canStartMatch"
            @click="store.startOnlineRoom()"
          >
            <Play v-if="allHumansJoined" class="size-4 fill-current" />
            <Loader2 v-else class="size-4 animate-spin" />
            <span>
              {{
                allHumansJoined
                  ? 'Начать игру'
                  : `Ожидание игроков (${activePlayers.length}/${totalHumans})`
              }}
            </span>
          </Button>
        </template>
        <div
          v-else
          class="flex items-center justify-center gap-2 rounded-lg border border-border/75 bg-secondary/35 px-3 py-2 text-xs text-muted-foreground"
        >
          <Loader2 class="size-3.5 animate-spin text-primary shrink-0" />
          <span>
            {{
              allHumansJoined
                ? 'Все игроки в сборе · ожидание старта от лидера...'
                : `Ожидание игроков (${activePlayers.length}/${totalHumans})...`
            }}
          </span>
        </div>

        <div
          v-if="confirmDisband && store.isLocalHost"
          class="rounded-lg border border-destructive/50 bg-destructive/10 p-2.5 space-y-2"
        >
          <p class="text-xs font-medium text-foreground text-center">
            Распустить и удалить комнату для всех игроков?
          </p>
          <div class="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              class="w-full justify-center text-xs"
              @click="confirmDisband = false"
            >
              Отмена
            </Button>
            <Button
              variant="destructive"
              size="sm"
              class="w-full justify-center gap-1.5 text-xs"
              @click="
                confirmDisband = false;
                store.disbandOnlineRoom();
              "
            >
              <Trash2 class="size-3.5" />
              Удалить
            </Button>
          </div>
        </div>

        <div v-else class="flex items-center justify-between gap-2">
          <Button
            variant="outline"
            size="sm"
            class="gap-1.5 text-xs"
            @click="store.showChatDialog = true"
          >
            <MessageSquare class="size-3.5 text-primary" />
            <span>Чат</span>
            <span
              v-if="store.chatMessages.length > 0"
              class="font-mono text-[11px] text-primary"
            >
              ({{ store.chatMessages.length }})
            </span>
          </Button>

          <div class="flex items-center gap-1.5">
            <Button
              variant="destructive"
              size="sm"
              class="gap-1.5 text-xs"
              @click="store.leaveOnlineGame()"
            >
              <LogOut class="size-3.5" />
              <span>Выйти</span>
            </Button>
            <Button
              v-if="store.isLocalHost"
              variant="outline"
              size="icon"
              class="size-8 shrink-0 border-destructive/50 text-destructive hover:bg-destructive hover:text-destructive-foreground"
              aria-label="Распустить и удалить комнату"
              title="Распустить и удалить комнату"
              @click="confirmDisband = true"
            >
              <Trash2 class="size-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
