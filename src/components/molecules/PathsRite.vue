<script setup lang="ts">
import CountdownSeal from './CountdownSeal.vue';

defineProps<{ mark: string; left: number }>();
</script>

<template>
  <div class="c-paths-rite" aria-hidden="true">
    <i class="c-paths-rite__line"></i>
    <CountdownSeal :mark="mark" :left="left" />
    <i class="c-paths-rite__line c-paths-rite__line--after"></i>
  </div>
</template>

<style>
/* Sits centred on its band's top edge: the band must have no top padding (so not l-band), and the 4.25rem fallback must match CountdownSeal's size. */
.c-paths-rite {
  position: relative;
  z-index: var(--z-raised);
  display: flex;
  align-items: center;
  gap: var(--space-5);
  width: min(100% - 2 * var(--gutter), var(--width-content));
  margin: 0 auto calc(var(--band-y) - var(--seal-size, 4.25rem) / 2);
  translate: 0 -50%;
}

.c-paths-rite__line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(var(--rgb-ink), 0.22) 30%, rgba(var(--rgb-ink), 0.22));
}

.c-paths-rite__line--after {
  transform: scaleX(-1);
}
</style>
