<script setup lang="ts">
import { computed } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import RitualCircle from '@/components/molecules/RitualCircle.vue';
import { pathsBoard } from '@/data/universe';
import { pictureSources } from '@/site/links';
import { paths } from '@/site/paths';
import type { SquadDeal } from '@/site/paths';
import { BASE_WIDTH, BOARD_ASPECT, COLUMNS, ETCH_X, LAYER_MARGIN, LAYER_WIDTH, SHUFFLE_AT, TRAY } from '@/site/pathsBattlefield';
import type { Callout, Region } from '@/site/pathsBattlefield';

const props = defineProps<{
  deal: SquadDeal;
  regions: Region[];
  callouts: Callout[];
  armed: boolean;
  shuffleLabel: string;
  showShuffle: boolean;
  alt: string;
}>();

defineEmits<{ shuffle: [] }>();

const TRAY_STYLE = { left: `${TRAY[0]}%`, top: `${TRAY[1]}%`, width: `${TRAY[2] - TRAY[0]}%`, height: `${TRAY[3] - TRAY[1]}%` };

/* The board's widest rendered width, for `sizes`: keep in step with .c-paths-setup__altar's max-width less the slab's and the board's padding. */
const BOARD_WIDTH = 'min(92vw, 56rem)';

const piece = (layer: string, width: number, share: number, alt = '') => {
  const src = pathsBoard(layer, width);
  return { art: { src, alt }, sources: pictureSources(src), sizes: `calc(${share / 100} * ${BOARD_WIDTH})` };
};

/* The base carries the board's only alt text; the columns repeat parts of the same picture. */
const base = computed(() => piece('base', 600, BASE_WIDTH, props.alt));

/* A Path's slot is its place in the deal; slot n is where the printed diagram has paths[n]. */
const slotOf = (id: string) => [...props.deal[0], ...props.deal[1]].indexOf(id);
const shiftOf = (id: string) => COLUMNS[paths[slotOf(id)]?.id ?? id][0] - COLUMNS[id][0];

const columns = computed(() =>
  paths.map((p) => ({ id: p.id, left: COLUMNS[p.id][0] - LAYER_MARGIN, shift: shiftOf(p.id), ...piece(p.cardId, 316, LAYER_WIDTH) })),
);

const focused = computed(() => props.armed && props.regions.length > 0);

/* Each lit area where it is now: a Path's own areas move with its column. */
const lit = computed(() =>
  props.regions.map(({ box: [x1, y1, x2, y2], label, pathId }) => {
    const dx = pathId ? shiftOf(pathId) : 0;
    return { key: `${x1}-${y1}-${pathId ?? ''}`, label, edge: x1 < 10, box: [x1 + dx, y1, x2 + dx, y2] as const };
  }),
);

/* The shade over the unlit table: holes cut where the step's areas are, drawn over the diagram's own box. */
const holes = computed(() => {
  const rects = lit.value
    .map(({ box: [x1, y1, x2, y2] }) => `<rect x='${x1}' y='${y1}' width='${x2 - x1}' height='${y2 - y1}' rx='.8'/>`)
    .join('');
  return { '--holes': `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'>${rects}</svg>")` };
});

const rings = computed(() =>
  props.armed
    ? lit.value.map(({ key, label, edge, box: [x1, y1, x2, y2] }) => ({ key, label, edge, style: { left: `${x1}%`, top: `${y1}%`, width: `${x2 - x1}%`, height: `${y2 - y1}%` } }))
    : [],
);
</script>

<template>
  <div class="c-paths-battlefield" :class="{ 'has-focus': focused }" :style="{ '--etch-x': `${ETCH_X}%`, ...holes }">
    <div class="c-paths-battlefield__etch" aria-hidden="true">
      <RitualCircle class="c-paths-battlefield__circle" carved />
    </div>

    <div class="c-paths-battlefield__img" :style="{ aspectRatio: BOARD_ASPECT }">
      <ArtFrame class="c-paths-battlefield__piece" :art="base.art" ratio="auto" :sources="base.sources" :sizes="base.sizes" :style="{ left: 0, width: `${BASE_WIDTH}%` }" />
      <div v-for="col in columns" :key="col.id" class="c-paths-battlefield__column" :style="{ translate: `${col.shift}% 0` }" aria-hidden="true">
        <ArtFrame class="c-paths-battlefield__piece" :art="col.art" ratio="auto" :sources="col.sources" :sizes="col.sizes" :style="{ left: `${col.left}%`, width: `${LAYER_WIDTH}%` }" />
      </div>

      <span class="c-paths-battlefield__shade" aria-hidden="true"></span>

      <template v-if="armed">
        <span v-for="c in callouts" :key="c.effect" class="c-paths-battlefield__callout" :style="{ left: `${c.x}%`, top: `${c.y}%` }" aria-hidden="true">
          <b>{{ c.effect }}</b>
          {{ c.advice }}
        </span>
      </template>

      <button
        v-if="armed && showShuffle"
        type="button"
        class="c-paths-battlefield__shuffle"
        :style="{ left: `${SHUFFLE_AT.x}%`, top: `${SHUFFLE_AT.y}%` }"
        @click="$emit('shuffle')"
      >
        <span aria-hidden="true">⇄</span>
        {{ shuffleLabel }}
      </button>

      <!-- The tray slot: controls laid on the bare slate under the Path columns, above the shade so they never dim. -->
      <div v-if="$slots.tray" class="c-paths-battlefield__tray" :style="TRAY_STYLE">
        <slot name="tray" />
      </div>

      <span v-for="ring in rings" :key="ring.key" class="c-paths-battlefield__ring" :class="{ 'c-paths-battlefield__ring--edge': ring.edge }" :style="ring.style" aria-hidden="true">
        <span v-if="ring.label">{{ ring.label }}</span>
      </span>
    </div>
  </div>
</template>

<style>
.c-paths-battlefield {
  --pad: clamp(0.75rem, 2.5vw, 1.75rem);

  position: relative;
  isolation: isolate;
  overflow: hidden;
  padding: var(--pad) var(--pad) 0;
  border-radius: 1.5rem;
}

/* The slate tabletop with a lamp pool and a vignette over it. */
.c-paths-battlefield::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background:
    radial-gradient(ellipse 65% 60% at 50% 42%, rgba(var(--rgb-lamp), 0.075), transparent 72%),
    radial-gradient(ellipse 85% 85% at 50% 50%, transparent 55%, rgba(var(--rgb-shade), 0.5)),
    var(--texture-slate);
}

.c-paths-battlefield::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: var(--z-top);
  border-radius: inherit;
  box-shadow:
    inset 0 0 0 1px var(--color-line),
    inset 0 0 2.5rem rgba(var(--rgb-shade), 0.55);
  pointer-events: none;
}

.c-paths-battlefield__etch {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  border-radius: inherit;
  pointer-events: none;
}

.c-paths-battlefield__circle {
  position: absolute;
  left: var(--etch-x);
  top: 50%;
  height: 96%;
  translate: -50% -50%;
}

.c-paths-battlefield__img {
  position: relative;
}

.c-paths-battlefield__column {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transition: translate var(--dur-4) var(--ease-out);
}

/* Scoped twice so it wins over ArtFrame's own frame whatever order their CSS loads in: the pieces are transparent cut-outs. */
.c-paths-battlefield__img .c-paths-battlefield__piece {
  position: absolute;
  top: 0;
  height: 100%;
  overflow: visible;
  background: none;
  filter: drop-shadow(0 0.3rem 0.45rem rgba(var(--rgb-shade), 0.7));
}

/* One shade over the whole table, slate and cards alike, with holes over the step's areas; it reaches out over the board's padding. The holes image covers the diagram's own box only. */
.c-paths-battlefield__shade {
  position: absolute;
  inset: calc(-1 * var(--pad)) calc(-1 * var(--pad)) 0;
  z-index: var(--z-raised);
  background: rgba(var(--rgb-shade), 0.7);
  backdrop-filter: saturate(0.6);
  opacity: 0;
  pointer-events: none;
  mask:
    linear-gradient(var(--color-bg), var(--color-bg)),
    var(--holes) var(--pad) var(--pad) / calc(100% - 2 * var(--pad)) calc(100% - var(--pad)) no-repeat;
  mask-composite: exclude;
  -webkit-mask:
    linear-gradient(var(--color-bg), var(--color-bg)),
    var(--holes) var(--pad) var(--pad) / calc(100% - 2 * var(--pad)) calc(100% - var(--pad)) no-repeat;
  -webkit-mask-composite: xor;
  transition: opacity var(--dur-4);
}

.has-focus .c-paths-battlefield__shade {
  opacity: 1;
}

.c-paths-battlefield__tray {
  position: absolute;
  z-index: var(--z-top);
  display: grid;
  place-items: center;
}

.c-paths-battlefield__ring {
  position: absolute;
  z-index: var(--z-above);
  border-radius: 0.6rem;
  box-shadow:
    0 0 0 2px rgba(var(--rgb-ink), 0.9),
    0 0 2rem rgba(var(--rgb-threat), 0.6);
  pointer-events: none;
  animation: c-paths-battlefield-ring-in var(--dur-4) var(--ease-out);
}

.c-paths-battlefield__ring span {
  position: absolute;
  left: 50%;
  top: -0.95rem;
  translate: -50% 0;
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-pill);
  background: var(--color-ink);
  color: var(--color-bg);
  width: max-content;
  max-width: 12rem;
  font: 600 var(--size-label-xs) var(--font-body);
  text-align: center;
  text-wrap: balance;
}

/* A ring at the table's left edge hangs its label from its left corner so the label stays on the table. */
.c-paths-battlefield__ring--edge span {
  left: 0;
  translate: 0 0;
}

@keyframes c-paths-battlefield-ring-in {
  from {
    opacity: 0;
    scale: 1.06;
  }
}

.c-paths-battlefield__shuffle {
  position: absolute;
  z-index: var(--z-top);
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.8rem;
  border: 0;
  border-radius: var(--radius-pill);
  background: rgba(var(--rgb-bg), 0.75);
  box-shadow: inset 0 0 0 1px rgba(var(--rgb-ink), 0.55);
  color: var(--color-ink);
  font: 600 var(--size-label-xs) var(--font-body);
  white-space: nowrap;
  cursor: pointer;
  translate: -50% -3rem;
  transition:
    background var(--dur-2),
    color var(--dur-2);
}

/* The pill stays small on the table; its hit area is the 44px floor. */
.c-paths-battlefield__shuffle::after {
  content: '';
  position: absolute;
  inset: 50% auto auto 50%;
  width: max(100%, 2.75rem);
  height: 2.75rem;
  translate: -50% -50%;
}

.c-paths-battlefield__shuffle:hover,
.c-paths-battlefield__shuffle:focus-visible {
  background: var(--color-ink);
  color: var(--color-bg);
}

/* Ink and muted ink only: no colour of its own. */
.c-paths-battlefield__callout {
  position: absolute;
  z-index: var(--z-top);
  display: grid;
  gap: 0.1rem;
  padding: 0.55rem 0.9rem;
  border-radius: 0.6rem;
  background: rgba(var(--rgb-bg), 0.88);
  box-shadow:
    inset 0 0 0 1px rgba(var(--rgb-ink), 0.3),
    0 0.4rem 1rem rgba(var(--rgb-shade), 0.5);
  color: var(--color-ink-muted);
  font: 500 0.95rem/1.25 var(--font-body);
  width: max-content;
  max-width: 15rem;
  translate: 0 -50%;
  pointer-events: none;
  animation: c-paths-battlefield-ring-in var(--dur-4) var(--ease-out);
}

.c-paths-battlefield__callout b {
  font: 700 1.05rem/1.1 var(--font-display);
  letter-spacing: 0.02em;
  color: var(--color-ink);
}

.c-paths-battlefield__callout::before {
  content: '';
  position: absolute;
  left: -0.34rem;
  top: 50%;
  width: 0.6rem;
  height: 0.6rem;
  translate: 0 -50%;
  rotate: 45deg;
  background: var(--color-bg);
  box-shadow: -1px 1px 0 rgba(var(--rgb-ink), 0.3);
}

@media (max-width: 47.99em) {
  .c-paths-battlefield__ring span {
    top: -0.75rem;
    font-size: var(--size-label-2xs);
    max-width: 8rem;
  }

  .c-paths-battlefield__callout {
    gap: 0;
    padding: 0.2rem 0.45rem;
    border-radius: 0.4rem;
    font-size: 0.58rem;
    line-height: 1.15;
  }

  .c-paths-battlefield__callout b {
    font-size: 0.66rem;
  }

  .c-paths-battlefield__callout::before {
    left: -0.25rem;
    width: 0.45rem;
    height: 0.45rem;
  }

  .c-paths-battlefield__shuffle {
    padding: 0.2rem 0.55rem;
    font-size: var(--size-label-xs);
    translate: -50% -1.95rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-paths-battlefield__column {
    transition: none;
  }

  .c-paths-battlefield__ring,
  .c-paths-battlefield__callout {
    animation: none;
  }
}
</style>
