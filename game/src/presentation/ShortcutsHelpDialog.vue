<script setup lang="ts">
import {ref, watch} from 'vue';
import {
  Castle,
  Coins,
  Compass,
  Crosshair,
  Gamepad2,
  Keyboard,
  LayoutGrid,
  Play,
  Sparkles,
  Swords,
} from 'lucide-vue-next';
import {
  SHORTCUT_GROUPS,
  type ShortcutGroup,
} from '@/domain/input/shortcuts';
import {
  GAMEPAD_BINDING_GROUPS,
  type GamepadBindingGroup,
} from '@/domain/input/gamepad';
import {useGamepadStatus} from '@/application/composables/useGamepadControls';
import {useGameStore} from '@/application/stores/useGameStore';
import ModalDialog from '@/components/ui/dialog/ModalDialog.vue';

const store = useGameStore();
const {isGamepadConnected, activeGamepadName, isGamepadModeActive} =
  useGamepadStatus();

const activeTab = ref<'keyboard' | 'gamepad'>('keyboard');

watch(
  () => store.showShortcutsDialog,
  (isOpen) => {
    if (isOpen && isGamepadModeActive.value) {
      activeTab.value = 'gamepad';
    }
  },
);

function iconForGroup(id: ShortcutGroup['id']) {
  switch (id) {
    case 'units':
      return Swords;
    case 'siege':
      return Crosshair;
    case 'economy':
      return Coins;
    case 'defense':
      return Castle;
    case 'extra':
      return Sparkles;
    case 'turn':
      return Play;
    case 'camera':
      return Compass;
    case 'interface':
      return LayoutGrid;
  }
}

function iconForGamepadGroup(id: GamepadBindingGroup['id']) {
  switch (id) {
    case 'board':
      return Compass;
    case 'actions':
      return Swords;
    case 'ui':
      return LayoutGrid;
  }
}
</script>

<template>
  <ModalDialog
    :open="store.showShortcutsDialog"
    title="Управление"
    content-class="w-[min(95vw,760px)] max-h-[86vh] overflow-y-auto"
    @update:open="(val) => (store.showShortcutsDialog = val)"
  >
    <div class="space-y-3">
      <!-- Segmented Switcher: Keyboard vs Gamepad -->
      <div
        role="tablist"
        class="grid w-full grid-cols-2 gap-1 rounded-lg border border-border bg-secondary/45 p-1"
      >
        <button
          type="button"
          role="tab"
          data-gamepad-tab
          :aria-selected="activeTab === 'keyboard'"
          class="flex h-8 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer"
          :class="
            activeTab === 'keyboard'
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          "
          @click="activeTab = 'keyboard'"
        >
          <Keyboard class="size-3.5 shrink-0" />
          <span>Клавиатура</span>
        </button>

        <button
          type="button"
          role="tab"
          data-gamepad-tab
          :aria-selected="activeTab === 'gamepad'"
          class="flex h-8 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer"
          :class="
            activeTab === 'gamepad'
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          "
          @click="activeTab = 'gamepad'"
        >
          <Gamepad2 class="size-3.5 shrink-0" />
          <span>Геймпад</span>
        </button>
      </div>

      <!-- Keyboard Bindings -->
      <template v-if="activeTab === 'keyboard'">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <section
            v-for="group in SHORTCUT_GROUPS"
            :key="group.id"
            class="rounded-lg border border-border bg-secondary/30 p-3 space-y-2"
          >
            <header
              class="flex items-center gap-1.5 border-b border-border/70 pb-1.5 text-xs font-semibold text-foreground"
            >
              <component
                :is="iconForGroup(group.id)"
                class="size-3.5 text-primary shrink-0"
              />
              <span>{{ group.title }}</span>
            </header>

            <ul class="space-y-1.5">
              <li
                v-for="item in group.items"
                :key="item.id"
                class="flex items-center justify-between gap-2 text-xs"
              >
                <span class="text-muted-foreground truncate">
                  {{ item.label }}
                </span>

                <div class="flex items-center gap-1 shrink-0">
                  <span class="inline-flex items-center gap-0.5">
                    <kbd
                      v-for="(k, idx) in item.keys"
                      :key="`${item.id}-k-${idx}`"
                      class="inline-flex min-w-5 h-5 items-center justify-center rounded border border-border bg-background px-1.5 font-mono text-[10px] font-semibold text-foreground shadow-xs"
                    >
                      {{ k }}
                    </kbd>
                  </span>

                  <template v-if="item.altKeys && item.altKeys.length > 0">
                    <span class="text-[10px] text-muted-foreground">/</span>
                    <span class="inline-flex items-center gap-0.5">
                      <kbd
                        v-for="(ak, idx) in item.altKeys"
                        :key="`${item.id}-ak-${idx}`"
                        class="inline-flex min-w-5 h-5 items-center justify-center rounded border border-border bg-background px-1.5 font-mono text-[10px] font-semibold text-foreground shadow-xs"
                      >
                        {{ ak }}
                      </kbd>
                    </span>
                  </template>
                </div>
              </li>
            </ul>
          </section>
        </div>

        <div
          class="flex items-center justify-between border-t border-border/70 pt-2 text-[11px] text-muted-foreground"
        >
          <span class="inline-flex items-center gap-1.5">
            <Keyboard class="size-3.5 text-primary" />
            <span>Работают в раскладках EN и RU</span>
          </span>
          <span class="inline-flex items-center gap-1">
            <kbd
              class="inline-flex h-5 items-center rounded border border-border bg-background px-1.5 font-mono text-[10px] font-semibold text-foreground"
            >
              Ctrl
            </kbd>
            <span>+</span>
            <kbd
              class="inline-flex h-5 items-center rounded border border-border bg-background px-1.5 font-mono text-[10px] font-semibold text-foreground"
            >
              /
            </kbd>
          </span>
        </div>
      </template>

      <!-- Gamepad Bindings -->
      <template v-else>
        <div
          class="flex items-center justify-between rounded-lg border border-border/80 bg-secondary/25 px-3 py-2 text-xs"
        >
          <span class="inline-flex items-center gap-2 min-w-0">
            <Gamepad2
              class="size-4 shrink-0"
              :class="isGamepadConnected ? 'text-emerald-400' : 'text-muted-foreground'"
            />
            <span class="truncate text-foreground font-medium">
              {{
                isGamepadConnected
                  ? `Подключён: ${activeGamepadName ?? 'Контроллер'}`
                  : 'Подключите контроллер (Xbox, PlayStation, Switch Pro) и нажмите любую кнопку'
              }}
            </span>
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <section
            v-for="group in GAMEPAD_BINDING_GROUPS"
            :key="group.id"
            class="rounded-lg border border-border bg-secondary/30 p-3 space-y-2"
            :class="group.id === 'ui' ? 'sm:col-span-2' : ''"
          >
            <header
              class="flex items-center gap-1.5 border-b border-border/70 pb-1.5 text-xs font-semibold text-foreground"
            >
              <component
                :is="iconForGamepadGroup(group.id)"
                class="size-3.5 text-primary shrink-0"
              />
              <span>{{ group.title }}</span>
            </header>

            <ul class="space-y-1.5">
              <li
                v-for="item in group.items"
                :key="item.id"
                class="flex items-center justify-between gap-2 text-xs"
              >
                <span class="text-muted-foreground truncate">
                  {{ item.label }}
                </span>

                <div class="flex items-center gap-1 shrink-0">
                  <kbd
                    v-for="(btn, idx) in item.buttons"
                    :key="`${item.id}-b-${idx}`"
                    class="inline-flex min-w-6 h-5 items-center justify-center rounded border border-border bg-background px-1.5 font-mono text-[10px] font-semibold text-foreground shadow-xs"
                  >
                    {{ btn }}
                  </kbd>
                </div>
              </li>
            </ul>
          </section>
        </div>
      </template>
    </div>
  </ModalDialog>
</template>
