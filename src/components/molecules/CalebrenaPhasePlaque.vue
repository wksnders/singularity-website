<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import TextLink from '@/components/atoms/TextLink.vue';
import PhaseDemo from '@/components/molecules/PhaseDemo.vue';
import type { PhaseDemoExposed } from '@/components/molecules/PhaseDemo.vue';
import { t } from '@/content';
import type { PhaseCaption, PhaseStep } from '@/composables/useCalebrenaPhaseDemo';
import { plainClick } from '@/site/glide';

const props = defineProps<{
  caption: PhaseCaption | null;
  sizers: PhaseCaption[];
  spoken: string;
  readout: PhaseStep[];
  label: string;
  restartLabel: string;
  playing: boolean;
  paused: boolean;
  /** Play has been pressed at least once. */
  opened: boolean;
}>();

/** `height` is the plaque's height in px as it is once opened, measured before as well, so the table keeps its size on the first Play. */
const emit = defineEmits<{ toggle: []; restart: []; 'to-rules': []; height: [px: number] }>();

const k = (key: string) => `incursion.calebrena.phase.${key}`;

const root = ref<HTMLElement | null>(null);
const demo = ref<PhaseDemoExposed | null>(null);

/* Before the first Play the caption and read-out are laid out out of flow in PhaseDemo's story box, so its height is added to the plaque's. */
function measure() {
  const el = root.value;
  if (!el) return;
  emit('height', el.offsetHeight + (props.opened ? 0 : (demo.value?.story?.offsetHeight ?? 0)));
}

/* A modified click opens the rules in a new tab, so this tab's rules stay as they are. */
function toRules(event: MouseEvent) {
  if (plainClick(event)) emit('to-rules');
}

let observer: ResizeObserver | undefined;
onMounted(() => {
  observer = new ResizeObserver(measure);
  if (root.value) observer.observe(root.value);
  if (demo.value?.story) observer.observe(demo.value.story);
  measure();
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <div ref="root" class="c-cal-phase-plaque" :class="{ 'is-playing': playing }">
    <PhaseDemo
      ref="demo"
      :caption="caption"
      :sizers="sizers"
      :spoken="spoken"
      :label="label"
      :restart-label="restartLabel"
      :playing="playing"
      :paused="paused"
      :open="opened"
      measurable
      @toggle="emit('toggle')"
      @restart="emit('restart')"
    >
      <template #caption="{ caption: c }">{{ c.text }}</template>
      <template #readout>
        <div class="c-cal-phase-plaque__steps" aria-hidden="true">
          <span class="c-cal-phase-plaque__step-row c-cal-phase-plaque__step-row--sizer">
            <span v-for="row in readout" :key="row.id">{{ row.title }}</span>
          </span>
          <span class="c-cal-phase-plaque__step-row">
            <template v-for="row in readout" :key="row.id">
              <span v-if="row.shown" :class="{ 'is-lit': row.now }">{{ row.title }}</span>
            </template>
          </span>
        </div>
      </template>
      <template #link>
        <TextLink class="c-cal-phase-plaque__to-rules" :to="{ hash: '#rules' }" @click="toRules">{{ t(k('toRules')) }}</TextLink>
      </template>
    </PhaseDemo>
  </div>
</template>

<style>
/* It sits over the lower half of your squad's cards, as the table's frame ends at their middle. */
.c-cal-phase-plaque {
  --pad-x: clamp(1rem, 4vw, 2.5rem);
  --phase-demo-inset: var(--pad-x);
  --phase-demo-caption-size: var(--size-cal-phase-caption);
  --phase-demo-caption-align: center;
  --cut: var(--cal-plate-cut);

  position: relative;
  z-index: var(--z-raised);
  display: flex;
  flex-direction: column;
  max-width: 44rem;
  margin: 0 auto;
  padding: 1rem var(--pad-x);
  text-align: center;
  background: linear-gradient(var(--color-altar-top), var(--color-altar-foot));
  clip-path: polygon(var(--cut) 0, calc(100% - var(--cut)) 0, 100% var(--cut), 100% calc(100% - var(--cut)), calc(100% - var(--cut)) 100%, var(--cut) 100%, 0 calc(100% - var(--cut)), 0 var(--cut));
  box-shadow: var(--shadow-cal-phase-plaque);
}

/* The read-out keeps the height of its longest state, with "Next turn" in, by a sizer row in the same cell. */
.c-cal-phase-plaque__steps {
  display: grid;
  margin: 0.5rem 0 0.75rem;
  font: 600 var(--size-label-s) var(--font-label);
  color: var(--color-ink-faint);
}

.c-cal-phase-plaque__step-row {
  grid-area: 1 / 1;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-content: flex-start;
  gap: 0.3rem 1rem;
}

.c-cal-phase-plaque__step-row--sizer {
  visibility: hidden;
}

.c-cal-phase-plaque__step-row .is-lit {
  color: var(--color-ink);
  text-shadow: var(--glow-cal-phase-step);
}

/* The link keeps its space while hidden, so the plaque does not change height when play starts. */
.c-cal-phase-plaque.is-playing .c-cal-phase-plaque__to-rules {
  visibility: hidden;
}

/* Forced colours drop the lit step's ink and glow, so it takes the system highlight. */
@media (forced-colors: active) {
  .c-cal-phase-plaque__step-row .is-lit {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }
}

@media (max-width: 47.99em) {
  .c-cal-phase-plaque {
    --phase-demo-label-wrap: normal;
  }

  .c-cal-phase-plaque__steps {
    font-size: var(--size-cal-phase-step-phone);
    line-height: 1.4;
  }

  .c-cal-phase-plaque__step-row {
    gap: 0 0.75rem;
  }
}
</style>
