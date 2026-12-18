<script setup lang="ts">
import { t } from '@/content';

defineProps<{
  modelValue: number;
  /** On phones the control fills its column, up to 22rem, as four equal buttons, each at the 44px floor. */
  stretch?: boolean;
}>();
defineEmits<{ 'update:modelValue': [players: number] }>();

const PLAYERS = [1, 2, 3, 4];
</script>

<template>
  <div class="c-players" :class="{ 'c-players--stretch': stretch }" role="group" :aria-label="t('incursion.common.players')">
    <button
      v-for="n in PLAYERS"
      :key="n"
      type="button"
      class="c-players__count"
      :aria-current="modelValue === n ? 'true' : undefined"
      @click="$emit('update:modelValue', n)"
    >
      {{ t('incursion.common.playerCount', { n }) }}
    </button>
  </div>
</template>

<style>
.c-players {
  display: inline-flex;
  padding: var(--space-1);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  box-shadow: inset 0 0 0 1px var(--color-line);
}

/* The chips stay slim, with a hit area at the 44px floor. */
.c-players__count {
  position: relative;
  padding: 0.3rem 0.75rem;
  border: 0;
  border-radius: var(--radius-pill);
  background: none;
  font: 600 var(--size-s) var(--font-body);
  color: var(--color-ink-muted);
  cursor: pointer;
  transition:
    background var(--dur-2),
    color var(--dur-2);
}

.c-players__count::after {
  content: '';
  position: absolute;
  inset: 50% 0 auto;
  height: 2.75rem;
  translate: 0 -50%;
}

.c-players__count[aria-current='true'] {
  background: var(--color-ink);
  color: var(--color-bg);
}

@media (max-width: 47.99em) {
  .c-players--stretch {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    width: 100%;
    max-width: 22rem;
  }

  .c-players--stretch .c-players__count {
    min-height: 2.75rem;
    padding-inline: 0;
    font-size: 0.95rem;
  }

  /* The buttons are full size here, so the enlarged hit area would only overlap the next one. */
  .c-players--stretch .c-players__count::after {
    content: none;
  }
}

/* Forced colours flatten the chosen chip's fill into the page, so it takes the system highlight. */
@media (forced-colors: active) {
  .c-players__count[aria-current='true'] {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }
}
</style>
