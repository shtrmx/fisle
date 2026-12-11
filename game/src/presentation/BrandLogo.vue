<script setup lang="ts">
import {ref} from 'vue';
import {FactionId} from '@/domain/game/types';
import FigurineCanvas3D from '@/presentation/FigurineCanvas3D.vue';

withDefaults(
  defineProps<{
    sizeClass?: string;
    label?: string;
  }>(),
  {
    sizeClass: 'size-16',
    label: 'Fisle',
  },
);

const webglFallback = ref(false);
</script>

<template>
  <div
    class="relative flex shrink-0 items-center justify-center select-none drop-shadow-[0_8px_18px_rgba(0,0,0,0.45)]"
    :class="sizeClass"
    role="img"
    :aria-label="label"
  >
    <FigurineCanvas3D
      v-if="!webglFallback"
      tool="BRAND_LOGO"
      :faction="FactionId.EMERALD"
      :turntable="false"
      :initial-angle="0"
      @fallback="webglFallback = true"
    />
    <img
      v-else
      src="/favicon.svg"
      :alt="label"
      class="h-full w-full select-none"
      draggable="false"
    />
  </div>
</template>
