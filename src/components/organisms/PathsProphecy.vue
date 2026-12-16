<script setup lang="ts">
import { computed } from 'vue';
import CountdownSeal from '@/components/molecules/CountdownSeal.vue';
import IncursionHead from '@/components/molecules/IncursionHead.vue';
import MarkdownBlock from '@/components/molecules/MarkdownBlock.vue';
import PathsRite from '@/components/molecules/PathsRite.vue';
import RitualCircle from '@/components/molecules/RitualCircle.vue';
import { useEntityDoc } from '@/composables/useEntityDoc';
import { t } from '@/content';

const props = defineProps<{ aiId: string; mark: string }>();

const slug = computed(() => `universe/incursions/${props.aiId}`);
const { meta } = useEntityDoc(() => slug.value);
const challenge = computed(() => meta('challenge'));
</script>

<template>
  <section id="story" class="c-paths-prophecy" tabindex="-1" aria-labelledby="story-title">
    <RitualCircle class="c-paths-prophecy__circle" />
    <PathsRite :mark="mark" :left="0.38" />
    <div class="l-wrap c-paths-prophecy__wrap">
      <IncursionHead heading-id="story-title" :heading="t('incursion.paths.story.heading')" />
      <div class="c-paths-prophecy__verses">
        <MarkdownBlock class="c-paths-prophecy__prose" :slug="slug" />
        <p v-if="challenge" class="c-paths-prophecy__dare">{{ challenge }}</p>
        <CountdownSeal class="c-paths-prophecy__seal" :mark="mark" :left="0.2" />
      </div>
    </div>
  </section>
</template>

<style>
/* Clip sideways only, with clip (hidden would also clip vertically): the rite's seal sits half above the top edge, and the circle is wider than a phone. */
.c-paths-prophecy {
  position: relative;
  padding-bottom: var(--band-y);
  overflow-x: clip;
}

.c-paths-prophecy__circle {
  position: absolute;
  left: 50%;
  top: 50%;
  width: min(52rem, 120vw);
  translate: -50% -50%;
}

.c-paths-prophecy__wrap {
  position: relative;
  z-index: var(--z-raised);
}

.c-paths-prophecy__verses {
  display: grid;
  gap: 1.4rem;
  max-width: 40rem;
  margin: 0 auto;
  counter-reset: verse;
  font-size: var(--size-body-2xl);
  line-height: 1.65;
  color: var(--color-ink-muted);
  text-align: center;
}

/* Scoped under __verses so the verse layout wins over .c-prose whatever order their CSS loads in. */
.c-paths-prophecy__verses .c-paths-prophecy__prose {
  display: grid;
  gap: 1.4rem;
  font-size: inherit;
  line-height: inherit;
  color: inherit;
}

.c-paths-prophecy__verses .c-paths-prophecy__prose > * {
  margin-top: 0;
}

.c-paths-prophecy__prose p::before,
.c-paths-prophecy__dare::before {
  counter-increment: verse;
  content: counter(verse, upper-roman);
  display: block;
  margin-bottom: 0.35rem;
  font: 700 var(--size-body)/1 var(--font-display);
  letter-spacing: 0.12em;
  color: var(--color-ink-faint);
}

.c-paths-prophecy__dare {
  margin-top: 0.6rem;
  font-size: 1.5rem;
  line-height: 1.4;
  color: var(--color-ink);
}

.c-paths-prophecy__seal {
  margin: 1.5rem auto 0;
}
</style>
