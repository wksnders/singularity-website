<script setup lang="ts">
/* The table from above. Whatever stands on it is placed by `c-round-ring__at`: `--turn` degrees round from the top, `--out` units from the middle, `--w` units wide. */
import { computed } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import RoundHalo from '@/components/molecules/RoundHalo.vue';
import RoundStrike from '@/components/molecules/RoundStrike.vue';
import { t } from '@/content';
import { roundSeats } from '@/data/universe';
import { asset, pictureSources } from '@/site/links';
import { tokenSources } from '@/site/modes';
import { DRAWN, PAINTING_SIZES, roundBosses, roundPaths } from '@/site/roundArt';
import { ACTIVATION, ARROW, END, phaseAt, playerAt, RING, SEAT, slices as slicesFor, STEPS, STRIKE, struck, VIEW } from '@/site/roundRing';
import type { RoundBoss } from '@/site/roundRing';

const props = defineProps<{
  players: number;
  boss: RoundBoss;
  at: number;
  /** How much of an Activation has passed, 0 to 1. */
  passed: number;
  /** The drawing starts afresh each time this changes. */
  drawing: number;
  playing: boolean;
  /** The Play button's words: the Incursion's painting does the same. */
  label: string;
}>();

const emit = defineEmits<{ turn: [player: number]; toggle: [] }>();

const VIEW_BOX = `${-VIEW.width / 2} ${-VIEW.height / 2} ${VIEW.width} ${VIEW.height}`;
const UNITS = { '--view': VIEW.width, '--ring': RING, '--seat': SEAT };
/** Runtime priority: whoever goes first has it. */
const FIRST = tokenSources('runtime-priority');
const FACES = roundSeats.map((src) => ({ src, alt: '' }));

const art = computed(() => roundBosses[props.boss]);
const slices = computed(() => slicesFor(props.players));
const player = computed(() => playerAt(props.at));
const phase = computed(() => phaseAt(props.at));
const striking = computed(() => phase.value === STRIKE);
const alt = computed(() => t(`incursions.round.${props.players === 1 ? 'altOne' : 'altMany'}`, { n: props.players, boss: art.value.name }));

/* The first two Paths are one squad and the last two the other. On a strike the drawn Path acts, then its squadmate, and the other squad dims. */
const squad = (path: number) => (path < 2 ? 0 : 1);
const role = (path: number) => {
  const drawn = DRAWN[player.value];
  if (!striking.value) return null;
  return path === drawn ? 'is-first' : squad(path) === squad(drawn) ? 'is-second' : 'is-out';
};
const paintings = computed(() =>
  (props.boss === 'paths-of-terminus' ? roundPaths : [{ painting: art.value.painting, face: { x: 0.5, y: 0.36 } }]).map(({ painting: src, face: focal }) => ({
    art: { src, alt: '' },
    focal,
    sources: pictureSources(src),
    style: { '--face': `${focal.x * 100}% ${focal.y * 100}%` },
  })),
);

const state = (p: number, step: number) => ({ 'is-now': p * STEPS + step === props.at, 'is-past': p * STEPS + step < props.at });
/** How much of a player's Activation is done, 0 to 1. */
const filled = (p: number) => (state(p, ACTIVATION)['is-now'] ? Math.max(0.04, props.passed) : 1);
</script>

<template>
  <div class="c-round-ring" :class="`c-round-ring--${boss}`" :style="UNITS" @dragstart.prevent>
    <!-- No dragging: a press that moves a little would drag the picture under it instead. -->
    <span class="c-round-ring__at c-round-ring__table" aria-hidden="true"></span>

    <svg :key="`table-${drawing}`" class="c-round-ring__svg" :viewBox="VIEW_BOX" role="img" :aria-label="alt">
      <g v-for="(slice, p) in slices" :key="p">
        <path class="c-round-ring__mat" :class="{ 'is-turn': p === player }" :d="slice.mat" />
        <path
          v-for="(d, s) in slice.strokes"
          :key="s"
          class="c-round-ring__stroke"
          :class="[state(p, s), struck(at, p), { 'c-round-ring__stroke--main': s === ACTIVATION, 'c-round-ring__stroke--incursion': s === STRIKE }]"
          :d="d"
        />
        <path
          v-if="at >= p * STEPS + ACTIVATION"
          class="c-round-ring__stroke c-round-ring__stroke--fill"
          :class="[state(p, ACTIVATION), struck(at, p)]"
          pathLength="1"
          :stroke-dasharray="`${filled(p)} 2`"
          :d="slice.strokes[ACTIVATION]"
        />
        <path class="c-round-ring__arrow" :class="state(p, END)" :d="ARROW" :transform="`rotate(${slice.close})`" />
      </g>
    </svg>

    <template v-if="art.brand">
      <img v-for="(slice, p) in slices" :key="`${art.brand}-${p}`" class="c-round-ring__at c-round-ring__mark" :style="{ '--turn': slice.mark }" :src="asset(art.brand)" alt="" loading="lazy" decoding="async" />
    </template>

    <RoundHalo :boss="boss" :striking="striking" :playing="playing" />
    <RoundStrike :key="`strike-${drawing}`" :boss="boss" :slices="slices" :at="at" :playing="playing" />

    <button type="button" class="c-round-ring__at c-round-ring__core" :class="{ 'is-now': striking }" :aria-label="label" @click="emit('toggle')">
      <ArtFrame
        v-for="(painting, i) in paintings"
        :key="painting.art.src"
        :class="boss === 'paths-of-terminus' ? role(i) : null"
        :style="painting.style"
        :art="painting.art"
        ratio="auto"
        :focal="painting.focal"
        :sources="painting.sources"
        :sizes="PAINTING_SIZES"
      />
      <span v-if="!playing" class="c-round-ring__play" aria-hidden="true">▶&#xFE0E;</span>
    </button>

    <component
      :is="players > 1 ? 'button' : 'span'"
      v-for="(slice, p) in slices"
      :key="p"
      class="c-round-ring__at c-round-ring__seat"
      :class="[struck(at, p), { 'is-turn': p === player }]"
      :style="{ '--turn': slice.turn }"
      v-bind="players > 1 ? { type: 'button', 'aria-label': t('incursions.round.seat', { n: p + 1 }), 'aria-current': p === player ? 'true' : undefined, onClick: () => emit('turn', p) } : {}"
    >
      <ArtFrame class="c-round-ring__face" :art="FACES[p]" ratio="1" style="border-radius: 50%" />
    </component>

    <img class="c-round-ring__at c-round-ring__first" :src="FIRST.src" :srcset="FIRST.srcset" sizes="60px" alt="" width="240" height="252" loading="lazy" decoding="async" />
  </div>
</template>

<style>
.c-round-ring {
  --round-tint: var(--rgb-round-paths);
  /* A portrait's width, which Invader's stain covers too. */
  --portrait: 70;

  position: relative;
  isolation: isolate;
  container-type: inline-size;
}

.c-round-ring--calebrena {
  --round-tint: var(--rgb-round-calebrena);
}

.c-round-ring--invader {
  --round-tint: var(--rgb-round-invader);
}

.c-round-ring > * {
  --u: calc(100cqw / var(--view));
}

.c-round-ring__at {
  position: absolute;
  top: 50%;
  left: 50%;
  width: calc(var(--w) * var(--u));
  translate: -50% -50%;
  transform: rotate(calc(var(--turn, 0) * 1deg)) translateY(calc(var(--out, 0) * -1 * var(--u))) rotate(calc(var(--turn, 0) * -1deg));
}

/* Turned to face the player, where the rest stay upright. */
.c-round-ring__at--turned {
  transform: rotate(calc(var(--turn) * 1deg)) translateY(calc(var(--out) * -1 * var(--u)));
}

/* Its edge runs through the portraits, so the players sit round it. */
.c-round-ring__table {
  --w: calc(2 * var(--seat));

  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--color-round-table);
  box-shadow:
    0 0 0 2px rgba(var(--round-tint), 0.75),
    0 0 0 0.6rem var(--color-round-table),
    0 1.4rem 3rem 0.6rem rgba(var(--rgb-shade), 0.65);
}

.c-round-ring__svg {
  position: relative;
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

/* Each turn's part of the table, lit while it lasts. */
.c-round-ring__mat {
  fill: rgba(var(--rgb-accent), 0.035);
  stroke: rgba(var(--rgb-accent), 0.14);
  stroke-width: 1.5;
  transition:
    fill var(--dur-3),
    stroke var(--dur-3);
}

.c-round-ring__mat.is-turn {
  fill: rgba(var(--rgb-accent), 0.15);
  stroke: rgba(var(--rgb-accent), 0.6);
}

/* `--tint` is the player's colour or the Incursion's, and `--lit` how strongly it shows. */
.c-round-ring__stroke,
.c-round-ring__arrow {
  --tint: var(--rgb-accent);

  fill: none;
  stroke: rgba(var(--tint), var(--lit, 0.4));
  stroke-width: 9;
  transition: stroke var(--dur-3);
}

.c-round-ring__stroke.is-past,
.c-round-ring__arrow.is-past {
  --lit: 0.75;
}

.c-round-ring__stroke.is-now,
.c-round-ring__arrow.is-now {
  stroke: var(--color-ink-bright);
  filter: drop-shadow(0 0 10px rgba(var(--tint), 0.9));
}

.c-round-ring__stroke--main,
.c-round-ring__stroke--fill,
.c-round-ring__stroke--incursion {
  stroke-width: 22;
}

/* The ground its fill runs along. */
.c-round-ring__stroke.c-round-ring__stroke--main {
  stroke: rgba(var(--tint), 0.22);
  filter: none;
}

.c-round-ring__stroke--incursion {
  --tint: var(--round-tint);
  --lit: 0.3;
}

.c-round-ring__stroke--incursion.is-now {
  stroke: rgb(var(--tint));
}

/* Whoever Invader has struck, once his strands arrive. */
.c-round-ring--invader .c-round-ring__stroke.is-held:not(.c-round-ring__stroke--incursion) {
  --tint: var(--round-tint);

  transition-delay: var(--dur-round-grow);
}

.c-round-ring__arrow {
  --lit: 0.65;

  stroke-width: 5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.c-round-ring__mark {
  --w: 48;
  --out: var(--ring);
}

.c-round-ring__core {
  --w: 264;

  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  aspect-ratio: 1;
  overflow: hidden;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--color-surface-sunk);
  cursor: pointer;
  box-shadow: 0 0 0 2px rgb(var(--round-tint));
  transition: box-shadow var(--dur-3);
}

.c-round-ring__core.is-now {
  box-shadow:
    0 0 0 3px rgb(var(--round-tint)),
    0 0 1.2rem var(--color-threat);
}

.c-round-ring__core:focus-visible {
  box-shadow:
    0 0 0 0.125rem var(--color-bg),
    0 0 0 0.3rem var(--color-accent);
}

/* Only while a mouse or the keyboard is on the painting, and never during play, so nothing covers a strike. */
.c-round-ring__play {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  width: 3.5rem;
  height: 3.5rem;
  margin: auto;
  padding-left: 0.2em;
  border-radius: 50%;
  background: rgba(var(--rgb-bg), 0.8);
  color: var(--color-ink);
  font-size: 1.25rem;
  opacity: 0;
  transition: opacity var(--dur-2);
}

.c-round-ring__core:focus-visible > .c-round-ring__play {
  opacity: 1;
}

@media (hover: hover) {
  .c-round-ring__core:hover > .c-round-ring__play {
    opacity: 1;
  }
}

.c-round-ring__core .c-art {
  opacity: 0.75;
  transition: opacity var(--dur-3);
}

.c-round-ring__core.is-now .c-art {
  opacity: 1;
}

.c-round-ring__core.is-now .c-art.is-out {
  opacity: 0.2;
  transition-delay: var(--dur-round-squad-wait);
}

.c-round-ring__core .c-art.is-first {
  animation: c-round-ring-flash var(--dur-4) var(--dur-round-blow-first);
}

.c-round-ring__core .c-art.is-second {
  animation: c-round-ring-flash var(--dur-4) var(--dur-round-blow-second);
}

.c-round-ring--paths-of-terminus .c-round-ring__seat.is-hit > .c-round-ring__face {
  animation:
    c-round-ring-flash var(--dur-4) calc(var(--dur-round-blow-first) + var(--dur-round-blow-land)),
    c-round-ring-flash var(--dur-4) calc(var(--dur-round-blow-second) + var(--dur-round-blow-land));
}

/* The four Paths in columns, so each squad is a side, drawn in to their faces. */
.c-round-ring--paths-of-terminus .c-round-ring__core {
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 3px;
}

.c-round-ring--paths-of-terminus .c-round-ring__core img {
  scale: 1.8;
  transform-origin: var(--face);
}

.c-round-ring__seat {
  --w: var(--portrait);
  --out: var(--seat);

  display: grid;
  place-items: center;
  min-width: 2.75rem;
  aspect-ratio: 1;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: none;
}

button.c-round-ring__seat {
  cursor: pointer;
}

.c-round-ring__seat:focus-visible {
  border-radius: 50%;
}

.c-round-ring__seat > .c-round-ring__face {
  width: calc(var(--w) * var(--u));
  background: var(--color-surface-sunk);
  box-shadow: 0 0 0 2px rgba(var(--rgb-accent), 0.5);
  transition: box-shadow var(--dur-3);
}

.c-round-ring__seat.is-turn > .c-round-ring__face {
  box-shadow: 0 0 0 3px var(--color-ink-bright);
}

.c-round-ring__face img {
  opacity: 0.55;
  transition: opacity var(--dur-3);
}

:is(.is-turn, .is-held) > .c-round-ring__face img {
  opacity: 1;
}

/* Beside the first player's portrait, clear of the arrow on its other side. */
.c-round-ring__first {
  --w: 54;
  --turn: 13.5;
  --out: 292;

  height: auto;
  pointer-events: none;
}

@keyframes c-round-ring-flash {
  40% {
    filter: brightness(1.9);
  }
}

/* base.css shortens lengths but not delays. Without motion Activation shows full while it lasts. */
@media (prefers-reduced-motion: reduce) {
  .c-round-ring__stroke,
  .c-round-ring .c-art {
    transition: none !important;
  }

  .c-round-ring__stroke--fill {
    stroke-dasharray: none;
  }

  .c-round-ring .c-art {
    animation: none !important;
  }
}

@media (forced-colors: active) {
  /* The bars keep their own pale colours, so the table under them stays dark. */
  .c-round-ring__table {
    forced-color-adjust: none;
  }

  .c-round-ring__seat[aria-current='true'] {
    outline: 3px solid Highlight;
  }

  :is(.c-round-ring__seat, .c-round-ring__core):focus-visible {
    outline: 3px solid CanvasText;
    outline-offset: 3px;
  }
}
</style>
