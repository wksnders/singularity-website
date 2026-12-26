<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import LightningBolts from '@/components/atoms/LightningBolts.vue';
import { pageHeld } from '@/composables/useChrome';
import { prefersReducedMotion, viewHeight } from '@/composables/useMediaQuery';
import { useScrollFrame } from '@/composables/useScrollFrame';
import wires from '@/data/invaderWires.json';
import { NO_STRIKES, planStrikes } from '@/site/invaderScroll';

/** The places a Deconstructor strikes the lines, as an SVG part in the squads scene's units. */
const glowId = useId();
const root = ref<SVGGElement | null>(null);

let plan = NO_STRIKES;
let wake = 0;
const timers = new Set<number>();

function strike(places: number[]) {
  for (const place of places) {
    const el = root.value?.children[place];
    if (!el) continue;
    el.classList.remove('is-striking');
    void el.getBoundingClientRect();
    el.classList.add('is-striking');
  }
}

function later(ms: number, run: () => void): number {
  const timer = window.setTimeout(() => {
    timers.delete(timer);
    run();
  }, ms);
  timers.add(timer);
  return timer;
}

function read() {
  const box = root.value?.ownerSVGElement?.getBoundingClientRect();
  if (!box || prefersReducedMotion()) return;
  const height = viewHeight();
  const now = performance.now();
  plan = planStrikes(
    plan,
    { now, position: 1 - (box.top + box.height / 2) / height, onScreen: !document.hidden && !pageHeld.value && box.bottom > 0 && box.top < height, places: wires.strikes.length },
    Math.random,
  );
  for (const volley of plan.volleys) later(volley.delayMs, () => strike(volley.places));
  clearTimeout(wake);
  timers.delete(wake);
  if (Number.isFinite(plan.wakeAt)) wake = later(plan.wakeAt - now, read);
}

const { request } = useScrollFrame(() => [root.value?.ownerSVGElement], read);
onMounted(() => document.addEventListener('visibilitychange', request));
watch(pageHeld, request);

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', request);
  for (const timer of timers) clearTimeout(timer);
});
</script>

<template>
  <g ref="root" class="c-strikes">
    <g v-for="(place, i) in wires.strikes" :key="i" class="c-strikes__place">
      <circle v-for="[x, y] in place.glow" :key="`${x} ${y}`" :cx="x" :cy="y" r="26" :fill="`url(#${glowId})`" />
      <LightningBolts :bolts="place.bolts" />
      <circle v-for="[x, y, r] in place.sparks" :key="`${x} ${y}`" class="c-strikes__spark" :cx="x" :cy="y" :r="r" />
    </g>
  </g>
  <defs>
    <radialGradient :id="glowId">
      <stop class="c-strikes__glow" offset="0" />
      <stop class="c-strikes__glow-body" offset="0.35" />
      <stop class="c-strikes__glow-edge" offset="1" />
    </radialGradient>
  </defs>
</template>

<style>
.c-strikes__place {
  opacity: 0;
}

/* One flash a strike: planStrikes counts strikes against the page's limit on flashes. */
.c-strikes__place.is-striking {
  animation: c-strikes-strike var(--dur-inv-strike) ease-out;
}

.c-strikes__spark {
  fill: var(--color-invader-pulse);
}

.c-strikes__glow {
  stop-color: var(--color-invader-blush);
  stop-opacity: 0.75;
}

.c-strikes__glow-body {
  stop-color: rgba(var(--rgb-invader-lamp-glow), 0.35);
}

.c-strikes__glow-edge {
  stop-color: rgba(var(--rgb-invader-lamp-glow), 0);
}

@keyframes c-strikes-strike {
  0%,
  35% {
    opacity: 1;
  }

  100% {
    opacity: 0;
  }
}
</style>
