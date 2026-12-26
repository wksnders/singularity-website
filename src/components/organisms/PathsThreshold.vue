<script setup lang="ts">
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import PathsEdge from '@/components/molecules/PathsEdge.vue';
import { t } from '@/content';
import { pathsOfTerminus, pathsProgram } from '@/data/universe';
import { vHoldIdle } from '@/directives/holdIdle';
import { pictureSources } from '@/site/links';

const BOB_STEP_S = 0.7;
const BOB_PHASES = 8;

const pieces = pathsOfTerminus.frieze.map(([cardId, height], i) => {
  const src = pathsProgram(cardId, 200);
  return {
    cardId,
    art: { src, alt: '' },
    ratio: `200 / ${height}`,
    sources: pictureSources(src),
    style: { '--bob-delay': `${-BOB_STEP_S * (i % BOB_PHASES)}s`, '--rest-y': i % 2 ? '-6px' : '6px' },
  };
});
</script>

<template>
  <div class="c-paths-threshold">
    <div class="c-paths-threshold__stage">
      <p class="c-paths-threshold__cure">{{ t('incursion.paths.cure') }}</p>
      <div v-hold-idle class="c-paths-threshold__frieze" aria-hidden="true">
        <ArtFrame
          v-for="piece in pieces"
          :key="piece.cardId"
          class="c-paths-threshold__piece"
          :style="piece.style"
          :art="piece.art"
          :ratio="piece.ratio"
          fit="contain"
          :sources="piece.sources"
          sizes="(max-width: 47.99em) 3.75rem, 4.75rem"
        />
      </div>
    </div>
    <PathsEdge />
  </div>
</template>

<style>
.c-paths-threshold {
  position: relative;
  overflow: hidden;
}

.c-paths-threshold__stage {
  position: relative;
  width: 100%;
  padding: clamp(4.5rem, 7vw, 6rem) 0 1.25rem;
  overflow: hidden;
}

.c-paths-threshold__cure {
  position: absolute;
  z-index: var(--z-raised);
  inset: clamp(1.75rem, 2.6vw, 2.5rem) var(--gutter) auto;
  font: 700 clamp(2.2rem, 5vw, 4rem)/1 var(--font-display);
  text-align: center;
  text-wrap: balance;
}

.c-paths-threshold__frieze {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-inline: var(--gutter);
}

/* Scoped under __frieze so it wins over ArtFrame's own frame whatever order their CSS loads in: the pieces are transparent cut-outs. */
.c-paths-threshold__frieze .c-paths-threshold__piece {
  flex: 0 1 4.75rem;
  min-width: 0;
  overflow: visible;
  background: none;
  translate: 0 var(--rest-y);
  filter: drop-shadow(0 0.8rem 1rem rgba(var(--rgb-shade), 0.65));
  animation: c-paths-threshold-bob calc(12 * var(--dur-4)) var(--ease-in-out) infinite alternate;
  animation-play-state: var(--play-idle);
  animation-delay: var(--bob-delay);
}

@keyframes c-paths-threshold-bob {
  to {
    transform: translateY(-0.35rem);
  }
}

/* Phones keep every piece: each a fixed size, overlapping a little, the band clipping what runs past its edges. */
@media (max-width: 47.99em) {
  .c-paths-threshold__frieze {
    justify-content: center;
    padding-inline: 0;
  }

  .c-paths-threshold__frieze .c-paths-threshold__piece {
    flex: none;
    width: 3.75rem;
    margin: 0 -0.4rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-paths-threshold__frieze .c-paths-threshold__piece {
    animation: none;
  }
}
</style>
