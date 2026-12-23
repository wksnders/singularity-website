<script setup lang="ts">
import { computed } from 'vue';
import CardImage from '@/components/atoms/CardImage.vue';
import DnaStrand from '@/components/atoms/DnaStrand.vue';
import { t } from '@/content';
import { TABLE_PIECES } from '@/data/invaderPage';
import type { TableGroup, TablePiece } from '@/data/invaderPage';
import strand from '@/data/strands/setup-piece.json';
import { asset } from '@/site/links';

const props = defineProps<{ deconstructors: number; invaderDown: boolean; lit: TableGroup[]; difficulty: boolean }>();

const k = (key: string, vars?: Record<string, number>) => t(`incursion.invader.setup.${key}`, vars);

const casing = asset('/incursions/invader-monitor-front-600.webp');
const SQUAD = '355,620 540,602 725,620 735,722 540,740 345,722';
/* Centre and size, in stage units. */
const SPARKLES = [
  { x: 148, y: 68, size: 16 },
  { x: 1047, y: 47, size: 14, pink: true },
  { x: 985, y: 195, size: 10 },
  { x: 255, y: 15, size: 10, pink: true },
  { x: 1108, y: 328, size: 16 },
  { x: 86, y: 306, size: 12, pink: true },
];

const pieces = computed(() => TABLE_PIECES.filter((piece) => props.deconstructors >= (piece.from ?? 0) && (piece.faceDown ?? props.invaderDown) === props.invaderDown));
const isLit = (group: TableGroup) => props.lit.includes(group);

/* The board's geometry in stage units: the CSS below reads it through the root's style, and standing() projects with it. */
const TABLE = { width: 1200, height: 760, tilt: 38, depth: 1700, originY: 152, boardTop: -132, boardSide: 34, fieldInset: 46 };
const geometry = {
  '--tilt': `${TABLE.tilt}deg`,
  '--depth': TABLE.depth,
  '--origin-y': TABLE.originY,
  '--board-top': TABLE.boardTop,
  '--board-side': TABLE.boardSide,
  '--field-inset': TABLE.fieldInset,
};
const TILT = (TABLE.tilt * Math.PI) / 180;

/** Where the tipped board shows a point `rise` units up a stand at the field's (x, y), and how far its distance scales it. */
function standing(x: number, y: number, rise: number) {
  const back = TABLE.height - (TABLE.boardTop + TABLE.fieldInset + y);
  const scale = TABLE.depth / (TABLE.depth + back * Math.sin(TILT));
  const centre = TABLE.width / 2;
  const sx = centre + (TABLE.boardSide + TABLE.fieldInset + x - centre) * scale;
  const sy = TABLE.originY + (TABLE.height - back * Math.cos(TILT) - rise - TABLE.originY) * scale;
  return { '--sx': sx.toFixed(2), '--sy': sy.toFixed(2), '--s': scale.toFixed(4) };
}

/* A label's foot is 24 units below the top of its piece's box, which is 100 + 1.397 card widths tall in the CSS. */
const labelAt = (piece: TablePiece) => standing(piece.x, piece.y, 76 + piece.width * 1.397);
/* Each note is 158 units wide with its foot 416 units down the field. */
const NOTES = [
  { key: 'easier', x: 770, advice: 'drawOne' },
  { key: 'harder', x: 934, advice: 'leaveOut' },
] as const;
const noteAt = (x: number) => standing(x, 416, 0);

const LEVELS = 3;
/** How many lines a phone raises a piece's label, so labels wider than their cards clear their neighbours. */
function riseOf(piece: TablePiece) {
  const row = pieces.value.filter((other) => other.group === piece.group);
  const fromEnd = row.length - 1 - row.indexOf(piece);
  return row.length > LEVELS ? fromEnd % 2 : fromEnd;
}
</script>

<template>
  <div class="c-inv-table" :style="geometry">
    <div class="c-inv-table__board">
      <div class="c-inv-table__casing" :style="{ backgroundImage: `url(${casing})` }"></div>
      <div class="c-inv-table__lip"></div>
      <div class="c-inv-table__glass">
        <p class="c-inv-table__etch">{{ k('guide') }}</p>
      </div>
      <div class="c-inv-table__field" aria-hidden="true">
        <svg v-if="deconstructors > 0" class="c-inv-table__squad" viewBox="0 0 1040 800">
          <polygon :points="SQUAD" />
          <polygon class="c-inv-table__squad-far" :points="SQUAD" transform="translate(6 8)" />
        </svg>
        <span v-for="piece in pieces" :key="`${piece.key}-pool`" class="c-inv-table__pool" :class="{ 'is-hot': piece.hot }" :style="{ '--x': piece.x, '--y': piece.y, '--w': piece.width }"></span>
        <div
          v-for="piece in pieces"
          :key="piece.key"
          class="c-inv-table__piece"
          :class="{ 'is-hot': piece.hot, 'is-lit': isLit(piece.group) }"
          :style="{ '--x': piece.x, '--y': piece.y, '--w': piece.width, '--rise': riseOf(piece) }"
        >
          <span class="c-inv-table__beam"></span>
          <span class="c-inv-table__glow"></span>
          <span class="c-inv-table__strand"><DnaStrand :data="strand" /></span>
          <CardImage v-for="i in piece.stack" :key="i" class="c-inv-table__card" :style="{ '--i': i - 1 }" :art="{ src: piece.src, alt: '' }" placeholder="" sizes="100px" />
        </div>
        <p class="c-inv-table__edge" :class="{ 'is-lit': isLit('squads') }">{{ k('edge') }}</p>
      </div>
    </div>
    <div
      v-for="piece in pieces"
      :key="`${piece.key}-label`"
      class="c-inv-table__stand"
      :class="{ 'is-hot': piece.hot, 'is-lit': isLit(piece.group) }"
      :style="{ ...labelAt(piece), '--rise': riseOf(piece) }"
      aria-hidden="true"
    >
      <span class="c-inv-table__label">{{ k(`areas.${piece.label}`, piece.n ? { n: piece.n } : undefined) }}</span>
    </div>
    <div v-for="note in NOTES" :key="note.key" class="c-inv-table__stand" :style="noteAt(note.x)" aria-hidden="true">
      <p class="c-inv-table__note" :class="{ 'is-on': difficulty }">
        <b>{{ t(`incursion.common.difficulty.${note.key}`) }}</b>
        {{ t('incursion.common.difficulty.firstGame', { advice: t(`incursion.common.difficulty.${note.advice}`) }) }}
      </p>
    </div>
    <svg class="c-inv-table__sparkles" viewBox="0 0 1200 760" aria-hidden="true">
      <path v-for="s in SPARKLES" :key="s.x" :class="{ 'is-pink': s.pink }" :d="`M${s.x - s.size / 2} ${s.y}h${s.size}M${s.x} ${s.y - s.size / 2}v${s.size}`" />
    </svg>
  </div>
</template>

<style>
/* A 1200 by 760 stage; the board is tipped back, and what stands on it is tipped forward by as much. */
.c-inv-table {
  --stage-u: var(--u);

  position: relative;
  width: calc(1200 * var(--u));
  height: calc(760 * var(--u));
  perspective: calc(var(--depth) * var(--u));
  perspective-origin: 50% calc(var(--origin-y) * var(--u));
}

.c-inv-table__board {
  position: absolute;
  inset: calc(var(--board-top) * var(--u)) calc(var(--board-side) * var(--u)) 0;
  transform-origin: 50% 100%;
  transform: rotateX(var(--tilt));
  transform-style: preserve-3d;
}

.c-inv-table__casing {
  position: absolute;
  inset: 0;
  border-radius: calc(40 * var(--u));
  background: center / 100% 100%;
  box-shadow:
    inset 0 3px 0 rgba(var(--rgb-ink), 0.35),
    inset 0 0 0 2px rgba(var(--rgb-invader-casing), 0.6),
    0 3.75rem 5rem rgba(var(--rgb-shade), 0.8);
}

.c-inv-table__lip {
  position: absolute;
  inset: auto calc(40 * var(--u)) 0;
  height: calc(70 * var(--u));
  border-radius: 0 0 calc(20 * var(--u)) calc(20 * var(--u));
  background: linear-gradient(var(--color-invader-lip-top), var(--color-invader-lip-foot));
  box-shadow: inset 0 2px 0 rgba(var(--rgb-ink), 0.2);
  transform-origin: 50% 100%;
  transform: rotateX(-90deg);
}

.c-inv-table__glass,
.c-inv-table__field {
  position: absolute;
  inset: calc(var(--field-inset) * var(--u));
}

.c-inv-table__glass {
  --line: rgba(var(--rgb-invader-projection), 0.16);

  overflow: hidden;
  border-radius: calc(14 * var(--u));
  background:
    radial-gradient(40% 30% at 50% 18%, rgba(var(--rgb-invader-projection), 0.32), transparent),
    linear-gradient(var(--line) 1px, transparent 1px) 0 0 / calc(52 * var(--u)) calc(52 * var(--u)),
    linear-gradient(90deg, var(--line) 1px, transparent 1px) 0 0 / calc(52 * var(--u)) calc(52 * var(--u)),
    radial-gradient(60% 60% at 50% 40%, var(--color-invader-table-top), var(--color-invader-table) 75%);
  box-shadow:
    inset 0 0 0 2px var(--color-invader-table),
    inset 0 6px 18px rgba(var(--rgb-shade), 0.9),
    0 0 0 3px rgba(var(--rgb-ink), 0.15);
}

.c-inv-table__field {
  transform-style: preserve-3d;
}

.c-inv-table__etch {
  position: absolute;
  right: calc(40 * var(--u));
  bottom: calc(104 * var(--u));
  width: calc(240 * var(--u));
  font: 700 calc(60 * var(--u)) / 0.92 var(--font-display);
  letter-spacing: 0.06em;
  text-align: right;
  text-transform: uppercase;
  color: rgba(var(--rgb-invader-steel), 0.16);
  text-shadow:
    0 1px 0 rgba(var(--rgb-shade), 0.75),
    0 -1px 0 rgba(var(--rgb-ink), 0.14),
    0 0 0.875rem rgba(var(--rgb-invader-projection), 0.18);
}

.c-inv-table__squad {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  fill: rgba(var(--rgb-invader-projection-hot), 0.16);
  stroke: var(--color-invader-lock);
  stroke-width: 2;
  stroke-linejoin: round;
  filter: drop-shadow(0 0 0.5rem rgb(var(--rgb-invader-lamp-glow)));
}

.c-inv-table__squad-far {
  fill: none;
  stroke-width: 1;
  stroke-opacity: 0.4;
}

.c-inv-table__pool,
.c-inv-table__piece {
  --light: var(--rgb-invader-projection);
}

.c-inv-table__pool.is-hot,
.c-inv-table__piece.is-hot {
  --light: var(--rgb-invader-projection-hot);
}

.c-inv-table__pool {
  --size: calc(var(--w) * 1.35 * var(--u));

  position: absolute;
  left: calc(var(--x) * var(--u) - var(--size) / 2);
  top: calc(var(--y) * var(--u) - var(--size) * 0.32);
  width: var(--size);
  height: calc(var(--size) * 0.64);
  border-radius: 50%;
  background: radial-gradient(closest-side, var(--color-ink-bright), rgba(var(--rgb-invader-steel), 0.9) 8%, rgba(var(--light), 0.7) 20%, rgba(var(--light), 0.18) 55%, transparent);
}

/* The box is 2.2 card widths across and stands on the piece's foot. */
.c-inv-table__piece {
  position: absolute;
  left: calc((var(--x) - var(--w) * 1.1) * var(--u));
  top: calc((var(--y) - 100 - var(--w) * 1.397) * var(--u));
  width: calc(var(--w) * 2.2 * var(--u));
  height: calc((100 + var(--w) * 1.397) * var(--u));
  transform-origin: 50% 100%;
  transform: rotateX(calc(-1 * var(--tilt)));
}

.c-inv-table__beam {
  position: absolute;
  inset: auto 34% 0;
  height: 58%;
  background: linear-gradient(0deg, rgba(var(--light), 0.55), rgba(var(--light), 0.18) 45%, rgba(var(--light), 0.3));
  filter: blur(calc(11 * var(--u)));
}

.c-inv-table__glow {
  position: absolute;
  left: 22%;
  right: 22%;
  bottom: calc(48 * var(--u));
  height: 58%;
  border-radius: 0.625rem;
  background: rgba(var(--light), 0.45);
  filter: blur(calc(14 * var(--u)));
}

.c-inv-table__strand {
  position: absolute;
  left: calc(50% - 79 * var(--u));
  bottom: 0;
  width: calc(158 * var(--u));
  height: calc(201 * var(--u));
  opacity: 0.55;
}

.c-inv-table .c-inv-table__card {
  --lift: calc(var(--i) * 1.5 * var(--u));

  position: absolute;
  left: calc(50% - var(--w) / 2 * var(--u) + var(--lift));
  bottom: calc(56 * var(--u) + var(--lift) * 1.6);
  width: calc(var(--w) * var(--u));
  border-radius: calc(6 * var(--u));
  filter: brightness(0.5) saturate(0.7);
  box-shadow: 0 0.6rem 0.9rem rgba(var(--rgb-shade), 0.7);
  transition:
    filter var(--dur-3),
    box-shadow var(--dur-3);
}

.c-inv-table .is-lit .c-inv-table__card {
  filter: brightness(1.2);
  box-shadow:
    0 0 0 2px var(--color-invader-lock),
    0 0 1.1rem rgba(var(--rgb-invader-lamp-glow), 0.7);
}

/* Labels and notes stand off the board, flat, with their foot at (--sx, --sy) and their units scaled by --s, so their text is drawn sharp. */
.c-inv-table__stand {
  --u: calc(var(--stage-u) * var(--s));

  position: absolute;
  left: calc(var(--sx) * var(--stage-u));
  top: calc(var(--sy) * var(--stage-u));
  display: flex;
  justify-content: center;
  align-items: flex-end;
  width: 0;
  height: 0;
}

.c-inv-table__label {
  flex: none;
  max-width: calc(170 * var(--u));
  padding: calc(4 * var(--u)) calc(9 * var(--u));
  border-radius: calc(5 * var(--u));
  background: rgba(var(--rgb-surface-sunk), 0.82);
  box-shadow: inset 0 0 0 1px rgba(var(--rgb-ink), 0.14);
  font-size: calc(17 * var(--u));
  font-weight: 600;
  line-height: 1.15;
  text-align: center;
  color: var(--color-ink);
}

.is-hot > .c-inv-table__label {
  box-shadow: inset 0 0 0 1px rgba(var(--rgb-invader-lock), 0.55);
}

.c-inv-table__note {
  flex: none;
  width: calc(158 * var(--u));
  padding: calc(8 * var(--u)) calc(11 * var(--u));
  border-radius: calc(8 * var(--u));
  background: rgba(var(--rgb-bg), 0.92);
  box-shadow:
    inset 0 0 0 1px rgba(var(--rgb-ink), 0.3),
    0 6px 16px rgba(var(--rgb-shade), 0.5);
  font-size: calc(13 * var(--u));
  font-weight: 500;
  line-height: 1.25;
  color: var(--color-ink-muted);
  opacity: 0;
  transition: opacity var(--dur-3);
}

.c-inv-table__note.is-on {
  opacity: 1;
}

.c-inv-table__note b {
  display: block;
  font: 700 calc(16 * var(--u)) / 1.1 var(--font-display);
  letter-spacing: 0.02em;
  color: var(--color-ink);
}

.c-inv-table__edge {
  position: absolute;
  inset: auto calc(160 * var(--u)) calc(6 * var(--u));
  display: grid;
  place-items: center;
  min-height: calc(40 * var(--u));
  border-radius: calc(8 * var(--u));
  box-shadow: inset 0 0 0 1px rgba(var(--rgb-invader-lock), 0.5);
  font-size: calc(17 * var(--u));
  color: var(--color-ink);
  transition:
    background var(--dur-3),
    box-shadow var(--dur-3);
}

.c-inv-table__edge.is-lit {
  background: rgba(var(--rgb-invader-lamp-glow), 0.12);
  box-shadow:
    inset 0 0 0 2px var(--color-invader-lock),
    0 0 1.4rem rgba(var(--rgb-invader-lamp-glow), 0.6);
}

.c-inv-table__sparkles {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
  stroke: var(--color-invader-spore);
  stroke-width: 1.2;
  filter: drop-shadow(0 0 4px var(--color-invader-spore));
}

.c-inv-table__sparkles .is-pink {
  stroke: var(--color-invader-lock);
}

/* At phone scale only the lit step's labels are drawn, at a size that can be read. */
@media (max-width: 47.99em) {
  .c-inv-table__label {
    max-width: none;
    margin-bottom: calc(var(--rise) * 1.7em);
    font-size: calc(var(--size-label-2xs) * var(--s));
  }

  .c-inv-table__stand:not(.is-lit) {
    display: none;
  }

  .c-inv-table__edge {
    font-size: var(--size-label-2xs);
  }
}

@media (forced-colors: active) {
  .c-inv-table .is-lit .c-inv-table__card,
  .c-inv-table__edge.is-lit {
    outline: 3px solid Highlight;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-inv-table .c-inv-table__card,
  .c-inv-table__note,
  .c-inv-table__edge {
    transition: none;
  }
}
</style>
