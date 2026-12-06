<script setup lang="ts">
// Hover, focus or tap opens the tip and Esc closes it (WCAG 1.4.13); the tip sits inside the wrapper so the pointer can move onto it.
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
import { t } from '@/content';

defineProps<{ text: string }>();

const EDGE_GAP_PX = 8;

const open = ref(false);
const pinned = ref(false);
const tipId = useId();
const tip = ref<HTMLElement | null>(null);
const shift = ref(0);

async function place(): Promise<void> {
  shift.value = 0;
  await nextTick();
  const box = tip.value?.getBoundingClientRect();
  if (!box) return;
  const right = document.documentElement.clientWidth - EDGE_GAP_PX;
  if (box.right > right) shift.value = right - box.right;
  if (box.left + shift.value < EDGE_GAP_PX) shift.value = EDGE_GAP_PX - box.left;
}

function show(): void {
  if (open.value) return;
  open.value = true;
  void place();
}

function close(): void {
  pinned.value = false;
  open.value = false;
}

function hide(): void {
  if (!pinned.value) open.value = false;
}

function toggle(): void {
  if (pinned.value) return close();
  pinned.value = true;
  show();
}

const onKey = (event: KeyboardEvent) => {
  if (event.key === 'Escape') close();
};

watch(open, (now) => {
  if (now) document.addEventListener('keydown', onKey);
  else document.removeEventListener('keydown', onKey);
});
onBeforeUnmount(() => document.removeEventListener('keydown', onKey));
</script>

<template>
  <span class="c-term" @mouseenter="show" @mouseleave="hide">
    <button
      type="button"
      class="c-term__word"
      :aria-expanded="open"
      :aria-describedby="open ? tipId : undefined"
      @focus="show"
      @blur="close"
      @click="toggle"
    >{{ text }}</button>
    <span v-if="open" :id="tipId" ref="tip" role="tooltip" class="c-term__tip" :style="{ translate: `${shift}px 0` }">{{
      t('learnPlay.term.placeholder')
    }}</span>
  </span>
</template>

<style>
.c-term {
  position: relative;
  display: inline;
}

.c-term__word {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-decoration: underline dotted rgba(var(--rgb-accent-text), 0.85);
  text-underline-offset: 0.2em;
  cursor: help;
}

.c-term__word:hover,
.c-term__word[aria-expanded='true'] {
  color: var(--color-ink-bright);
  text-decoration-style: solid;
}

.c-term__tip {
  position: absolute;
  left: calc(-1 * var(--space-2));
  bottom: calc(100% + var(--space-2));
  z-index: var(--z-raised);
  width: min(17rem, 80vw);
  padding: var(--space-3);
  border: 1px dashed rgba(var(--rgb-accent-text), 0.45);
  background: var(--color-plate);
  color: var(--color-ink-soft);
  font-size: var(--size-m);
  line-height: 1.45;
}
</style>
