<script setup lang="ts">
import { computed } from 'vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import { linkSegments } from '@/site/modes';

const props = defineProps<{ text: string }>();

const segments = computed(() => linkSegments(props.text));
</script>

<template>
  <template v-for="(seg, i) in segments" :key="i">
    <BaseLink v-if="seg.to" class="c-modes-text__link" :to="seg.to">{{ seg.text }}</BaseLink>
    <template v-else>{{ seg.text }}</template>
  </template>
</template>

<style>
.c-modes-text__link {
  font-weight: 600;
  color: var(--color-accent-text);
  text-decoration: underline;
  text-decoration-color: rgba(var(--rgb-accent-text), 0.35);
  text-underline-offset: 0.1875rem;
}

.c-modes-text__link:hover {
  color: var(--color-ink-bright);
  text-decoration-color: currentColor;
}
</style>
