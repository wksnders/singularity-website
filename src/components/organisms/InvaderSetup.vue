<script setup lang="ts">
import { computed, ref } from 'vue';
import UiButton from '@/components/atoms/UiButton.vue';
import CardTray from '@/components/molecules/CardTray.vue';
import InvaderTable from '@/components/molecules/InvaderTable.vue';
import { t } from '@/content';
import { SETUP_TRAYS } from '@/data/invaderPage';
import type { TableGroup, TrayCard } from '@/data/invaderPage';
import { deconstructorCountFor, invaderRules } from '@/site/invader';

const props = defineProps<{ playerCount: number }>();

const k = (key: string, vars?: Record<string, string | number>) => t(`incursion.invader.setup.${key}`, vars);

/* Keyed by the setup records' ids in invader-rules.json. */
const LIGHTS: Record<string, TableGroup[]> = {
  'setup-invader': ['invader'],
  'setup-patches': ['patches'],
  'setup-stage-stacks': ['stage'],
  'setup-deconstructors': ['deconstructors', 'invader'],
  'setup-decks': ['decks'],
  'setup-common-programs': ['common'],
  'setup-difficulty': ['decks'],
  'setup-squads': ['squads'],
};
const TURN_DOWN_STEP = 'setup-deconstructors';
const DIFFICULTY_STEP = 'setup-difficulty';

const steps = invaderRules('setup');
if (import.meta.env.DEV) {
  for (const id of [...Object.keys(LIGHTS), ...Object.keys(SETUP_TRAYS)]) {
    if (!steps.some((row) => row.id === id)) throw new Error(`[invader setup] "${id}" is not a setup rule in invader-rules.json`);
  }
  for (const row of steps) if (!LIGHTS[row.id]) throw new Error(`[invader setup] step "${row.id}" lights nothing on the table`);
}

const index = ref(0);
const last = steps.length - 1;
const step = computed(() => steps[index.value]);
const deconstructors = computed(() => deconstructorCountFor(props.playerCount));
const invaderDown = computed(() => deconstructors.value > 0 && index.value >= steps.findIndex((row) => row.id === TURN_DOWN_STEP));
const spoken = computed(() => `${step.value.title}. ${step.value.body}`);

const caption = (card: TrayCard) => (card.label ? k(`tray.${card.label}`, card.vars) : (card.name ?? ''));
const tray = computed(() => (SETUP_TRAYS[step.value.id] ?? []).map((card) => ({ src: card.src, caption: caption(card) })));

const advice = [
  t('incursion.common.difficulty.recSpoken', { area: k('areas.architech'), effect: t('incursion.common.difficulty.easierSpoken'), advice: t('incursion.common.difficulty.drawOne') }),
  t('incursion.common.difficulty.recSpoken', { area: k('areas.mutation'), effect: t('incursion.common.difficulty.harderSpoken'), advice: t('incursion.common.difficulty.leaveOut') }),
].join(' ');

const ports = ref<HTMLButtonElement[]>([]);

function show(i: number) {
  if (i >= 0 && i <= last) index.value = i;
}

function onKey(event: KeyboardEvent) {
  const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  if (!by) return;
  event.preventDefault();
  show(index.value + by);
  ports.value[index.value]?.focus();
}
</script>

<template>
  <section id="setup" class="c-inv-setup" tabindex="-1" aria-labelledby="setup-title">
    <div class="c-inv-setup__wrap">
      <header class="c-inv-setup__head">
        <h2 id="setup-title" class="c-inv-title">{{ k('heading') }}</h2>
        <p class="c-inv-lede">{{ k('line') }}</p>
      </header>

      <InvaderTable class="c-inv-setup__table" :deconstructors="deconstructors" :invader-down="invaderDown" :lit="LIGHTS[step.id] ?? []" :difficulty="step.id === DIFFICULTY_STEP" />

      <div class="c-inv-setup__nav">
        <UiButton class="c-inv-setup__way" :aria-disabled="index === 0 ? 'true' : undefined" @click="show(index - 1)">{{ k('prev') }}</UiButton>
        <ol class="c-inv-setup__ports" :style="{ '--steps': steps.length }" :aria-label="k('stepsLabel')" @keydown="onKey">
          <li v-for="(s, i) in steps" :key="s.id">
            <button
              ref="ports"
              type="button"
              class="c-inv-setup__port"
              :class="{ 'is-passed': i <= index }"
              :aria-current="i === index ? 'step' : undefined"
              :aria-label="k('step', { n: i + 1, title: s.title })"
              @click="show(i)"
            >
              {{ i + 1 }}
            </button>
          </li>
        </ol>
        <p class="c-inv-setup__count" aria-hidden="true">{{ k('count', { n: index + 1, total: steps.length }) }}</p>
        <UiButton class="c-inv-setup__way" :aria-disabled="index === last ? 'true' : undefined" @click="show(index + 1)">{{ k('next') }}</UiButton>
      </div>

      <div class="c-inv-setup__step">
        <div class="c-inv-setup__bodies">
          <div v-for="(s, i) in steps" :key="s.id" class="c-inv-setup__body" :class="{ 'is-on': i === index }" :inert="i !== index">
            <!-- aria-hidden: the live region below speaks the open step's title and text. -->
            <h3 class="c-inv-setup__title" aria-hidden="true">{{ s.title }}</h3>
            <p class="c-inv-lede" aria-hidden="true">{{ s.body }}</p>
            <p v-if="s.id === DIFFICULTY_STEP" class="l-sr-only">{{ advice }}</p>
          </div>
        </div>
        <p class="l-sr-only" aria-live="polite">{{ spoken }}</p>
        <CardTray :key="step.id" :cards="tray" :label="k('cards')" />
      </div>
    </div>
  </section>
</template>

<style>
.c-inv-setup {
  position: relative;
}

.c-inv-setup__wrap {
  max-width: 75rem;
  margin: 0 auto;
  container-type: inline-size;
}

.c-inv-setup__head {
  display: grid;
  gap: 0.75rem;
  max-width: 49rem;
  padding: 2.5rem 4.5rem 0;
}

.c-inv-setup__table {
  --u: calc(100cqw / 1200);

  margin-top: 1.3rem;
}

.c-inv-setup__nav {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.5rem 0.875rem;
  margin-top: 2.5rem;
}

.c-inv-setup__ports {
  display: flex;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* A socket with its number under it, and a lamp over it that stays lit once its step is reached. */
.c-inv-setup__port {
  --lamp: var(--color-invader-lamp-off);

  display: grid;
  justify-items: center;
  align-content: end;
  min-width: 2.75rem;
  min-height: 3.875rem;
  padding: 0 0 0.45rem;
  border: 0;
  border-radius: var(--radius-s);
  background:
    linear-gradient(var(--lamp) 0 0) 50% 0.375rem / 1.875rem 0.3125rem no-repeat,
    linear-gradient(var(--color-invader-table) 0 0) 50% 1.0625rem / 1.875rem 1.25rem no-repeat;
  font: 700 var(--size-s) / 1 var(--font-display);
  color: var(--color-ink-soft);
  cursor: pointer;
  transition: background-color var(--dur-2);
}

.c-inv-setup__port.is-passed {
  --lamp: var(--color-invader-lamp);
}

.c-inv-setup__port:hover {
  background-color: rgba(var(--rgb-invader-lock), 0.1);
  color: var(--color-ink);
}

.c-inv-setup__port[aria-current='step'] {
  color: var(--color-ink);
  filter: drop-shadow(0 0 0.5rem rgba(var(--rgb-invader-lamp-glow), 0.9));
}

.c-inv-setup__count {
  display: none;
}

.c-inv-setup .c-inv-setup__way {
  min-height: 2.75rem;
  padding-inline: 1rem;
  font-size: var(--size-body-s);
}

.c-inv-setup .c-inv-setup__way[aria-disabled='true'] {
  opacity: 0.35;
  cursor: default;
}

.c-inv-setup__step {
  display: grid;
  grid-template-columns: 27rem minmax(0, 1fr);
  gap: 3rem;
  align-items: start;
  min-height: 17.5rem;
  max-width: 66rem;
  margin: 1.25rem auto 0;
}

/* The steps share one cell, so the column keeps the longest one's height. */
.c-inv-setup__bodies {
  display: grid;
  padding-top: 0.5rem;
}

.c-inv-setup__body {
  grid-area: 1 / 1;
  visibility: hidden;
}

.c-inv-setup__body.is-on {
  visibility: visible;
}

.c-inv-setup__title {
  margin-bottom: 0.625rem;
  font-size: 2rem;
  line-height: 1;
}

@media (max-width: 66em) {
  .c-inv-setup__step {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    padding-inline: 1.5rem;
  }
}

@media (max-width: 47.99em) {
  .c-inv-setup__head {
    padding-inline: 1.5rem;
  }

  .c-inv-setup__nav {
    flex-wrap: wrap;
    padding-inline: 1rem;
  }

  .c-inv-setup__ports {
    order: -1;
    display: grid;
    grid-template-columns: repeat(var(--steps), minmax(2.75rem, 1fr));
    gap: 0;
    width: 100%;
  }

  .c-inv-setup__port {
    width: 100%;
  }

  .c-inv-setup__way {
    flex: 1;
  }

  .c-inv-setup__step {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
    min-height: 0;
  }

  .c-inv-setup__title {
    font-size: 1.625rem;
  }

  /* The cards sit under the text here, so only the open step takes space. */
  .c-inv-setup__body:not(.is-on) {
    display: none;
  }
}

/* Eight ports at the 44px floor need a wider page than this. */
@media (max-width: 24.99em) {
  .c-inv-setup__ports {
    display: none;
  }

  .c-inv-setup__count {
    display: block;
    font-weight: 600;
    font-size: var(--size-body-s);
  }
}

/* Forced colours drop the lamps, so the open step takes the system highlight. */
@media (forced-colors: active) {
  .c-inv-setup__port[aria-current='step'] {
    outline: 3px solid Highlight;
  }
}
</style>
