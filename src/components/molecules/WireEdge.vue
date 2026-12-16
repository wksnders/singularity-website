<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useSeen } from '@/composables/useSeen';
import { prefersReducedMotion } from '@/composables/useMediaQuery';

const props = defineProps<{ seed: number }>();

/* A block's side in px, and the geometry of an isometric row of them. */
const SIDE = 18;
const COLUMN = SIDE * Math.sqrt(3);
const ROW = SIDE * 1.5;
const ROWS = 5;
const MAX_SOLID = 2;
const STAY_WIRE_EVERY = 3;

const root = ref<HTMLElement | null>(null);
const width = ref(0);
const built = ref(false);

/* Seeded: an unseeded edge would change shape whenever its band redraws. */
function random(seed: number) {
  let s = seed;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

const svg = computed(() => {
  const w = width.value;
  if (!w) return '';
  const rnd = random(7 + props.seed * 13);
  const cols = Math.ceil(w / COLUMN) + 2;
  const solid: number[] = [];
  const tip: number[] = [];
  let depth = 1;
  for (let i = 0; i < cols; i++) {
    depth = Math.max(0, Math.min(MAX_SOLID, depth + (rnd() < 0.5 ? -1 : 1) * (rnd() < 0.6 ? 1 : 0)));
    solid.push(depth);
    tip.push(rnd() < 0.7 ? 1 : 0);
  }
  const hw = COLUMN / 2;
  const cubes: string[] = [];
  let wires = 0;
  for (let row = 0; row <= ROWS; row++) {
    for (let i = -1; i < cols; i++) {
      const col = Math.max(0, i + (row % 2));
      if (row > solid[col] + tip[col]) continue;
      const cx = i * COLUMN + (row % 2 ? hw : 0);
      const cy = row * ROW - SIDE;
      const wire = row > solid[col];
      const fills = wire && wires++ % STAY_WIRE_EVERY !== 0;
      const delay = fills ? ` style="--fill:${(wires * 7919) % 97}"` : '';
      cubes.push(
        `<g class="c-wire-edge__cube${wire ? ' is-wire' : ''}${fills ? ' is-filling' : ''}"${delay}>` +
          `<path class="c-wire-edge__l" d="M${cx - hw} ${cy - SIDE / 2}l${hw} ${SIDE / 2}v${SIDE}l-${hw} -${SIDE / 2}Z"/>` +
          `<path class="c-wire-edge__r" d="M${cx + hw} ${cy - SIDE / 2}l-${hw} ${SIDE / 2}v${SIDE}l${hw} -${SIDE / 2}Z"/>` +
          `<path class="c-wire-edge__t" d="M${cx} ${cy - SIDE}l${hw} ${SIDE / 2}-${hw} ${SIDE / 2}-${hw} -${SIDE / 2}Z"/>` +
          '</g>',
      );
    }
  }
  const top = -2 * SIDE;
  return `<svg width="${w}" height="${7 * ROW}" viewBox="0 ${top} ${w} ${7 * ROW}" style="top:${top}px">${cubes.join('')}</svg>`;
});

let resize: ResizeObserver | undefined;

onMounted(() => {
  if (!root.value) return;
  resize = new ResizeObserver(([entry]) => {
    const w = Math.round(entry.contentRect.width);
    if (w !== width.value) width.value = w;
  });
  resize.observe(root.value);
  if (prefersReducedMotion()) built.value = true;
});

onBeforeUnmount(() => resize?.disconnect());

useSeen(root, () => (built.value = true), 0);
</script>

<template>
  <div ref="root" class="c-wire-edge" :class="{ 'is-built': built }" aria-hidden="true" v-html="svg"></div>
</template>

<style>
/* Hangs from its section's foot into the next one, in its section's own ground (--edge-ground). */
.c-wire-edge {
  --edge-ground: var(--color-bg);

  position: absolute;
  z-index: var(--z-top);
  left: 0;
  right: 0;
  top: 100%;
  height: 0;
  overflow-x: clip;
  overflow-y: visible;
  pointer-events: none;
}

.c-wire-edge svg {
  position: absolute;
  left: 0;
  display: block;
  overflow: visible;
  mask: linear-gradient(transparent, var(--color-bg) 52px);
}

.c-wire-edge__t {
  fill: color-mix(in srgb, var(--edge-ground) 93%, var(--color-ink-bright));
}

.c-wire-edge__l {
  fill: var(--edge-ground);
}

.c-wire-edge__r {
  fill: color-mix(in srgb, var(--edge-ground) 96%, var(--color-ink-bright));
}

.c-wire-edge__cube path {
  stroke: rgba(var(--rgb-ink), 0.06);
  stroke-width: 1;
  transition:
    fill-opacity var(--dur-4),
    stroke var(--dur-4);
}

.c-wire-edge__cube.is-wire path {
  fill-opacity: 0;
  stroke: rgba(var(--rgb-ink), 0.3);
  stroke-dasharray: 3 2;
}

.c-wire-edge.is-built .c-wire-edge__cube.is-filling path {
  fill-opacity: 1;
  stroke: rgba(var(--rgb-ink), 0.06);
  stroke-dasharray: none;
}

.c-wire-edge__cube.is-filling {
  transition-delay: calc(var(--dur-cal-fill-first) + var(--fill) * var(--dur-cal-fill-step));
}

.c-wire-edge__cube.is-filling path {
  transition-delay: inherit;
}

/* The site's reduced-motion rule shortens transitions but keeps their delays, which would still fill the cubes one by one. */
@media (prefers-reduced-motion: reduce) {
  .c-wire-edge .c-wire-edge__cube path {
    transition: none;
  }
}

@media print {
  .c-wire-edge {
    display: none;
  }
}
</style>
