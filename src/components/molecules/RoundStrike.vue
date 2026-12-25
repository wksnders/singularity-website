<script setup lang="ts">
/* What each Incursion does to a player it strikes, placed on RoundRing's table. */
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import DnaStrand from '@/components/atoms/DnaStrand.vue';
import RitualCircle from '@/components/molecules/RitualCircle.vue';
import { pathsInitiativeBack, roundEyes, roundHands } from '@/data/universe';
import { asset, pictureSources } from '@/site/links';
import { DRAWN, PAINTING_SIZES, roundPaths } from '@/site/roundArt';
import { REACHING_HELIX, struck } from '@/site/roundRing';
import type { RoundBoss, Slice } from '@/site/roundRing';

defineProps<{ boss: RoundBoss; slices: Slice[]; at: number; playing: boolean }>();

/** A slash from the Incursion's right edge to the portrait, in RoundRing's units; the left one is its mirror. */
const BLOW = 'M74 -116Q62 -196 17 -246Q46 -188 60 -122Z';

/** Invader's growths along a portrait's inner edge: how far round it, and how wide. */
const GROWTHS = [[98, 18], [124, 24], [150, 18], [180, 26], [208, 18], [236, 24], [262, 18]];

const BACK = { art: { src: pathsInitiativeBack(256), alt: '' }, sources: [] };
const FRONTS = roundPaths.map(({ painting }) => ({ art: { src: painting, alt: '' }, sources: pictureSources(painting) }));
const card = (player: number) => [BACK, FRONTS[DRAWN[player]]];
</script>

<template>
  <template v-for="({ turn }, p) in slices" :key="p">
    <template v-if="boss === 'paths-of-terminus'">
      <span class="c-round-ring__at c-round-strike c-round-strike--seal" :class="struck(at, p)" :style="{ '--turn': turn }" aria-hidden="true"><RitualCircle /></span>
      <span class="c-round-ring__at c-round-strike c-round-strike--card" :class="struck(at, p)" :style="{ '--turn': turn }" aria-hidden="true">
        <span class="c-round-strike__flip">
          <ArtFrame v-for="{ art, sources } in card(p)" :key="art.src" class="c-round-strike__side" :art="art" :sources="sources" :sizes="PAINTING_SIZES" ratio="var(--ratio-card)" radius="s" :focal="{ x: 0.5, y: 0 }" />
        </span>
      </span>
      <svg class="c-round-ring__at c-round-ring__at--turned c-round-strike c-round-strike--blows" :class="struck(at, p)" :style="{ '--turn': turn }" viewBox="-100 -280 200 280" aria-hidden="true" focusable="false">
        <g v-for="side in [-1, 1]" :key="side" :transform="`scale(${side} 1)`"><path :d="BLOW" /></g>
      </svg>
    </template>

    <template v-else-if="boss === 'calebrena'">
      <span class="c-round-ring__at c-round-strike c-round-strike--lattice c-round-lattice" :class="struck(at, p)" :style="{ '--turn': turn }" aria-hidden="true"></span>
      <span class="c-round-ring__at c-round-ring__at--turned c-round-strike c-round-strike--hand" :class="struck(at, p)" :style="{ '--turn': turn }" aria-hidden="true">
        <img :src="asset(roundHands[p])" alt="" loading="lazy" decoding="async" />
      </span>
    </template>

    <template v-else>
      <span class="c-round-ring__at c-round-ring__at--turned c-round-strike c-round-strike--strand" :class="struck(at, p)" :style="{ '--turn': turn }"><DnaStrand :data="REACHING_HELIX" deep :held="!playing || !struck(at, p)['is-held']" /></span>
      <span class="c-round-ring__at c-round-strike c-round-strike--stain" :class="struck(at, p)" :style="{ '--turn': turn }" aria-hidden="true"></span>
      <span class="c-round-ring__at c-round-ring__at--turned c-round-strike c-round-strike--growths" :class="struck(at, p)" :style="{ '--turn': turn }" aria-hidden="true">
        <i v-for="([deg, w], i) in GROWTHS" :key="deg" class="c-round-ring__at" :style="{ '--turn': deg, '--w': w, '--i': i }"></i>
      </span>
      <span class="c-round-ring__at c-round-strike c-round-strike--eye" :class="struck(at, p)" :style="{ '--turn': turn }" aria-hidden="true"><img :src="asset(roundEyes[p])" alt="" loading="lazy" decoding="async" /></span>
    </template>
  </template>
</template>

<style>
.c-round-strike {
  --out: var(--seat);

  pointer-events: none;
}

.c-round-strike > :where(:not(.c-strand)) {
  display: block;
  width: 100%;
}

/* Over the portraits; the rest lie under them. */
.c-round-strike--card,
.c-round-strike--blows,
.c-round-strike--stain,
.c-round-strike--growths,
.c-round-strike--eye {
  z-index: var(--z-raised);
}

.c-round-strike--seal {
  --w: 100;
  --ritual-ticks-width: 30;
  --ritual-ticks-dash: 16 56;
  --ritual-ticks-opacity: 1;
  --ritual-points-tint: rgb(var(--round-tint));
  --ritual-points-width: 24;
}

.c-round-strike--seal > .c-ritual-circle {
  stroke: rgb(var(--round-tint));
  stroke-width: 12;
  opacity: 0;
  transform: scale(1.35) rotate(-40deg);
  transition:
    opacity var(--dur-3) var(--dur-round-seal-wait),
    transform var(--dur-4) var(--dur-round-seal-wait) var(--ease-out);
}

.c-round-strike--seal.is-held > .c-ritual-circle {
  opacity: 1;
  transform: none;
}

.c-round-strike--card {
  --w: 74;
  --out: 184;

  perspective: 30rem;
  opacity: 0;
}

/* Apart from its turning: fading what turns would flatten it, and its face would never show. */
.c-round-strike--card.is-hit {
  animation: c-round-strike-card-show var(--dur-round-card);
}

.c-round-strike__flip {
  display: grid;
  transform-style: preserve-3d;
}

.c-round-strike__side {
  grid-area: 1 / 1;
  backface-visibility: hidden;
}

.c-round-strike__side:last-child {
  transform: rotateY(180deg);
}

.c-round-strike--card.is-hit > .c-round-strike__flip {
  animation: c-round-strike-card var(--dur-round-card);
}

@keyframes c-round-strike-card {
  0% {
    transform: scale(0.4);
  }

  12%,
  22% {
    transform: none;
  }

  37%,
  88% {
    transform: rotateY(180deg);
  }

  100% {
    transform: rotateY(180deg) scale(0.9);
  }
}

@keyframes c-round-strike-card-show {
  12%,
  88% {
    opacity: 1;
  }
}

.c-round-strike--blows {
  --w: 200;
  --out: 140;

  overflow: visible;
}

.c-round-strike--blows path {
  fill: var(--color-round-blow);
  opacity: 0;
  filter: drop-shadow(0 0 6px var(--color-threat));
}

.c-round-strike--blows.is-hit path {
  animation: c-round-strike-blow var(--dur-round-blow) var(--dur-round-blow-first) both;
}

.c-round-strike--blows.is-hit g:last-child path {
  animation-delay: var(--dur-round-blow-second);
}

@keyframes c-round-strike-blow {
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

.c-round-strike--lattice {
  --w: 112;

  clip-path: inset(100% 0 0);
  transition: clip-path var(--dur-round-grow) var(--ease-out);
}

.c-round-strike--lattice.is-held {
  clip-path: inset(0);
}

.c-round-strike--hand {
  --w: 150;
  --out: 263;
}

.c-round-strike--hand > img {
  opacity: 0;
  transform: translateY(85%) scale(0.5);
  transition:
    opacity var(--dur-2),
    transform var(--dur-round-grip) var(--ease-round-grip);
}

.c-round-strike--hand.is-held > img {
  opacity: 1;
  transform: none;
}

/* Drawn from the ring's own middle; its ends lie under the painting and the portrait. */
.c-round-strike--strand {
  --out: 0;
}

.c-round-strike--strand > .c-strand {
  clip-path: inset(100% 0 0);
  transition: clip-path var(--dur-round-grow) var(--ease-out);
}

.c-round-strike--strand.is-held > .c-strand {
  clip-path: inset(0);
}

.c-round-strike--stain {
  --w: var(--portrait);

  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--color-round-stain);
  mix-blend-mode: color;
  opacity: 0;
  transition: opacity var(--dur-round-stain) var(--dur-round-grow);
}

.c-round-strike--stain.is-held {
  opacity: 0.85;
}

.c-round-strike--growths {
  --w: 0;
}

.c-round-strike--growths > i {
  --out: 37;

  width: calc(var(--w) * var(--u));
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(ellipse 50% 50% at 38% 32%, var(--color-strand-violet), var(--color-round-flesh) 45%, var(--color-round-flesh-shade));
  scale: 0;
  transition: scale var(--dur-round-growth) calc(var(--dur-round-growth-wait) + var(--i) * var(--dur-round-growth-step)) var(--ease-round-growth);
}

.c-round-strike--growths.is-held > i {
  scale: 1;
}

.c-round-strike--eye {
  --w: 40;
  --out: 238;
}

.c-round-strike--eye > img {
  transform: scale(0.8, 0);
  transition: transform var(--dur-3) var(--dur-round-eye-wait) var(--ease-out);
}

.c-round-strike--eye.is-held > img {
  transform: none;
}

/* base.css shortens lengths but not delays, so parts would still arrive late: without motion a strike shows finished, its card face up. */
@media (prefers-reduced-motion: reduce) {
  .c-round-strike,
  .c-round-strike > * {
    transition: none !important;
  }

  .c-round-strike--card.is-hit {
    animation: none;
    opacity: 1;
  }

  .c-round-strike--card.is-hit > .c-round-strike__flip {
    animation: none;
    transform: rotateY(180deg);
  }

  .c-round-strike--blows {
    display: none;
  }
}
</style>
