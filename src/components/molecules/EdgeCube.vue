<script setup lang="ts">
import { ref } from 'vue';
import { useSeen } from '@/composables/useSeen';

const root = ref<SVGSVGElement | null>(null);
const seen = ref(false);

useSeen(root, () => (seen.value = true), 0.6);
</script>

<template>
  <svg ref="root" class="c-edge-cube" :class="{ 'is-in': seen }" viewBox="0 0 56 56" aria-hidden="true">
    <path class="c-edge-cube__top" d="M28 6 48 17.5 28 29 8 17.5Z" />
    <path class="c-edge-cube__left" d="M8 17.5 28 29v23L8 40.5Z" />
    <path class="c-edge-cube__right" d="M48 17.5 28 29v23l20-11.5Z" />
  </svg>
</template>

<style>
/* Centred on its section's top edge: a section that clips vertically cuts off its top half. */
.c-edge-cube {
  position: absolute;
  z-index: var(--z-top);
  left: 50%;
  top: 0;
  width: 3.5rem;
  translate: -50% -50%;
  filter: drop-shadow(0 0 0.9rem rgba(var(--rgb-threat), 0.55));
}

.c-edge-cube path {
  stroke: var(--color-ink);
  stroke-opacity: 0.5;
  opacity: 0;
  transition: opacity var(--dur-3) var(--ease-out);
}

.c-edge-cube__top {
  fill: var(--color-block-top);
  stroke-opacity: 0.7;
}

.c-edge-cube__left {
  fill: var(--color-block-left);
}

.c-edge-cube__right {
  fill: var(--color-block-right);
}

.c-edge-cube.is-in path {
  opacity: 1;
}

.c-edge-cube.is-in .c-edge-cube__left {
  transition-delay: var(--dur-2);
}

.c-edge-cube.is-in .c-edge-cube__right {
  transition-delay: var(--dur-4);
}

@media (prefers-reduced-motion: reduce), print {
  .c-edge-cube path {
    opacity: 1;
    transition: none;
  }
}
</style>
