<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import CalebrenaBand from '@/components/molecules/CalebrenaBand.vue';
import CalebrenaPhasePlaque from '@/components/molecules/CalebrenaPhasePlaque.vue';
import CalebrenaPhaseTable from '@/components/molecules/CalebrenaPhaseTable.vue';
import IncursionHead from '@/components/molecules/IncursionHead.vue';
import { CARD_PARAM } from '@/composables/useCardParam';
import { useCalebrenaPhaseDemo } from '@/composables/useCalebrenaPhaseDemo';
import { viewHeight } from '@/composables/useMediaQuery';
import { t } from '@/content';
import { glideToElement } from '@/site/glide';

defineProps<{ players: number }>();
const emit = defineEmits<{ 'to-rules': [] }>();

const k = (key: string) => `incursion.calebrena.phase.${key}`;

const stage = ref<HTMLElement | null>(null);
const plaqueHeight = ref(0);
const { stepKey, beat, draw, caption, sizers, spoken, readout, label, restartLabel, playing, paused, opened, ...demo } = useCalebrenaPhaseDemo(() => stage.value);

/* It measures after the next tick, so the stage's box includes the plaque the first Play opens. */
async function intoView() {
  await nextTick();
  const el = stage.value;
  if (!el) return;
  const box = el.getBoundingClientRect();
  const nav = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  if (box.top >= nav - 1 && box.bottom <= viewHeight() + 1) return;
  /* A stage taller than the window below the nav lands with its foot at the window's foot, so the caption and the button just pressed stay in view. */
  const fits = box.height <= viewHeight() - nav + 1;
  if (!fits && box.bottom <= viewHeight() + 1 && box.bottom - plaqueHeight.value >= nav - 1) return;
  void glideToElement(el, false, { focus: false, align: fits ? 'start' : 'end' });
}

/* Resume leaves the page where the reader put it while paused. */
function toggle() {
  const resuming = paused.value;
  demo.toggle();
  if (playing.value && !resuming) void intoView();
}

function restart() {
  demo.restart();
  void intoView();
}

/* Her card opening in the card detail covers the table, so the demo pauses, and closing the card resumes a demo this pause stopped. */
const route = useRoute();
let pausedForCard = false;
watch(
  () => route.query[CARD_PARAM],
  (card) => {
    if (card && playing.value) {
      demo.toggle();
      pausedForCard = true;
    } else if (!card && pausedForCard) {
      pausedForCard = false;
      if (paused.value) demo.toggle();
    }
  },
);
</script>

<template>
  <CalebrenaBand id="phase" labelledby="phase-title" ground="plain" cube :edge-seed="2">
    <IncursionHead heading-id="phase-title" :heading="t(k('heading'))" :line="t(k('line'))" />

    <div ref="stage" class="c-cal-phase" :style="{ '--plaque-h': `${plaqueHeight}px` }">
      <CalebrenaPhaseTable :players="players" :step-key="stepKey" :beat="beat" :draw="draw" />
      <CalebrenaPhasePlaque
        :caption="caption"
        :sizers="sizers"
        :spoken="spoken"
        :readout="readout"
        :label="label"
        :restart-label="restartLabel"
        :playing="playing"
        :paused="paused"
        :opened="opened"
        @toggle="toggle"
        @restart="restart"
        @to-rules="emit('to-rules')"
        @height="plaqueHeight = $event"
      />
    </div>
  </CalebrenaBand>
</template>

<style>
.c-cal-phase {
  scroll-margin-top: var(--scroll-offset);
}
</style>
