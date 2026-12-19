<script setup lang="ts">
// Decorative: each place that shows her tokens speaks their count itself.
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import { calebrenaTableArt } from '@/data/universe';
import { pictureSources } from '@/site/links';

defineProps<{ sizes: string }>();

const art = { src: calebrenaTableArt.bastionToken, alt: '' };
const sources = pictureSources(calebrenaTableArt.bastionToken);
</script>

<template>
  <span class="c-cal-token">
    <ArtFrame :art="art" natural :size="calebrenaTableArt.bastionTokenSize" :sources="sources" :sizes="sizes" />
  </span>
</template>

<style>
.c-cal-token {
  display: block;
}

/* Scoped under the token so it wins over ArtFrame's own frame whatever order their CSS loads in: the token is a transparent cut-out. */
.c-cal-token .c-art {
  overflow: visible;
  background: none;
}

.c-cal-token img {
  display: block;
  width: 100%;
  height: auto;
}
</style>
