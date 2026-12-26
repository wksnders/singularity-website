<script setup lang="ts">
/* The page must set --faction, --faction-text and --faction-texture, and give whatever it puts in a kind's slot z-index -1, or it covers the words. */
import ChamferPlate from '@/components/atoms/ChamferPlate.vue';
import LearnReadCard from '@/components/organisms/LearnReadCard.vue';
import LearnReadPrograms from '@/components/organisms/LearnReadPrograms.vue';
import { learnRecord, learnTexts } from '@/site/learnPlay';

const KINDS = [
  { key: 'characters', reader: LearnReadCard },
  { key: 'programs', reader: LearnReadPrograms },
] as const;
</script>

<template>
  <div class="c-reader">
    <ChamferPlate v-for="{ key, reader } in KINDS" :key="key" :textured="false" class="c-reader__kind" :class="`c-reader__kind--${key}`">
      <slot :name="key" />
      <h3 class="c-plate__tab c-reader__name">{{ learnRecord('cards', key)?.title }}</h3>
      <p class="c-reader__what"><template v-for="(text, i) in learnTexts('cards', key)" :key="i">{{ text }}{{ ' ' }}</template></p>
      <div class="c-reader__cards"><component :is="reader" /></div>
    </ChamferPlate>
  </div>
</template>

<style>
.c-reader {
  --reader-gap: var(--space-6);

  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-10);
}

.c-reader__kind {
  --plate-pad: var(--space-3);
  --plate-edge: color-mix(in srgb, var(--faction-text) 62%, transparent);
  --plate-fill: linear-gradient(to bottom, color-mix(in srgb, var(--faction) 24%, var(--color-hardware)), var(--color-hardware) 15rem);

  min-width: 0;
  padding: 2.25rem var(--plate-pad) var(--space-4);
}

/* An open rollover hangs out of its plate, over the next one. */
.c-reader__kind:has(.c-term__tip) {
  z-index: var(--z-raised);
}

.c-reader__name {
  font-family: var(--font-label);
  font-size: var(--size-label-s);
  font-weight: 600;
  letter-spacing: var(--track-label);
  line-height: 1;
  text-transform: uppercase;
  color: var(--faction-text);
}

.c-reader__what {
  max-width: 44rem;
  margin-bottom: var(--space-5);
  font-size: var(--size-body-l);
  line-height: 1.5;
  /* Full ink where the sentence runs over the plate's corner art: muted falls under 4.5:1 there. */
  color: var(--color-ink);
}

@media (min-width: 40em) {
  .c-reader__kind {
    --plate-pad: var(--space-5);
  }

  .c-reader__kind--programs .c-reader__cards {
    max-width: calc(44rem + var(--reader-gap));
  }
}

@media (min-width: 40em) and (max-width: 71.99em) {
  .c-reader__kind--characters .c-read {
    grid-template-columns: repeat(2, minmax(0, 22rem));
    grid-template-rows: auto;
    gap: var(--reader-gap);
    align-items: start;
    max-width: none;
  }
}

@media (min-width: 48em) {
  .c-reader__what {
    color: var(--color-ink-muted);
  }
}

@media (min-width: 72em) {
  /* The two kinds share their rows, so the three cards start level whatever the length of the sentences over them. */
  .c-reader {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-template-rows: auto 1fr;
    gap: 0 var(--reader-gap);
  }

  .c-reader__kind {
    display: grid;
    grid-row: span 2;
    grid-template-rows: subgrid;
  }

  /* The programs' plate holds two of the three columns, so it is padded twice as far to leave all three cards one size. */
  .c-reader__kind--characters {
    --plate-pad: var(--space-3);
  }

  .c-reader__kind--programs {
    --plate-pad: var(--space-6);

    grid-column: span 2;
  }

  .c-reader__cards {
    display: grid;
  }

  .c-reader__kind--programs .c-reader__cards,
  .c-read {
    max-width: none;
  }

  .c-read__words {
    font-size: var(--size-body-l);
  }
}
</style>
