<script setup lang="ts">
import CardGlyph from '@/components/atoms/CardGlyph.vue';
import { t } from '@/content';
import { pad } from '@/site/format';

defineProps<{ n: number; type: 'power' | 'ai' | 'corruption'; damage: number }>();

const k = (key: string, vars?: Record<string, string | number>) => t(`incursion.invader.specimens.${key}`, vars);
</script>

<template>
  <div class="c-specimen">
    <p class="c-specimen__name">{{ k('specimen', { n: pad(n) }) }} <CardGlyph :name="type" /> {{ k(`types.${type}`) }}</p>
    <p class="c-specimen__damage">{{ k('damage', { n: damage }) }}</p>
  </div>
</template>

<style>
.c-specimen {
  display: grid;
  gap: 0.4375rem;
  width: max-content;
  padding: 0.5rem 0.5625rem;
  border-radius: 0.1875rem;
  background: rgba(var(--rgb-invader-plate), 0.88);
  box-shadow: inset 0 0 0 1px rgba(var(--rgb-ink), 0.28);
}

.c-specimen__name {
  display: flex;
  align-items: center;
  gap: 0.4375rem;
  font: 600 0.75rem / 1 var(--font-label);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: rgba(var(--rgb-ink), 0.6);
}

.c-specimen__damage {
  font: 700 1.125rem / 1 var(--font-display);
  color: var(--color-ink);
}

@media (max-width: 47.99em) {
  .c-specimen__name {
    font-size: 0.6875rem;
    letter-spacing: 0.06em;
  }

  .c-specimen__damage {
    font-size: 0.875rem;
  }
}

@media (forced-colors: active) {
  .c-specimen {
    outline: 1px solid;
  }
}
</style>
