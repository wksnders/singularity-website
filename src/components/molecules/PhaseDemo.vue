<script lang="ts">
/** `story` is the box holding the caption box and the read-out. */
export interface PhaseDemoExposed {
  story: HTMLElement | null;
  /** With preventScroll, so it doesn't fight the stage scrolling into view. */
  focusToggle: () => void;
}
</script>

<script setup lang="ts" generic="C extends { key: string }">
import { nextTick, ref } from 'vue';
import UiButton from '@/components/atoms/UiButton.vue';

/* No root of its own: its parts are children of the demo's plaque, which lays them out. */
defineOptions({ inheritAttrs: false });

defineProps<{
  caption: C | null;
  /** Every caption as it can read, laid out invisibly so the caption box keeps the height of the tallest. */
  sizers: C[];
  spoken: string;
  label: string;
  restartLabel: string;
  playing: boolean;
  /** Under way and not playing, the one state that offers Restart. */
  paused: boolean;
  /** Until Play is first pressed, the caption box and read-out are not shown. */
  open: boolean;
  /** Before the first Play they are then laid out out of flow and unseen, so the plaque can measure them, instead of display: none. */
  measurable?: boolean;
  fading?: boolean;
}>();

const emit = defineEmits<{ toggle: []; restart: [] }>();

defineSlots<{
  caption(props: { caption: C; sizer: boolean }): unknown;
  readout?(): unknown;
  link?(): unknown;
}>();

const story = ref<HTMLElement | null>(null);
const toggleBtn = ref<InstanceType<typeof UiButton> | null>(null);
const focusToggle = () => (toggleBtn.value?.$el as HTMLElement | undefined)?.focus({ preventScroll: true });
/* Exposed refs reach the parent unwrapped, as PhaseDemoExposed describes. */
defineExpose({ story, focusToggle });

/* Restart unmounts when pressed, so focus moves to the toggle beside it. */
async function restart() {
  emit('restart');
  await nextTick();
  focusToggle();
}
</script>

<template>
  <span class="l-sr-only" aria-live="polite">{{ spoken }}</span>
  <div ref="story" class="c-phase-demo__story" :class="{ 'is-waiting': !open, 'is-measurable': measurable }">
    <div class="c-phase-demo__captions" aria-hidden="true">
      <p v-for="s in sizers" :key="s.key" class="c-phase-demo__caption c-phase-demo__caption--sizer"><slot name="caption" :caption="s" :sizer="true" /></p>
      <p v-if="caption" :key="caption.key" class="c-phase-demo__caption" :class="{ 'is-fading': fading }"><slot name="caption" :caption="caption" :sizer="false" /></p>
    </div>
    <slot name="readout" />
  </div>
  <div class="c-phase-demo__controls">
    <div class="c-phase-demo__buttons">
      <UiButton ref="toggleBtn" class="c-phase-demo__button" @click="emit('toggle')">
        <span class="c-phase-demo__glyph" aria-hidden="true">{{ playing ? '❚❚' : '▶\uFE0E' }}</span>
        {{ label }}
      </UiButton>
      <UiButton v-if="paused" variant="text" class="c-phase-demo__button" @click="restart">
        <span class="c-phase-demo__glyph" aria-hidden="true">↺</span>
        {{ restartLabel }}
      </UiButton>
    </div>
    <slot name="link" />
  </div>
</template>

<style>
/* A plaque tunes these parts by --phase-demo-caption-size, --phase-demo-caption-align, --phase-demo-label-wrap and --phase-demo-inset (its side padding), and lays them out itself, as the story box is display: contents. */
.c-phase-demo__story {
  display: contents;
}

.c-phase-demo__story.is-waiting {
  display: none;
}

/* Laid out as the plaque would lay out its two parts, so its height is theirs; it needs a positioned plaque. */
.c-phase-demo__story.is-waiting.is-measurable {
  position: absolute;
  top: 0;
  left: var(--phase-demo-inset, 0);
  right: var(--phase-demo-inset, 0);
  display: flex;
  flex-direction: column;
  visibility: hidden;
}

.c-phase-demo__captions {
  display: grid;
}

.c-phase-demo__caption {
  grid-area: 1 / 1;
  align-self: var(--phase-demo-caption-align, stretch);
  font-size: var(--phase-demo-caption-size, var(--size-body-2xl));
  line-height: 1.45;
  text-align: center;
  text-wrap: balance;
  color: var(--color-ink);
  transition: opacity var(--dur-4);
}

@starting-style {
  .c-phase-demo__caption {
    opacity: 0;
  }
}

.c-phase-demo__caption--sizer {
  visibility: hidden;
}

.c-phase-demo__caption.is-fading {
  opacity: 0;
}

.c-phase-demo__controls {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
}

.c-phase-demo__buttons {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: var(--space-2) var(--space-5);
}

.c-phase-demo__buttons .c-phase-demo__button {
  text-align: center;
  white-space: var(--phase-demo-label-wrap, nowrap);
}

.c-phase-demo__glyph {
  margin-right: 0.55rem;
  font-size: 0.8em;
}
</style>
