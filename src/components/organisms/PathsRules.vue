<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import UiButton from '@/components/atoms/UiButton.vue';
import PathsHead from '@/components/molecules/PathsHead.vue';
import PathsRite from '@/components/molecules/PathsRite.vue';
import { t } from '@/content';
import { ROMAN, pathsRules } from '@/site/paths';
import type { PathsRule } from '@/site/paths';

defineProps<{ mark: string }>();

const TABS = ['phase', 'term', 'case'] as const;
type Tab = (typeof TABS)[number];

const open = ref<Tab>('phase');
const rows = computed(() => Object.fromEntries(TABS.map((tab) => [tab, pathsRules(tab)])) as Record<Tab, PathsRule[]>);

const tabEls: HTMLButtonElement[] = [];

/* Which special cases are open, kept in step with each <details> so one control can open or close them all. */
const openCases = ref(new Set<string>());
const allOpen = computed(() => rows.value.case.every((row) => openCases.value.has(row.id)));

function onCase(id: string, event: Event) {
  const next = new Set(openCases.value);
  if ((event.target as HTMLDetailsElement).open) next.add(id);
  else next.delete(id);
  openCases.value = next;
}

function toggleCases() {
  openCases.value = allOpen.value ? new Set() : new Set(rows.value.case.map((row) => row.id));
}

async function onKey(event: KeyboardEvent, i: number) {
  const moves: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 };
  if (!(event.key in moves)) return;
  event.preventDefault();
  const next = (moves[event.key] + TABS.length) % TABS.length;
  open.value = TABS[next];
  await nextTick();
  tabEls[next]?.focus();
}
</script>

<template>
  <section id="rules" class="l-band--alt c-paths-rules" tabindex="-1" aria-labelledby="rules-title">
    <PathsRite :mark="mark" :left="0.55" />
    <div class="l-wrap">
      <PathsHead heading-id="rules-title" :heading="t('incursion.paths.rules.heading')">
        <p class="c-paths-rules__placeholder">{{ t('incursion.paths.rules.placeholder') }}</p>
      </PathsHead>

      <div class="c-paths-rules__body">
        <div class="c-paths-rules__tabs" role="tablist" :aria-label="t('incursion.paths.rules.tabsLabel')">
          <button
            v-for="(tab, i) in TABS"
            :id="`paths-rules-tab-${tab}`"
            :key="tab"
            :ref="(el) => (tabEls[i] = el as HTMLButtonElement)"
            type="button"
            role="tab"
            class="c-paths-rules__tab"
            :aria-selected="open === tab"
            :aria-controls="`paths-rules-${tab}`"
            :tabindex="open === tab ? 0 : -1"
            @click="open = tab"
            @keydown="onKey($event, i)"
          >
            {{ t(`incursion.paths.rules.tabs.${tab}`) }}
          </button>
        </div>

        <div
          v-for="tab in TABS"
          v-show="open === tab"
          :id="`paths-rules-${tab}`"
          :key="tab"
          role="tabpanel"
          :aria-labelledby="`paths-rules-tab-${tab}`"
          tabindex="0"
          class="c-paths-rules__panel"
        >
          <div v-if="tab === 'case'" class="c-paths-rules__cases">
            <UiButton variant="text" class="c-paths-rules__expand" aria-controls="paths-rules-case" @click="toggleCases">
              {{ t(allOpen ? 'incursion.paths.rules.collapseAll' : 'incursion.paths.rules.expandAll') }}
            </UiButton>
            <details v-for="row in rows[tab]" :key="row.id" class="c-paths-rules__case" :open="openCases.has(row.id)" @toggle="onCase(row.id, $event)">
              <summary>{{ row.title }}</summary>
              <p>{{ row.body }}</p>
            </details>
          </div>

          <dl v-else class="c-paths-rules__rows" :class="{ 'c-paths-rules__rows--path': tab === 'phase' }">
            <div v-for="(row, i) in rows[tab]" :key="row.id" class="c-paths-rules__row">
              <dt>
                <span v-if="tab === 'phase'" class="c-paths-rules__num" aria-hidden="true">{{ ROMAN[i] }}</span>
                {{ row.title }}
              </dt>
              <dd>{{ row.body }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  </section>
</template>

<style>
/* Raised so the prophecy's circle, which reaches up out of its own band, passes under this band rather than over it. */
.c-paths-rules {
  position: relative;
  z-index: var(--z-raised);
  padding-bottom: var(--band-y);
}

/* TODO: replace with a link to the rules common to all Incursions once they exist. It ships only by the owner's one-off exception; dashed so nobody mistakes it for finished copy. */
.c-paths-rules__placeholder {
  display: inline-block;
  padding: 0.3rem 0.75rem;
  border: 1px dashed var(--color-line-dashed);
  border-radius: var(--radius-s);
  font-size: var(--size-body-s);
  font-style: italic;
  color: var(--color-ink-faint);
}

.c-paths-rules__body {
  max-width: 54rem;
  margin: 0 auto;
}

.c-paths-rules__tabs {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0 clamp(1.25rem, 4vw, 2.75rem);
  width: fit-content;
  max-width: 100%;
  margin: 0 auto 2.25rem;
  box-shadow: inset 0 -1px 0 var(--color-line);
}

.c-paths-rules__tab {
  position: relative;
  min-height: 2.75rem;
  padding: 0.4rem 0 0.9rem;
  border: 0;
  background: none;
  font: 600 var(--size-body) var(--font-body);
  color: var(--color-ink-faint);
  cursor: pointer;
}

.c-paths-rules__tab:hover {
  color: var(--color-ink-muted);
}

.c-paths-rules__tab[aria-selected='true'] {
  color: var(--color-ink);
}

.c-paths-rules__tab[aria-selected='true']::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 2px;
  background: var(--color-threat);
  box-shadow: 0 0 0.6rem rgba(var(--rgb-threat), 0.9);
}

.c-paths-rules__panel:focus-visible {
  outline: 2px solid var(--color-ink);
  outline-offset: 0.5rem;
}

.c-paths-rules__rows {
  display: grid;
  margin: 0;
}

.c-paths-rules__row {
  display: grid;
  grid-template-columns: 12rem 1fr;
  gap: var(--space-6);
  align-items: baseline;
  padding-block: 1.15rem;
  border-bottom: 1px solid rgba(var(--rgb-ink), 0.08);
}

.c-paths-rules__row:last-child {
  border-bottom: 0;
}

.c-paths-rules__row dt,
.c-paths-rules__case summary {
  font: 600 1.05rem/1.3 var(--font-body);
  color: var(--color-ink);
}

.c-paths-rules__row dd {
  margin: 0;
  line-height: 1.6;
  color: var(--color-ink-muted);
}

.c-paths-rules__rows--path .c-paths-rules__row {
  position: relative;
  padding-left: 4.75rem;
  border-bottom: 0;
}

.c-paths-rules__rows--path .c-paths-rules__row::before {
  content: '';
  position: absolute;
  left: 3.35rem;
  top: 0;
  bottom: 0;
  width: 1px;
  background: rgba(var(--rgb-ink), 0.14);
}

.c-paths-rules__rows--path .c-paths-rules__row:first-child::before {
  top: 1.83rem;
}

.c-paths-rules__rows--path .c-paths-rules__row:last-child::before {
  bottom: auto;
  height: 1.83rem;
}

.c-paths-rules__rows--path .c-paths-rules__row::after {
  content: '';
  position: absolute;
  left: calc(3.35rem - 4px);
  top: calc(1.83rem - 4.5px);
  width: 9px;
  height: 9px;
  rotate: 45deg;
  background: var(--color-threat);
  box-shadow: 0 0 0.7rem rgba(var(--rgb-threat), 0.85);
}

.c-paths-rules__num {
  position: absolute;
  left: 0;
  width: 2.3rem;
  text-align: right;
  font: 700 1.05rem/1.3 var(--font-display);
  letter-spacing: 0.04em;
  color: var(--color-ink-faint);
}

.c-paths-rules__cases {
  display: grid;
}

.c-paths-rules__expand {
  justify-self: end;
  margin-top: -0.75rem;
}

.c-paths-rules__case {
  border-bottom: 1px solid rgba(var(--rgb-ink), 0.08);
}

.c-paths-rules__case:last-child {
  border-bottom: 0;
}

.c-paths-rules__case summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding-block: 1.15rem;
  list-style: none;
  cursor: pointer;
}

.c-paths-rules__case summary::-webkit-details-marker {
  display: none;
}

.c-paths-rules__case summary::after {
  content: '';
  flex: none;
  width: 0.5rem;
  height: 0.5rem;
  rotate: 45deg;
  box-shadow: inset 0 0 0 1.5px rgba(var(--rgb-ink), 0.35);
  transition:
    background var(--dur-2),
    box-shadow var(--dur-2);
}

.c-paths-rules__case[open] summary::after {
  background: var(--color-threat);
  box-shadow: 0 0 0.7rem rgba(var(--rgb-threat), 0.9);
}

.c-paths-rules__case p {
  max-width: 42rem;
  padding-bottom: 1.1rem;
  line-height: 1.6;
  color: var(--color-ink-muted);
}

@media (max-width: 47.99em) {
  .c-paths-rules__row {
    grid-template-columns: 1fr;
    gap: 0.35rem;
  }

  .c-paths-rules__rows--path .c-paths-rules__row {
    padding-left: 3.75rem;
  }

  .c-paths-rules__rows--path .c-paths-rules__row::before {
    left: 2.75rem;
  }

  .c-paths-rules__rows--path .c-paths-rules__row::after {
    left: calc(2.75rem - 4px);
  }

  .c-paths-rules__num {
    width: 1.9rem;
  }

  .c-paths-rules__tab {
    font-size: var(--size-body-s);
  }
}
</style>
