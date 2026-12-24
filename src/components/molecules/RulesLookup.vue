<script setup lang="ts">
// Two roots on purpose: MegaPanel's grid places the picture and the answers separately.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch, watchEffect } from 'vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import MenuTile from '@/components/molecules/MenuTile.vue';
import RuleText from '@/components/molecules/RuleText.vue';
import { t } from '@/content';
import { useChrome } from '@/composables/useChrome';
import { outbound, to } from '@/site/links';
import { answerRules, askedTerms, rulesEntries } from '@/site/rules';
import type { Art } from '@/data/types';
import type { ResolvedLink } from '@/site/links';

const props = defineProps<{ link: ResolvedLink; label: string; art?: Art | null; sizes?: string; open: boolean }>();

const LIMIT = 4;

const { holdMega } = useChrome();

const listId = useId();
const field = ref<HTMLInputElement | null>(null);
const list = ref<HTMLElement | null>(null);
const query = ref('');
const focused = ref(false);
const active = ref(0);

const index = computed(() => rulesEntries());
const searching = computed(() => askedTerms(query.value) !== '');
const found = computed(() =>
  searching.value ? answerRules(index.value, query.value, LIMIT) : { answers: [], total: 0, partial: '' },
);

const options = computed(() => {
  const rows = found.value.answers.map((answer) => ({ ...answer, to: to('rules', {}, { hash: `#${answer.id}` }) }));
  if (found.value.total <= rows.length) return rows;
  const all = to('rules', {}, { query: { q: query.value.trim() } });
  return [...rows, { id: 'all', title: t('rules.lookup.all', { count: found.value.total }), segs: [], to: all }];
});

const status = computed(() => {
  if (!searching.value) return '';
  if (!found.value.total) return t('rules.lookup.none');
  return t('rules.lookup.count', { shown: found.value.answers.length, count: found.value.total });
});

const optionId = (i: number) => `${listId}-${i}`;

watch(query, () => (active.value = 0));
watch(
  () => props.open,
  (open) => {
    if (!open) query.value = '';
  },
);
watchEffect(() => holdMega(props.open && (focused.value || query.value !== '')));

/* Capture, so it runs before useChrome's own Escape listener on the window, which would close the menu with a search still in it. */
function onEscape(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || event.isComposing || !props.open || !query.value) return;
  event.stopPropagation();
  clear();
}

onMounted(() => window.addEventListener('keydown', onEscape, true));
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onEscape, true);
  holdMega(false);
});

function clear(): void {
  query.value = '';
  field.value?.focus();
}

async function step(by: number): Promise<void> {
  const count = options.value.length;
  if (!count) return;
  active.value = (active.value + by + count) % count;
  await nextTick();
  list.value?.children[active.value]?.scrollIntoView({ block: 'nearest' });
}

function onKeydown(event: KeyboardEvent): void {
  if (event.isComposing) return;
  if (event.key === 'ArrowDown') void step(1);
  else if (event.key === 'ArrowUp') void step(-1);
  else if (event.key === 'Enter') {
    /* glide.ts listens for keys on window and would stop the glide this click starts. */
    event.stopPropagation();
    list.value?.children[active.value]?.querySelector('a')?.click();
  } else return;
  event.preventDefault();
}
</script>

<template>
  <div class="c-lookup">
    <p class="l-sr-only" role="status">{{ status }}</p>
    <MenuTile shape="picture" :link="link" :label="label" :art="art" :sizes="sizes" />
    <div class="c-lookup__field">
      <svg class="c-lookup__icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M11 4.5a6.5 6.5 0 1 1 0 13a6.5 6.5 0 1 1 0-13zM20 20l-4-4" />
      </svg>
      <input
        ref="field"
        v-model="query"
        class="c-lookup__input"
        type="text"
        role="combobox"
        autocomplete="off"
        aria-autocomplete="list"
        :aria-label="t('rules.lookup.label')"
        :aria-controls="listId"
        :aria-expanded="options.length > 0"
        :aria-activedescendant="options.length ? optionId(active) : undefined"
        :placeholder="t('rules.lookup.label')"
        @keydown="onKeydown"
        @focus="focused = true"
        @blur="focused = false"
      />
      <button v-if="query" type="button" class="c-lookup__clear" :aria-label="t('rules.lookup.clear')" @click="clear()">
        <svg class="c-lookup__icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </div>
  </div>

  <div v-show="searching" class="c-lookup__results" @mousedown.prevent>
    <p v-if="found.partial" class="c-lookup__partial">{{ t('rules.partial', { terms: found.partial }) }}</p>
    <ul v-show="options.length" :id="listId" ref="list" role="listbox" :aria-label="t('rules.lookup.label')">
      <!-- pointermove, not pointerenter: a row appearing under a still pointer must not take the selection. -->
      <li
        v-for="(option, i) in options"
        :id="optionId(i)"
        :key="option.id"
        role="option"
        :aria-selected="active === i"
        @pointermove="active = i"
      >
        <BaseLink :to="option.to" class="c-lookup__row" :class="{ 'is-active': active === i }" tabindex="-1" aria-current="false">
          <span class="c-lookup__term">{{ option.title }}</span>
          <span v-if="option.segs.length" class="c-lookup__text"><RuleText :segs="option.segs" plain /></span>
        </BaseLink>
      </li>
    </ul>
    <p v-if="!options.length" class="c-lookup__none">
      {{ t('rules.lookup.none') }}
      <BaseLink :link="outbound('discord')" class="c-lookup__ask">{{ t('rules.lookup.ask') }}</BaseLink>
    </p>
  </div>
</template>

<style>
.c-lookup {
  /* Clears .c-lookup__field: its height and inset, plus a gap. */
  --menu-foot: 4.5rem;
  position: relative;
}

.c-lookup__field {
  position: absolute;
  inset: auto var(--menu-inset) var(--menu-inset);
  display: flex;
  align-items: center;
  gap: var(--space-2);
  height: 2.875rem;
  padding-left: var(--menu-inset);
  border: 1px solid rgba(var(--rgb-ink), 0.34);
  border-radius: var(--radius-s);
  background: rgba(var(--rgb-bg), 0.88);
}

.c-lookup__field:has(.c-lookup__input:focus) {
  border-color: var(--color-accent);
  box-shadow: 0 0 0 1px var(--color-accent);
}

.c-lookup__icon {
  flex: 0 0 auto;
  width: 1.125rem;
  height: 1.125rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}

.c-lookup__input {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  border: 0;
  background: transparent;
  color: var(--color-ink);
  font: inherit;
  font-size: var(--size-field);
}

/* The field around it carries the focus ring. */
.c-lookup__input:focus-visible {
  outline: none;
  box-shadow: none;
}

.c-lookup__input::placeholder {
  color: var(--color-ink-soft);
}

.c-lookup__clear {
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 100%;
  border: 0;
  background: transparent;
  color: var(--color-ink);
  cursor: pointer;
}

.c-lookup__results {
  grid-row: 2;
  grid-column: 1 / -1;
  padding-top: var(--space-2);
  border-top: 1px solid var(--color-line);
}

.c-lookup__results ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.c-lookup__row {
  display: grid;
  grid-template-columns: 14.75rem minmax(0, 1fr);
  align-items: center;
  gap: var(--space-5);
  min-height: 2.75rem;
  padding: var(--space-2) var(--menu-inset);
  border-radius: var(--radius-s);
  color: var(--color-ink);
}

.c-lookup__row:hover {
  color: var(--color-ink);
  text-decoration: none;
}

.c-lookup__row.is-active {
  background: rgba(var(--rgb-ink), 0.08);
}

@media (forced-colors: active) {
  .c-lookup__field:has(.c-lookup__input:focus) {
    outline: 2px solid;
  }

  .c-lookup__row.is-active {
    outline: 2px solid;
    outline-offset: -2px;
  }
}

.c-lookup__term {
  font-size: var(--size-body-l);
  font-weight: 600;
  line-height: 1.2;
}

.c-lookup__text {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  font-size: var(--size-body-s);
  line-height: 1.4;
  color: var(--color-ink-muted);
}

.c-lookup__text mark {
  padding: 0;
  background: none;
  color: var(--color-ink-bright);
  font-weight: 600;
}

.c-lookup__partial {
  margin: 0;
  padding: var(--space-1) var(--menu-inset);
  font-size: var(--size-m);
  color: var(--color-ink-muted);
}

.c-lookup__none {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  padding-inline: var(--menu-inset);
}

.c-lookup__ask {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  font-weight: 600;
  text-decoration: underline;
}
</style>
