<script setup lang="ts">
/** The slot is the number with its glyph. Decorative: the section says the outcome in words. */
defineProps<{ shown: boolean; label?: string }>();
</script>

<template>
  <div class="c-damage" :class="{ 'is-on': shown }" aria-hidden="true">
    <b class="c-damage__number"><slot /></b>
    <span v-if="label">{{ label }}</span>
  </div>
</template>

<style>
.c-damage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.375rem;
  font-size: var(--size-m);
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
  color: var(--color-ink-muted);
  opacity: 0;
  translate: 0 0.5rem;
  transition:
    opacity var(--dur-inv-hit),
    translate var(--dur-inv-hit);
}

.c-damage.is-on {
  opacity: 1;
  translate: 0 0;
}

.c-damage__number {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font: 700 2.5rem / 1 var(--font-display);
  color: var(--color-ink);
}

.c-damage__number .c-glyph {
  font-size: 0.75em;
  vertical-align: 0;
}

@media (max-width: 47.99em) {
  .c-damage {
    font-size: var(--size-label-xs);
  }

  .c-damage__number {
    font-size: 1.625rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-damage {
    transition: none;
  }
}
</style>
