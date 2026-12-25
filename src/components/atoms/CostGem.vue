<script setup lang="ts">
/* Decorative: the words beside it must say what its dots mean. */
export type GemDot = 't' | 'l' | 'r' | 'b';

defineProps<{ dots: GemDot[] }>();

/* Where the program cards print each dot, on the 40-unit gem. */
const SPOTS: Record<GemDot, [number, number, number, number]> = {
  t: [20, 9.8, 3.2, 2.2],
  l: [9.8, 20, 2.2, 3.2],
  r: [30.2, 20, 2.2, 3.2],
  b: [20, 30.2, 3.2, 2.2],
};
</script>

<template>
  <svg class="c-gem" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
    <path d="M20 3 37 20 20 37 3 20Z" />
    <ellipse v-for="dot in dots" :key="dot" :cx="SPOTS[dot][0]" :cy="SPOTS[dot][1]" :rx="SPOTS[dot][2]" :ry="SPOTS[dot][3]" />
  </svg>
</template>

<style>
.c-gem {
  flex: none;
  width: 2.25rem;
  height: 2.25rem;
}

.c-gem path {
  fill: var(--color-on-accent);
  stroke: var(--color-accent-text);
  stroke-width: 2;
  stroke-linejoin: round;
}

.c-gem ellipse {
  fill: var(--color-accent-text);
}
</style>
