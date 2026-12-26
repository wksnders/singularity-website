<script setup lang="ts">
import { computed, ref } from 'vue';
import { useLetterSteps } from '@/composables/useLetterSteps';
import { prefersReducedMotion } from '@/composables/useMediaQuery';
import { t } from '@/content';
import { vHoldIdle } from '@/directives/holdIdle';
import { toBinaryGroups } from '@/site/cipher';
import { invaderMotion } from '@/site/invader';

/** `message` is a key under `incursion.invader.binary`. */
const props = defineProps<{ message: string }>();

const text = computed(() => t(`incursion.invader.binary.${props.message}`));
const cells = computed(() => toBinaryGroups(text.value));

const root = ref<HTMLElement | null>(null);
const held = ref(false);
/* How many cells show their letter. */
const read = ref(0);
let hovered = false;
let closing = false;

const letters = useLetterSteps(root, invaderMotion.binaryStepMs, () => {
  if (closing) {
    read.value = 0;
    return false;
  }
  read.value += 1;
  return read.value < cells.value.length;
});

function open() {
  if (prefersReducedMotion()) {
    letters.stop();
    read.value = cells.value.length;
    return;
  }
  closing = false;
  if (read.value < cells.value.length) letters.start(read.value ? 0 : invaderMotion.binaryWaitMs);
}

function close() {
  if (prefersReducedMotion()) {
    letters.stop();
    read.value = 0;
    return;
  }
  closing = true;
  letters.start(invaderMotion.binaryCloseMs);
}

function hover(event: PointerEvent, over: boolean) {
  if (event.pointerType !== 'mouse') return;
  hovered = over;
  if (held.value) return;
  if (over) open();
  else close();
}

function toggle() {
  held.value = !held.value;
  if (held.value) open();
  else if (!hovered) close();
}
</script>

<template>
  <button
    ref="root"
    v-hold-idle
    type="button"
    class="c-binary"
    :class="{ 'is-read': read > 0, 'is-held': held }"
    :aria-label="text"
    :aria-pressed="held"
    @pointerenter="hover($event, true)"
    @pointerleave="hover($event, false)"
    @click="toggle"
  >
    <span v-for="(cell, i) in cells" :key="i" class="c-binary__cell" :class="{ 'is-letter': i < read }" aria-hidden="true">{{ i < read ? cell.char : cell.bits }}</span>
  </button>
</template>

<style>
/* --binary-cells is how many cells a row holds. */
.c-binary {
  display: inline-flex;
  flex-wrap: wrap;
  align-content: center;
  max-width: calc(var(--binary-cells, 4) * 9ch + 1.5rem);
  min-height: 2.75rem;
  padding: 0.625rem 0.75rem;
  border: 0;
  background: none;
  font: 400 0.625rem / 1.7 ui-monospace, 'Cascadia Mono', Consolas, Menlo, monospace;
  color: rgba(var(--rgb-invader-lock), 0.13);
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  animation: c-binary-pulse var(--dur-inv-binary-pulse) ease-in-out infinite;
  animation-play-state: var(--play-idle);
  transition: color var(--dur-4);
}

.c-binary:is(:hover, .is-read) {
  color: rgba(var(--rgb-invader-lock), 0.42);
  animation: none;
}

@keyframes c-binary-pulse {
  86%,
  100% {
    color: rgba(var(--rgb-invader-lock), 0.13);
  }

  91% {
    color: rgba(var(--rgb-invader-lock), 0.3);
  }
}

.c-binary__cell {
  width: 8ch;
  margin-right: 1ch;
  text-align: center;
  white-space: pre;
}

.c-binary__cell.is-letter {
  font-weight: 700;
  color: var(--color-invader-blush);
  text-shadow: 0 0 0.5rem rgba(var(--rgb-invader-lamp-glow), 0.8);
}

.c-binary.is-held .c-binary__cell.is-letter {
  color: var(--color-ink-bright);
}

@media (max-width: 47.99em) {
  .c-binary {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-binary {
    animation: none;
  }
}
</style>
