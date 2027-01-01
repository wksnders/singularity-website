<script setup lang="ts">
/* BoardGameGeek's mark, in the colour of the text beside it. */
import { pageScale } from '@/site/pageScale';

withDefaults(defineProps<{ size?: number }>(), { size: 16 });
</script>

<template>
  <svg
    class="c-bgg-mark"
    :style="{ width: `${size * pageScale}px`, height: `${size * pageScale}px` }"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path d="m19.7 4.44-2.38.64L19.65 0 4.53 5.56l.83 6.67-1.4 1.34L8.12 24l8.85-3.26 3.07-7.22-1.32-1.27.98-7.81Z" />
  </svg>
</template>

<style>
.c-bgg-mark {
  flex: none;
  display: block;
}
</style>
