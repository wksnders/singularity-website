<script setup lang="ts">
/* Each Incursion's own part is a component drawn in layers, because some of it lies under the portraits and some over them. */
import { computed } from 'vue';
import RoundCalebrena from '@/components/molecules/RoundCalebrena.vue';
import RoundInvader from '@/components/molecules/RoundInvader.vue';
import RoundPaths from '@/components/molecules/RoundPaths.vue';
import { t } from '@/content';
import { roundSeats } from '@/data/universe';
import { asset } from '@/site/links';
import { patternUrl } from '@/site/patterns';
import { roundBosses } from '@/site/roundArt';
import { CENTRE, CORE, FACE, phaseAt, playerAt, SEAT, slices as slicesFor, STEPS, STRIKE, struck, VIEW } from '@/site/roundRing';
import type { RoundBoss } from '@/site/roundRing';

const props = defineProps<{
  players: number;
  boss: RoundBoss;
  at: number;
  /** The picture is drawn afresh each time this changes. */
  drawing: number;
  /** Mostly off screen, so its animations are paused. */
  resting: boolean;
}>();

const emit = defineEmits<{ jump: [at: number] }>();

const LAYERS = { 'paths-of-terminus': RoundPaths, calebrena: RoundCalebrena, invader: RoundInvader };
const MARK = 48;
const PAINTING = { x: CENTRE - CORE, y: CENTRE - 170, width: CORE * 2, height: 370 };

const VIEW_BOX = `${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`;
const table = {
  '--round-feature': `url(${patternUrl('incursions-feature')})`,
  '--round-centre': `${CENTRE}px`,
  '--round-table': `${((2 * SEAT) / VIEW.width) * 100}%`,
};

const layer = computed(() => LAYERS[props.boss]);
const art = computed(() => roundBosses[props.boss]);
const painting = computed(() => asset(art.value.painting));
const mark = computed(() => (art.value.brand ? asset(art.value.brand) : null));
const slices = computed(() => slicesFor(props.players));
const player = computed(() => playerAt(props.at));
const phase = computed(() => phaseAt(props.at));
const alt = computed(() => t(`incursions.round.${props.players === 1 ? 'altOne' : 'altMany'}`, { n: props.players, boss: art.value.name }));

const seats = roundSeats.map((path) => asset(path));
const photo = ([x, y]: readonly [number, number]) => ({ x: x - FACE, y: y - FACE, width: FACE * 2, height: FACE * 2 });

/* Else a missing file shows as the browser's broken picture, as large as the portrait. */
const hideBrokenArt = (event: Event) => {
  (event.target as SVGImageElement).style.visibility = 'hidden';
};

const place = ([x, y]: readonly [number, number]) => ({
  left: `${((x - VIEW.x) / VIEW.width) * 100}%`,
  top: `${((y - VIEW.y) / VIEW.height) * 100}%`,
});
</script>

<template>
  <div class="c-round-ring" :class="[`c-round-ring--${boss}`, { 'is-resting': resting }]" :style="table">
    <span class="c-round-ring__table" aria-hidden="true"></span>

    <svg :key="drawing" class="c-round-ring__svg" :viewBox="VIEW_BOX" role="img" :aria-label="alt" @error.capture="hideBrokenArt">
      <clipPath id="round-core"><circle :cx="CENTRE" :cy="CENTRE" :r="CORE" /></clipPath>

      <template v-for="(slice, p) in slices" :key="p">
        <path
          v-for="(d, s) in slice.strokes"
          :key="s"
          class="c-round-ring__stroke"
          :class="[struck(at, p), { 'is-now': p * STEPS + s === at, 'is-past': p * STEPS + s < at }]"
          :d="d"
        />
      </template>

      <component :is="layer" layer="under" :slices="slices" :at="at" />

      <template v-if="mark">
        <image
          v-for="(slice, p) in slices"
          :key="p"
          class="c-round-ring__mark"
          :class="struck(at, p)"
          :href="mark"
          :x="slice.mark[0] - MARK / 2"
          :y="slice.mark[1] - MARK / 2"
          :width="MARK"
          :height="MARK"
        />
      </template>

      <g class="c-round-ring__core" :class="{ 'is-now': phase === STRIKE }">
        <circle class="c-round-ring__back" :cx="CENTRE" :cy="CENTRE" :r="CORE" />
        <g class="c-round-ring__painting" clip-path="url(#round-core)">
          <RoundPaths v-if="boss === 'paths-of-terminus'" layer="middle" :slices="slices" :at="at" />
          <image v-else :href="painting" v-bind="PAINTING" preserveAspectRatio="xMidYMin slice" />
        </g>
        <circle class="c-round-ring__rim" :cx="CENTRE" :cy="CENTRE" :r="CORE" />
      </g>

      <g v-for="(slice, p) in slices" :key="p" class="c-round-ring__face" :class="[struck(at, p), { 'is-turn': p === player }]">
        <clipPath :id="`round-face-${p}`"><circle :cx="slice.seat[0]" :cy="slice.seat[1]" :r="FACE" /></clipPath>
        <circle class="c-round-ring__back" :cx="slice.seat[0]" :cy="slice.seat[1]" :r="FACE" />
        <g :clip-path="`url(#round-face-${p})`">
          <image class="c-round-ring__photo" :href="seats[p]" v-bind="photo(slice.seat)" />
          <circle class="c-round-ring__stain" :cx="slice.seat[0]" :cy="slice.seat[1]" :r="FACE" />
        </g>
        <circle class="c-round-ring__face-rim" :cx="slice.seat[0]" :cy="slice.seat[1]" :r="FACE" />
      </g>

      <component :is="layer" layer="over" :slices="slices" :at="at" />
    </svg>

    <!-- Shortcuts for a pointer only: the step buttons and the portraits reach every step without one. Apart from the drawing, as a redraw between a press and its release would lose the click. -->
    <svg class="c-round-ring__svg c-round-ring__svg--presses" :viewBox="VIEW_BOX" aria-hidden="true">
      <template v-for="(slice, p) in slices" :key="p">
        <path v-for="(d, s) in slice.strokes" :key="s" class="c-round-ring__press" :d="d" @click="emit('jump', p * STEPS + s)" />
        <path class="c-round-ring__press c-round-ring__press--incursion" :d="slice.stretch" @click="emit('jump', p * STEPS + STRIKE)" />
      </template>
    </svg>

    <template v-if="players > 1">
      <button
        v-for="(slice, p) in slices"
        :key="p"
        type="button"
        class="c-round-ring__seat"
        :style="place(slice.seat)"
        :aria-label="t('incursions.round.seat', { n: p + 1 })"
        :aria-current="p === player ? 'true' : undefined"
        @click="emit('jump', p * STEPS + phase)"
      ></button>
    </template>
  </div>
</template>

<style>
.c-round-ring {
  --round-tint: var(--rgb-round-paths);
  --round-rim: rgba(var(--rgb-threat), 0.8);

  position: relative;
  isolation: isolate;
}

.c-round-ring--calebrena {
  --round-tint: var(--rgb-round-calebrena);
  --round-rim: rgb(var(--round-tint));
}

.c-round-ring--invader {
  --round-tint: var(--rgb-round-invader);
  --round-rim: rgb(var(--round-tint));
}

/* Its edge runs through the portraits, so the players sit round it. */
.c-round-ring__table {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: -1;
  width: var(--round-table);
  aspect-ratio: 1;
  translate: -50% -50%;
  border-radius: 50%;
  background:
    radial-gradient(closest-side, rgba(var(--round-tint), 0.34), rgba(var(--round-tint), 0.1) 66%, rgba(var(--round-tint), 0.02)),
    var(--color-round-table);
  box-shadow:
    0 0 0 2px rgba(var(--round-tint), 0.75),
    0 0 0 9px var(--color-round-table),
    0 0 0 10px rgba(var(--round-tint), 0.35),
    0 1.4rem 3rem 0.6rem rgba(var(--rgb-shade), 0.65),
    0 0 3.5rem rgba(var(--round-tint), 0.28);
}

.c-round-ring__table::before,
.c-round-ring__table::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
}

.c-round-ring__table::before {
  background: rgb(var(--round-tint));
  opacity: 0.13;
  -webkit-mask: var(--round-feature) 50% 50% / 78%;
  mask: var(--round-feature) 50% 50% / 78%;
}

.c-round-ring__table::after {
  box-shadow: inset 0 0 3.5rem 0.6rem var(--color-round-table);
}

.c-round-ring__svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
  pointer-events: none;
}

.c-round-ring__svg--presses {
  position: absolute;
  inset: 0;
}

/* The Incursion's stretch, whichever draws it. */
.c-round-ring__stretch {
  opacity: 0.75;
  transition: opacity var(--dur-3);
}

.c-round-ring__stretch.is-held {
  opacity: 0.85;
}

.c-round-ring__stretch.is-hit {
  opacity: 1;
  filter: drop-shadow(0 0 12px var(--color-threat));
}

.c-round-ring__stroke {
  fill: none;
  stroke: rgba(var(--rgb-accent), 0.4);
  stroke-width: 9;
  transition:
    stroke var(--dur-3),
    stroke-width var(--dur-3);
}

.c-round-ring__stroke.is-past {
  stroke: rgba(var(--rgb-accent), 0.72);
}

.c-round-ring__stroke.is-now {
  stroke: var(--color-ink-bright);
  stroke-width: 15;
  filter: drop-shadow(0 0 10px rgba(var(--rgb-accent), 0.9));
}

.c-round-ring--invader .c-round-ring__stroke.is-held {
  stroke: var(--color-round-struck-stroke);
  stroke-width: 13;
  transition-delay: var(--dur-round-strokes-wait);
}

.c-round-ring__mark {
  opacity: 0.8;
  transition: opacity var(--dur-3);
}

.c-round-ring__mark.is-hit {
  opacity: 1;
}

.c-round-ring__back {
  fill: var(--color-surface-sunk);
}

.c-round-ring__painting {
  opacity: 0.72;
  transition: opacity var(--dur-3);
}

.c-round-ring__rim {
  fill: none;
  stroke: var(--round-rim);
  stroke-width: 2;
}

.c-round-ring__core.is-now > .c-round-ring__painting {
  opacity: 1;
}

.c-round-ring__core.is-now > .c-round-ring__rim {
  stroke-width: 4;
  filter: drop-shadow(0 0 14px var(--color-threat));
}

.c-round-ring__photo {
  opacity: 0.55;
  transition: opacity var(--dur-3);
}

.is-turn .c-round-ring__photo,
.is-held .c-round-ring__photo {
  opacity: 1;
}

.c-round-ring--paths-of-terminus .is-hit .c-round-ring__photo {
  animation:
    c-round-flash var(--dur-4) calc(var(--dur-round-blow-first) + var(--dur-round-blow-land)),
    c-round-flash var(--dur-4) calc(var(--dur-round-blow-second) + var(--dur-round-blow-land));
}

.c-round-ring__face-rim {
  fill: none;
  stroke: rgba(var(--rgb-accent), 0.5);
  stroke-width: 2;
  transition: stroke var(--dur-3);
}

.is-turn > .c-round-ring__face-rim {
  stroke: var(--color-ink-bright);
  stroke-width: 3;
}

.c-round-ring__stain {
  fill: var(--color-round-stain);
  opacity: 0;
  mix-blend-mode: color;
  transition: opacity var(--dur-round-stain);
}

.c-round-ring--invader .is-held .c-round-ring__stain {
  opacity: 0.85;
  transition-delay: var(--dur-round-hold-wait);
}

.c-round-ring--invader .is-held > .c-round-ring__face-rim {
  stroke: var(--color-round-struck-rim);
  transition-delay: var(--dur-round-hold-wait);
}

.c-round-ring__press {
  fill: none;
  stroke: transparent;
  stroke-width: 30;
  pointer-events: stroke;
  cursor: pointer;
}

.c-round-ring__press--incursion {
  stroke-width: 44;
}

.c-round-ring__seat {
  position: absolute;
  width: max(2.75rem, 11%);
  aspect-ratio: 1;
  padding: 0;
  translate: -50% -50%;
  border: 0;
  border-radius: 50%;
  background: none;
  cursor: pointer;
}

.c-round-ring__seat:focus-visible {
  border-radius: 50%;
}

/* These two are shared with the Incursions' own parts. */
@keyframes c-round-spin {
  to {
    rotate: 360deg;
  }
}

@keyframes c-round-flash {
  40% {
    filter: brightness(1.9);
  }
}

.c-round-ring.is-resting .c-round-ring__svg * {
  animation-play-state: paused;
}

/* base.css shortens lengths but not delays, so parts of a strike would still arrive late: without motion it shows finished. */
@media (prefers-reduced-motion: reduce) {
  .c-round-ring__svg * {
    animation: none !important;
    transition: none !important;
  }
}

@media (forced-colors: active) {
  .c-round-ring__seat[aria-current='true'] {
    outline: 3px solid Highlight;
  }

  .c-round-ring__seat:focus-visible {
    outline: 3px solid CanvasText;
    outline-offset: 3px;
  }
}
</style>
