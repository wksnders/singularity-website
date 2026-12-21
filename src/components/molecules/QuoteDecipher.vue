<script setup lang="ts">
import { computed, ref } from 'vue';
import { useLetterSteps } from '@/composables/useLetterSteps';
import { prefersReducedMotion } from '@/composables/useMediaQuery';
import { shiftLetters } from '@/site/cipher';
import { invaderMotion } from '@/site/invader';
import { FULL_CIPHER, cipherAt } from '@/site/invaderScroll';

/** `back` shifts the letters the other way round the alphabet. */
const props = defineProps<{ text: string; by: string; back?: boolean }>();

const root = ref<HTMLElement | null>(null);
const shift = ref(prefersReducedMotion() ? 0 : FULL_CIPHER);
let target: number = FULL_CIPHER;

const scrambled = (text: string) => shiftLetters(text, props.back ? -shift.value : shift.value);
const shown = computed(() => ({ text: scrambled(props.text), by: scrambled(props.by) }));

/* It steps towards the shift the scroll asks for, and once plain it stays plain. */
const letters = useLetterSteps(root, invaderMotion.decipherStepMs, () => {
  shift.value += Math.sign(target - shift.value);
  return shift.value !== 0 && shift.value !== target;
});

function follow(middle: number, viewHeight: number) {
  target = cipherAt(middle, viewHeight);
  if (shift.value === 0) return;
  if (prefersReducedMotion()) shift.value = 0;
  else if (shift.value !== target && !letters.running()) letters.start();
}

defineExpose({ root, follow });
</script>

<template>
  <figure ref="root" class="c-inv-quote">
    <blockquote class="c-inv-quote__text">
      <span class="c-inv-quote__plain">{{ text }}</span>
      <span class="c-inv-quote__cipher" aria-hidden="true">{{ shown.text }}</span>
    </blockquote>
    <figcaption class="c-inv-quote__by">
      <cite class="c-inv-quote__plain">{{ by }}</cite>
      <span class="c-inv-quote__cipher" aria-hidden="true">{{ shown.by }}</span>
    </figcaption>
  </figure>
</template>

<style>
.c-inv-quote {
  margin: 0;
}

.c-inv-quote__text,
.c-inv-quote__by {
  display: grid;
  margin: 0;
}

.c-inv-quote__text {
  font-size: var(--inv-quote-size, 2.125rem);
  font-style: italic;
  line-height: 1.4;
}

.c-inv-quote__by {
  margin-top: 0.625rem;
  font-size: var(--inv-quote-by-size, var(--size-body-s));
  font-weight: 600;
  line-height: 1.3;
  color: var(--color-ink-soft);
}

.c-inv-quote__by cite {
  font-style: normal;
}

/* The plain words hold the space and are what a screen reader reads. */
.c-inv-quote__plain,
.c-inv-quote__cipher {
  grid-area: 1 / 1;
  min-width: 0;
}

.c-inv-quote__plain {
  color: transparent;
}

.c-inv-quote__cipher {
  overflow-wrap: anywhere;
}

/* Forced colours paint transparent text, so only the plain words show. */
@media (forced-colors: active) {
  .c-inv-quote__cipher {
    display: none;
  }
}
</style>
