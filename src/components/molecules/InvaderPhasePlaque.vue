<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import UiButton from '@/components/atoms/UiButton.vue';
import PhaseDemo from '@/components/molecules/PhaseDemo.vue';
import type { PhaseDemoExposed } from '@/components/molecules/PhaseDemo.vue';
import { t } from '@/content';
import type { InvaderCaption, InvaderReadoutStep } from '@/composables/useInvaderPhaseDemo';

const props = defineProps<{
  caption: InvaderCaption;
  sizers: InvaderCaption[];
  spoken: string;
  readout: InvaderReadoutStep[];
  label: string;
  restartLabel: string;
  playing: boolean;
  paused: boolean;
  live: boolean;
}>();
/** `jump` carries a step, counted from 1. */
const emit = defineEmits<{ toggle: []; restart: []; next: []; jump: [step: number] }>();

const k = (key: string) => t(`incursion.invader.phase.${key}`);

const bar = ref<HTMLElement | null>(null);
/** Draws how much of the step has passed, 0 to 1, without a render. */
function progress(passed: number) {
  if (bar.value) bar.value.style.transform = `scaleX(${passed.toFixed(4)})`;
}
defineExpose({ progress });

/* The demo's state adds and removes the plaque's buttons, so one that goes while it holds focus hands it to Play. */
const root = ref<HTMLElement | null>(null);
const demo = ref<PhaseDemoExposed | null>(null);
watch(
  () => [props.live, Boolean(props.spoken)],
  async () => {
    const held = document.activeElement;
    if (!(held instanceof HTMLElement) || !root.value?.contains(held)) return;
    await nextTick();
    if (!held.isConnected || held.offsetParent === null) demo.value?.focusToggle();
  },
);
</script>

<template>
  <div ref="root" class="c-inv-plaque" :class="{ 'is-running': spoken }">
    <i ref="bar" class="c-inv-plaque__bar" aria-hidden="true"></i>
    <PhaseDemo
      ref="demo"
      :caption="caption"
      :sizers="sizers"
      :spoken="spoken"
      :label="label"
      :restart-label="restartLabel"
      :playing="playing"
      :paused="paused"
      open
      @toggle="emit('toggle')"
      @restart="emit('restart')"
    >
      <template #caption="{ caption: c }">{{ c.text }}</template>
      <template #readout>
        <ol class="c-inv-plaque__steps" :aria-label="k('stepsLabel')">
          <li v-for="(row, i) in readout" :key="row.id" :class="{ 'is-lit': row.now, 'is-hidden': !row.shown }">
            <button type="button" :aria-current="row.now ? 'step' : undefined" @click="emit('jump', i + 1)">{{ row.title }}</button>
          </li>
        </ol>
      </template>
      <template #link>
        <UiButton v-if="live" class="c-inv-plaque__next" @click="emit('next')">{{ k('nextStep') }}</UiButton>
      </template>
    </PhaseDemo>
  </div>
</template>

<style>
.c-inv-plaque {
  --phase-demo-caption-size: var(--size-h3);
  --phase-demo-caption-align: center;
  --cut: 0.875rem;

  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  width: min(47.25rem, 100%);
  margin: 0 auto;
  padding: 1rem 1.75rem 1.125rem;
  text-align: center;
  background: linear-gradient(var(--color-invader-plaque-top), var(--color-invader-plaque-foot));
  box-shadow: inset 0 0 0 1px rgba(var(--rgb-invader-steel), 0.16);
  clip-path: polygon(var(--cut) 0, calc(100% - var(--cut)) 0, 100% var(--cut), 100% calc(100% - var(--cut)), calc(100% - var(--cut)) 100%, var(--cut) 100%, 0 calc(100% - var(--cut)), 0 var(--cut));
}

.c-inv-plaque__bar {
  position: absolute;
  inset: 0 0 auto;
  height: 3px;
  background: linear-gradient(90deg, var(--color-invader-node), var(--color-invader-lamp));
  transform: scaleX(0);
  transform-origin: 0 50%;
}

.c-inv-plaque__steps {
  order: -1;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.c-inv-plaque__steps button {
  min-height: 2.75rem;
  padding: 0 0.3125rem;
  border: 0;
  background: none;
  font: 600 var(--size-label-s) / 1.3 var(--font-label);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgba(var(--rgb-ink), 0.6);
  cursor: pointer;
  transition: color var(--dur-2), text-shadow var(--dur-2);
}

.c-inv-plaque__steps button:hover {
  color: var(--color-ink);
}

.c-inv-plaque__steps .is-lit button {
  color: var(--color-ink);
  text-shadow: 0 0 0.75rem rgba(var(--rgb-invader-lamp-glow), 0.8);
}

.c-inv-plaque__steps .is-hidden {
  visibility: hidden;
}

/* Play and Next step share a row, with Restart on it while paused. */
.c-inv-plaque .c-phase-demo__controls {
  flex-flow: row wrap;
  justify-content: center;
  gap: var(--space-2) var(--space-4);
}

.c-inv-plaque .c-inv-plaque__next {
  border-color: var(--color-invader-lock);
}

@media (max-width: 47.99em) {
  .c-inv-plaque {
    --phase-demo-caption-size: var(--size-body-l);
    --phase-demo-label-wrap: normal;

    padding-inline: 1rem;
  }

  .c-inv-plaque.is-running .c-inv-plaque__steps {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-inv-plaque__bar {
    display: none;
  }
}

@media (forced-colors: active) {
  .c-inv-plaque {
    border: 1px solid CanvasText;
  }

  .c-inv-plaque__steps .is-lit button {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }
}
</style>
