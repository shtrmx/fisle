<script setup lang="ts">
import {nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue';
import {useGameStore} from '@/application/stores/useGameStore';
import {LoadingDiorama3D} from '@/infrastructure/three/loadingDiorama3D';

const store = useGameStore();
const containerRef = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const webglFallback = ref(false);

let diorama: LoadingDiorama3D | null = null;
let resizeObserver: ResizeObserver | null = null;

function disposeDiorama(): void {
  resizeObserver?.disconnect();
  resizeObserver = null;
  diorama?.dispose();
  diorama = null;
}

function initDiorama(): void {
  disposeDiorama();
  webglFallback.value = false;

  const canvas = canvasRef.value;
  const container = containerRef.value;
  if (!canvas || !container) return;

  const rect = container.getBoundingClientRect();
  const width = Math.max(280, Math.round(rect.width || 320));
  const height = Math.max(210, Math.round(rect.height || 245));
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  try {
    diorama = new LoadingDiorama3D(canvas, width, height, reducedMotion);
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry || !diorama) return;
        const w = Math.round(entry.contentRect.width);
        const h = Math.round(entry.contentRect.height);
        if (w > 0 && h > 0) {
          diorama.resize(w, h);
        }
      });
      resizeObserver.observe(container);
    }
  } catch {
    webglFallback.value = true;
  }
  store.notifyLoadingVisible();
}

onMounted(() => {
  if (store.isLoading) {
    void nextTick(initDiorama);
  }
});

watch(
  () => store.isLoading,
  (visible) => {
    if (visible) {
      void nextTick(initDiorama);
    } else {
      disposeDiorama();
    }
  },
);

onBeforeUnmount(() => {
  disposeDiorama();
});
</script>

<template>
  <Transition
    enter-active-class="transition-opacity duration-200 ease-out"
    leave-active-class="transition-opacity duration-350 ease-out"
    enter-from-class="opacity-0"
    leave-to-class="opacity-0"
  >
    <div
      v-if="store.isLoading"
      class="fixed inset-0 z-[80] flex flex-col items-center justify-center gap-4 bg-background text-foreground select-none overflow-hidden px-4"
      role="status"
      aria-live="polite"
    >
      <!-- Ambient Tabletop Radial Glow -->
      <div
        class="pointer-events-none absolute size-[360px] rounded-full opacity-35 blur-3xl"
        style="
          background: radial-gradient(
            circle,
            rgba(108, 179, 115, 0.24) 0%,
            rgba(56, 189, 248, 0.12) 48%,
            transparent 72%
          );
        "
        aria-hidden="true"
      />

      <!-- Unified 3D Orthographic Tabletop Diorama: 3 Real 3D Hexes + Beacon, Farm & Spearman -->
      <div
        ref="containerRef"
        class="relative z-10 h-[230px] w-[300px] sm:h-[268px] sm:w-[350px]"
      >
        <canvas
          v-show="!webglFallback"
          ref="canvasRef"
          class="pointer-events-none block h-full w-full"
          aria-hidden="true"
        />

        <!-- Graceful SVG Fallback Only If WebGL Is Unavailable -->
        <svg
          v-if="webglFallback"
          class="pointer-events-none block h-full w-full overflow-visible"
          viewBox="0 0 300 216"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <ellipse cx="150" cy="182" rx="102" ry="22" fill="#020617" fill-opacity="0.5" />
          <!-- Hex 1 (Top-Center) -->
          <polygon points="108,102 150,116 150,132 108,118" fill="#4b8a52" stroke="#0f172a" stroke-width="1.3" stroke-linejoin="round" />
          <polygon points="150,116 192,102 192,118 150,132" fill="#396e40" stroke="#0f172a" stroke-width="1.3" stroke-linejoin="round" />
          <polygon points="150,60 192,74 192,102 150,116 108,102 108,74" fill="#6cb373" stroke="#2f6d37" stroke-width="1.25" stroke-linejoin="round" />
          <!-- Beacon -->
          <polygon points="136,92 164,92 161,85 139,85" fill="#334155" />
          <polygon points="141,85 159,85 155,54 145,54" fill="#cbd5e1" />
          <polygon points="139,54 161,54 158,49 142,49" fill="#f59e0b" />
          <polygon points="150,33 156,41 150,49 144,41" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.2" />
          <polygon points="138,34 150,23 162,34" fill="#3fa34d" />
          <!-- Hex 2 (Bottom-Left) -->
          <polygon points="64,146 106,160 106,176 64,162" fill="#4b8a52" stroke="#0f172a" stroke-width="1.3" stroke-linejoin="round" />
          <polygon points="106,160 148,146 148,162 106,176" fill="#396e40" stroke="#0f172a" stroke-width="1.3" stroke-linejoin="round" />
          <polygon points="106,104 148,118 148,146 106,160 64,146 64,118" fill="#6cb373" stroke="#2f6d37" stroke-width="1.25" stroke-linejoin="round" />
          <!-- Farm -->
          <polygon points="106,115 132,124 132,139 106,148 80,139 80,124" fill="#3f2e1e" />
          <rect x="88" y="133" width="24" height="3.5" rx="1" fill="#eab308" />
          <rect x="92" y="138" width="24" height="3.5" rx="1" fill="#eab308" />
          <polygon points="103,131 121,131 118,104 106,104" fill="#f8fafc" />
          <polygon points="104,104 112,94 120,104" fill="#3fa34d" />
          <rect x="110" y="92" width="4" height="32" rx="1" fill="#b45309" />
          <rect x="96" y="106" width="32" height="4" rx="1" fill="#b45309" />
          <!-- Hex 3 (Bottom-Right) -->
          <polygon points="152,146 194,160 194,176 152,162" fill="#46834d" stroke="#0f172a" stroke-width="1.3" stroke-linejoin="round" />
          <polygon points="194,160 236,146 236,162 194,176" fill="#35673c" stroke="#0f172a" stroke-width="1.3" stroke-linejoin="round" />
          <polygon points="194,104 236,118 236,146 194,160 152,146 152,118" fill="#66ad6d" stroke="#2f6d37" stroke-width="1.25" stroke-linejoin="round" />
          <!-- Spearman -->
          <ellipse cx="194" cy="136" rx="13" ry="5" fill="#334155" stroke="#3fa34d" stroke-width="1.6" />
          <line x1="207" y1="134" x2="210" y2="88" stroke="#b45309" stroke-width="2.4" stroke-linecap="round" />
          <polygon points="211,76 214,89 207,89" fill="#f1f5f9" />
          <polygon points="185,134 187,111 201,111 203,134" fill="#293548" />
          <circle cx="194" cy="105" r="6" fill="#f0b98a" />
          <polygon points="186,103 194,88 202,103" fill="#94a3b8" />
          <line x1="186" y1="103" x2="202" y2="103" stroke="#f59e0b" stroke-width="2" />
          <rect x="176" y="110" width="14" height="19" rx="1.5" fill="#3fa34d" />
          <circle cx="183" cy="119.5" r="2.8" fill="#f59e0b" />
        </svg>
      </div>

      <!-- Brand Title Reveal Below the 3D Hex Island -->
      <div class="relative z-10 flex flex-col items-center gap-2 text-center">
        <div class="fisle-title-reveal flex flex-col items-center gap-1.5">
          <h1
            class="font-display text-4xl sm:text-5xl font-black tracking-[0.06em] text-foreground drop-shadow-[0_4px_18px_rgba(234,179,8,0.22)]"
          >
            Fisle
          </h1>
          <div
            class="fisle-title-bar h-0.5 w-14 rounded-full bg-gradient-to-r from-transparent via-primary to-transparent"
          />
        </div>

        <span
          class="fisle-sub-reveal text-xs font-medium tracking-wide text-muted-foreground"
        >
          {{ store.loadingLabel }}
        </span>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.fisle-title-reveal {
  opacity: 0;
  animation: fisleTitleReveal 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.72s forwards;
}

.fisle-title-bar {
  opacity: 0;
  transform: scaleX(0.2);
  animation: fisleBarExpand 0.45s cubic-bezier(0.22, 1, 0.36, 1) 0.96s forwards;
}

.fisle-sub-reveal {
  opacity: 0;
  animation: fisleTitleReveal 0.45s ease-out 0.98s forwards;
}

@keyframes fisleTitleReveal {
  0% {
    opacity: 0;
    transform: translateY(10px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fisleBarExpand {
  0% {
    opacity: 0;
    transform: scaleX(0.2);
  }
  100% {
    opacity: 1;
    transform: scaleX(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .fisle-title-reveal,
  .fisle-title-bar,
  .fisle-sub-reveal {
    animation: none !important;
    opacity: 1 !important;
    transform: none !important;
  }
}
</style>
