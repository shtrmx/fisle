<script setup lang="ts">
import {computed} from 'vue';
import {LogOut, RefreshCw, WifiOff} from 'lucide-vue-next';
import {usePwaInstall} from '@/application/composables/usePwaInstall';
import {useGameStore} from '@/application/stores/useGameStore';

const {isOnline} = usePwaInstall();
const store = useGameStore();

const showOnlineReconnecting = computed(
  () => isOnline.value && store.isOnlineMode && !store.wsConnected,
);
</script>

<template>
  <div
    v-if="!isOnline"
    role="status"
    class="fixed top-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-amber-500/45 bg-card/95 px-3 py-1.5 text-xs font-medium text-amber-300 shadow-lg backdrop-blur-sm"
  >
    <WifiOff class="size-3.5 shrink-0" />
    <span>Нет интернета</span>
  </div>

  <div
    v-else-if="showOnlineReconnecting"
    role="status"
    class="fixed top-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-amber-500/45 bg-card/95 px-3 py-1.5 text-xs font-medium text-amber-200 shadow-xl backdrop-blur-md"
  >
    <RefreshCw class="size-3.5 shrink-0 animate-spin text-amber-300" />
    <span class="whitespace-nowrap">Переподключение…</span>

    <button
      type="button"
      class="ml-0.5 rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors cursor-pointer"
      @click="store.retryOnlineReconnect()"
    >
      Повторить
    </button>

    <button
      type="button"
      class="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
      title="Выйти в меню"
      aria-label="Выйти в меню"
      @click="store.leaveOnlineGame()"
    >
      <LogOut class="size-3.5" />
    </button>
  </div>
</template>
