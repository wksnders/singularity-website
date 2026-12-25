<script setup lang="ts">
/* Invader in the ring. Its strike: two strands grow out to the player, growths and an eye open on them, and their portrait and strokes go purple (RoundRing colours those). */
import { computed } from 'vue';
import { roundEyes } from '@/data/universe';
import { asset } from '@/site/links';
import { CENTRE, growths, helixArc, helixHalo, strands, struck, TOP } from '@/site/roundRing';
import type { Slice } from '@/site/roundRing';

const props = defineProps<{ layer: 'under' | 'over'; slices: Slice[]; at: number }>();

const EYE = { x: CENTRE - 39, y: TOP + 11, width: 34, height: 34 };

const eyes = roundEyes.map((path) => asset(path));
const stretches = computed(() => props.slices.map((slice) => helixArc(slice.from, slice.to)));
</script>

<template>
  <template v-if="layer === 'under'">
    <g v-for="(stretch, p) in stretches" :key="`stretch-${p}`" class="c-round-ring__stretch" :class="struck(at, p)">
      <path class="c-round-invader__rung" :d="stretch.rungs" />
      <path v-for="(d, s) in stretch.strands" :key="s" class="c-round-invader__strand" :class="`c-round-invader__strand--${s}`" :d="d" />
    </g>
    <g v-for="(slice, p) in slices" :key="p" :class="struck(at, p)" :transform="`rotate(${slice.turn} ${CENTRE} ${CENTRE})`">
      <g v-for="(tendril, i) in strands" :key="i" class="c-round-invader__tendril" :style="{ '--i': i }">
        <line
          v-for="{ order, ends } in tendril.rungs"
          :key="`rung-${order}`"
          class="c-round-invader__rung"
          :style="{ '--order': order }"
          :x1="ends[0].x"
          :y1="ends[0].y"
          :x2="ends[1].x"
          :y2="ends[1].y"
        />
        <template v-for="{ order, ends } in tendril.pairs" :key="order">
          <circle
            v-for="(dot, s) in ends"
            :key="s"
            class="c-round-invader__dot"
            :class="`c-round-invader__dot--${s}`"
            :style="{ '--order': order }"
            :cx="dot.x"
            :cy="dot.y"
            :r="dot.r"
          />
        </template>
      </g>
    </g>
    <g class="c-round-invader__halo">
      <path v-for="d in helixHalo" :key="d" :d="d" />
    </g>
  </template>

  <template v-else>
    <radialGradient id="round-flesh" cx="0.38" cy="0.32">
      <stop class="c-round-invader__flesh-lit" offset="0" />
      <stop class="c-round-invader__flesh" offset="0.45" />
      <stop class="c-round-invader__flesh-shade" offset="1" />
    </radialGradient>
    <g v-for="(slice, p) in slices" :key="p" :class="struck(at, p)" :transform="`rotate(${slice.turn} ${CENTRE} ${CENTRE})`">
      <circle v-for="(growth, i) in growths" :key="i" class="c-round-invader__growth" :style="{ '--i': i }" :cx="growth.x" :cy="growth.y" :r="growth.r" />
      <image class="c-round-invader__eye" :href="eyes[p]" v-bind="EYE" />
    </g>
  </template>
</template>

<style>
.c-round-invader__strand {
  fill: none;
  stroke: var(--color-strand-violet);
  stroke-width: 4;
  stroke-linecap: round;
}

.c-round-invader__strand--1 {
  stroke: var(--color-strand-pink);
}

.c-round-invader__rung {
  stroke: rgba(var(--rgb-strand-rung-orchid), 0.45);
  stroke-width: 1.2;
}

.c-round-invader__dot {
  fill: var(--color-strand-violet);
}

.c-round-invader__dot--1 {
  fill: var(--color-strand-pink);
}

.c-round-invader__halo {
  fill: none;
  stroke: rgba(var(--rgb-invader-projection), 0.55);
  stroke-width: 2;
  transform-origin: var(--round-centre) var(--round-centre);
  animation: c-round-spin var(--dur-round-helix-turn) linear infinite;
}

.c-round-invader__tendril {
  transform-origin: var(--round-centre) 200px;
}

.c-round-invader__tendril > * {
  transform-box: fill-box;
  transform-origin: 50% 50%;
  transform: scale(0);
  opacity: 0;
  transition:
    opacity var(--dur-1),
    transform var(--dur-3) var(--ease-inv-land);
}

.is-held > .c-round-invader__tendril > * {
  transform: none;
  opacity: 1;
  transition-delay: calc(var(--order) * var(--dur-round-dot-step) + var(--i) * var(--dur-round-strand-step));
}

.is-held:not(.is-hit) > .c-round-invader__tendril {
  opacity: 0.6;
}

.is-hit > .c-round-invader__tendril {
  animation: c-round-invader-writhe var(--dur-round-writhe) var(--dur-round-hold-wait) ease-in-out infinite alternate;
}

@keyframes c-round-invader-writhe {
  to {
    transform: scaleX(1.1) skewX(3deg);
  }
}

.c-round-invader__flesh-lit {
  stop-color: var(--color-strand-violet);
}

.c-round-invader__flesh {
  stop-color: var(--color-round-flesh);
}

.c-round-invader__flesh-shade {
  stop-color: var(--color-round-flesh-shade);
}

.c-round-invader__growth,
.c-round-invader__eye {
  transform-box: fill-box;
  transform-origin: 50% 50%;
}

.c-round-invader__growth {
  fill: url(#round-flesh);
  transform: scale(0);
  transition: transform var(--dur-round-growth) var(--ease-round-growth);
}

.is-held > .c-round-invader__growth {
  transform: none;
  transition-delay: calc(var(--dur-round-growth-wait) + var(--i) * var(--dur-round-growth-step));
}

.c-round-invader__eye {
  transform: scale(0.8, 0);
  transition: transform var(--dur-3) var(--ease-out);
}

.is-held > .c-round-invader__eye {
  transform: none;
  transition-delay: var(--dur-round-eye-wait);
}
</style>
