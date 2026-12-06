<script setup lang="ts">

import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import CardGlyph from '@/components/atoms/CardGlyph.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import { t } from '@/content';
import { useModal } from '@/composables/useModal';
import { pad } from '@/site/format';
import { LEARN_CHAPTERS, LEARN_PREAMBLE, chapterNumber, listLabel } from '@/site/learnPlay';
import type { LearnChapter, LearnStep } from '@/site/learnPlay';

const props = defineProps<{ steps: LearnStep[]; current: LearnStep; shown: boolean }>();

const route = useRoute();
const open = ref(false);
const closeButton = ref<InstanceType<typeof UiButton> | null>(null);

const close = () => (open.value = false);
const { dialog } = useModal({ open: () => open.value, close, initialFocus: () => closeButton.value?.$el as HTMLElement | undefined });

watch(
  () => route.fullPath,
  () => close(),
);

const chapterName = (id: string) => t(`learnPlay.chapters.${id}`);
const chapterSteps = computed(() => props.steps.filter((s) => s.chapter === props.current.chapter));
const firstOf = (id: string) => props.steps.find((s) => s.chapter === id)?.id ?? '';
const order: LearnChapter[] = [LEARN_PREAMBLE, ...LEARN_CHAPTERS];

</script>

<template>
  <div v-if="shown" class="c-lbar">
    <div class="l-wrap c-lbar__row">
      <div class="c-lbar__where">
        <MonoLabel size="xs"><template v-if="current.chapterIndex">{{ current.chapterIndex }} · </template>{{ chapterName(current.chapter) }}</MonoLabel>
        <p class="c-lbar__step">
          {{ listLabel(current) }}<template v-if="current.chapterIndex"> · {{ pad(current.index) }} / {{ pad(current.count) }}</template>
        </p>
      </div>
      <UiButton class="c-lbar__open" :aria-expanded="open" aria-haspopup="dialog" @click="open = !open">
        {{ t('learnPlay.steps') }}
      </UiButton>
    </div>
  </div>

  <!-- Teleported to <body>: useModal makes every direct child of <body> except the dialog inert, so the sheet has to be one. -->
  <Teleport to="body">
    <div v-if="open" ref="dialog" class="c-lsheet" role="dialog" aria-modal="true" :aria-label="t('learnPlay.steps')">
      <div class="c-lsheet__top">
        <p class="c-lsheet__now">{{ listLabel(current) }}</p>
        <UiButton ref="closeButton" class="c-lbar__open" @click="close">{{ t('learnPlay.close') }}</UiButton>
      </div>
      <ol class="c-lsheet__chapters">
        <li v-for="id in order" :key="id">
          <RouterLink :to="{ hash: `#${firstOf(id)}` }" class="c-lsheet__chapter" @click="close">
            <MonoLabel v-if="chapterNumber(id)" as="span" tone="faint" size="xs">{{ pad(chapterNumber(id)) }}</MonoLabel>{{ chapterName(id) }}
          </RouterLink>
          <ol v-if="id === current.chapter" class="c-lsheet__steps">
            <li v-for="step in chapterSteps" :key="step.id">
              <RouterLink
                :to="{ hash: `#${step.id}` }"
                class="c-lsheet__step"
                :class="{ 'is-current': step.id === current.id }"
                :aria-current="step.id === current.id ? 'step' : undefined"
                @click="close"
                >{{ listLabel(step) }}</RouterLink
              >
            </li>
          </ol>
        </li>
      </ol>
      <RouterLink :to="{ hash: '#quick-reference' }" class="c-lsheet__quick" @click="close">
        {{ t('learnPlay.quick.title') }} <CardGlyph name="arrow-right" />
      </RouterLink>
    </div>
  </Teleport>
</template>

<style>
.c-lbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: var(--z-sticky);
  background: rgba(var(--rgb-bg-alt), 0.96);
  backdrop-filter: blur(0.75rem);
  border-bottom: 1px solid var(--color-line);
}

.c-lbar__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-height: var(--nav-height);
}

.c-lbar__where p {
  margin: 0;
}

.c-lbar__step {
  font-weight: 600;
  font-size: var(--size-m);
}

.c-btn.c-lbar__open {
  flex: none;
  min-height: 2.75rem;
  padding-inline: var(--space-4);
  font-size: var(--size-m);
  font-weight: 600;
}

.c-lsheet {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  overflow: auto;
  overscroll-behavior: contain;
  padding: 0 var(--gutter) var(--space-8);
  background: var(--color-bg-alt);
}

.c-lsheet__top {
  position: sticky;
  top: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-height: var(--nav-height);
  background: var(--color-bg-alt);
}

.c-lsheet__now {
  margin: 0;
  font-weight: 600;
}

.c-lsheet__chapters,
.c-lsheet__steps {
  margin: 0;
  padding: 0;
  list-style: none;
}

.c-lsheet__chapter,
.c-lsheet__step,
.c-lsheet__quick {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 2.75rem;
  color: var(--color-ink);
  text-decoration: none;
}

.c-lsheet__chapter:hover,
.c-lsheet__step:hover,
.c-lsheet__quick:hover {
  background: rgba(var(--rgb-ink), 0.06);
  text-decoration: none;
}

.c-lsheet__chapter:active,
.c-lsheet__step:active,
.c-lsheet__quick:active {
  background: rgba(var(--rgb-ink), 0.1);
}

.c-lsheet__chapter {
  font-weight: 700;
  font-size: var(--size-body-l);
}

.c-lsheet__step {
  padding-left: var(--space-4);
  border-bottom: 1px solid var(--color-line);
  font-size: var(--size-body-s);
}

.c-lsheet__step.is-current {
  background: rgba(var(--rgb-accent), 0.1);
  font-weight: 600;
}

.c-lsheet__quick {
  margin-top: var(--space-3);
  color: var(--color-accent-text);
}
</style>
