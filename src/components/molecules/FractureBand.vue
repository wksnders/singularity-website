<script setup lang="ts">
import ArtFracture from '@/components/molecules/ArtFracture.vue';
import type { FractureName } from '@/components/molecules/ArtFracture.vue';

/** A drifting ArtFracture beside a section's words, or on a phone a band above them. */
defineProps<{ name: FractureName }>();
</script>

<template>
  <div class="c-fracture-band"><ArtFracture :name="name" drifts /></div>
</template>

<style>
/* --x and --y are in the parent's units; a phone also needs --zoom, --band (its height in units), --band-x and --band-y. */
@media (max-width: 47.99em) {
  .c-fracture-band {
    --u: calc(var(--zoom) * 100cqw / 1200);

    position: relative;
    height: calc(var(--band) * var(--u));
    pointer-events: none;
  }

  .c-fracture-band > .c-fracture {
    --x: var(--band-x);
    --y: var(--band-y);
  }
}
</style>
