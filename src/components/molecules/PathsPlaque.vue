<script setup lang="ts">
import TextLink from '@/components/atoms/TextLink.vue';
import PathsAltar from '@/components/molecules/PathsAltar.vue';
import PhaseDemo from '@/components/molecules/PhaseDemo.vue';
import { t } from '@/content';
import type { Caption } from '@/composables/usePhaseDemo';

defineProps<{
  caption: Caption | null;
  /** Every caption with the longest names in, so the caption box keeps one height. */
  sizers: Caption[];
  spoken: string;
  readout: { id: string; title: string; now: boolean; done: boolean }[];
  label: string;
  restartLabel: string;
  playing: boolean;
  paused: boolean;
  /** A phase is under way, playing or paused part way. */
  active: boolean;
  /** Play has been pressed at least once. */
  opened: boolean;
  fading: boolean;
}>();

const emit = defineEmits<{ toggle: []; restart: [] }>();
</script>

<template>
  <PathsAltar class="c-paths-plaque" :class="{ 'is-open': opened, 'is-active': active, 'is-playing': playing }">
    <PhaseDemo
      :caption="caption"
      :sizers="sizers"
      :spoken="spoken"
      :label="label"
      :restart-label="restartLabel"
      :playing="playing"
      :paused="paused"
      :open="opened"
      :fading="fading"
      @toggle="emit('toggle')"
      @restart="emit('restart')"
    >
      <template #caption="{ caption: c, sizer }">
        {{ c.before }}<b v-if="sizer || c.path">{{ c.path }}</b>{{ c.after }}
        <span v-if="c.aside" class="c-paths-plaque__aside">{{ c.aside }}</span>
      </template>
      <template #readout>
        <div class="c-paths-plaque__steps" aria-hidden="true">
          <span v-for="row in readout" :key="row.id" class="c-paths-altar__tab" :class="{ 'is-lit': row.now, 'is-done': row.done }">{{ row.title }}</span>
        </div>
      </template>
      <template #link>
        <TextLink class="c-paths-plaque__to-rules" :to="{ hash: '#rules' }">{{ t('incursion.paths.fight.toRules') }}</TextLink>
      </template>
    </PhaseDemo>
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

.c-paths-plaque__aside {
  color: var(--color-ink-muted);
}

/* A read-out, not controls: it shows only while a phase is under way. */
.c-paths-plaque__steps {
  display: grid;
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
