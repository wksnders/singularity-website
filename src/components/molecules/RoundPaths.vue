<script setup lang="ts">
/* Paths of Terminus in the ring. Its strike: an Initiative card is drawn and turned over, that Path's squad acts, two blows land and a seal stays. */
import { computed } from 'vue';
import { pathsInitiativeBack } from '@/data/universe';
import { asset } from '@/site/links';
import { roundPaths } from '@/site/roundArt';
import { blow, CENTRE, CORE, phaseAt, playerAt, RITE, rite, ritePoints, riteSquare, SEAL, sealPoints, STRIKE, struck, TOP } from '@/site/roundRing';
import type { Slice } from '@/site/roundRing';

const props = defineProps<{ layer: 'under' | 'middle' | 'over'; slices: Slice[]; at: number }>();

/** Whose card each player sees drawn, as indexes into `roundPaths`. */
const DRAWN = [3, 0, 2, 1];
/** Each painting's width over its quarter's, in `roundPaths` order. */
const ZOOM = [2.1, 1.75, 1.9, 1.9];
/** The paintings' height over their width. */
const TALL = 588 / 480;
const CARD = { x: CENTRE - 31, y: TOP + 45, width: 62, height: 86 };
const CARD_MIDDLE = CARD.y + CARD.height / 2;

const initiative = asset(pathsInitiativeBack(256));

/* Quarters in columns, so each squad is a side. A face is set toward the middle of the circle, but never so far that its painting leaves the quarter uncovered. */
const quarters = roundPaths.map(({ painting, face }, i) => {
  const right = i > 1;
  const low = i % 2 === 1;
  const size = CORE - 2;
  const x = right ? CENTRE + 2 : CENTRE - CORE;
  const y = low ? CENTRE + 2 : CENTRE - CORE;
  const width = size * ZOOM[i];
  const height = width * TALL;
  const cover = (wanted: number, edge: number, length: number) => Math.min(edge, Math.max(edge + size - length, wanted));
  return {
    src: asset(painting),
    clip: { x, y, width: size, height: size },
    image: {
      x: cover(x + size * (right ? 0.42 : 0.58) - width * face.x, x, width),
      y: cover(y + size * (low ? 0.4 : 0.56) - height * face.y, y, height),
      width,
      height,
    },
  };
});

const stretches = computed(() => props.slices.map((slice) => rite(slice.from, slice.to)));

const squadOf = (path: number) => (path < 2 ? 0 : 1);
const drawn = computed(() => DRAWN[playerAt(props.at)]);
const role = (path: number) => {
  if (phaseAt(props.at) !== STRIKE) return null;
  if (path === drawn.value) return 'is-first';
  return squadOf(path) === squadOf(drawn.value) ? 'is-second' : 'is-out';
};
</script>

<template>
  <template v-if="layer === 'under'">
    <g v-for="(stretch, p) in stretches" :key="p" class="c-round-ring__stretch" :class="struck(at, p)">
      <path class="c-round-paths__bed" :d="stretch.bed" />
      <path class="c-round-paths__line" :d="stretch.lines" />
      <path class="c-round-paths__point" :d="stretch.points" />
    </g>
    <g class="c-round-paths__halo">
      <circle class="c-round-paths__line" :cx="CENTRE" :cy="CENTRE" :r="RITE.inner" />
      <circle class="c-round-paths__line c-round-paths__line--ticks" :cx="CENTRE" :cy="CENTRE" :r="RITE.ticks" />
      <circle class="c-round-paths__line" :cx="CENTRE" :cy="CENTRE" :r="RITE.outer" />
      <path class="c-round-paths__line c-round-paths__line--square" :d="riteSquare" />
      <path class="c-round-paths__point" :d="ritePoints" />
    </g>
  </template>

  <template v-else-if="layer === 'middle'">
    <template v-for="(quarter, i) in quarters" :key="i">
      <clipPath :id="`round-quarter-${i}`"><rect v-bind="quarter.clip" /></clipPath>
      <g :clip-path="`url(#round-quarter-${i})`">
        <image class="c-round-paths__quarter" :class="role(i)" :href="quarter.src" v-bind="quarter.image" preserveAspectRatio="none" />
      </g>
    </template>
  </template>

  <template v-else>
    <clipPath id="round-card"><rect v-bind="CARD" rx="5" /></clipPath>
    <g v-for="(slice, p) in slices" :key="p" :class="struck(at, p)" :transform="`rotate(${slice.turn} ${CENTRE} ${CENTRE})`">
      <path class="c-round-paths__blow" :d="blow(-1)" />
      <path class="c-round-paths__blow c-round-paths__blow--second" :d="blow(1)" />
      <g class="c-round-paths__seal">
        <circle class="c-round-paths__line" :cx="CENTRE" :cy="TOP" :r="SEAL.inner" />
        <circle class="c-round-paths__line c-round-paths__line--dashed" :cx="CENTRE" :cy="TOP" :r="SEAL.outer" />
        <path class="c-round-paths__point" :d="sealPoints" />
      </g>
      <!-- Turned back, so the card is upright for every player. -->
      <g :transform="`rotate(${-slice.turn} ${CENTRE} ${CARD_MIDDLE})`">
        <g class="c-round-paths__card">
          <image class="c-round-paths__back" :href="initiative" v-bind="CARD" preserveAspectRatio="xMidYMid slice" clip-path="url(#round-card)" />
          <g class="c-round-paths__face">
            <image :href="quarters[DRAWN[p]].src" v-bind="CARD" preserveAspectRatio="xMidYMin slice" clip-path="url(#round-card)" />
            <rect class="c-round-paths__edge" v-bind="CARD" rx="5" />
          </g>
        </g>
      </g>
    </g>
  </template>
</template>

<style>
.c-round-paths__bed {
  fill: none;
  stroke: rgba(var(--rgb-threat), 0.22);
  stroke-width: 22;
  transition: stroke var(--dur-3);
}

.is-hit > .c-round-paths__bed {
  stroke: rgba(var(--rgb-threat), 0.75);
}

.c-round-paths__line {
  fill: none;
  stroke: rgb(var(--rgb-round-paths));
  stroke-width: 1.8;
}

.c-round-paths__point {
  fill: rgb(var(--rgb-round-paths));
}

.is-hit > .c-round-paths__line {
  stroke: var(--color-round-rite-lit);
}

.is-hit > .c-round-paths__point {
  fill: var(--color-round-rite-lit);
}

.c-round-paths__halo {
  transform-origin: var(--round-centre) var(--round-centre);
  animation: c-round-spin var(--dur-round-rite-turn) linear infinite;
}

.c-round-paths__halo > .c-round-paths__line {
  stroke: rgba(var(--rgb-round-paths), 0.6);
  stroke-width: 1.4;
}

.c-round-paths__halo > .c-round-paths__line--ticks {
  stroke-width: 10;
  stroke-dasharray: 1.5 6.2;
}

.c-round-paths__line--square {
  stroke-dasharray: 2 6;
  opacity: 0.7;
}

.c-round-paths__quarter {
  transition: opacity var(--dur-3);
}

.c-round-paths__quarter.is-out {
  opacity: 0.2;
  transition-delay: var(--dur-round-squad-wait);
}

.c-round-paths__quarter.is-first {
  animation: c-round-flash var(--dur-4) var(--dur-round-blow-first);
}

.c-round-paths__quarter.is-second {
  animation: c-round-flash var(--dur-4) var(--dur-round-blow-second);
}

.c-round-paths__card,
.c-round-paths__back,
.c-round-paths__face,
.c-round-paths__seal {
  transform-box: fill-box;
  transform-origin: 50% 50%;
}

.c-round-paths__card {
  opacity: 0;
}

.c-round-paths__face {
  transform: scaleX(0);
}

.c-round-paths__edge {
  fill: none;
  stroke: var(--color-round-rite-lit);
  stroke-width: 2.5;
}

.is-hit .c-round-paths__card {
  animation: c-round-paths-card var(--dur-round-card) both;
}

.is-hit .c-round-paths__back {
  animation: c-round-paths-back var(--dur-2) var(--dur-round-card-wait) ease-in both;
}

.is-hit .c-round-paths__face {
  animation: c-round-paths-face var(--dur-2) calc(var(--dur-round-card-wait) + var(--dur-2)) ease-out both;
}

.c-round-paths__blow {
  fill: var(--color-round-blow);
  opacity: 0;
  filter: drop-shadow(0 0 6px var(--color-threat));
}

.is-hit > .c-round-paths__blow {
  animation: c-round-paths-blow var(--dur-round-blow) var(--dur-round-blow-first) both;
}

.is-hit > .c-round-paths__blow--second {
  animation-delay: var(--dur-round-blow-second);
}

.c-round-paths__seal {
  opacity: 0;
  transform: scale(1.35) rotate(-40deg);
  transition:
    opacity var(--dur-3),
    transform var(--dur-4) var(--ease-out);
}

.c-round-paths__line--dashed {
  stroke-dasharray: 2 5;
}

.is-held > .c-round-paths__seal {
  opacity: 0.8;
  transform: none;
}

.is-hit > .c-round-paths__seal {
  opacity: 1;
  transition-delay: var(--dur-round-seal-wait);
}

@keyframes c-round-paths-card {
  0% {
    opacity: 0;
    transform: scale(0.4);
  }

  12%,
  88% {
    opacity: 1;
    transform: none;
  }

  100% {
    opacity: 0;
    transform: scale(0.9);
  }
}

@keyframes c-round-paths-back {
  to {
    transform: scaleX(0);
  }
}

@keyframes c-round-paths-face {
  to {
    transform: none;
  }
}

@keyframes c-round-paths-blow {
  0% {
    opacity: 0;
    clip-path: inset(100% 0 0 0);
  }

  35% {
    opacity: 1;
    clip-path: inset(0 0 0 0);
  }

  100% {
    opacity: 0;
    clip-path: inset(0 0 70% 0);
  }
}

/* The card lives only in its animation, so without motion it stands face up while the step is current. */
@media (prefers-reduced-motion: reduce) {
  .is-hit .c-round-paths__card {
    opacity: 1;
  }

  .is-hit .c-round-paths__back {
    opacity: 0;
  }

  .is-hit .c-round-paths__face {
    transform: none;
  }
}
</style>
