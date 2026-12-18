<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import { useMediaQuery } from '@/composables/useMediaQuery';
import { t } from '@/content';
import { cardFace } from '@/data/programs';
import { bossCardFace, calebrena, calebrenaTableArt } from '@/data/universe';
import { DRAW_ORDER, PHASE_HAND, PHASE_SQUAD } from '@/site/calebrena';
import type { Draw, PhaseStepKey } from '@/site/calebrena';
import { pictureSources } from '@/site/links';
import { tokenDesignPx } from '@/site/tokens';

const props = defineProps<{ players: number; stepKey: PhaseStepKey; beat: number; draw: Draw }>();

type Key = 'evo' | 'hstack' | 'cal' | 'dis' | 'mal' | 'hx' | 's0' | 's1' | 's2';
type Spot = readonly [x: number, y: number, width: number];

/* Each card's [x, y, width] and each row label's [x, y], in a frame 1000 wide and `height` high that ends at the middle of your squad's cards, belong to these images and this cast. */
const LAYOUTS: Record<'wide' | 'tall', { height: number; spots: Record<Key, Spot>; rows: Record<'hands' | 'squad', readonly [number, number]> }> = {
  wide: {
    height: 535,
    spots: {
      evo: [150, 8, 110],
      hstack: [275, 8, 110],
      cal: [420, 0, 160],
      dis: [615, 8, 110],
      mal: [740, 8, 110],
      hx: [265, 200, 150],
      s0: [265, 430, 150],
      s1: [425, 430, 150],
      s2: [585, 430, 150],
    },
    rows: { hands: [250, 305], squad: [250, 482] },
  },
  tall: {
    height: 942,
    spots: {
      evo: [40, 10, 210],
      hstack: [275, 10, 210],
      dis: [510, 10, 210],
      mal: [745, 10, 210],
      hx: [65, 370, 260],
      cal: [665, 360, 270],
      s0: [65, 760, 260],
      s1: [370, 760, 260],
      s2: [675, 760, 260],
    },
    rows: { hands: [32, 551], squad: [32, 851] },
  },
};
/* The bastion token file's size in px, which gives its ratio. */
const TOKEN_FACE = { width: 480, height: 511 };
const TOKENS_PER_ROW = 4;

/* What each step acts on pulses, except at Assembly, whose draw moves instead. */
const PULSES: Partial<Record<PhaseStepKey, (Key | 'drawn' | 'tokens')[]>> = {
  initialize: ['cal'],
  grip: ['hx'],
  disassembly: ['dis'],
  update: ['cal', 'drawn'],
  escalation: ['cal', 'tokens'],
};

type Face = Exclude<Key, 'hx'> | 'drawn';
const FACES: Record<Face, string | null> = {
  evo: calebrenaTableArt.evocationTop,
  hstack: calebrenaTableArt.handBack,
  cal: bossCardFace('TI-007X-EN', 480),
  dis: calebrenaTableArt.disassemblyTop,
  mal: cardFace('SC-090P-EN'),
  s0: cardFace(PHASE_SQUAD[0]),
  s1: cardFace(PHASE_SQUAD[1]),
  s2: cardFace(PHASE_SQUAD[2]),
  drawn: bossCardFace(`${PHASE_HAND}-EN`, 480),
};
const LABELS: Partial<Record<Key, string>> = { evo: 'evocation', hstack: 'handStack', dis: 'disassembly', mal: 'malfactor' };

const tall = useMediaQuery('(max-width: 47.99em)');
const layout = computed(() => LAYOUTS[tall.value ? 'tall' : 'wide']);

const place = ([x, y, w]: Spot) => ({ left: `${x / 10}%`, top: `${(y / layout.value.height) * 100}%`, width: `${w / 10}%` });
/* The wide sizes hint reads the table's cap from --width-cal-phase-table, in design px, and falls back to the window's width without it. */
const capPx = tokenDesignPx('--width-cal-phase-table');
if (import.meta.env.DEV && !capPx) console.warn('[calebrena phase] --width-cal-phase-table is not set');
const wideWidth = (w: number) => (capPx ? `${Math.round((w * capPx) / 1000)}px` : `${w / 10}vw`);
const sizes = (key: Key) => `(max-width: 47.99em) ${LAYOUTS.tall.spots[key][2] / 10}vw, ${wideWidth(LAYOUTS.wide.spots[key][2])}`;
const face = (key: Face) => {
  const src = FACES[key];
  return { art: { src, alt: '' }, sources: pictureSources(src) };
};

const pulse = (target: Key | 'drawn' | 'tokens') => (PULSES[props.stepKey]?.includes(target) ? (props.beat % 2 ? 'is-pulse-a' : 'is-pulse-b') : '');

const cards = computed(() =>
  (['evo', 'hstack', 'cal', 'dis', 'mal', 's0', 's1', 's2'] as const).map((key) => ({
    key,
    ...face(key),
    sizes: sizes(key),
    style: place(layout.value.spots[key]),
    label: LABELS[key] ? t(`incursion.calebrena.phase.cards.${LABELS[key]}`) : '',
    drawing: key === 'hstack' && props.draw === 'lift',
  })),
);

const drawnArt = face('drawn');
const drawnSizes = sizes('hx');
/* The drawn Hand waits, hidden, on the Hand stack until it leaves for your Hands. */
const away = computed(() => props.draw === 'flight' || props.draw === 'landed');
const drawnStyle = computed(() => place(layout.value.spots[away.value ? 'hx' : 'hstack']));

const rows = computed(() =>
  (['hands', 'squad'] as const).map((key) => {
    const [x, y] = layout.value.rows[key];
    return { key, text: t(`incursion.calebrena.phase.rows.${key}`), style: { '--x': `${x / 10}%`, top: `${(y / layout.value.height) * 100}%` } };
  }),
);

const token = { art: { src: calebrenaTableArt.bastionToken, alt: '' }, sources: pictureSources(calebrenaTableArt.bastionToken), ratio: `${TOKEN_FACE.width} / ${TOKEN_FACE.height}` };
const tokenRows = computed(() => {
  const count = props.players * calebrena.bastionPerPlayer;
  return Array.from({ length: Math.ceil(count / TOKENS_PER_ROW) }, (_, row) => Math.min(TOKENS_PER_ROW, count - row * TOKENS_PER_ROW));
});

/* A card that changes place without a move, across the breakpoint or back to the start, jumps there: transitions are off for that frame and the next. */
const snap = ref(false);
let frame = 0;
let disposed = false;
function snapNow() {
  snap.value = true;
  cancelAnimationFrame(frame);
  void nextTick(() => {
    cancelAnimationFrame(frame);
    if (disposed) return;
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        frame = 0;
        snap.value = false;
      });
    });
  });
}
onBeforeUnmount(() => {
  disposed = true;
  cancelAnimationFrame(frame);
});
watch(tall, snapNow);
watch(
  () => props.draw,
  (now, before) => {
    if (DRAW_ORDER.indexOf(now) < DRAW_ORDER.indexOf(before)) snapNow();
  },
);
</script>

<template>
  <div class="c-cal-phase-table" :class="{ 'is-tall': tall, 'is-snap': snap }" :style="{ '--frame-h': layout.height }" aria-hidden="true">
    <div v-for="card in cards" :key="card.key" class="c-cal-phase-table__card" :class="{ 'is-drawing': card.drawing }" :style="card.style">
      <div class="c-cal-phase-table__face" :class="pulse(card.key)">
        <ArtFrame :art="card.art" ratio="var(--ratio-card)" fit="contain" :sources="card.sources" :sizes="card.sizes" />
      </div>
      <div v-if="card.key === 'cal'" class="c-cal-phase-table__tokens">
        <div v-for="(count, row) in tokenRows" :key="row" class="c-cal-phase-table__token-row">
          <span v-for="n in count" :key="n" class="c-cal-phase-table__token" :class="pulse('tokens')">
            <ArtFrame :art="token.art" :ratio="token.ratio" fit="contain" :sources="token.sources" sizes="4rem" />
          </span>
        </div>
      </div>
      <span v-if="card.label" class="c-cal-phase-table__label">{{ card.label }}</span>
    </div>

    <div class="c-cal-phase-table__slot" :class="[{ 'is-filled': draw === 'landed' }, pulse('hx')]" :style="place(layout.spots.hx)"></div>

    <span v-for="row in rows" :key="row.key" class="c-cal-phase-table__row" :style="row.style">{{ row.text }}</span>

    <div class="c-cal-phase-table__card c-cal-phase-table__card--drawn" :class="{ 'is-away': away, 'is-flying': draw === 'flight' }" :style="drawnStyle">
      <div class="c-cal-phase-table__face" :class="pulse('drawn')">
        <ArtFrame :art="drawnArt.art" ratio="var(--ratio-card)" fit="contain" :sources="drawnArt.sources" :sizes="drawnSizes" />
      </div>
    </div>
  </div>
</template>

<style>
/* The height term leaves room for the nav and the plaque (--plaque-h, set by CalebrenaPhase), so table and plaque fit one screen down to --floor, below which the stage is taller than the screen. */
.c-cal-phase-table {
  --label-size: var(--size-cal-phase-label);
  --floor: var(--width-cal-phase-table-floor);

  position: relative;
  isolation: isolate;
  container-type: inline-size;
  width: min(100%, var(--width-cal-phase-table), max(var(--floor), calc((100svh - var(--scroll-offset) - var(--plaque-h, 0px)) * 1000 / var(--frame-h))));
  aspect-ratio: 1000 / var(--frame-h);
  margin: 0 auto;
}

.c-cal-phase-table.is-tall {
  --label-size: var(--size-cal-phase-label-tall);
  --floor: var(--width-cal-phase-table-floor-tall);
}

/* A window this short (a phone on its side, or a zoomed page) can't hold table and plaque, so the table takes the height below the nav alone and the plaque follows it. */
@media (max-height: 30rem) {
  .c-cal-phase-table {
    width: min(100%, var(--width-cal-phase-table), calc((100svh - var(--scroll-offset)) * 1000 / var(--frame-h)));
  }
}

.c-cal-phase-table::before {
  content: '';
  position: absolute;
  inset: 6% 8% 0;
  background: var(--glow-cal-phase-table);
}

.c-cal-phase-table__card {
  position: absolute;
  transition:
    left var(--dur-cal-draw-flight) var(--ease-out),
    top var(--dur-cal-draw-flight) var(--ease-out),
    transform var(--dur-cal-draw-lift) var(--ease-out),
    opacity var(--dur-cal-draw-lift);
}

.c-cal-phase-table.is-snap .c-cal-phase-table__card {
  transition: none;
}

.c-cal-phase-table__face {
  border-radius: var(--radius-cal-phase-card);
  box-shadow: var(--shadow-cal-phase-card);
}

/* The faces' own corners are transparent: the frame's ground would show in them. */
.c-cal-phase-table__face .c-art,
.c-cal-phase-table__token .c-art {
  background: transparent;
}

/* The Hand stack lifts to give up its card, which rises the same way as it flies, each keeping its own stacking. */
.c-cal-phase-table__card.is-drawing {
  z-index: var(--z-raised);
}

.c-cal-phase-table__card.is-drawing,
.c-cal-phase-table__card.is-flying {
  transform: var(--cal-phase-lift);
}

.c-cal-phase-table__card.is-drawing .c-cal-phase-table__face,
.c-cal-phase-table__card.is-flying .c-cal-phase-table__face {
  box-shadow: var(--shadow-cal-phase-lift);
}

/* Over the Hand stack it leaves and the slot it lands in. */
.c-cal-phase-table__card--drawn {
  z-index: var(--z-above);
  opacity: 0;
}

.c-cal-phase-table__card--drawn.is-away {
  opacity: 1;
}

.c-cal-phase-table__label {
  position: absolute;
  left: 50%;
  top: calc(100% + 0.4em);
  translate: -50% 0;
  font: 600 var(--label-size) / 1.25 var(--font-label);
  color: var(--color-ink-faint);
  white-space: nowrap;
}

.c-cal-phase-table__slot {
  position: absolute;
  aspect-ratio: var(--ratio-card);
  border-radius: var(--radius-cal-phase-card);
  background: var(--pattern-cal-phase-slot);
  box-shadow: var(--shadow-cal-phase-slot);
}

.c-cal-phase-table__slot.is-filled {
  background: none;
  box-shadow: none;
}

/* --x marks the label's right end on wide screens but its centre on tall ones. */
.c-cal-phase-table__row {
  position: absolute;
  right: calc(100% - var(--x));
  translate: 0 -50%;
  font: 600 var(--label-size) / 1.25 var(--font-label);
  color: var(--color-ink-faint);
  white-space: nowrap;
}

.c-cal-phase-table.is-tall .c-cal-phase-table__row {
  right: auto;
  left: var(--x);
  translate: -50% -50%;
  rotate: -90deg;
}

/* The height belongs to this face (TI-007X-EN): it is her picture, above her name band, and both rows of four sit centred on it. */
.c-cal-phase-table__tokens {
  position: absolute;
  top: 0;
  left: 4%;
  right: 4%;
  height: 46%;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.c-cal-phase-table__token-row {
  display: flex;
  justify-content: center;
}

.c-cal-phase-table__token {
  width: 27%;
  margin-inline: -1.5%;
  filter: var(--filter-cal-phase-token);
}

/* Two names for one pulse, swapped each step, so a card that pulses in two steps running starts again. */
.c-cal-phase-table__face.is-pulse-a,
.c-cal-phase-table__slot.is-pulse-a {
  animation: c-cal-phase-pulse-a var(--dur-cal-pulse) var(--ease-out);
}

.c-cal-phase-table__face.is-pulse-b,
.c-cal-phase-table__slot.is-pulse-b {
  animation: c-cal-phase-pulse-b var(--dur-cal-pulse) var(--ease-out);
}

.c-cal-phase-table__token.is-pulse-a {
  animation: c-cal-phase-token-a var(--dur-cal-pulse) var(--ease-out);
}

.c-cal-phase-table__token.is-pulse-b {
  animation: c-cal-phase-token-b var(--dur-cal-pulse) var(--ease-out);
}

@keyframes c-cal-phase-pulse-a {
  40% {
    box-shadow: var(--shadow-cal-phase-pulse);
  }
}

@keyframes c-cal-phase-pulse-b {
  40% {
    box-shadow: var(--shadow-cal-phase-pulse);
  }
}

@keyframes c-cal-phase-token-a {
  40% {
    filter: var(--filter-cal-phase-token-pulse);
  }
}

@keyframes c-cal-phase-token-b {
  40% {
    filter: var(--filter-cal-phase-token-pulse);
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-cal-phase-table__card {
    transition: none;
  }

  .c-cal-phase-table__face,
  .c-cal-phase-table__slot,
  .c-cal-phase-table__token {
    animation: none;
  }
}
</style>
