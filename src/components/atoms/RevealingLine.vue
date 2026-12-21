<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useLetterSteps } from '@/composables/useLetterSteps';
import { prefersReducedMotion } from '@/composables/useMediaQuery';
import { invaderMotion } from '@/site/invader';

/** Types `text` out while `shown` is on, in space already held for the whole line. */
const props = defineProps<{ text: string; shown: boolean }>();
const emit = defineEmits<{ done: [] }>();

const root = ref<HTMLElement | null>(null);
const count = ref(0);
const typing = ref(false);

const letters = useLetterSteps(root, invaderMotion.typeStepMs, () => {
  count.value = Math.min(props.text.length, count.value + invaderMotion.typeLettersPerStep);
  if (count.value < props.text.length) return true;
  typing.value = false;
  emit('done');
  return false;
});

function follow() {
  const still = prefersReducedMotion();
  letters.stop();
  typing.value = props.shown && !still;
  count.value = still ? props.text.length : 0;
  if (typing.value) letters.start();
  else if (props.shown) emit('done');
}

onMounted(follow);
watch(() => props.shown, follow);
</script>

<template>
  <span ref="root" class="c-reveal" :class="{ 'is-typing': typing }">
    <span class="c-reveal__whole">{{ text }}</span>
    <span class="c-reveal__typed" aria-hidden="true">{{ text.slice(0, count) }}</span>
  </span>
</template>

<style>
.c-reveal {
  display: grid;
}

/* The whole line holds the space and is what a screen reader reads. */
.c-reveal__whole,
.c-reveal__typed {
  grid-area: 1 / 1;
}

.c-reveal__whole {
  color: transparent;
}

.c-reveal.is-typing .c-reveal__typed::after {
  content: '';
  display: inline-block;
  width: 0.5em;
  height: 1em;
  margin-left: 2px;
  vertical-align: -0.12em;
  background: var(--color-invader-lock);
  box-shadow: 0 0 0.5rem rgba(var(--rgb-invader-lamp-glow), 0.8);
}

/* Forced colours paint transparent text, so only the whole line shows. */
@media (forced-colors: active) {
  .c-reveal__typed {
    display: none;
  }
}
</style>
