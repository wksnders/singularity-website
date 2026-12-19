<script setup lang="ts">
import { computed, nextTick } from 'vue';
import CountingHand from '@/components/atoms/CountingHand.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import CalebrenaBand from '@/components/molecules/CalebrenaBand.vue';
import CardText from '@/components/molecules/CardText.vue';
import IncursionHead from '@/components/molecules/IncursionHead.vue';
import { useAllOpen } from '@/composables/useAllOpen';
import { useTabs } from '@/composables/useTabs';
import { t } from '@/content';
import { CALEBRENA_PHASES, calebrenaRules } from '@/site/calebrena';
import type { CalebrenaPhase } from '@/site/calebrena';
import { afterGlide } from '@/site/glide';

const TABS = ['phase', 'term', 'hand', 'case'] as const;

const phase = defineModel<CalebrenaPhase>('phase', { required: true });

const { open, tabRef, onKey } = useTabs(TABS, 'phase', { upDown: true });
const steps = computed(() => calebrenaRules('phase').filter((row) => row.phase === phase.value));
const note = computed(() => calebrenaRules('note').find((row) => row.phase === phase.value));
const cases = computed(() => calebrenaRules('case'));
const { openIds, allOpen, onToggle, toggleAll } = useAllOpen(() => cases.value.map((row) => row.id));

const phaseEls: HTMLElement[] = [];

/** Focus moves to the phase button once the calling link's glide has landed, as landing focuses the section; a glide the reader interrupts leaves focus alone. */
async function showPhase(to: CalebrenaPhase) {
  open.value = 'phase';
  phase.value = to;
  await nextTick();
  if (await afterGlide()) phaseEls[CALEBRENA_PHASES.indexOf(to)]?.focus({ preventScroll: true });
}

defineExpose({ showPhase });
</script>

<template>
  <CalebrenaBand id="rules" labelledby="rules-title" ground="lattice" cube>
    <IncursionHead heading-id="rules-title" :heading="t('incursion.calebrena.rules.heading')">
      <p class="c-cal-rules__placeholder">{{ t('incursion.common.sharedRules') }}</p>
    </IncursionHead>

    <div class="c-cal-rules">
      <div class="c-cal-rules__tabs" role="tablist" :style="{ '--tab-columns': TABS.length / 2 }" :aria-label="t('incursion.calebrena.rules.tabsLabel')">
        <button
          v-for="(tab, i) in TABS"
          :id="`cal-rules-tab-${tab}`"
          :key="tab"
          :ref="tabRef(i)"
          type="button"
          role="tab"
          class="c-cal-rules__tab"
          :aria-selected="open === tab"
          :aria-controls="`cal-rules-${tab}`"
          :tabindex="open === tab ? 0 : -1"
          @click="open = tab"
          @keydown="onKey($event, i)"
        >
          {{ t(`incursion.calebrena.rules.tabs.${tab}`) }}
        </button>
      </div>

      <div v-show="open === 'phase'" id="cal-rules-phase" role="tabpanel" aria-labelledby="cal-rules-tab-phase" tabindex="0" class="c-cal-rules__panel">
        <div class="c-cal-rules__phases" role="group" :style="{ '--phases': CALEBRENA_PHASES.length }" :aria-label="t('incursion.calebrena.rules.phasesLabel')">
          <button
            v-for="(p, i) in CALEBRENA_PHASES"
            :key="p"
            :ref="(el) => (phaseEls[i] = el as HTMLElement)"
            type="button"
            class="c-cal-rules__phase"
            :aria-current="phase === p ? 'true' : undefined"
            @click="phase = p"
          >
            {{ t(`incursion.calebrena.rules.phases.${p}`) }}
          </button>
        </div>
        <ol class="c-cal-rules__path">
          <li v-for="(row, i) in steps" :key="row.id" class="c-cal-rules__step">
            <CountingHand :n="i + 1" class="c-cal-rules__count" />
            <div>
              <h3 class="c-cal-rules__title">{{ row.title }}</h3>
              <p class="c-cal-rules__body"><CardText :text="row.body" /></p>
            </div>
          </li>
        </ol>
        <p v-if="note" class="c-cal-rules__note"><CardText :text="note.body" /></p>
      </div>

      <div v-for="tab in (['term', 'hand'] as const)" v-show="open === tab" :id="`cal-rules-${tab}`" :key="tab" role="tabpanel" :aria-labelledby="`cal-rules-tab-${tab}`" tabindex="0" class="c-cal-rules__panel">
        <dl class="c-cal-rules__rows">
          <div v-for="row in calebrenaRules(tab)" :key="row.id" class="c-cal-rules__row">
            <dt>{{ row.title }}</dt>
            <dd><CardText :text="row.body" /></dd>
          </div>
        </dl>
      </div>

      <div v-show="open === 'case'" id="cal-rules-case" role="tabpanel" aria-labelledby="cal-rules-tab-case" tabindex="0" class="c-cal-rules__panel">
        <div class="c-cal-rules__all">
          <UiButton variant="text" aria-controls="cal-rules-case" @click="toggleAll">
            {{ t(allOpen ? 'incursion.common.collapseAll' : 'incursion.common.expandAll') }}
          </UiButton>
        </div>
        <details v-for="row in cases" :key="row.id" class="c-cal-rules__case" :open="openIds.has(row.id)" @toggle="onToggle(row.id, $event)">
          <summary>
            <span class="c-cal-rules__mark">
              <CountingHand :n="0" class="c-cal-rules__shut" />
              <CountingHand :n="5" class="c-cal-rules__open" />
            </span>
            {{ row.title }}
          </summary>
          <p><CardText :text="row.body" /></p>
        </details>
      </div>
    </div>
  </CalebrenaBand>
</template>

<style>
/* TODO: replace with a link to the rules common to all Incursions once they exist. */
.c-cal-rules__placeholder {
  display: inline-block;
  padding: 0.3rem 0.75rem;
  border: 1px dashed var(--color-line-dashed);
  border-radius: var(--radius-s);
  font-size: var(--size-body-s);
  font-style: italic;
  color: var(--color-ink-muted);
}

.c-cal-rules {
  max-width: 52rem;
  margin: 0 auto;
}

.c-cal-rules__tabs {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-1) var(--space-7);
  margin-bottom: var(--space-8);
  border-bottom: 1px solid var(--color-line);
}

.c-cal-rules__tab {
  position: relative;
  min-height: 2.75rem;
  padding: var(--space-2) 0;
  border: 0;
  background: none;
  font: 600 var(--size-body) var(--font-body);
  color: var(--color-ink-muted);
  cursor: pointer;
}

/* The open tab's underline sits on this layer, which leaves the tab's own box-shadow to the site's focus ring. */
.c-cal-rules__tab::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.c-cal-rules__tab:hover {
  color: var(--color-ink);
}

.c-cal-rules__tab[aria-selected='true'] {
  color: var(--color-ink);
}

.c-cal-rules__tab[aria-selected='true']::after {
  box-shadow:
    inset 0 -2px 0 var(--color-threat),
    0 6px 12px -8px rgba(var(--rgb-threat), 0.9);
}

.c-cal-rules__panel:focus-visible {
  outline: 2px solid var(--color-ink);
  outline-offset: 0.5rem;
}

.c-cal-rules__phases {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  width: fit-content;
  max-width: 100%;
  margin: 0 auto var(--space-7);
  padding: var(--space-1);
  border-radius: var(--radius-l);
  background: var(--color-surface);
  box-shadow: inset 0 0 0 1px var(--color-line);
}

.c-cal-rules__phase {
  min-height: 2.75rem;
  padding: 0.55rem var(--space-4);
  border: 0;
  border-radius: var(--radius-pill);
  background: none;
  font: 600 var(--size-label-m) var(--font-body);
  color: var(--color-ink-muted);
  cursor: pointer;
  transition:
    background var(--dur-2),
    color var(--dur-2);
}

.c-cal-rules__phase[aria-current='true'] {
  background: var(--color-ink);
  color: var(--color-bg);
}

.c-cal-rules__path {
  position: relative;
  display: grid;
  gap: var(--space-6);
  margin: 0;
  padding: 0;
  list-style: none;
}

.c-cal-rules__path::before {
  content: '';
  position: absolute;
  left: 3.6rem;
  top: 0.6rem;
  bottom: 0.6rem;
  width: 1px;
  background: var(--color-line-strong);
}

.c-cal-rules__step {
  position: relative;
  display: grid;
  grid-template-columns: 3rem 1fr;
  gap: 1.6rem;
}

.c-cal-rules__step::after {
  content: '';
  position: absolute;
  left: calc(3.6rem - 3px);
  top: 0.55rem;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-threat-text);
  box-shadow: 0 0 0.6rem rgba(var(--rgb-threat), 1);
}

.c-cal-rules__count {
  justify-self: end;
  margin-top: -0.35rem;
  font-size: var(--size-body);
  line-height: 1;
}

.c-cal-rules__title,
.c-cal-rules__row dt {
  font: 600 var(--size-body-l) var(--font-body);
}

.c-cal-rules__body,
.c-cal-rules__row dd {
  margin: 0.2rem 0 0;
  color: var(--color-ink-muted);
}

.c-cal-rules__note {
  margin-top: var(--space-7);
  font-style: italic;
  text-align: center;
  color: var(--color-ink-muted);
}

.c-cal-rules__rows {
  display: grid;
  margin: 0;
}

.c-cal-rules__row {
  display: grid;
  grid-template-columns: 12rem 1fr;
  gap: var(--space-6);
  padding-block: 1.1rem;
  border-bottom: 1px solid var(--color-line);
}

.c-cal-rules__all {
  display: flex;
  justify-content: flex-end;
  margin: calc(-1 * var(--space-4)) 0 var(--space-1);
}

.c-cal-rules__case {
  border-bottom: 1px solid var(--color-line);
}

.c-cal-rules__case summary {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  min-height: 3.25rem;
  padding: 0.6rem 0;
  font-weight: 600;
  list-style: none;
  cursor: pointer;
}

.c-cal-rules__case summary::-webkit-details-marker {
  display: none;
}

.c-cal-rules__case p {
  margin: 0 0 1.1rem 2.6rem;
  color: var(--color-ink-muted);
}

.c-cal-rules__mark {
  display: grid;
  flex: none;
  justify-items: center;
  width: 1.7rem;
  font-size: 0.95rem;
}

.c-cal-rules__mark .c-count {
  grid-area: 1 / 1;
  transition:
    opacity var(--dur-2),
    filter var(--dur-2);
}

.c-cal-rules__shut {
  opacity: 0.6;
  filter: none;
}

.c-cal-rules__open {
  opacity: 0;
}

.c-cal-rules__case summary:hover .c-cal-rules__shut {
  opacity: 1;
}

.c-cal-rules__case[open] .c-cal-rules__shut {
  opacity: 0;
}

.c-cal-rules__case[open] .c-cal-rules__open {
  opacity: 1;
}

@media (max-width: 47.99em) {
  .c-cal-rules__row {
    grid-template-columns: 1fr;
    gap: var(--space-1);
  }

  .c-cal-rules__path::before {
    left: 2.2rem;
  }

  .c-cal-rules__step {
    grid-template-columns: 1.5rem 1fr;
    gap: 1.4rem;
  }

  .c-cal-rules__step::after {
    left: calc(2.2rem - 3px);
  }

  .c-cal-rules__tabs {
    display: grid;
    grid-template-columns: repeat(var(--tab-columns), minmax(0, 1fr));
    gap: 0;
  }

  .c-cal-rules__tab {
    width: 100%;
  }

  .c-cal-rules__phases {
    display: grid;
    grid-template-columns: repeat(var(--phases), minmax(0, 1fr));
    width: 100%;
  }

  .c-cal-rules__phase {
    padding-inline: 0;
    font-size: var(--size-label-s);
    line-height: 1.15;
    text-wrap: balance;
    overflow-wrap: anywhere;
    hyphens: auto;
  }
}

/* Forced colours drop box-shadows and flatten fills, so the open tab and the chosen phase take the system highlight. */
@media (forced-colors: active) {
  .c-cal-rules__tab[aria-selected='true'] {
    forced-color-adjust: none;
    color: CanvasText;
    box-shadow: inset 0 -0.1875rem 0 Highlight;
  }

  .c-cal-rules__phase[aria-current='true'] {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }
}
</style>
