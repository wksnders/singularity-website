<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { useIntersection } from '@/composables/useIntersection';
import { prefersReducedMotion } from '@/composables/useMediaQuery';
import { tickPath } from '@/site/paths';

/* left: the share of the sixty ticks still lit once the seal has counted down. Down the page each seal has fewer left than the one above it. */
const props = defineProps<{ mark: string; left: number }>();

const TICKS = 60;
const TICK_MS = 28;

const end = computed(() => Math.round(TICKS * props.left));
const lit = ref(TICKS);

const rings = computed(() => {
  let left = '';
  let gone = '';
  for (let k = 0; k < TICKS; k++) {
    if (k < lit.value) left += tickPath(k, TICKS, 43.5, 47.5);
    else gone += tickPath(k, TICKS, 43.5, 47.5);
  }
  return { left, gone };
});

const root = ref<HTMLElement | null>(null);
let timer: ReturnType<typeof setInterval> | undefined;
const still = prefersReducedMotion();
if (still) lit.value = end.value;

const { stop } = useIntersection(
  root,
  (entry) => {
    if (still || !entry.isIntersecting) return;
    stop();
    timer = setInterval(() => {
      lit.value -= 1;
      if (lit.value <= end.value) clearInterval(timer);
    }, TICK_MS);
  },
  { threshold: 0.6 },
);

onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <span ref="root" class="c-countdown-seal" aria-hidden="true">
    <svg class="c-countdown-seal__ticks" viewBox="-50 -50 100 100" focusable="false">
      <path class="c-countdown-seal__left" :d="rings.left" />
      <path class="c-countdown-seal__gone" :d="rings.gone" />
    </svg>
    <img class="c-countdown-seal__mark" :src="mark" alt="" width="384" height="384" decoding="async" loading="lazy" />
  </span>
</template>

<style>
.c-countdown-seal {
  position: relative;
  display: grid;
  place-items: center;
  flex: none;
  width: var(--seal-size, 4.25rem);
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--color-bg);
  box-shadow:
    0 0 0 1px rgba(var(--rgb-ink), 0.28),
    0 0 2rem rgba(var(--rgb-threat), 0.35);
}

.c-countdown-seal__ticks {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  fill: none;
  stroke-width: 1.7;
  stroke-linecap: butt;
  shape-rendering: geometricPrecision;
}

.c-countdown-seal__left {
  stroke: rgba(var(--rgb-ink), 0.92);
  filter: drop-shadow(0 0 1.5px rgba(var(--rgb-threat), 0.9));
}

.c-countdown-seal__gone {
  stroke: rgba(var(--rgb-ink), 0.16);
}

.c-countdown-seal__mark {
  position: relative;
  width: 50%;
  height: auto;
}
</style>
