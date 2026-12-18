<script setup lang="ts">
import { computed, ref } from 'vue';
import CountingHand from '@/components/atoms/CountingHand.vue';
import CalebrenaBand from '@/components/molecules/CalebrenaBand.vue';
import IncursionHead from '@/components/molecules/IncursionHead.vue';
import WireBuild from '@/components/molecules/WireBuild.vue';
import { docParagraphs, getDoc, metaString, t } from '@/content';

const props = defineProps<{ aiId: string }>();

const doc = computed(() => getDoc(`universe/incursions/${props.aiId}`));

/* One plate per paragraph of the markdown, then its challenge. */
const plates = computed(() => {
  const paragraphs = docParagraphs(doc.value).map((html) => ({ html, dare: '' }));
  const dare = metaString(doc.value, 'challenge');
  return dare ? [...paragraphs, { html: '', dare }] : paragraphs;
});

const shown = ref(new Set<number>());
const show = (i: number) => (shown.value = new Set(shown.value).add(i));
</script>

<template>
  <CalebrenaBand id="story" labelledby="story-title" ground="alt" cube rays :edge-seed="3">
    <IncursionHead heading-id="story-title" :heading="t('incursion.calebrena.story.heading')" />
    <ol class="c-cal-story">
      <WireBuild
        v-for="(plate, i) in plates"
        :key="i"
        as="li"
        class="c-cal-story__plate"
        :class="{ 'is-in': shown.has(i) }"
        :style="{ '--from': i % 2 ? 1 : -1 }"
        @seen="show(i)"
      >
        <CountingHand :n="i + 1" class="c-cal-story__count" />
        <p v-if="plate.dare" class="c-cal-story__text c-cal-story__text--dare">{{ plate.dare }}</p>
        <p v-else class="c-cal-story__text" v-html="plate.html"></p>
      </WireBuild>
    </ol>
  </CalebrenaBand>
</template>

<style>
.c-cal-story {
  display: grid;
  gap: clamp(1.25rem, 3vw, 2rem);
  max-width: 46rem;
  margin: 0 auto;
  padding: 0;
  list-style: none;
}

/* Cut corners clip the plate and its wire alike. */
.c-cal-story__plate {
  --wire-ground: var(--color-bg-alt);

  display: grid;
  grid-template-columns: 3rem 1fr;
  gap: var(--space-5);
  padding: clamp(1.4rem, 3vw, 2rem);
  background: rgba(var(--rgb-surface), 0.82);
  clip-path: polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px);
  box-shadow: inset 0 0 0 1px var(--color-line-strong);
  opacity: 0;
  transform: translateX(calc(var(--from) * 3rem));
  transition:
    opacity var(--dur-cal-slow) var(--ease-out),
    transform var(--dur-cal-slow) var(--ease-out);
}

.c-cal-story__plate.is-in {
  opacity: 1;
  transform: none;
}

.c-cal-story__count {
  font-size: 1.15rem;
  line-height: 1;
}

.c-cal-story__text {
  font-size: var(--size-body-2xl);
  line-height: 1.6;
}

.c-cal-story__text--dare {
  font-style: italic;
  color: var(--color-ink);
}

@media (max-width: 47.99em) {
  .c-cal-story__plate {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.75rem;
  }
}

@media (prefers-reduced-motion: reduce), print {
  .c-cal-story__plate {
    opacity: 1;
    transform: none;
    transition: none;
  }
}
</style>
