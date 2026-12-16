<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ n: number }>();

/* Index, middle, ring and little finger: x and fingertip y in the hand's own 42 × 54 units, with a folded finger stopping at FOLDED_TIP. */
const FINGERS: [x: number, tip: number][] = [[10.2, 9], [16.4, 5], [22.6, 8], [28.6, 13]];
const FOLDED_TIP = 22;
const KNUCKLE = 30;
const PER_HAND = 5;

function hand(up: number) {
  return {
    fingers: FINGERS.map(([x, tip], j) => {
      const raised = j < Math.min(up, 4);
      const y = raised ? tip : FOLDED_TIP;
      return { x, y, h: KNUCKLE - y, raised, crease: y + (KNUCKLE - y) * 0.45 };
    }),
    thumb: up >= PER_HAND,
  };
}

/* Six to nine are an open hand beside a second one. */
const hands = computed(() => (props.n > PER_HAND ? [hand(PER_HAND), hand(props.n - PER_HAND)] : [hand(Math.max(0, props.n))]));
</script>

<template>
  <span class="c-count" aria-hidden="true">
    <svg v-for="(h, i) in hands" :key="i" viewBox="-4 0 42 54">
      <rect class="c-count__cuff" x="13" y="45" width="13" height="9" rx="1.5" />
      <path class="c-count__shine" d="M13 48.5h13" />
      <template v-for="f in h.fingers" :key="f.x">
        <rect class="c-count__plate" :x="f.x" :y="f.y" width="5.4" :height="f.h" rx="2.7" />
        <template v-if="f.raised">
          <path class="c-count__crease" :d="`M${f.x + 0.6} ${f.crease}h4.2`" />
          <rect class="c-count__nail" :x="f.x + 1.2" :y="f.y + 0.4" width="3" height="3.2" rx="1.5" />
        </template>
      </template>
      <g v-if="h.thumb" transform="rotate(-34 9.9 40)">
        <rect class="c-count__plate" x="7" y="21" width="5.8" height="19" rx="2.9" />
        <path class="c-count__crease" d="M7.8 29.5h4.2" />
      </g>
      <path class="c-count__plate" d="M8.5 27h26v13a8 8 0 0 1-8 8h-10a8 8 0 0 1-8-8Z" />
      <circle class="c-count__gem" cx="21.5" cy="37" r="2.6" />
      <circle class="c-count__core" cx="21.5" cy="37" r="1.1" />
      <rect v-if="!h.thumb" class="c-count__plate c-count__plate--shade" x="7" y="31" width="14" height="5.4" rx="2.7" />
    </svg>
  </span>
</template>

<style>
.c-count {
  display: inline-flex;
  gap: 0.08em;
  height: 1.6em;
  vertical-align: middle;
  filter: drop-shadow(0 0 0.35em rgba(var(--rgb-threat), 0.55));
}

.c-count svg {
  width: auto;
  height: 100%;
  overflow: visible;
}

.c-count__plate {
  fill: var(--color-plating);
  stroke: var(--color-plating-line);
  stroke-width: 1;
}

.c-count__plate--shade {
  fill: var(--color-plating-shade);
}

.c-count__crease {
  stroke: var(--color-plating-crease);
  stroke-width: 0.9;
}

.c-count__nail {
  fill: var(--color-plating-nail);
}

.c-count__cuff {
  fill: var(--color-cuff);
  stroke: var(--color-cuff-line);
  stroke-width: 1;
}

.c-count__shine {
  stroke: var(--color-cuff-shine);
  stroke-width: 1;
}

.c-count__gem {
  fill: var(--color-threat);
}

.c-count__core {
  fill: var(--color-palm-core);
}
</style>
