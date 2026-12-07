<script setup lang="ts">
import BaseLink from '@/components/atoms/BaseLink.vue';
import type { RouteLocationRaw } from 'vue-router';

defineProps<{ to: RouteLocationRaw }>();
</script>

<template>
  <BaseLink class="c-text-link" :to="to"><slot /></BaseLink>
</template>

<style>
/* A quiet secondary link in running layout: muted, always underlined, its hit area the 44px floor. */
.c-text-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  font-weight: 500;
  font-size: var(--size-body-s);
  color: var(--color-ink-muted);
  text-decoration: underline;
  text-decoration-color: var(--color-line-strong);
  text-underline-offset: 0.25em;
}

.c-text-link:hover {
  color: var(--color-ink);
  text-decoration-color: var(--color-ink);
}
</style>
