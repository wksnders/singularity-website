<script lang="ts">
export interface Bolt {
  d: string;
  w: number;
  hot: boolean;
}
</script>

<script setup lang="ts">
/** SVG parts for a parent `<svg>` or `<g>`: each bolt is a glow, a body and a core. */
defineProps<{ bolts: Bolt[] }>();

const GLOW = 2.5;
const CORE = 0.4;
</script>

<template>
  <g v-for="bolt in bolts" :key="bolt.d" class="c-bolt" :class="{ 'is-hot': bolt.hot }">
    <path class="c-bolt__glow" :d="bolt.d" :stroke-width="bolt.w * GLOW" />
    <path class="c-bolt__body" :d="bolt.d" :stroke-width="bolt.w" />
    <path class="c-bolt__core" :d="bolt.d" :stroke-width="bolt.w * CORE" />
  </g>
</template>

<style>
.c-bolt {
  fill: none;
  stroke-linecap: round;
}

.c-bolt__glow {
  stroke: rgba(var(--rgb-invader-bolt), 0.3);
}

.c-bolt__body {
  stroke: rgba(var(--rgb-invader-bolt-mid), 0.75);
}

.c-bolt__core {
  stroke: var(--color-invader-bolt-core);
}

.c-bolt.is-hot .c-bolt__glow {
  stroke: rgba(var(--rgb-invader-lamp-glow), 0.33);
}

.c-bolt.is-hot .c-bolt__body {
  stroke: rgba(var(--rgb-invader-bolt-hot-mid), 0.75);
}

.c-bolt.is-hot .c-bolt__core {
  stroke: var(--color-invader-bolt-hot-core);
}
</style>
