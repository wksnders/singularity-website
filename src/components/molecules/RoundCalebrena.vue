<script setup lang="ts">
/* Calebrena in the ring. Her strike: a Hand comes round behind the player, a cage builds round them, and the next Hand waits. */
import { computed } from 'vue';
import { roundHands } from '@/data/universe';
import { asset } from '@/site/links';
import { cageHull, cageStruts, CENTRE, girder, struck, TOP, WHEEL, wheelSpokes } from '@/site/roundRing';
import type { Slice } from '@/site/roundRing';

const props = defineProps<{ layer: 'under' | 'over'; slices: Slice[]; at: number }>();

/** From a player's own Hand to the one that waits after it, in `roundHands`. */
const NEXT = 4;
const HAND = { x: CENTRE - 62, y: TOP - 62, width: 124, height: 124 };

const hands = roundHands.map((path) => asset(path));
const girders = computed(() => props.slices.map((slice) => girder(slice.from, slice.to)));
</script>

<template>
  <template v-if="layer === 'under'">
    <path v-for="(d, p) in girders" :key="`girder-${p}`" class="c-round-ring__stretch c-round-calebrena__girder" :class="struck(at, p)" :d="d" />
    <g v-for="(slice, p) in slices" :key="p" :class="struck(at, p)" :transform="`rotate(${slice.turn} ${CENTRE} ${CENTRE})`">
      <image class="c-round-calebrena__hand" :href="hands[p]" v-bind="HAND" />
      <image class="c-round-calebrena__hand c-round-calebrena__hand--next" :href="hands[p + NEXT]" v-bind="HAND" />
    </g>
    <g class="c-round-calebrena__wheel">
      <circle :cx="CENTRE" :cy="CENTRE" :r="WHEEL.inner" />
      <circle :cx="CENTRE" :cy="CENTRE" :r="WHEEL.outer" />
      <path :d="wheelSpokes" />
    </g>
  </template>

  <template v-else>
    <g v-for="(slice, p) in slices" :key="p" :class="struck(at, p)" :transform="`rotate(${slice.turn} ${CENTRE} ${CENTRE})`">
      <g class="c-round-calebrena__cage">
        <path class="c-round-calebrena__bar c-round-calebrena__bar--hull" pathLength="1" :d="cageHull" />
        <path v-for="d in cageStruts" :key="d" class="c-round-calebrena__bar" pathLength="1" :d="d" />
      </g>
    </g>
  </template>
</template>

<style>
.c-round-calebrena__girder {
  fill: none;
  stroke: rgb(var(--rgb-round-calebrena));
  stroke-width: 1.8;
  stroke-linejoin: round;
}

.c-round-calebrena__wheel {
  fill: none;
  stroke: rgba(var(--rgb-round-calebrena), 0.4);
  stroke-width: 1.3;
  transform-origin: var(--round-centre) var(--round-centre);
  animation: c-round-spin var(--dur-round-wheel-turn) linear infinite;
}

.c-round-calebrena__hand {
  transform-box: fill-box;
  transform-origin: 50% 50%;
  transform: translateY(133px) scale(0.7);
  opacity: 0.6;
  transition:
    transform var(--dur-round-grip) var(--ease-round-grip),
    opacity var(--dur-3);
}

.is-held > .c-round-calebrena__hand {
  transform: translateY(9px) scale(1.2);
  opacity: 1;
}

.c-round-calebrena__hand--next {
  transform: translateY(195px) scale(0.55);
  opacity: 0;
}

/* Where the first one waited. */
.is-held > .c-round-calebrena__hand--next {
  transform: translateY(133px) scale(0.7);
  opacity: 0.6;
  transition-delay: var(--dur-round-next-wait);
}

.c-round-calebrena__cage {
  opacity: 0;
  transition: opacity var(--dur-2) var(--dur-round-cage-wait);
}

.is-held > .c-round-calebrena__cage {
  opacity: 1;
}

.c-round-calebrena__bar {
  fill: none;
  stroke: var(--color-round-cage);
  stroke-width: 1.8;
  stroke-linejoin: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  transition: stroke-dashoffset var(--dur-round-cage) var(--dur-round-bars-wait) var(--ease-out);
}

.c-round-calebrena__bar--hull {
  fill: rgba(var(--rgb-round-calebrena), 0.07);
}

.is-held > .c-round-calebrena__cage > .c-round-calebrena__bar {
  stroke-dashoffset: 0;
}
</style>
