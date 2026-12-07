<script setup lang="ts">
import { computed } from 'vue';

/* Two lines laid out in one grid cell, each word clipped in its own slot: changing lines rolls the words, never reflows the block. */
const props = defineProps<{ from: string; to: string; on: boolean; still?: boolean }>();

const STAGGER_S = 0.04;
const FOLLOW_S = 0.12;

/* Word by word, each word carrying the spaces and punctuation after it; a segmenter so a language written without spaces still gets one slot per word, and so still wraps. */
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'word' }) : null;
function words(text: string) {
  if (!segmenter) return text.split(/(?<=\s)/);
  const out: string[] = [];
  for (const { segment, isWordLike } of segmenter.segment(text)) {
    if (!isWordLike && out.length) out[out.length - 1] += segment;
    else out.push(segment);
  }
  return out;
}

const lines = computed(() => {
  const leaving = props.on ? 'from' : 'to';
  return (['from', 'to'] as const).map((key) => ({
    key,
    words: words(props[key]).map((text, i) => ({
      text,
      delay: props.still ? '0s' : `${(key === leaving ? i * STAGGER_S : FOLLOW_S + i * STAGGER_S).toFixed(2)}s`,
    })),
  }));
});
</script>

<template>
  <p class="c-roll-line" :class="{ 'is-on': on, 'is-still': still }">
    <span class="l-sr-only">{{ on ? to : from }}</span>
    <span v-for="line in lines" :key="line.key" class="c-roll-line__line" :class="`c-roll-line__line--${line.key}`" aria-hidden="true">
      <span v-for="(word, i) in line.words" :key="i" class="c-roll-line__slot"><span class="c-roll-line__word" :style="{ transitionDelay: word.delay }">{{ word.text }}</span></span>
    </span>
  </p>
</template>

<style>
.c-roll-line {
  position: relative;
  display: grid;
}

.c-roll-line__line {
  grid-area: 1 / 1;
  text-wrap: balance;
}

.c-roll-line__slot {
  display: inline-block;
  overflow: clip;
  overflow-clip-margin: 0.15em;
  vertical-align: bottom;
  white-space: pre;
}

.c-roll-line__word {
  display: inline-block;
  transition: transform var(--dur-4) var(--ease-in-out);
}

.c-roll-line__line--to .c-roll-line__word {
  transform: translateY(105%);
}

.c-roll-line.is-on .c-roll-line__line--from .c-roll-line__word {
  transform: translateY(-105%);
}

.c-roll-line.is-on .c-roll-line__line--to .c-roll-line__word {
  transform: none;
}

.c-roll-line.is-still .c-roll-line__word {
  transition: none;
}
</style>
