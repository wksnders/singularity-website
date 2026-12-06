<script setup lang="ts">
// Hidden from screen readers: the caller writes the number out in words beside it.
import { computed } from 'vue';
import { digits } from '@/site/digits';

const props = defineProps<{ value: number }>();

const parts = computed(() => String(props.value).split('').map((c) => digits[c]).filter(Boolean));
</script>

<template>
  <span class="c-stencil" aria-hidden="true">
    <svg
      v-for="(digit, i) in parts"
      :key="i"
      :viewBox="digit.viewBox"
      :style="{ width: `${digit.ratio}em` }"
      fill="currentColor"
      focusable="false"
    >
      <path v-for="(d, j) in digit.paths" :key="j" :d="d" />
    </svg>
  </span>
</template>

<style>
.c-stencil {
  display: inline-flex;
  align-items: center;
  height: 1em;
}

.c-stencil svg {
  display: block;
  height: 1em;
}
</style>
