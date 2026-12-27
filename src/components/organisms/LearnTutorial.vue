<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue';
import { useRouter } from 'vue-router';
import ChamferPlate from '@/components/atoms/ChamferPlate.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import LearnStepWords from '@/components/molecules/LearnStepWords.vue';
import type { TermState } from '@/components/molecules/LearnTerm.vue';
import LearnBoard from '@/components/organisms/LearnBoard.vue';
import { useMediaQuery } from '@/composables/useMediaQuery';
import { useTabs } from '@/composables/useTabs';
import { t } from '@/content';
import { glideToElement } from '@/site/glide';
import { lesson, lessonSpots } from '@/site/learnLanding';
import type { LessonChapter, LessonRow } from '@/site/learnLanding';
import { tokenPx } from '@/site/tokens';

const props = defineProps<{
  chapter: LessonChapter;
  /** The section after this one, where the last Next goes. */
  next: { id: string; label: string };
}>();

/** `last` stands under the last step's words. */
defineSlots<{ last?(): unknown }>();

/* Matches the breakpoint in the styles. */
const wide = useMediaQuery('(min-width: 60em)');
const uid = useId();

const tabs = computed(() => lesson(props.chapter));
const spots = computed(() => lessonSpots(tabs.value));
const phased = computed(() => props.chapter === 'turn');
const showTabs = computed(() => wide.value || phased.value);

const { open, tabRef, onKey } = useTabs(
  tabs.value.map((tab) => tab.key),
  tabs.value[0].key,
);
const at = computed(() => Math.max(0, tabs.value.findIndex((tab) => tab.key === open.value)));
const tab = computed(() => tabs.value[at.value]);
const row = ref(0);
const line = ref(0);
/** The board of the row or line the mouse is on. */
const peek = ref<string | null>(null);
const tieOpen = ref(false);

const boardOf = (r: LessonRow, l = 0): string => r.lines[l]?.key ?? r.key;
const board = computed(() => peek.value ?? (tieOpen.value ? 'ties' : boardOf(tab.value.rows[row.value] ?? tab.value.rows[0], line.value)));

/* 'sync': `go` sets the row after the tab, and this must not undo it. */
watch(
  open,
  () => {
    row.value = 0;
    line.value = 0;
    peek.value = null;
    tieOpen.value = false;
  },
  { flush: 'sync' },
);

const spot = computed(() =>
  spots.value.findIndex(
    (s) => s.tab === at.value && s.row === row.value && (s.line === line.value || tab.value.rows[s.row].title !== null),
  ),
);
const last = computed(() => spot.value === spots.value.length - 1);

const boardEl = ref<HTMLElement | null>(null);
const SLACK_PX = 56;

/** Below the wide layout, lines the board up under the header, unless it is about there already, so the board and the words share the screen. */
function bringBoard(): void {
  if (wide.value || !boardEl.value) return;
  const top = boardEl.value.getBoundingClientRect().top - tokenPx('--nav-height');
  if (top < 0 || top > SLACK_PX) void glideToElement(boardEl.value, false, { focus: false });
}

function pickTab(key: string): void {
  open.value = key;
  bringBoard();
}

function pickRow(r: number): void {
  if (r !== row.value) {
    row.value = r;
    line.value = 0;
  }
  peek.value = null;
  bringBoard();
}

function pickLine(r: number, l: number): void {
  row.value = r;
  line.value = l;
  peek.value = null;
  bringBoard();
}

function go(to: number): void {
  const target = spots.value[to];
  if (!target) return;
  open.value = tabs.value[target.tab].key;
  row.value = target.row;
  line.value = target.line;
  peek.value = null;
  bringBoard();
}

const router = useRouter();

/* The router glides to a hash and moves focus there. */
function forward(): void {
  if (last.value) void router.push({ hash: `#${props.next.id}` });
  else go(spot.value + 1);
}

const tabList = ref<HTMLElement | null>(null);
const nextButton = ref<InstanceType<typeof UiButton> | null>(null);

/* A tab that goes with the wide layout hands its focus on. */
watch(showTabs, async (shown) => {
  if (shown || !tabList.value?.contains(document.activeElement)) return;
  await nextTick();
  (nextButton.value?.$el as HTMLElement | undefined)?.focus({ preventScroll: true });
});

function onTerm(state: TermState): void {
  if (state.id === 'tie') tieOpen.value = state.open;
}
</script>

<template>
  <div class="c-lesson" :class="{ 'c-lesson--phased': phased }">
    <div v-if="showTabs" ref="tabList" class="c-lesson__tabs" role="tablist" :aria-label="t('learnPlay.steps')">
      <button
        v-for="(step, i) in tabs"
        :id="`${uid}-tab-${step.key}`"
        :key="step.key"
        :ref="tabRef(i)"
        type="button"
        role="tab"
        class="c-lesson__tab"
        :aria-selected="open === step.key"
        :aria-controls="`${uid}-panel`"
        :tabindex="open === step.key ? 0 : -1"
        @click="pickTab(step.key)"
        @keydown="onKey($event, i)"
      >
        <span v-if="phased" class="c-lesson__count">{{ i + 1 }}</span>
        {{ step.name }}
      </button>
    </div>

    <div ref="boardEl" class="c-lesson__board">
      <LearnBoard :step-key="board" :short="!wide" />
    </div>

    <ChamferPlate
      :id="`${uid}-panel`"
      class="c-lesson__plate"
      :tabbed="false"
      sheen
      :role="showTabs ? 'tabpanel' : undefined"
      :aria-labelledby="showTabs ? `${uid}-tab-${open}` : undefined"
    >
      <div class="c-lesson__nav">
        <UiButton class="c-lesson__back" :aria-label="t('learn.tutorial.back')" :disabled="spot === 0" @click="go(spot - 1)">
          <span aria-hidden="true">←</span>
        </UiButton>
        <span class="c-lesson__at">{{ t('learnPlay.step') }} {{ spot + 1 }} / {{ spots.length }}</span>
        <UiButton ref="nextButton" variant="primary" @click="forward">
          {{ last ? next.label : t('learn.tutorial.next') }}<span aria-hidden="true">&nbsp;{{ last ? '↓' : '→' }}</span>
        </UiButton>
      </div>

      <div class="c-lesson__steps">
        <div>
          <div aria-live="polite">
            <LearnStepWords
              :key="tab.key"
              :id-base="uid"
              :tab="tab"
              :row="row"
              :line="line"
              @row="pickRow"
              @line="pickLine"
              @peek="(r, l) => (peek = boardOf(tab.rows[r], l))"
              @unpeek="peek = null"
              @term="onTerm"
            />
          </div>
          <slot v-if="last" name="last" />
        </div>
        <!-- Every step, unseen in the same cell, so the plate is as tall as its tallest and nothing below it moves. -->
        <template v-if="wide">
          <LearnStepWords
            v-for="(s, i) in spots"
            :key="i"
            class="c-lesson__spare"
            aria-hidden="true"
            inert
            :id-base="`${uid}-${i}`"
            :tab="tabs[s.tab]"
            :row="s.row"
            :line="s.line"
          />
        </template>
      </div>
    </ChamferPlate>
  </div>
</template>

<style>
.c-lesson {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

.c-lesson__tabs {
  display: flex;
  gap: 0.4rem;
}

.c-lesson__tab {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  min-height: 3rem;
  padding: 0.3rem;
  border: 1px solid var(--color-line-strong);
  border-radius: 0.4rem;
  background: rgba(var(--rgb-bg), 0.6);
  color: var(--color-ink-muted);
  font: inherit;
  font-size: var(--size-body-s);
  font-weight: 600;
  line-height: 1.15;
  cursor: pointer;
  transition: background var(--dur-1) var(--ease-out);
}

.c-lesson__tab:hover {
  background: rgba(var(--rgb-accent), 0.08);
  color: var(--color-ink);
}

.c-lesson__tab[aria-selected='true'] {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-on-accent);
}

.c-lesson__tab:not([aria-selected='true']) .c-lesson__count {
  color: var(--color-accent-text);
}

.c-lesson__board {
  min-width: 0;
  scroll-margin-top: calc(var(--nav-height) + var(--space-2));
}

.c-lesson__plate {
  min-width: 0;
  padding: var(--space-4) 1.1rem var(--space-5);
}

.c-lesson__nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: 1.1rem;
}

.c-lesson__nav .c-btn {
  min-height: 2.75rem;
  padding-inline: clamp(1rem, 4.5vw, 1.5rem);
  font-weight: 600;
  white-space: normal;
  line-height: 1.1;
}

.c-lesson__nav .c-lesson__back {
  min-width: 2.75rem;
  padding-inline: 0.9rem;
}

.c-lesson__at {
  white-space: nowrap;
  font-size: var(--size-body-s);
  color: var(--color-ink-soft);
}

.c-lesson__steps {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.c-lesson__steps > * {
  grid-area: 1 / 1;
}

.c-lesson__spare {
  visibility: hidden;
}

/* Large browser text on a phone. */
@media (max-width: 18em) {
  .c-lesson__tabs,
  .c-lesson__nav {
    flex-wrap: wrap;
  }
}

@media (min-width: 60em) {
  .c-lesson {
    grid-template-columns: minmax(0, 34rem) minmax(0, 1fr);
    column-gap: var(--space-8);
    align-items: start;
  }

  .c-lesson__tabs {
    grid-column: 1 / -1;
  }

  .c-lesson__tab {
    gap: 0.6rem;
    padding-inline: var(--space-3);
    font-size: var(--size-body);
  }

  .c-lesson--phased .c-lesson__tab:not(:last-child) {
    margin-right: 1.3rem;
  }

  .c-lesson--phased .c-lesson__tab:not(:last-child)::after {
    content: '→' / '';
    position: absolute;
    right: -1.55rem;
    color: var(--color-ink-faint);
  }

  .c-lesson__plate {
    align-self: stretch;
    padding: var(--space-7) var(--space-7) var(--space-8);
  }
}

@media (forced-colors: active) {
  .c-lesson__tab[aria-selected='true'] {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-lesson__tab {
    transition: none;
  }
}
</style>
