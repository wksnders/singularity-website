<script setup lang="ts">
// Decorative: the caller supplies the spoken word beside it.
import { computed, useId } from 'vue';
import { glyphs } from '@/site/glyphs';
import type { Glyph, GlyphName } from '@/site/glyphs';

const props = defineProps<{ name: GlyphName }>();

const glyph = computed<Glyph>(() => glyphs[props.name]);
/* Inlining puts every copy in one document, so each copy prefixes its ids and its url(#…) references to them. */
const uid = useId();
const body = computed(() => glyph.value.body.replace(/ id="|url\(#/g, (start) => `${start}${uid}-`));
</script>

<template>
  <svg
    class="c-glyph"
    :class="`is-${glyph.tone ?? 'ink'}`"
    :viewBox="glyph.viewBox"
    :style="{ width: `${glyph.ratio}em` }"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
    v-html="body"
  ></svg>
</template>

<style>
.c-glyph {
  height: 1em;
  vertical-align: -0.13em;
}

.c-glyph.is-power {
  color: var(--color-glyph-power);
}

.c-glyph.is-ai {
  color: var(--color-glyph-ai);
}

.c-glyph.is-corruption {
  color: var(--color-glyph-corruption);
}
</style>
