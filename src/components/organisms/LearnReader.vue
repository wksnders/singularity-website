<script setup lang="ts">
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
    <div v-for="{ key, reader } in KINDS" :key="key" class="c-reader__kind" :class="`c-reader__kind--${key}`">
      <h3 class="c-reader__name">{{ learnRecord('cards', key)?.title }}</h3>
      <p class="c-reader__what"><template v-for="(text, i) in learnTexts('cards', key)" :key="i">{{ text }}{{ ' ' }}</template></p>
      <div class="c-reader__cards"><component :is="reader" /></div>
    </div>
  </div>
</template>

<style>
.c-reader {
  --reader-gap: var(--space-8);

  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-10);
}

.c-reader__kind {
  min-width: 0;
  padding-top: 1.1rem;
  border-top: 2px solid rgba(var(--rgb-ink), 0.4);
}

.c-reader__name {
  margin-bottom: 0.4rem;
  font-family: var(--font-display);
  font-size: clamp(1.375rem, 2.2vw, 1.875rem);
  font-weight: 700;
  line-height: 1.1;
}

.c-reader__what {
  max-width: 44rem;
  margin-bottom: var(--space-6);
  font-size: var(--size-body-l);
  line-height: 1.5;
  color: var(--color-ink-muted);
}

@media (min-width: 40em) {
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

@media (min-width: 72em) {
  /* The two kinds share their rows, so the three cards start level whatever the length of the sentences over them. */
  .c-reader {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-template-rows: auto auto 1fr;
    gap: 0 var(--reader-gap);
  }

  .c-reader__kind {
    display: grid;
    grid-row: span 3;
    grid-template-rows: subgrid;
  }

  .c-reader__kind--programs {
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
