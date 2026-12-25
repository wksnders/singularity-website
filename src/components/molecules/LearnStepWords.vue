<script setup lang="ts">
import LearnRichText from '@/components/molecules/LearnRichText.vue';
import type { TermState } from '@/components/molecules/LearnTerm.vue';
import type { LessonTab } from '@/site/learnLanding';

defineProps<{
  tab: LessonTab;
  /** The open row, and the chosen one of its numbered lines. */
  row: number;
  line: number;
  /** Starts every id in here, as a page holds more than one of these. */
  idBase: string;
}>();

const emit = defineEmits<{
  row: [row: number];
  line: [row: number, line: number];
  peek: [row: number, line: number];
  unpeek: [];
  term: [state: TermState];
}>();

function point(event: PointerEvent, row: number, line: number): void {
  if (event.pointerType === 'mouse') emit('peek', row, line);
}
</script>

<template>
  <div class="c-step">
    <h3 class="c-step__title">{{ tab.name }}</h3>
    <p v-if="tab.lead" class="c-step__lead"><LearnRichText :text="tab.lead" @term="$emit('term', $event)" /></p>
    <div v-for="(r, i) in tab.rows" :key="r.key" :class="{ 'c-step__row': r.title !== null }">
      <h4 v-if="r.title !== null" class="c-step__head">
        <button
          type="button"
          class="c-step__toggle"
          :aria-expanded="i === row"
          :aria-controls="`${idBase}-row-${r.key}`"
          @click="$emit('row', i)"
          @pointerenter="point($event, i, i === row ? line : 0)"
          @pointerleave="$emit('unpeek')"
        >
          <span v-if="tab.numbered" class="c-step__n">{{ i + 1 }}</span>{{ r.title }}
        </button>
      </h4>
      <div v-show="r.title === null || i === row" :id="`${idBase}-row-${r.key}`" class="c-step__body" :class="{ 'c-step__body--in': r.title !== null && tab.numbered }">
        <p v-for="(text, p) in r.texts" :key="p" class="c-step__text" :class="{ 'c-step__text--lead': r.title === null && r.lines.length }">
          <LearnRichText :text="text" @term="$emit('term', $event)" />
        </p>
        <ol v-if="r.lines.length" class="c-step__lines">
          <li
            v-for="(l, q) in r.lines"
            :key="l.key"
            class="c-step__line"
            :class="{ 'is-on': i === row && q === line }"
            @click="$emit('line', i, q)"
            @pointerenter="point($event, i, q)"
            @pointerleave="$emit('unpeek')"
          >
            <!-- No handler here: its click reaches the <li>. The button is the keyboard's way in. -->
            <button type="button" class="c-step__pick" :aria-labelledby="`${idBase}-line-${l.key}`" :aria-current="i === row && q === line ? 'true' : undefined">
              <span class="c-step__n">{{ q + 1 }}</span>
            </button>
            <p :id="`${idBase}-line-${l.key}`"><LearnRichText :text="l.text" @term="$emit('term', $event)" /></p>
          </li>
        </ol>
      </div>
    </div>
  </div>
</template>

<style>
.c-step__title {
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 2.2vw, 1.875rem);
  font-weight: 700;
  line-height: 1.1;
}

.c-step__lead {
  margin-top: var(--space-2);
  color: var(--color-ink-soft);
}

.c-step__row {
  border-top: 1px solid var(--color-line-strong);
}

.c-step__title + .c-step__row,
.c-step__lead + .c-step__row {
  margin-top: var(--space-4);
}

.c-step__head {
  font: inherit;
}

.c-step__toggle {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  min-height: 2.9rem;
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-ink-muted);
  font: inherit;
  font-size: var(--size-body-l);
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.c-step__toggle::after {
  content: '+' / '';
  margin-left: auto;
  color: var(--color-ink-faint);
  font-size: 1.35rem;
  font-weight: 400;
}

.c-step__toggle[aria-expanded='true']::after {
  content: '–' / '';
}

.c-step__toggle:hover,
.c-step__toggle[aria-expanded='true'] {
  color: var(--color-ink);
}

.c-step__n {
  flex: none;
  display: grid;
  place-items: center;
  width: 1.6rem;
  height: 1.6rem;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1.5px var(--color-line-strong);
  color: var(--color-ink);
  font-size: 0.9rem;
  font-weight: 600;
  line-height: 1;
}

.c-step__toggle[aria-expanded='true'] .c-step__n,
.c-step__line.is-on .c-step__n {
  background: var(--color-accent);
  box-shadow: none;
  color: var(--color-on-accent);
}

.c-step__body {
  display: grid;
  gap: 0.6rem;
  color: var(--color-ink-muted);
  line-height: 1.5;
}

.c-step__row > .c-step__body {
  padding-bottom: var(--space-4);
}

.c-step__body--in {
  padding-left: 2.35rem;
}

.c-step__title ~ div:not(.c-step__row) > .c-step__body {
  margin-top: 0.6rem;
  color: var(--color-ink);
  font-size: var(--size-body-l);
}

.c-step__title ~ div:not(.c-step__row) > .c-step__body > .c-step__text--lead {
  color: var(--color-ink-soft);
  font-size: var(--size-body);
}

.c-step__lines {
  display: grid;
  gap: 0.15rem;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--size-body);
}

.c-step__line {
  display: grid;
  grid-template-columns: 2.75rem 1fr;
  align-items: start;
  border-radius: 0.4rem;
  color: var(--color-ink-muted);
  cursor: pointer;
}

.c-step__line:hover {
  background: rgba(var(--rgb-accent), 0.06);
}

.c-step__line.is-on {
  color: var(--color-ink);
}

.c-step__line > p {
  padding-block: 0.625rem;
}

.c-step__pick {
  display: grid;
  place-items: center start;
  width: 100%;
  min-height: 2.75rem;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  cursor: pointer;
}

@media (forced-colors: active) {
  .c-step__toggle[aria-expanded='true'] .c-step__n,
  .c-step__line.is-on .c-step__n {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }
}
</style>
