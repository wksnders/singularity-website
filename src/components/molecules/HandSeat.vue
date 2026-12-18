<script setup lang="ts">
import { computed } from 'vue';
import type { HandKey } from '@/data/universe';
import { HAND_PLACEMENT } from '@/site/calebrenaRow';
import { asset, pictureSources } from '@/site/links';

const props = withDefaults(
  defineProps<{
    as?: 'button' | 'span';
    hand: { key: HandKey; name: string; health: number };
    art: { src: string; height: number };
    letter: string;
    sizes: string;
    plate?: boolean;
    /** Below 47.99em, hides the letter block so the seat shows only its Hand's art. */
    ring?: boolean;
    /** Flying into the ring, the block centres on the hand box at --letter of the seat's width and --letter-show opacity, and the Hand scales by --hand-scale and drops by --hand-dy. */
    curl?: boolean;
    crashed?: boolean;
    hit?: boolean;
  }>(),
  { as: 'span' },
);

const ART_WIDTH = 960;

const sources = computed(() => pictureSources(props.art.src));
const style = computed(() => {
  const place = HAND_PLACEMENT[props.hand.key];
  return { '--art-w': place.width, '--art-x': place.rightOfCentre, '--art-below': place.belowBox };
});
</script>

<template>
  <component :is="as" class="c-hand-seat" :class="{ 'c-hand-seat--plate': plate, 'c-hand-seat--ring': ring, 'c-hand-seat--curl': curl, 'is-crashed': crashed, 'is-hit': hit }" :style="style">
    <span class="c-hand-seat__hand" aria-hidden="true">
      <picture>
        <source v-for="source in sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="sizes" />
        <img :src="asset(art.src)" alt="" :width="ART_WIDTH" :height="art.height" loading="lazy" decoding="async" />
      </picture>
    </span>
    <span class="c-hand-seat__block" aria-hidden="true">
      <span class="c-hand-seat__face">{{ letter }}</span>
      <span class="c-hand-seat__back">
        <b>{{ hand.health }}</b>
        <em>{{ hand.name }}</em>
      </span>
    </span>
  </component>
</template>

<style>
/* Lengths are in the block's own units (--seat-unit), as the hero's seats are, so a seat flown from the hero lands on the same drawing. */
.c-hand-seat {
  --seat-unit: calc(100cqw / var(--cal-block-width));
  --seat-box: 110;
  --seat-gap: 10;
  --flip: 0deg;

  position: relative;
  display: flex;
  flex-direction: column;
  container-type: inline-size;
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-ink);
  font: inherit;
  text-align: center;
}

.c-hand-seat--plate {
  --flip: 180deg;
}

.c-hand-seat__hand {
  position: relative;
  display: block;
  height: calc((var(--seat-box) + var(--seat-gap)) * var(--seat-unit));
  transition: filter var(--dur-4);
}

.c-hand-seat__hand img {
  position: absolute;
  left: calc(((var(--cal-block-width) - var(--art-w)) / 2 + var(--art-x)) * var(--seat-unit));
  bottom: calc((var(--seat-gap) - var(--art-below)) * var(--seat-unit));
  width: calc(var(--art-w) * var(--seat-unit));
  max-width: none;
  height: auto;
  translate: 0 calc(-1 * var(--art-lift, 0) * var(--seat-unit));
  filter: drop-shadow(0 0.8rem 1rem rgba(var(--rgb-shade), 0.6));
  transition: transform var(--dur-cal-reveal) var(--ease-out);
}

.c-hand-seat__block {
  position: relative;
  display: block;
  aspect-ratio: var(--cal-block-width) / var(--cal-block-height);
  transform-style: preserve-3d;
  transform: rotateX(var(--flip));
}

.c-hand-seat__face,
.c-hand-seat__back {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border: 1px solid rgba(var(--rgb-ink), 0.22);
  border-radius: calc(8 * var(--seat-unit));
  background: var(--color-surface);
  box-shadow:
    inset 0 1px 0 rgba(var(--rgb-accent), 0.25),
    0 0.6rem 1.4rem rgba(var(--rgb-bg), 0.5);
  backface-visibility: hidden;
  transition:
    box-shadow var(--dur-2),
    opacity var(--dur-4);
}

.c-hand-seat__face {
  font: 700 calc(88 * var(--seat-unit)) / 1 var(--font-display);
  text-transform: uppercase;
}

.c-hand-seat__back {
  transform: rotateX(180deg);
  align-content: center;
  gap: 7cqw;
  padding: 6cqw;
}

.c-hand-seat__back b {
  display: grid;
  place-items: center;
  width: 30cqw;
  aspect-ratio: 1;
  border-radius: 50%;
  box-shadow: inset 0 0 0 max(1.5px, 2cqw) rgba(var(--rgb-ink), 0.8);
  font: 700 17cqw / 1 var(--font-display);
  font-variant-numeric: tabular-nums;
}

.c-hand-seat__back em {
  font: normal 600 12.5cqw / 1.15 var(--font-label);
  color: var(--color-ink-muted);
  overflow-wrap: anywhere;
}

.c-hand-seat.is-crashed .c-hand-seat__hand {
  filter: var(--cal-crashed-filter);
}

.c-hand-seat.is-crashed .c-hand-seat__hand img {
  transform: var(--cal-crashed-fall);
}

.c-hand-seat.is-crashed .c-hand-seat__back {
  opacity: 0.45;
}

.c-hand-seat.is-hit .c-hand-seat__hand img {
  animation: c-hand-seat-hit var(--dur-cal-hit) var(--ease-out);
}

@keyframes c-hand-seat-hit {
  20% {
    transform: translateX(-6%) rotate(-5deg);
    filter: brightness(2.2);
  }

  40% {
    transform: translateX(6%) rotate(5deg);
  }

  60% {
    transform: none;
    filter: brightness(2.6) drop-shadow(0 0 1.2rem rgba(var(--rgb-threat), 1));
  }
}

.c-hand-seat--curl .c-hand-seat__block {
  position: absolute;
  left: 0;
  top: 50%;
  width: 100%;
  translate: 0 -50%;
  scale: var(--letter, 1);
  opacity: var(--letter-show, 1);
}

.c-hand-seat--curl .c-hand-seat__hand {
  translate: 0 var(--hand-dy, 0);
  scale: var(--hand-scale, 1);
}

@media (max-width: 47.99em) {
  .c-hand-seat--ring .c-hand-seat__block {
    display: none;
  }

  .c-hand-seat--ring:not([aria-disabled='true']):hover .c-hand-seat__hand img,
  .c-hand-seat--ring:focus-visible .c-hand-seat__hand img {
    filter: var(--filter-cal-ring-hover);
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-hand-seat__hand img {
    transition: none;
  }

  .c-hand-seat.is-hit .c-hand-seat__hand img {
    animation: none;
  }
}
</style>
