<script setup lang="ts">
import { ref } from 'vue';
import CardGlyph from '@/components/atoms/CardGlyph.vue';
import { useScrollFrame } from '@/composables/useScrollFrame';
import { invaderMotion } from '@/site/invader';
import type { GlyphName } from '@/site/glyphs';

/** Decorative: the three damage types in turn as the page scrolls, holding on one when it stops. */
const GLYPHS: GlyphName[] = ['power', 'ai', 'corruption'];

const root = ref<HTMLElement | null>(null);
const at = ref(0);

useScrollFrame(() => [root.value], () => {
  at.value = Math.floor(window.scrollY / invaderMotion.glyphEveryPx) % GLYPHS.length;
});
</script>

<template>
  <span ref="root" class="c-glyph-cycler" aria-hidden="true">
    <CardGlyph v-for="(name, i) in GLYPHS" :key="name" :name="name" :class="{ 'is-on': i === at }" />
  </span>
</template>

<style>
.c-glyph-cycler {
  display: inline-grid;
  place-items: center;
}

.c-glyph-cycler .c-glyph {
  grid-area: 1 / 1;
  visibility: hidden;
}

.c-glyph-cycler .c-glyph.is-on {
  visibility: visible;
}
</style>
