<script setup lang="ts">
import CalebrenaBand from '@/components/molecules/CalebrenaBand.vue';
import { t } from '@/content';

defineProps<{ id: string; copy: 'readAHand' | 'phase'; ground: 'plain' | 'alt'; edgeSeed: number }>();
</script>

<template>
  <!-- TODO: replace with the section's real design, keeping its id. -->
  <CalebrenaBand :id="id" :labelledby="`${id}-title`" :ground="ground" cube :edge-seed="edgeSeed">
    <div class="c-cal-placeholder">
      <h2 :id="`${id}-title`" class="c-cal-placeholder__title">{{ t(`incursion.calebrena.${copy}.heading`) }}</h2>
      <p class="c-cal-placeholder__line">{{ t(`incursion.calebrena.${copy}.line`) }}</p>
    </div>
  </CalebrenaBand>
</template>

<style>
.c-cal-placeholder {
  max-width: 40rem;
  margin: 0 auto;
  padding: clamp(1.5rem, 4vw, 2.5rem);
  border: 1px dashed var(--color-line-dashed);
  border-radius: var(--radius-m);
  text-align: center;
}

.c-cal-placeholder__title {
  font: italic 600 var(--size-h3) / 1.3 var(--font-body);
  color: var(--color-ink-muted);
}

.c-cal-placeholder__line {
  margin-top: 0.6rem;
  font-style: italic;
  color: var(--color-ink-muted);
}
</style>
