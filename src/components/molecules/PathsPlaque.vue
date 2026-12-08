<script setup lang="ts">
import { nextTick, ref } from 'vue';
import TextLink from '@/components/atoms/TextLink.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import PathsAltar from '@/components/molecules/PathsAltar.vue';
import { t } from '@/content';
import type { Caption } from '@/composables/usePhaseDemo';

defineProps<{
  caption: Caption | null;
  /** Every caption with the longest names in, so the caption box keeps one height. */
  sizers: Caption[];
  spoken: string;
  readout: { id: string; title: string; now: boolean; done: boolean }[];
  label: string;
  playing: boolean;
  /** A phase is under way, playing or paused part way. */
  active: boolean;
  /** Play has been pressed at least once. */
  opened: boolean;
  fading: boolean;
}>();

const emit = defineEmits<{ toggle: []; restart: [] }>();

/* Restart is offered only while paused (under way, not playing), so pressing it removes it; its focus moves to the control that now pauses. */
const toggleBtn = ref<InstanceType<typeof UiButton> | null>(null);
async function restart() {
  emit('restart');
  await nextTick();
  (toggleBtn.value?.$el as HTMLElement | undefined)?.focus();
}
</script>

<template>
  <PathsAltar class="c-paths-plaque" :class="{ 'is-open': opened, 'is-active': active, 'is-playing': playing }">
    <span class="l-sr-only" aria-live="polite">{{ spoken }}</span>
    <div class="c-paths-plaque__captions" aria-hidden="true">
      <p v-for="s in sizers" :key="s.key" class="c-paths-plaque__caption c-paths-plaque__caption--sizer">
        {{ s.before }}<b>{{ s.path }}</b>{{ s.after }}
        <span v-if="s.aside" class="c-paths-plaque__aside">{{ s.aside }}</span>
      </p>
      <p v-if="caption" :key="caption.key" class="c-paths-plaque__caption" :class="{ 'is-fading': fading }">
        {{ caption.before }}<b v-if="caption.path">{{ caption.path }}</b>{{ caption.after }}
        <span v-if="caption.aside" class="c-paths-plaque__aside">{{ caption.aside }}</span>
      </p>
    </div>
    <div class="c-paths-plaque__steps" aria-hidden="true">
      <span v-for="row in readout" :key="row.id" class="c-paths-altar__tab" :class="{ 'is-lit': row.now, 'is-done': row.done }">{{ row.title }}</span>
    </div>
    <div class="c-paths-plaque__controls">
      <div class="c-paths-plaque__buttons">
        <UiButton ref="toggleBtn" @click="emit('toggle')">
          <span class="c-paths-plaque__glyph" aria-hidden="true">{{ playing ? '❚❚' : '▶' }}</span>
          {{ label }}
        </UiButton>
        <UiButton v-if="active && !playing" variant="text" @click="restart">
          <span class="c-paths-plaque__glyph" aria-hidden="true">↺</span>
          {{ t('incursion.paths.fight.restart') }}
        </UiButton>
      </div>
      <TextLink class="c-paths-plaque__to-rules" :to="{ hash: '#rules' }">{{ t('incursion.paths.fight.toRules') }}</TextLink>
    </div>
  </PathsAltar>
</template>

<style>
/* Before the first Play only the controls show. From then on the caption and read-out keep their space in every state, so the plaque never changes height without input. */
.c-paths-plaque {
  --altar-cut: 1.25rem;

  display: grid;
  gap: var(--space-5);
  margin-top: 2.75rem;
  padding: clamp(1.25rem, 3vw, 2rem) clamp(1rem, 3vw, 2.5rem);
}

.c-paths-plaque__captions,
.c-paths-plaque__steps {
  display: none;
}

.c-paths-plaque.is-open .c-paths-plaque__captions,
.c-paths-plaque.is-open .c-paths-plaque__steps {
  display: grid;
}

.c-paths-plaque__caption {
  grid-area: 1 / 1;
  font-size: var(--size-body-2xl);
  line-height: 1.45;
  text-align: center;
  text-wrap: balance;
  color: var(--color-ink);
  transition: opacity var(--dur-4);
}

@starting-style {
  .c-paths-plaque__caption {
    opacity: 0;
  }
}

.c-paths-plaque__caption--sizer {
  visibility: hidden;
}

.c-paths-plaque__caption.is-fading {
  opacity: 0;
}

.c-paths-plaque__aside {
  color: var(--color-ink-muted);
}

/* A read-out, not controls: it shows only while a phase is under way. */
.c-paths-plaque__steps {
  grid-template-columns: repeat(6, 1fr);
  padding: 0 0.5rem;
  opacity: 0;
  visibility: hidden;
  transition:
    opacity var(--dur-4),
    visibility 0s var(--dur-4);
}

.c-paths-plaque.is-active .c-paths-plaque__steps {
  opacity: 1;
  visibility: visible;
  transition: opacity var(--dur-4);
}

.c-paths-plaque__steps > span {
  --tab-notch: 12px;

  margin: 0 -4px;
  padding: 0.8rem 0.4rem 0.75rem;
  font: 600 var(--size-label-m) var(--font-body);
  text-align: center;
  color: var(--color-ink-faint);
}

.c-paths-plaque__steps > span.is-done {
  color: var(--color-ink-muted);
}

.c-paths-plaque__steps > span.is-lit {
  color: var(--color-ink);
}

.c-paths-plaque__controls {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
}

.c-paths-plaque__buttons {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: var(--space-2) var(--space-5);
}

.c-paths-plaque__glyph {
  margin-right: 0.55rem;
  font-size: 0.8em;
}

/* The way to the rules is offered whenever a phase is not playing, paused included. */
.c-paths-plaque.is-playing .c-paths-plaque__to-rules {
  visibility: hidden;
}

/* Phones: only the step now playing keeps its label. */
@media (max-width: 47.99em) {
  .c-paths-plaque__steps {
    padding: 0;
  }

  .c-paths-plaque__steps > span {
    min-height: calc(1.25rem + 1.3 * var(--size-label-s));
    margin: 0 -3px;
    padding: 0.6rem 0.1rem 0.65rem;
    line-height: 1.3;
    --tab-notch: 8px;

    font-size: 0;
  }

  .c-paths-plaque__steps > span.is-lit {
    font-size: var(--size-label-s);
  }
}
</style>
