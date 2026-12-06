<script setup lang="ts">
// Unsettled commercial facts (price, release date, ratings) must render as a visible [ TBD ] placeholder, never hidden or guessed.
withDefaults(
  defineProps<{
    value?: string | null;
    /** Replaces `[ TBD ]` when the placeholder should name what is owed. */
    placeholder?: string;
  }>(),
  { value: null, placeholder: '[ TBD ]' },
);
</script>

<template>
  <span v-if="value" class="c-tbd c-tbd--filled">{{ value }}</span>
  <span v-else class="c-tbd">{{ placeholder }}</span>
</template>

<style>
.c-tbd {
  display: inline-block;
  padding: 0.1875rem 0.5rem;
  border: 1px dashed var(--color-line-dashed);
  border-radius: 0.375rem;
  color: var(--color-ink-soft);
  font-family: var(--font-label);
  font-weight: 600;
  font-size: var(--size-s);
  white-space: nowrap;
}

.c-tbd--filled {
  border-style: solid;
  border-color: var(--color-line);
  color: var(--color-ink);
  font-weight: 500;
  white-space: normal;
}
</style>
