<script setup lang="ts">
import { ref } from 'vue';
import { useIntersection } from '@/composables/useIntersection';
import { vHoldIdle } from '@/directives/holdIdle';

defineProps<{ strength?: number }>();

const root = ref<HTMLElement | null>(null);
const away = ref(true);

useIntersection(root, (entry) => {
  away.value = !entry.isIntersecting;
});
</script>

<template>
  <div ref="root" v-hold-idle class="c-rays" :class="{ 'is-away': away }" :style="strength === undefined ? undefined : { '--ray-strength': strength }" aria-hidden="true"></div>
</template>

<style>
/* Shafts from a source above its section's top edge, wider than a phone: a section that does not clip sideways scrolls sideways. */
.c-rays {
  --ray-strength: 0.07;

  position: absolute;
  inset: 0;
  z-index: var(--z-raised);
  pointer-events: none;
  transform-origin: 50% 0;
  mix-blend-mode: screen;
  filter: blur(6px);
  background:
    repeating-conic-gradient(from 150deg at 50% 0, transparent 0deg, rgba(var(--rgb-ray), var(--ray-strength)) 1.1deg, transparent 2.4deg, transparent 5.3deg),
    repeating-conic-gradient(from 151deg at 50% 0, transparent 0deg, rgba(var(--rgb-threat-text), calc(var(--ray-strength) * 0.8)) 0.8deg, transparent 1.9deg, transparent 7.1deg);
  mask: conic-gradient(from 140deg at 50% 0, transparent, var(--color-bg) 14deg 66deg, transparent 80deg), linear-gradient(var(--color-bg) 10%, transparent 78%);
  mask-composite: intersect;
  transition: opacity var(--dur-cal-reveal);
  animation: c-rays-sway var(--dur-cal-sway) ease-in-out infinite alternate;
  animation-play-state: var(--play-idle);
}

.c-rays.is-away {
  animation-play-state: paused;
}

@keyframes c-rays-sway {
  from {
    rotate: -2.5deg;
    opacity: 0.75;
  }

  to {
    rotate: 2.5deg;
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-rays {
    animation: none;
  }
}
</style>
