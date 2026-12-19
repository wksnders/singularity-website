<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import CountingHand from '@/components/atoms/CountingHand.vue';
import TextLink from '@/components/atoms/TextLink.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import CalebrenaBand from '@/components/molecules/CalebrenaBand.vue';
import CalebrenaTable from '@/components/molecules/CalebrenaTable.vue';
import { useSeen } from '@/composables/useSeen';
import { t } from '@/content';
import { calebrena } from '@/data/universe';
import { calebrenaRules, elOf } from '@/site/calebrena';

const props = defineProps<{ players: number }>();

/* Keyed by the setup records' ids in calebrena-rules.json. */
const LIGHTS: Record<string, string[]> = {
  'setup-place-calebrena': ['calebrena', 'tokens'],
  'setup-shuffle-stacks': ['hand', 'disassembly', 'evocation', 'cataclysm'],
  'setup-turn-two': ['disassembly', 'evocation'],
  'setup-malfactor-stack': ['jab'],
  'setup-difficulty': ['architech', 'mutation'],
};
const FIRST_STEP = 'setup-place-calebrena';
const DIFFICULTY_STEP = 'setup-difficulty';

const steps = computed(() => calebrenaRules('setup'));
const index = ref(0);
const armed = ref(false);
const step = computed(() => steps.value[index.value]);
const last = computed(() => steps.value.length - 1);

const tokens = computed(() => props.players * calebrena.bastionPerPlayer);
const countLine = computed(() => t(props.players === 1 ? 'incursion.calebrena.setup.countOne' : 'incursion.calebrena.setup.countMany', { players: props.players, tokens: tokens.value }));
const advice = computed(() => [
  t('incursion.common.difficulty.recSpoken', { area: t('incursion.calebrena.setup.areas.architech'), effect: t('incursion.common.difficulty.easierSpoken'), advice: t('incursion.common.difficulty.drawOne') }),
  t('incursion.common.difficulty.recSpoken', { area: t('incursion.calebrena.setup.areas.mutation'), effect: t('incursion.common.difficulty.harderSpoken'), advice: t('incursion.common.difficulty.leaveOut') }),
].join(' '));

/* Filled from the start, so a reader hears a step when it changes and not when the section scrolls into view. */
const spoken = computed(() => {
  if (!step.value) return '';
  return [step.value.title, step.value.body, step.value.id === FIRST_STEP ? countLine.value : ''].filter(Boolean).join(' ');
});

function show(i: number) {
  if (i < 0 || i > last.value) return;
  armed.value = true;
  index.value = i;
}

const layout = ref<HTMLElement | null>(null);
const text = ref<HTMLElement | null>(null);
const bodies = ref<HTMLElement | null>(null);
const nav = ref<HTMLElement | null>(null);
const table = ref<ComponentPublicInstance | null>(null);
const navFits = ref(false);

useSeen(bodies, () => (armed.value = true), 0.9);

/* Back and Next hide once the step column, with them, would end below the table's foot. */
async function fitNav() {
  navFits.value = true;
  await nextTick();
  const navBox = nav.value?.getBoundingClientRect();
  const tableBox = elOf(table.value)?.getBoundingClientRect();
  const textBox = text.value?.getBoundingClientRect();
  const stacked = Boolean(textBox && tableBox && textBox.top >= tableBox.bottom - 1);
  navFits.value = Boolean(navBox && tableBox && !stacked && navBox.bottom <= tableBox.bottom + 1);
}

let resize: ResizeObserver | undefined;
let lastWidth = 0;

onMounted(() => {
  resize = new ResizeObserver(([entry]) => {
    const w = Math.round(entry.contentRect.width);
    if (w === lastWidth) return;
    lastWidth = w;
    void fitNav();
  });
  if (layout.value) resize.observe(layout.value);
  document.fonts?.ready.then(fitNav);
});

onBeforeUnmount(() => resize?.disconnect());
</script>

<template>
  <CalebrenaBand id="setup" labelledby="setup-title" cube>
    <div ref="layout" class="c-cal-setup">
      <CalebrenaTable
        ref="table"
        :players="players"
        :lit="LIGHTS[step?.id ?? ''] ?? []"
        :armed="armed"
        :difficulty="step?.id === DIFFICULTY_STEP"
        :text="() => text"
      />

      <div ref="text" class="c-cal-setup__text">
        <h2 id="setup-title" class="c-cal-setup__title">{{ t('incursion.calebrena.setup.heading') }}</h2>
        <p class="c-cal-setup__line">{{ t('incursion.calebrena.setup.line') }}</p>

        <ol class="c-cal-setup__tabs" :aria-label="t('incursion.calebrena.setup.stepsLabel')">
          <li v-for="(s, i) in steps" :key="s.id">
            <button
              type="button"
              class="c-cal-setup__tab"
              :aria-current="i === index ? 'step' : undefined"
              :aria-label="t('incursion.calebrena.setup.step', { n: i + 1, title: s.title })"
              @click="show(i)"
            >
              <CountingHand :n="i + 1" />
            </button>
          </li>
        </ol>

        <div ref="bodies" class="c-cal-setup__bodies">
          <div v-for="(s, i) in steps" :key="s.id" class="c-cal-setup__body" :class="{ 'is-on': i === index }" :inert="i !== index">
            <!-- aria-hidden: the live region below speaks the open step's title and text. -->
            <h3 class="c-cal-setup__step" aria-hidden="true">{{ s.title }}</h3>
            <p class="c-cal-setup__copy">
              <span aria-hidden="true">{{ s.id === FIRST_STEP ? `${s.body} ${countLine}` : s.body }}</span> <TextLink v-if="s.id === FIRST_STEP" class="c-cal-setup__back" :to="{ hash: '#bastion' }">{{ t('incursion.calebrena.setup.toBastion') }}</TextLink>
              <span v-if="s.id === DIFFICULTY_STEP" class="l-sr-only">{{ advice }}</span>
            </p>
          </div>
        </div>
        <p class="l-sr-only" aria-live="polite">{{ spoken }}</p>

        <div v-show="navFits" ref="nav" class="c-cal-setup__nav">
          <UiButton :aria-disabled="index === 0 ? 'true' : undefined" @click="show(index - 1)">{{ t('incursion.calebrena.setup.prev') }}</UiButton>
          <UiButton variant="primary" :aria-disabled="index === last ? 'true' : undefined" @click="show(index + 1)">{{ t('incursion.calebrena.setup.next') }}</UiButton>
        </div>
      </div>
    </div>
  </CalebrenaBand>
</template>

<style>
.c-cal-setup {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(2rem, 5vw, 4.5rem);
  align-items: center;
}

.c-cal-setup__title {
  font-size: clamp(2.5rem, 5.4vw, 4rem);
  line-height: 1;
  letter-spacing: -0.01em;
  text-wrap: balance;
}

.c-cal-setup__line {
  margin-top: var(--space-4);
  font-size: var(--size-body-2xl);
  color: var(--color-ink-muted);
}

.c-cal-setup__tabs {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.35rem;
  margin: var(--space-8) 0 var(--space-6);
  padding: 0;
  list-style: none;
}

.c-cal-setup__tab {
  display: grid;
  place-items: center;
  width: 100%;
  min-height: 3.25rem;
  border: 0;
  background: var(--color-surface);
  clip-path: polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%, 0 8px);
  box-shadow: inset 0 2px 6px rgba(var(--rgb-shade), 0.6);
  color: var(--color-ink-muted);
  font-size: 1.05rem;
  cursor: pointer;
  transition:
    background var(--dur-2),
    color var(--dur-2);
}

/* The clip-path would cut an outline, so focus shows inside the tab. */
.c-cal-setup__tab:focus-visible {
  outline: 2px solid var(--color-ink);
  outline-offset: -4px;
}

.c-cal-setup__tab .c-count {
  opacity: 0.7;
  filter: none;
  transition: opacity var(--dur-2);
}

.c-cal-setup__tab[aria-current='step'] {
  background: linear-gradient(var(--color-altar-lit-top), var(--color-altar-lit-foot));
  color: var(--color-ink);
  box-shadow:
    inset 0 -2px 0 var(--color-threat),
    inset 0 -8px 12px -6px rgba(var(--rgb-threat), 0.8);
}

.c-cal-setup__tab[aria-current='step'] .c-count {
  opacity: 1;
  filter: drop-shadow(0 0 0.35em rgba(var(--rgb-threat), 0.7));
}

/* The steps share one cell, so the column keeps the longest one's height. */
.c-cal-setup__bodies {
  display: grid;
}

.c-cal-setup__body {
  grid-area: 1 / 1;
  visibility: hidden;
}

.c-cal-setup__body.is-on {
  visibility: visible;
}

.c-cal-setup__step {
  font-size: 1.75rem;
}

.c-cal-setup__copy {
  margin-top: 0.6rem;
  font-size: var(--size-body-l);
  color: var(--color-ink-muted);
}

.c-cal-setup__copy .c-cal-setup__back {
  min-height: 0;
}

/* Its hit area is the 44px floor, though it sits in a line of text. */
.c-cal-setup__back::after {
  content: '';
  position: absolute;
  inset: 50% 0 auto;
  height: 2.75rem;
  translate: 0 -50%;
}

.c-cal-setup__back {
  position: relative;
}

.c-cal-setup__nav {
  display: flex;
  gap: var(--space-3);
  margin-top: var(--space-6);
}

.c-cal-setup__nav [aria-disabled='true'] {
  opacity: 0.35;
  cursor: default;
}

@media (max-width: 47.99em) {
  .c-cal-setup {
    grid-template-columns: 1fr;
  }

  .c-cal-setup .c-cal-table {
    width: calc(100% - 2 * var(--inset));
    max-width: 26rem;
    margin-inline: auto;
  }

  .c-cal-setup__tabs {
    gap: 0.3rem;
  }
}

/* Forced colours flatten the open step's lit fill into the page, so it takes the system highlight. */
@media (forced-colors: active) {
  .c-cal-setup__tab[aria-current='step'] {
    forced-color-adjust: none;
    background: Highlight;
  }
}
</style>
