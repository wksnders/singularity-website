<script setup lang="ts">
defineProps<{ heading?: string; line?: string; headingId?: string }>();
</script>

<template>
  <div class="c-paths-head">
    <h2 :id="headingId" class="c-paths-head__title"><slot name="heading">{{ heading }}</slot></h2>
    <slot name="line">
      <p v-if="line" class="c-paths-head__line">{{ line }}</p>
    </slot>
    <slot />
  </div>
</template>

<style>
.c-paths-head {
  display: grid;
  justify-items: center;
  gap: var(--space-4);
  max-width: 46rem;
  margin: 0 auto clamp(2rem, 5vw, 3rem);
  text-align: center;
}

.c-paths-head__title {
  font-size: clamp(2.5rem, 6vw, 4.25rem);
  line-height: 1;
  letter-spacing: -0.01em;
}

.c-paths-head__line {
  max-width: 38rem;
  font-size: 1.3125rem;
  line-height: 1.45;
  color: var(--color-ink);
  text-wrap: balance;
}
</style>
