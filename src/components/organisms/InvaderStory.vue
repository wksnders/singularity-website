<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import BinaryStrip from '@/components/atoms/BinaryStrip.vue';
import RedactedWord from '@/components/atoms/RedactedWord.vue';
import FractureBand from '@/components/molecules/FractureBand.vue';
import { useLetterSteps } from '@/composables/useLetterSteps';
import { prefersReducedMotion, viewHeight } from '@/composables/useMediaQuery';
import { useScrollFrame } from '@/composables/useScrollFrame';
import { getDoc, metaString, t } from '@/content';
import { plainParagraphs } from '@/content/excerpt';
import { invaderMotion, storyParts } from '@/site/invader';
import { storyStageAt } from '@/site/invaderScroll';
import type { StoryStage } from '@/site/invaderScroll';

const props = defineProps<{ aiId: string }>();

const k = (key: string, vars?: Record<string, number>) => t(`incursion.invader.story.${key}`, vars);

const { friendlyStepMs, friendlyWaitMs, friendlyWordMs, storyReadMs } = invaderMotion;

const root = ref<HTMLElement | null>(null);
const story = ref<HTMLElement | null>(null);

const paragraphs = computed(() => {
  const doc = getDoc(`universe/incursions/${props.aiId}`);
  let i = 0;
  const number = (text: string) => storyParts(text).map((part) => ({ ...part, i: part.friendly === undefined ? -1 : i++ }));
  return [...plainParagraphs(doc?.body ?? ''), metaString(doc, 'challenge')].filter(Boolean).map(number);
});
const words = computed(() => paragraphs.value.flat().filter((part) => part.i >= 0));
const count = computed(() => words.value.length);

const stage = ref<StoryStage>('barred');
/* Steps of friendlyStepMs since the first friendly word began. */
const steps = ref(0);
const startOf = (i: number) => Math.round((i * friendlyWordMs) / friendlyStepMs);
const typedAt = (i: number) => Math.max(0, steps.value - startOf(i));
const lastStep = computed(() => Math.max(0, ...words.value.map((word) => startOf(word.i) + (word.friendly?.length ?? 0))));

const letters = useLetterSteps(root, friendlyStepMs, () => {
  steps.value += 1;
  return steps.value < lastStep.value;
});

const liftWaitMs = computed(() => friendlyWaitMs + lastStep.value * friendlyStepMs + storyReadMs);
const PAGE_FOOT_SLACK = 4;

let reachedAt = 0;
let timer = 0;

function read() {
  const box = story.value?.getBoundingClientRect();
  if (!box) return;
  clearTimeout(timer);
  if (prefersReducedMotion()) {
    stage.value = 'lifted';
    return;
  }
  const now = performance.now();
  const atPageBottom = window.scrollY + viewHeight() >= document.documentElement.scrollHeight - PAGE_FOOT_SLACK;
  const was = stage.value;
  stage.value = storyStageAt(was, box, viewHeight(), now - reachedAt >= liftWaitMs.value, atPageBottom);
  if (stage.value === 'barred') {
    letters.stop();
    steps.value = 0;
  } else if (was === 'barred') {
    reachedAt = now;
    letters.start(friendlyWaitMs);
  }
  const waitMs = reachedAt + liftWaitMs.value - now;
  if (stage.value === 'corrected' && waitMs > 0) timer = window.setTimeout(read, waitMs);
}

useScrollFrame(() => [story.value], read);
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <section id="story" ref="root" class="c-inv-story" tabindex="-1" aria-labelledby="story-title">
    <div class="c-inv-story__scene">
      <FractureBand name="story" class="c-inv-story__fracture" />
      <div ref="story" class="c-inv-story__text" :class="{ 'is-in': stage !== 'barred' }">
        <h2 id="story-title" class="c-inv-title">{{ k('heading') }}</h2>
        <p v-for="(parts, p) in paragraphs" :key="p" :style="{ '--p': p }">
          <template v-for="(part, j) in parts" :key="j"
            ><RedactedWord v-if="part.friendly !== undefined" :real="part.real" :friendly="part.friendly" :typed="typedAt(part.i)" :lifted="stage === 'lifted'" :i="part.i" /><template v-else>{{ part.real }}</template></template
          >
        </p>
        <p class="c-inv-story__note" :class="{ 'is-lifted': stage === 'lifted' }" :style="{ '--count': count }" aria-hidden="true">
          <i></i>
          <span class="c-inv-story__counts">
            <span>{{ k(count === 1 ? 'appliedOne' : 'appliedMany', { n: count }) }}</span>
            <span>{{ k(count === 1 ? 'removedOne' : 'removedMany', { n: count }) }}</span>
          </span>
        </p>
        <BinaryStrip class="c-inv-story__binary" message="safe" />
      </div>
    </div>
  </section>
</template>

<style>
.c-inv-story {
  position: relative;
  max-width: 130rem;
  margin: 0 auto;
  container-type: inline-size;
}

/* The fracture starts 100 units above the words and is taller than they are. */
.c-inv-story__scene {
  --u: calc(100cqw / 1200);

  position: relative;
  min-height: calc(650 * var(--u));
}

.c-inv-story__fracture {
  --x: 0;
  --y: -100;
  --zoom: 2.1;
  --band-x: 6;
  --band-y: -70;
  --band: 402;
}

.c-inv-story__text {
  position: relative;
  display: grid;
  justify-items: start;
  gap: 1.125rem;
  width: min(31.25rem, 42cqw);
  margin-left: calc(620 * var(--u));
}

.c-inv-story__text > p {
  font-size: var(--size-body-xl);
  line-height: 1.55;
  color: var(--color-ink-muted);
  transition: opacity var(--dur-inv-spark) ease-out calc(var(--p, 0) * 0.13s + 0.12s), transform var(--dur-inv-spark) ease-out calc(var(--p, 0) * 0.13s + 0.12s);
}

.c-inv-story__text:not(.is-in) > p {
  opacity: 0;
  transform: translateY(0.875rem);
}

.c-inv-story__text > .c-inv-story__note {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font: 600 0.75rem / 1 var(--font-label);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(var(--rgb-invader-lock), 0.85);
}

.c-inv-story__note i {
  width: 1.375rem;
  height: 0.5625rem;
  border-radius: 0.125rem;
  background: var(--color-invader-redaction);
  box-shadow: inset 0 0 0 1px rgba(var(--rgb-invader-lock), 0.42);
}

.c-inv-story__counts {
  display: grid;
}

.c-inv-story__counts span {
  grid-area: 1 / 1;
}

.c-inv-story__counts span + span,
.c-inv-story__note.is-lifted .c-inv-story__counts span:first-child {
  opacity: 0;
}

.c-inv-story__note.is-lifted .c-inv-story__counts span + span {
  opacity: 1;
}

/* The count changes once the last bar has gone. */
.c-inv-story__note.is-lifted :is(i, .c-inv-story__counts span) {
  transition: opacity var(--dur-inv-correct) calc((var(--count) - 1) * var(--dur-inv-lift-gap) + var(--dur-inv-lift));
}

.c-inv-story__note.is-lifted i {
  opacity: 0.35;
}

.c-inv-story__binary {
  --binary-cells: 5;

  margin: -0.25rem -0.75rem 0;
}

@media (max-width: 47.99em) {
  .c-inv-story__scene {
    min-height: 0;
  }

  .c-inv-story__text {
    width: auto;
    margin: 1.375rem var(--gutter) 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-inv-story__text > p,
  .c-inv-story__note.is-lifted :is(i, .c-inv-story__counts span) {
    transition: none;
  }
}
</style>
