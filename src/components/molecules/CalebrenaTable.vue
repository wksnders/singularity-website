<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import CalebrenaToken from '@/components/molecules/CalebrenaToken.vue';
import WireBuild from '@/components/molecules/WireBuild.vue';
import { useScrollFrame } from '@/composables/useScrollFrame';
import { UNDER_48EM, prefersReducedMotion, viewHeight } from '@/composables/useMediaQuery';
import { t } from '@/content';
import { bossCardFace, calebrena, calebrenaTableArt } from '@/data/universe';
import { cardFace } from '@/data/programs';
import { elOf } from '@/site/calebrena';
import { pictureSources } from '@/site/links';

const props = defineProps<{
  players: number;
  /** Areas lit by the open step: BOARD keys, and 'tokens'. */
  lit: string[];
  armed: boolean;
  difficulty: boolean;
  /** The step text beside or below the table, measured so the slate's breathing stays clear of it. */
  text: () => HTMLElement | null;
}>();

/* [left, top, width] in % of the printed setup diagram's 8 × 10 board: these belong to that diagram. */
const BOARD = {
  jab: [8.75, 6, 22.25],
  architech: [39, 6, 22.25],
  mutation: [69.4, 6, 22.25],
  evocation: [5, 40, 22.25],
  disassembly: [73.1, 40, 22.25],
  calebrena: [34.75, 48, 30.6],
  cataclysm: [5, 72, 22.25],
  hand: [73.1, 72, 22.25],
} as const;
type Area = keyof typeof BOARD;

/* In % of the board. */
const TOKENS_AT = { left: 36, top: 40.5, width: 30 };
/* In px: the slate's most growth a side, and how far it stays from the text and the screen edge. */
const MAX_GROWTH = 10;
const CLEARANCE = 14;
const EASE_PER_FRAME = 0.08;
const SETTLED = 0.05;

const ART: Record<Area, string | null> = {
  jab: cardFace('SC-090P-EN'),
  architech: calebrenaTableArt.architechBack,
  mutation: calebrenaTableArt.mutationBack,
  evocation: calebrenaTableArt.evocationTop,
  disassembly: calebrenaTableArt.disassemblyTop,
  calebrena: bossCardFace('TI-007X-EN', 480),
  cataclysm: calebrenaTableArt.cataclysmBack,
  hand: calebrenaTableArt.handBack,
};

const LABELS: Record<Area, string> = {
  jab: 'incursion.calebrena.setup.areas.jab',
  architech: 'incursion.calebrena.setup.areas.architech',
  mutation: 'incursion.calebrena.setup.areas.mutation',
  evocation: 'incursion.calebrena.setup.areas.evocation',
  disassembly: 'incursion.calebrena.setup.areas.disassembly',
  calebrena: 'incursion.calebrena.setup.areas.calebrena',
  cataclysm: 'incursion.calebrena.setup.areas.cataclysm',
  hand: 'incursion.calebrena.setup.areas.hand',
};

const cards = computed(() =>
  (Object.keys(BOARD) as Area[]).map((key) => {
    const [x, y, w] = BOARD[key];
    const src = ART[key];
    return { key, art: { src, alt: '' }, sources: pictureSources(src), label: t(LABELS[key]), style: { left: `${x}%`, top: `${y}%`, width: `${w}%` } };
  }),
);

const CARD_SIZES = `${UNDER_48EM} 6rem, 9rem`;
/* The card faces' shape, as a 480-wide face's size in px; the Malfactor stack's 840-wide face has the same shape. */
const CARD_FACE = { width: 480, height: 670 };
const tokenCount = computed(() => props.players * calebrena.bastionPerPlayer);
const tokensStyle = { left: `${TOKENS_AT.left}%`, top: `${TOKENS_AT.top}%`, width: `${TOKENS_AT.width}%` };

/* The harder note's right edge, in % of the board, from which its notch is measured to the Mutations' centre. */
const HARDER_RIGHT = 3;
const notchFromRight = `${100 - HARDER_RIGHT - (BOARD.mutation[0] + BOARD.mutation[2] / 2)}cqw`;

const frame = ref<HTMLElement | null>(null);
const table = ref<ComponentPublicInstance | null>(null);
const width = ref<HTMLElement | null>(null);
const tableEl = () => elOf(table.value);

let growth = 0;
let maxGrowth = 0;
let lastWidth = 0;

function measure() {
  const el = tableEl();
  const text = props.text();
  if (!el || !text || !frame.value) return;
  const box = el.getBoundingClientRect();
  const words = text.getBoundingClientRect();
  const stacked = words.top >= box.bottom - 1;
  const room = Math.min(box.left, window.innerWidth - box.right, stacked ? words.top - box.bottom : words.left - box.right) - CLEARANCE;
  maxGrowth = prefersReducedMotion() ? 0 : Math.max(0, Math.min(MAX_GROWTH, room));
  growth = Math.min(growth, maxGrowth);
  frame.value.style.setProperty('--grow-max', `${maxGrowth}px`);
}

function target(box: DOMRect) {
  const vh = viewHeight();
  const d = Math.min(1, Math.abs(box.top + box.height / 2 - vh / 2) / vh);
  return maxGrowth * (0.5 + 0.5 * Math.cos(d * Math.PI));
}

function paint(box: DOMRect) {
  frame.value?.style.setProperty('--grow', `${growth.toFixed(2)}px`);
  if (width.value) width.value.textContent = t('incursion.calebrena.setup.dimensionWidth', { width: Math.round(box.width + 2 * growth) });
}

const { request } = useScrollFrame(() => [frame.value], () => {
  if (window.innerWidth !== lastWidth) {
    lastWidth = window.innerWidth;
    measure();
  }
  const el = tableEl();
  if (!el) return;
  const box = el.getBoundingClientRect();
  const goal = target(box);
  growth += (goal - growth) * EASE_PER_FRAME;
  if (Math.abs(goal - growth) < SETTLED) growth = goal;
  paint(box);
  if (growth !== goal) request();
});

onMounted(() => {
  measure();
  const el = tableEl();
  if (el) {
    growth = target(el.getBoundingClientRect());
    paint(el.getBoundingClientRect());
  }
});
</script>

<template>
  <div ref="frame" class="c-cal-table">
    <p class="c-cal-table__dim" aria-hidden="true">
      <span>{{ t('incursion.calebrena.setup.dimension') }} <i></i> <b ref="width"></b></span>
    </p>
    <WireBuild ref="table" class="c-cal-table__table" :class="{ 'is-focus': armed, 'is-difficulty': armed && difficulty }" aria-hidden="true">
      <div class="c-cal-table__slate"></div>
      <div class="c-cal-table__board">
        <div class="c-cal-table__etch"></div>
        <div v-for="card in cards" :key="card.key" class="c-cal-table__card" :class="{ 'is-lit': armed && lit.includes(card.key) }" :style="card.style">
          <ArtFrame :art="card.art" natural :ratio="`${CARD_FACE.width} / ${CARD_FACE.height}`" :size="CARD_FACE" :sources="card.sources" :sizes="CARD_SIZES" />
          <span class="c-cal-table__label">{{ card.label }}</span>
        </div>
        <div :key="players" class="c-cal-table__tokens" :class="{ 'is-lit': armed && lit.includes('tokens') }" :style="tokensStyle">
          <CalebrenaToken v-for="i in tokenCount" :key="i" :style="{ '--i': i }" sizes="2rem" />
        </div>
        <p class="c-cal-table__note c-cal-table__note--easier">
          <b>{{ t('incursion.common.difficulty.easier') }}</b>
          {{ t('incursion.common.difficulty.firstGame', { advice: t('incursion.common.difficulty.drawOne') }) }}
        </p>
        <p class="c-cal-table__note c-cal-table__note--harder" :style="{ '--notch-right': notchFromRight, right: `${HARDER_RIGHT}%` }">
          <b>{{ t('incursion.common.difficulty.harder') }}</b>
          {{ t('incursion.common.difficulty.firstGame', { advice: t('incursion.common.difficulty.leaveOut') }) }}
        </p>
      </div>
    </WireBuild>
  </div>
</template>

<style>
/* --grow runs from 0 to --grow-max, and the padding reserves --grow-max so the slate's growth does not push its neighbours. */
.c-cal-table {
  --grow: 0px;
  --grow-max: 0px;
  --inset: 0px;
  --dim-height: 2.4rem;

  position: relative;
  padding-top: calc(var(--dim-height) + var(--grow-max));
  margin: 0 var(--inset) var(--grow-max);
}

@media (max-width: 90em) {
  .c-cal-table {
    --inset: 0.5rem;
  }
}

.c-cal-table__dim {
  --tick: rgba(var(--rgb-ink), 0.3);

  position: absolute;
  z-index: var(--z-top);
  left: calc(-1 * var(--grow));
  right: calc(-1 * var(--grow));
  top: calc(var(--grow-max) - var(--grow));
  display: flex;
  align-items: center;
  min-height: var(--dim-height);
  margin: 0;
  font: 600 clamp(0.6rem, 0.95vw, 0.72rem) / 1.2 var(--font-label);
  letter-spacing: 0.2em;
  text-align: center;
  text-transform: uppercase;
  color: var(--color-ink-muted);
  background:
    linear-gradient(var(--tick), var(--tick)) left bottom / 1px calc(50% + 0.35rem) no-repeat,
    linear-gradient(var(--tick), var(--tick)) right bottom / 1px calc(50% + 0.35rem) no-repeat;
}

.c-cal-table__dim::before,
.c-cal-table__dim::after {
  content: '';
  flex: 1;
  min-width: 1.5rem;
  height: 1px;
}

.c-cal-table__dim::before {
  margin-right: 0.9rem;
  background:
    repeating-linear-gradient(90deg, rgba(var(--rgb-ink), 0.35) 0 4px, transparent 4px 8px) left / 30% 1px no-repeat,
    linear-gradient(var(--tick), var(--tick)) right / 70% 1px no-repeat;
}

.c-cal-table__dim::after {
  margin-left: 0.9rem;
  background:
    repeating-linear-gradient(90deg, rgba(var(--rgb-ink), 0.35) 0 4px, transparent 4px 8px) right / 30% 1px no-repeat,
    linear-gradient(var(--tick), var(--tick)) left / 70% 1px no-repeat;
}

/* A lit point, not a glyph: the threat colour is used as light, not as a text colour. */
.c-cal-table__dim i {
  display: inline-block;
  width: 0.3em;
  height: 0.3em;
  margin-inline: 0.5em;
  border-radius: 50%;
  vertical-align: middle;
  background: var(--color-threat);
  box-shadow: 0 0 0.4em rgba(var(--rgb-threat), 0.9);
}

.c-cal-table__dim b {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--color-ink);
}

.c-cal-table__table {
  aspect-ratio: 8 / 10;
}

.c-cal-table__table > .c-wire-build__wire {
  inset: calc(-1px - var(--grow));
  border-radius: var(--radius-m);
}

.c-cal-table__slate {
  position: absolute;
  inset: calc(-1 * var(--grow));
  overflow: hidden;
  border-radius: var(--radius-m);
  background:
    radial-gradient(60% 50% at 50% 45%, rgba(var(--rgb-ink), 0.06), transparent 70%),
    radial-gradient(120% 100% at 50% 50%, transparent 55%, rgba(var(--rgb-shade), 0.55)),
    var(--texture-slate);
  box-shadow:
    inset 0 0 0 1px rgba(var(--rgb-ink), 0.06),
    inset 0 0 4rem rgba(var(--rgb-shade), 0.8),
    0 2rem 4rem rgba(var(--rgb-shade), 0.5);
}

.c-cal-table__board {
  position: absolute;
  inset: 0;
  container-type: inline-size;
}

.c-cal-table__etch {
  position: absolute;
  inset: 8% 10%;
  background: var(--pattern-lattice);
  background-size: 9% auto;
  opacity: 0.55;
  mask: radial-gradient(closest-side, var(--color-bg) 50%, transparent);
  transition: opacity var(--dur-4);
}

.c-cal-table__card {
  position: absolute;
  z-index: var(--z-raised);
  transition:
    filter var(--dur-4),
    opacity var(--dur-4);
}

/* Scoped under the card so it wins over ArtFrame's own frame whatever order their CSS loads in: the faces' corners are transparent and their shadow reaches past the box. */
.c-cal-table__card .c-art {
  overflow: visible;
  background: none;
}

.c-cal-table__card img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: var(--radius-cal-phase-card);
  box-shadow: 0 0.6rem 1rem rgba(var(--rgb-shade), 0.6);
}

.c-cal-table__label {
  position: absolute;
  left: 50%;
  top: calc(100% + 0.35rem);
  translate: -50% 0;
  width: max-content;
  max-width: 160%;
  font: 600 clamp(0.6rem, 1.1vw, 0.78rem) / 1.15 var(--font-label);
  text-align: center;
  color: var(--color-ink-muted);
  opacity: 0;
  transition: opacity var(--dur-3);
}

.c-cal-table__table.is-focus .c-cal-table__etch {
  opacity: 0.2;
}

.c-cal-table__table.is-focus .c-cal-table__card:not(.is-lit) {
  filter: brightness(0.35) saturate(0.6);
}

.c-cal-table__card.is-lit img {
  box-shadow:
    0 0 0 2px rgba(var(--rgb-ink), 0.85),
    0 0 1.6rem rgba(var(--rgb-threat), 0.8),
    0 0.6rem 1rem rgba(var(--rgb-shade), 0.6);
}

.c-cal-table__card.is-lit .c-cal-table__label {
  opacity: 1;
}

.c-cal-table__table.is-difficulty .c-cal-table__label {
  top: auto;
  bottom: calc(100% + 0.3rem);
}

.c-cal-table__tokens {
  position: absolute;
  z-index: var(--z-above);
  display: flex;
  flex-wrap: wrap;
  --token-gap: 0.2rem;

  gap: var(--token-gap);
  transition: filter var(--dur-4);
}

.c-cal-table__tokens .c-cal-token {
  /* Four to a row, even where the fixed gap is wide against a small table. */
  width: min(22%, calc((100% - 3 * var(--token-gap)) / 4));
  animation: c-cal-table-token var(--dur-3) var(--ease-out) both;
  animation-delay: calc(var(--i) * var(--dur-cal-token-step));
}

.c-cal-table__tokens img {
  filter: drop-shadow(0 0.25rem 0.4rem rgba(var(--rgb-shade), 0.6));
}

@keyframes c-cal-table-token {
  from {
    opacity: 0;
    transform: scale(0.3);
  }
}

.c-cal-table__table.is-focus .c-cal-table__tokens:not(.is-lit) {
  filter: brightness(0.35);
}

.c-cal-table__tokens.is-lit img {
  filter: drop-shadow(0 0 0.5rem rgba(var(--rgb-threat), 1));
}

.c-cal-table__note {
  position: absolute;
  z-index: var(--z-top);
  display: grid;
  gap: 0.1rem;
  width: max-content;
  max-width: 46%;
  margin: 0;
  padding: 0.5rem 0.8rem;
  border-radius: var(--radius-s);
  background: rgba(var(--rgb-bg), 0.9);
  box-shadow:
    inset 0 0 0 1px rgba(var(--rgb-ink), 0.3),
    0 0.4rem 1rem rgba(var(--rgb-shade), 0.5);
  font: 500 clamp(0.7rem, 1.1vw, 0.9rem) / 1.25 var(--font-body);
  color: var(--color-ink-muted);
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--dur-3);
}

.c-cal-table__note b {
  font: 700 clamp(0.8rem, 1.25vw, 1.02rem) / 1.1 var(--font-display);
  letter-spacing: 0.02em;
  color: var(--color-ink);
}

.c-cal-table__note::before {
  content: '';
  position: absolute;
  width: 0.6rem;
  height: 0.6rem;
  rotate: 45deg;
  background: var(--color-bg);
}

.c-cal-table__note--easier {
  right: 62.6%;
  top: 18.4%;
  max-width: 30%;
  translate: 0 -50%;
}

.c-cal-table__note--easier::before {
  right: -0.32rem;
  top: 50%;
  translate: 0 -50%;
  box-shadow: 1px -1px 0 rgba(var(--rgb-ink), 0.3);
}

.c-cal-table__note--harder {
  top: 33.5%;
}

.c-cal-table__note--harder::before {
  right: var(--notch-right);
  top: -0.32rem;
  translate: 50% 0;
  box-shadow: -1px -1px 0 rgba(var(--rgb-ink), 0.3);
}

.c-cal-table__table.is-difficulty .c-cal-table__note {
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  .c-cal-table__tokens .c-cal-token {
    animation: none;
  }
}
</style>
