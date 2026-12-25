<script setup lang="ts">
/* What stands round the Incursion in the middle of RoundRing's table: Paths' ritual circle, Calebrena's blocks on their lattice, Invader's helix. */
import DnaStrand from '@/components/atoms/DnaStrand.vue';
import EdgeCube from '@/components/molecules/EdgeCube.vue';
import RitualCircle from '@/components/molecules/RitualCircle.vue';
import { HALO_HELIX } from '@/site/roundRing';
import type { RoundBoss } from '@/site/roundRing';

defineProps<{
  boss: RoundBoss;
  /** The Incursion is on a player now. */
  striking: boolean;
  playing: boolean;
}>();

const CUBES = 12;
</script>

<template>
  <span v-if="boss === 'paths-of-terminus'" class="c-round-ring__at c-round-halo" :class="{ 'is-turning': playing }" aria-hidden="true"><RitualCircle /></span>
  <template v-else-if="boss === 'calebrena'">
    <span class="c-round-ring__at c-round-halo c-round-lattice" aria-hidden="true"></span>
    <span class="c-round-halo__cubes" :class="{ 'is-turning': playing && striking }" aria-hidden="true">
      <span v-for="n in CUBES" :key="n" class="c-round-ring__at c-round-halo__cube" :style="{ '--turn': (n * 360) / CUBES }"><EdgeCube /></span>
    </span>
  </template>
  <span v-else class="c-round-ring__at c-round-halo__helix" aria-hidden="true"><DnaStrand :data="HALO_HELIX" deep :held="!playing" /></span>
</template>

<style>
.c-round-halo {
  --w: 340;
  --ritual-ticks-width: 20;
  --ritual-ticks-dash: 6 30;
  --ritual-ticks-opacity: 1;
  --ritual-points-tint: rgb(var(--round-tint));
  --ritual-points-width: 10;

  aspect-ratio: 1;
}

.c-round-halo > .c-ritual-circle {
  display: block;
  overflow: visible;
  stroke: rgb(var(--round-tint));
  stroke-width: 3;
  /* Its own layer, or it is redrawn every frame. */
  will-change: transform, rotate;
  animation: c-round-halo-turn var(--dur-round-halo-turn) linear infinite paused;
}

@keyframes c-round-halo-turn {
  to {
    rotate: 1turn;
  }
}

/* Calebrena's wire lattice as a disc. RoundStrike uses it behind a portrait too. */
.c-round-lattice {
  aspect-ratio: 1;
  border-radius: 50%;
  /* Twice over: the pattern is drawn faint, for whole pages. */
  background:
    var(--pattern-lattice-wire) center / calc(24 * var(--u)) auto,
    var(--pattern-lattice-wire) center / calc(24 * var(--u)) auto,
    rgba(var(--round-tint), 0.1);
  box-shadow: inset 0 0 0 1px rgba(var(--round-tint), 0.7);
}

.c-round-halo__helix {
  opacity: 0.65;
}

.c-round-halo__cube {
  --w: 38;
  --out: 151;
  --color-block-top: rgba(var(--round-tint), 0.75);
  --color-block-left: rgba(var(--round-tint), 0.2);
  --color-block-right: rgba(var(--round-tint), 0.4);

  aspect-ratio: 1;
}

.c-round-halo__cube > .c-edge-cube {
  top: 50%;
  width: 100%;
}

/* Each cube turns back as far as their circle turns, to stay upright. */
.c-round-halo__cubes {
  position: absolute;
  inset: 0;
}

.c-round-halo__cubes,
.c-round-halo__cubes .c-edge-cube {
  animation: c-round-halo-turn var(--dur-round-cubes-turn) linear infinite paused;
}

.c-round-halo__cubes .c-edge-cube {
  animation-direction: reverse;
}

.is-turning > .c-ritual-circle,
.c-round-halo__cubes.is-turning,
.c-round-halo__cubes.is-turning .c-edge-cube {
  animation-play-state: running;
}
</style>
