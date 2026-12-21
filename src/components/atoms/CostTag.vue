<script setup lang="ts">
/** A short change to a cost or a count. */
</script>

<template>
  <b class="c-cost-tag"><slot></slot></b>
</template>

<style>
.c-cost-tag {
  display: inline-block;
  padding: 0.3125rem 0.5625rem;
  border-radius: 0.375rem;
  background: var(--color-invader-tag);
  box-shadow: inset 0 0 0 1px var(--color-invader-lock), 0 0 0.875rem rgba(var(--rgb-invader-lamp-glow), 0.65);
  font: 700 0.9375rem / 1 var(--font-display);
  color: var(--color-ink-bright);
  white-space: nowrap;
}

@media (forced-colors: active) {
  .c-cost-tag {
    outline: 1px solid;
  }
}
</style>
