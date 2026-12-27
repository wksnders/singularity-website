<script setup lang="ts">
/* The parent sets the width, and can work from `--shape`, the art's width over its height. */
import { computed } from 'vue';
import { deckArt } from '@/data/deckArt';
import { programBySlug } from '@/data/universe';
import { asset, pictureSources } from '@/site/links';
import { scaledSizes } from '@/site/pageScale';

/** `sizes` is for the whole picture, about a third wider than the art. */
const props = defineProps<{ deckId: string; sizes: string }>();

const PICTURE = { width: 840, height: 1144 };

const art = computed(() => {
  const picture = deckArt[props.deckId];
  const src = picture && programBySlug(picture.slug)?.art.src;
  if (!src) return null;
  const [left, top, right, bottom] = picture.box;
  const [wide, tall] = [right - left, bottom - top];
  return {
    src: asset(src),
    sources: pictureSources(src),
    box: { aspectRatio: `${wide} / ${tall}`, '--shape': wide / tall },
    img: { width: `${(100 * PICTURE.width) / wide}%`, left: `${(-100 * left) / wide}%`, top: `${(-100 * top) / tall}%` },
  };
});
</script>

<template>
  <picture v-if="art" class="c-deck-art" :style="art.box">
    <source v-for="source in art.sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="scaledSizes(sizes)" />
    <!-- Needs its width and height: a lazy picture with no height before it loads may never load. -->
    <img v-bind="PICTURE" :src="art.src" alt="" loading="lazy" decoding="async" :style="art.img" />
  </picture>
</template>

<style>
/* No pointer events: the picture's empty margins run past the box, over controls beside it. */
.c-deck-art {
  position: relative;
  display: block;
  pointer-events: none;
}

.c-deck-art img {
  position: absolute;
  max-width: none;
  height: auto;
}
</style>
