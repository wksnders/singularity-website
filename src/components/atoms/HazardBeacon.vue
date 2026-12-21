<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useScrollFrame } from '@/composables/useScrollFrame';
import { prefersReducedMotion } from '@/composables/useMediaQuery';
import { invaderMotion } from '@/site/invader';

const REST_ANGLE = 20;
const FULL_TURN = 360;
/* Slowing evenly at this rate from full speed takes one whole turn. */
const SLOWING = invaderMotion.beaconDegPerSecond ** 2 / (2 * FULL_TURN);
const LONGEST_FRAME_S = 0.05;

const root = ref<HTMLElement | null>(null);
let angle = REST_ANGLE;
let speed = 0;
let scrolledAt = -Infinity;
let scrolledTo = 0;
let last = 0;
let raf = 0;

/* Under reduced motion the light holds still and only its beams fade. */
function paint() {
  const el = root.value;
  if (!el) return;
  if (prefersReducedMotion()) el.style.setProperty('--beam', (0.25 + 0.75 * Math.abs(Math.cos(((angle - REST_ANGLE) * Math.PI) / 180))).toFixed(3));
  else el.style.setProperty('--turn', `${angle.toFixed(1)}deg`);
}

function tick(now: number) {
  const seconds = Math.min(LONGEST_FRAME_S, Math.max(0, now - last) / 1000);
  last = now;
  speed = now - scrolledAt < invaderMotion.beaconHoldMs ? invaderMotion.beaconDegPerSecond : Math.max(0, speed - SLOWING * seconds);
  angle = (angle + speed * seconds) % FULL_TURN;
  paint();
  raf = speed > 0 ? requestAnimationFrame(tick) : 0;
}

useScrollFrame(() => [root.value], () => {
  if (window.scrollY === scrolledTo) return;
  scrolledTo = window.scrollY;
  scrolledAt = performance.now();
  if (raf) return;
  last = scrolledAt;
  raf = requestAnimationFrame(tick);
});

onMounted(() => (scrolledTo = window.scrollY));
onBeforeUnmount(() => cancelAnimationFrame(raf));
</script>

<template>
  <span ref="root" class="c-beacon" aria-hidden="true">
    <span class="c-beacon__sweep"></span>
    <svg class="c-beacon__glass" viewBox="-14 -14 28 28">
      <path class="c-beacon__blade" d="M-6 -13 6 -13 .8 0Z" />
      <path class="c-beacon__blade" d="M6 13-6 13-.8 0Z" />
      <circle class="c-beacon__bulb" r="2.6" />
    </svg>
  </span>
</template>

<style>
.c-beacon {
  position: relative;
  display: inline-block;
  flex: none;
  width: 1.75rem;
  height: 1.75rem;
  rotate: var(--turn, 20deg);
}

/* Its size is fixed in rem: the page that holds it must clip sideways. */
.c-beacon__sweep {
  position: absolute;
  inset: 50% auto auto 50%;
  width: 162.5rem;
  height: 162.5rem;
  margin: -81.25rem 0 0 -81.25rem;
  border-radius: 50%;
  opacity: var(--beam, 1);
  mix-blend-mode: screen;
  pointer-events: none;
  background: conic-gradient(
    from -20deg,
    transparent 0deg,
    rgba(var(--rgb-invader-lamp-glow), 0.075) 10deg,
    rgba(var(--rgb-invader-lamp-glow), 0.11) 16deg,
    transparent 30deg 180deg,
    rgba(var(--rgb-invader-lamp-glow), 0.075) 190deg,
    rgba(var(--rgb-invader-lamp-glow), 0.11) 196deg,
    transparent 210deg
  );
  -webkit-mask: radial-gradient(closest-side, #000 18%, rgba(0, 0, 0, 0.4) 55%, transparent 80%);
  mask: radial-gradient(closest-side, #000 18%, rgba(0, 0, 0, 0.4) 55%, transparent 80%);
}

.c-beacon__glass {
  position: absolute;
  inset: 0;
  overflow: visible;
}

.c-beacon__blade {
  fill: var(--color-invader-blush);
  opacity: 0.7;
}

.c-beacon__bulb {
  fill: var(--color-ink-bright);
  filter: drop-shadow(0 0 4px rgb(var(--rgb-invader-lamp-glow)));
}
</style>
