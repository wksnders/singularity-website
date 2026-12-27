<script setup lang="ts">
/* WCAG 1.4.13: Esc closes the rollover, and the pointer can move onto it. */
import { onBeforeUnmount, ref } from 'vue';
import { claimRollover, releaseRollover } from '@/site/openRollover';

defineProps<{ says: string; tip: 'above' | 'below' | 'beside' }>();

const root = ref<HTMLElement | null>(null);
const open = ref(false);
const pinned = ref(false);

const focused = () => Boolean(root.value?.matches(':focus-visible'));

function show(): void {
  if (open.value) return;
  claimRollover(close);
  open.value = true;
  document.addEventListener('keydown', onKey);
  document.addEventListener('pointerup', onPress);
}

function close(): void {
  open.value = false;
  pinned.value = false;
  releaseRollover(close);
  document.removeEventListener('keydown', onKey);
  document.removeEventListener('pointerup', onPress);
}

function toggle(): void {
  if (pinned.value) return close();
  pinned.value = true;
  show();
}

function onEnter(event: PointerEvent): void {
  if (event.pointerType === 'mouse') show();
}

function onLeave(): void {
  if (!pinned.value && !focused()) close();
}

function onFocus(): void {
  if (focused()) show();
}

function onKey(event: KeyboardEvent): void {
  if (event.key === 'Escape') close();
}

/* On the way up, not down: a finger that goes on to scroll the page never gets here. */
function onPress(event: PointerEvent): void {
  if (!root.value?.contains(event.target as Node)) close();
}

onBeforeUnmount(close);
</script>

<template>
  <button
    ref="root"
    type="button"
    class="c-token"
    :class="{ 'is-pinned': pinned }"
    :aria-label="says"
    @click="toggle"
    @pointerenter="onEnter"
    @pointerleave="onLeave"
    @focus="onFocus"
    @blur="close"
  >
    <slot />
    <span v-if="open" class="c-token__tip" :class="`c-token__tip--${tip}`">{{ says }}</span>
  </button>
</template>

<style>
.c-token {
  position: relative;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: help;
  -webkit-tap-highlight-color: transparent;
}

.c-token img {
  transition: scale var(--dur-2) var(--ease-out);
}

.c-token.is-pinned img,
.c-token:focus-visible img {
  scale: 1.15;
}

.c-token__tip {
  --gap: var(--space-2);

  position: absolute;
  z-index: 30;
  width: max-content;
  max-width: min(15rem, 72vw);
  padding: var(--space-2) var(--space-3);
  border: var(--border-rollover);
  background: var(--color-plate);
  color: var(--color-ink);
  font-size: var(--size-m);
  font-weight: 400;
  line-height: 1.4;
  text-align: left;
  cursor: default;
}

.c-token__tip--above {
  bottom: calc(100% + var(--gap));
  left: 0;
}

.c-token__tip--below {
  top: calc(100% + var(--gap));
  left: 50%;
  translate: -50% 0;
}

.c-token__tip--beside {
  top: 0;
  left: calc(100% + var(--gap));
}

/* The pointer crosses this to reach the rollover. */
.c-token__tip::before {
  content: '';
  position: absolute;
  inset: calc(-1 * var(--gap) - 1px);
  z-index: -1;
}

@media (prefers-reduced-motion: reduce) {
  .c-token img {
    transition: none;
  }
}
</style>
