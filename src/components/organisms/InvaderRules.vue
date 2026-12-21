<script setup lang="ts">
import { ref } from 'vue';
import BinaryStrip from '@/components/atoms/BinaryStrip.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import CardText from '@/components/molecules/CardText.vue';
import FractureBand from '@/components/molecules/FractureBand.vue';
import { useAllOpen } from '@/composables/useAllOpen';
import { prefersReducedMotion, viewHeight } from '@/composables/useMediaQuery';
import { useScrollFrame } from '@/composables/useScrollFrame';
import { useTabs } from '@/composables/useTabs';
import { t } from '@/content';
import { invaderPhaseRules, invaderRules } from '@/site/invader';

const TABS = ['phase', 'term', 'case'] as const;
/** The share of the window's height a phase lights above. */
const LIT_AT = 0.72;

const k = (key: string) => t(`incursion.invader.rules.${key}`);

const { open, tabRef, onKey } = useTabs(TABS, 'phase', { upDown: true });
const phases = invaderPhaseRules();
const cases = invaderRules('case');
const { openIds, allOpen, onToggle, toggleAll } = useAllOpen(() => cases.map((row) => row.id));

const list = ref<HTMLElement | null>(null);
const litTo = ref(0);

useScrollFrame(() => [list.value], () => {
  const rows = [...(list.value?.children ?? [])];
  const line = prefersReducedMotion() ? Infinity : viewHeight() * LIT_AT;
  litTo.value = rows.filter((row) => row.getBoundingClientRect().top < line).length;
});
</script>

<template>
  <section id="rules" class="c-inv-rules" tabindex="-1" aria-labelledby="rules-title">
    <div class="c-inv-rules__scene">
      <FractureBand name="rules" class="c-inv-rules__fracture" />
      <div class="c-inv-rules__text">
        <h2 id="rules-title" class="c-inv-title">{{ k('heading') }}</h2>
        <p class="c-inv-rules__placeholder">{{ t('incursion.common.sharedRules') }}</p>

        <div class="c-inv-rules__bar">
          <div class="c-inv-rules__tabs" role="tablist" :aria-label="k('tabsLabel')">
            <button
              v-for="(tab, i) in TABS"
              :id="`inv-rules-tab-${tab}`"
              :key="tab"
              :ref="tabRef(i)"
              type="button"
              role="tab"
              class="c-inv-rules__tab"
              :aria-selected="open === tab"
              :aria-controls="`inv-rules-${tab}`"
              :tabindex="open === tab ? 0 : -1"
              @click="open = tab"
              @keydown="onKey($event, i)"
            >
              {{ k(`tabs.${tab}`) }}
            </button>
          </div>
          <BinaryStrip class="c-inv-rules__binary" message="join" />
        </div>

        <div v-show="open === 'phase'" id="inv-rules-phase" role="tabpanel" aria-labelledby="inv-rules-tab-phase" tabindex="0" class="c-inv-rules__panel">
          <ol ref="list" class="c-inv-rules__phases">
            <li v-for="(row, i) in phases" :key="row.id" class="c-inv-rules__phase" :class="{ 'is-lit': i < litTo }">
              <span class="c-inv-rules__n" aria-hidden="true">{{ i + 1 }}</span>
              <h3 class="c-inv-rules__name">{{ row.title }}</h3>
              <p class="c-inv-rules__body"><CardText :text="row.body" /></p>
            </li>
          </ol>
        </div>

        <div v-show="open === 'term'" id="inv-rules-term" role="tabpanel" aria-labelledby="inv-rules-tab-term" tabindex="0" class="c-inv-rules__panel">
          <dl class="c-inv-rules__terms">
            <div v-for="row in invaderRules('term')" :key="row.id">
              <dt class="c-inv-rules__name">{{ row.title }}</dt>
              <dd class="c-inv-rules__body"><CardText :text="row.body" /></dd>
            </div>
          </dl>
        </div>

        <div v-show="open === 'case'" id="inv-rules-case" role="tabpanel" aria-labelledby="inv-rules-tab-case" tabindex="0" class="c-inv-rules__panel">
          <div class="c-inv-rules__all">
            <UiButton variant="text" aria-controls="inv-rules-case" @click="toggleAll">
              {{ t(allOpen ? 'incursion.common.collapseAll' : 'incursion.common.expandAll') }}
            </UiButton>
          </div>
          <details v-for="row in cases" :key="row.id" class="c-inv-rules__case" :open="openIds.has(row.id)" @toggle="onToggle(row.id, $event)">
            <summary>{{ row.title }}</summary>
            <p class="c-inv-rules__body"><CardText :text="row.body" /></p>
          </details>
        </div>
      </div>
    </div>
  </section>
</template>

<style>
.c-inv-rules {
  position: relative;
  max-width: 130rem;
  margin: 0 auto;
  padding: 3rem 0 13.75rem;
  container-type: inline-size;
}

/* The fracture starts 40 units below the words' top. */
.c-inv-rules__scene {
  --u: calc(100cqw / 1200);

  position: relative;
  min-height: calc(690 * var(--u));
}

.c-inv-rules__fracture {
  --x: 700;
  --y: 40;
  --zoom: 2.3;
  --band-x: 22;
  --band-y: -140;
  --band: 392;
}

.c-inv-rules__text {
  position: relative;
  width: min(37.5rem, 50cqw);
  margin-left: max(6cqw, 50cqw - 33rem);
}

/* TODO: replace with a link to the rules common to all Incursions once they exist. */
.c-inv-rules__placeholder {
  display: inline-block;
  margin-top: 0.875rem;
  padding: 0.3125rem 0.75rem;
  border: 1px dashed var(--color-line-dashed);
  border-radius: var(--radius-s);
  font-size: 0.875rem;
  font-style: italic;
  color: var(--color-ink-muted);
}

.c-inv-rules__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 1.375rem;
  border-bottom: 1px solid var(--color-line);
}

.c-inv-rules__tabs {
  display: flex;
  gap: 0.25rem;
}

.c-inv-rules__tab {
  position: relative;
  min-height: 2.75rem;
  padding: 0.75rem 1rem;
  border: 0;
  background: none;
  font: 600 var(--size-body-s) / 1 var(--font-label);
  letter-spacing: 0.06em;
  text-align: left;
  text-transform: uppercase;
  color: rgba(var(--rgb-ink), 0.62);
  cursor: pointer;
  transition: color var(--dur-1);
}

.c-inv-rules__tab::after {
  content: '';
  position: absolute;
  inset: auto 0 -1px;
  height: 2px;
  background: transparent;
  transition: background var(--dur-1);
}

.c-inv-rules__tab:is(:hover, [aria-selected='true']) {
  color: var(--color-ink);
}

.c-inv-rules__tab:hover::after {
  background: rgba(var(--rgb-invader-light), 0.5);
}

.c-inv-rules__tab[aria-selected='true']::after {
  background: var(--color-invader-light);
}

.c-inv-rules__binary {
  --binary-cells: 4;

  flex: none;
  font-size: 0.5625rem;
  line-height: 1.5;
}

.c-inv-rules__panel {
  padding-top: 1.375rem;
}

.c-inv-rules__panel:focus-visible {
  outline: 2px solid var(--color-ink);
  outline-offset: 0.5rem;
}

.c-inv-rules__name {
  font: 700 1.375rem / 1 var(--font-display);
  color: var(--color-ink);
}

.c-inv-rules__body {
  margin: 0.375rem 0 0;
  font-size: var(--size-body-s);
  line-height: 1.5;
  color: var(--color-ink-muted);
}

.c-inv-rules__phases,
.c-inv-rules__terms {
  display: grid;
  gap: 1.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* Each phase is a node on a strand, which lights as far as the reader has come. */
.c-inv-rules__phase {
  position: relative;
  min-height: 2.375rem;
  padding: 0.4375rem 0 0 3.375rem;
}

.c-inv-rules__phase::before {
  content: '';
  position: absolute;
  left: 1.0625rem;
  top: 2.25rem;
  bottom: -1.25rem;
  border-left: 2px dotted rgba(var(--rgb-invader-projection), 0.4);
  transition: border-color var(--dur-2);
}

.c-inv-rules__phase:last-child::before {
  display: none;
}

.c-inv-rules__n {
  position: absolute;
  left: 0;
  top: 0;
  display: grid;
  place-items: center;
  width: 2.25rem;
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--color-invader-figure-ground);
  box-shadow: inset 0 0 0 2px var(--color-invader-node), 0 0 0.75rem rgba(var(--rgb-invader-node), 0.45);
  font: 700 1.1875rem / 1 var(--font-display);
  color: var(--color-ink);
  transition: background var(--dur-2), box-shadow var(--dur-2);
}

.c-inv-rules__phase.is-lit::before {
  border-left-color: rgba(var(--rgb-invader-lock), 0.75);
}

.c-inv-rules__phase.is-lit .c-inv-rules__n {
  background: var(--color-invader-tag);
  box-shadow: inset 0 0 0 2px var(--color-invader-lock), 0 0 0.875rem rgba(var(--rgb-invader-lamp-glow), 0.7);
}

.c-inv-rules__phase.is-lit .c-inv-rules__name,
.c-inv-rules__terms .c-inv-rules__name {
  color: var(--color-invader-blush);
}

.c-inv-rules__terms > div {
  padding-left: 1rem;
  border-left: 2px solid rgba(var(--rgb-invader-light), 0.45);
}

.c-inv-rules__all {
  display: flex;
  justify-content: flex-end;
  margin-top: -0.75rem;
}

.c-inv-rules__case {
  border-bottom: 1px solid var(--color-line);
}

.c-inv-rules__case summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-height: 2.75rem;
  padding: 0.75rem 0.125rem;
  font: 700 1.1875rem / 1.2 var(--font-display);
  color: var(--color-ink);
  list-style: none;
  cursor: pointer;
}

.c-inv-rules__case summary::-webkit-details-marker {
  display: none;
}

.c-inv-rules__case summary::after {
  content: '+' / '';
  font: 600 1.25rem / 1 var(--font-body);
  color: rgba(var(--rgb-ink), 0.55);
}

.c-inv-rules__case[open] summary::after {
  content: '–' / '';
}

.c-inv-rules__case summary:hover,
.c-inv-rules__case[open] summary {
  color: var(--color-invader-blush);
}

.c-inv-rules__case[open] {
  padding-left: 0.875rem;
  box-shadow: inset 2px 0 0 var(--color-invader-light);
}

.c-inv-rules__case .c-inv-rules__body {
  margin: 0 0 0.875rem;
}

@media (max-width: 47.99em) {
  .c-inv-rules {
    padding: 1.875rem 0;
  }

  .c-inv-rules__scene {
    min-height: 0;
  }

  .c-inv-rules__text {
    width: auto;
    margin: 1.375rem var(--gutter) 0;
  }

  .c-inv-rules__tabs {
    width: 100%;
    justify-content: space-between;
  }

  .c-inv-rules__tab {
    padding-inline: 0.5rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-inv-rules__phase::before,
  .c-inv-rules__n {
    transition: none;
  }
}

@media (forced-colors: active) {
  .c-inv-rules__tab[aria-selected='true']::after {
    background: Highlight;
  }

  .c-inv-rules__n {
    border: 1px solid CanvasText;
  }

  .c-inv-rules__phase.is-lit .c-inv-rules__n {
    border: 2px solid Highlight;
  }
}
</style>
