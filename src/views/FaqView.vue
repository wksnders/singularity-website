<script setup lang="ts">
/* Each question id is the public URL #faq-<id>: renaming an id in content/<locale>/faq.json breaks every link already pasted. */
import { computed, nextTick, onMounted, ref, watch, watchEffect } from 'vue';
import { useRoute } from 'vue-router';
import BaseLink from '@/components/atoms/BaseLink.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import BandFoot from '@/components/molecules/BandFoot.vue';
import Breadcrumbs from '@/components/molecules/Breadcrumbs.vue';
import EmptyState from '@/components/molecules/EmptyState.vue';
import ScrollSpyRail from '@/components/molecules/ScrollSpyRail.vue';
import SearchField from '@/components/molecules/SearchField.vue';
import SectionIndex from '@/components/molecules/SectionIndex.vue';
import SectionBand from '@/components/molecules/SectionBand.vue';
import PageHero from '@/components/organisms/PageHero.vue';
import { t } from '@/content';
import { useCopy } from '@/composables/useCopy';
import { useSearchQuery } from '@/composables/useSearchQuery';
import { provideSections } from '@/composables/useSections';
import { useSlashFocus } from '@/composables/useSlashFocus';
import { faqHeroArt } from '@/data/universe';
import { assertFaqShape, faqEntries, faqGroups } from '@/site/faq';
import { markHtml, matcher, segments } from '@/site/highlight';
import { pictureSources, resolveLink, to } from '@/site/links';
import type { FaqEntry } from '@/site/faq';
import type { SectionEntry } from '@/site/sections';

const route = useRoute();

const heroSources = pictureSources(faqHeroArt.src);

const { draft, searching, search, clear: clearSearch, field: searchField } = useSearchQuery('q');

const query = computed({ get: () => draft.value, set: search });

/* useSearchQuery focuses `field` after a clear, and the / shortcut needs it too: both want the <input> inside SearchField. */
const searchBox = ref<InstanceType<typeof SearchField> | null>(null);
watchEffect(() => (searchField.value = searchBox.value?.input ?? null));

const entries = computed(() => faqEntries());
const terms = computed(() => draft.value.trim().toLowerCase().split(/\s+/).filter(Boolean));
const re = computed(() => matcher(terms.value));

const matches = (entry: FaqEntry) => terms.value.every((word) => entry.haystack.includes(word));

/* t() answers a miss with the key itself, so a group with no `standfirst` key in content would print the raw key. */
const bands = computed(() =>
  faqGroups
    .map((group) => ({
      id: group.id,
      exit: resolveLink(group.exit),
      label: t(`faq.groups.${group.id}.label`),
      short: t(`faq.groups.${group.id}.short`),

      standfirst: t(`faq.groups.${group.id}.standfirst`),
      exitLabel: t(`faq.groups.${group.id}.exit`),
      items: entries.value.filter((e) => e.group === group.id && matches(e)),
    }))
    .filter((band) => band.items.length > 0),
);

const total = computed(() => bands.value.reduce((n, band) => n + band.items.length, 0));
const noResults = computed(() => searching.value && total.value === 0);

/* The FULL list, not `sections`: a band's ordinal stays absolute while a search hides other groups. */
provideSections(() => faqGroups.map(({ id }) => ({ id })));

const sections = computed<SectionEntry[]>(() =>
  bands.value.map((band) => ({
    id: band.id,
    label: searching.value ? `${band.short} · ${band.items.length}` : band.short,
  })),
);

function bandCount(n: number): string {
  if (!searching.value) return `${n} ${t('faq.count.questions')}`;
  return `${n} ${n === 1 ? t('faq.count.match') : t('faq.count.matches')}`;
}

const countLabel = computed(() => {
  if (noResults.value) return t('faq.count.none');
  if (searching.value) {
    const noun = total.value === 1 ? t('faq.count.match') : t('faq.count.matches');
    return `${total.value} ${noun}`;
  }
  return `${entries.value.length} ${t('faq.count.questions')} · ${faqGroups.length} ${t('faq.count.groups')}`;
});

const opened = ref(new Set<string>());
const closed = ref(new Set<string>());
const expandedBands = ref(new Set<string>());
const linked = ref<string | null>(null);

const firstId = computed(() => bands.value[0]?.items[0]?.id ?? null);

function isOpen(entry: FaqEntry): boolean {

  if (searching.value) return true;
  if (closed.value.has(entry.id)) return false;
  if (opened.value.has(entry.id)) return true;
  if (expandedBands.value.has(entry.group)) return true;
  if (linked.value === entry.id) return true;
  return linked.value === null && entry.id === firstId.value;
}

function onToggle(entry: FaqEntry, event: Event): void {
  const open = (event.target as HTMLDetailsElement).open;
  const next = new Set(open ? opened.value : closed.value);
  next.add(entry.id);
  if (open) {
    opened.value = next;
    closed.value = new Set([...closed.value].filter((id) => id !== entry.id));
  } else {
    closed.value = next;
    opened.value = new Set([...opened.value].filter((id) => id !== entry.id));
  }
}

/* Collapsing marks every row closed rather than just clearing state, or the default-open first row and a linked row would stay open. */
function toggleBand(id: string): void {
  const ids = entries.value.filter((entry) => entry.group === id).map((entry) => entry.id);
  const expanding = !expandedBands.value.has(id);
  const bandsNext = new Set(expandedBands.value);
  if (expanding) bandsNext.add(id);
  else bandsNext.delete(id);
  expandedBands.value = bandsNext;
  opened.value = new Set([...opened.value].filter((other) => !ids.includes(other)));
  closed.value = expanding
    ? new Set([...closed.value].filter((other) => !ids.includes(other)))
    : new Set([...closed.value, ...ids]);
}

/* A pasted #faq-<id> opens its row and takes focus; focus is what scrolls, because base.css sets scroll-margin-top on every [id]. */
async function applyHash(): Promise<void> {
  const hash = route.hash.replace(/^#/, '');
  if (!hash.startsWith('faq-')) return;
  const id = hash.slice(4);
  if (!entries.value.some((entry) => entry.id === id)) return;

  linked.value = id;
  closed.value = new Set([...closed.value].filter((other) => other !== id));
  /* A stale search must be cleared first: a filtered-out row is not in the DOM for the link to reach. */
  if (draft.value) search('');

  await nextTick();
  document.getElementById(`faq-${id}`)?.focus();
}

useSlashFocus(() => searchField.value);

onMounted(() => {
  assertFaqShape(entries.value);
  void applyHash();
});

watch(() => route.hash, applyHash);

const question = (entry: FaqEntry) => segments(entry.question, re.value);
const answer = (entry: FaqEntry) => markHtml(entry.answerHtml, re.value);

function matchNote(entry: FaqEntry): string {
  if (!searching.value) return '';
  const hidden = terms.value.filter((word) => !entry.text.includes(word));
  if (!hidden.length) return '';
  const shown = hidden.map((word) => entry.keywords.find((k) => k.includes(word)) ?? word);
  return `${t('faq.matchedOn')}: ${shown.join(', ')}`;
}

const { copied, copy } = useCopy();

function copyQuestionLink(entry: FaqEntry): void {
  const url = `${window.location.origin}${window.location.pathname}#${entry.anchor}`;
  void copy(url, entry.id, () => (window.location.hash = entry.anchor));
}

const routing = [
  { key: 'order', to: to('community', {}, { hash: '#support' }) },
  { key: 'rules', to: to('rules') },
  { key: 'press', to: to('community', {}, { hash: '#press' }) },
] as const;
</script>

<template>
  <PageHero
    id="faq-hero"
    class="faq__hero"
    :art="faqHeroArt"
    :sources="heroSources"
    min-height="auto"
    tone="washed"
  >
    <Breadcrumbs
      :crumbs="[{ label: t('ia.learn.label'), to: to('learn') }, { label: t('faq.hero.crumb') }]"
    />
    <h1 class="l-page-title">{{ t('faq.hero.title') }}</h1>
    <p class="l-lede faq__lede">{{ t('faq.hero.lede') }}</p>

    <div class="faq__search">
      <SearchField
        ref="searchBox"
        v-model="query"
        :label="t('faq.search.label')"
        :placeholder="t('faq.search.placeholder')"
        :clear-label="t('faq.search.clear')"
        :can-clear="searching"
        @clear="clearSearch()"
      />
      <MonoLabel tone="faint" aria-live="polite">{{ countLabel }}</MonoLabel>
    </div>

    <SectionIndex v-if="sections.length" :sections="sections" />

    <div class="faq__routing">
      <MonoLabel tone="faint">{{ t('faq.routing.kicker') }}</MonoLabel>
      <div class="l-grid l-grid--wide faq__routing-grid">
        <div v-for="row in routing" :key="row.key" class="faq__route">
          <p class="faq__route-case">{{ t(`faq.routing.${row.key}Case`) }}</p>
          <BaseLink :to="row.to" class="faq__route-link">
            {{ t(`faq.routing.${row.key}Link`) }} →
          </BaseLink>
        </div>
      </div>
    </div>
  </PageHero>

  <ScrollSpyRail :sections="sections" :hide-over-ids="['faq-hero']" />

  <section v-if="noResults" class="l-band">
    <div class="l-wrap">
      <EmptyState
        variant="noResults"
        :kicker="t('faq.empty.kicker')"
        :title="t('faq.empty.title')"
        :body="t('faq.empty.body')"
        :action-label="t('faq.empty.clear')"
        @action="clearSearch()"
      />

      <div class="l-row faq__routes">
        <UiButton variant="quiet" :to="to('rules')">
          {{ t('faq.empty.rules') }}
        </UiButton>
        <UiButton variant="quiet" :to="to('community', {}, { hash: '#discord' })">
          {{ t('faq.stuck.discord') }}
        </UiButton>
        <UiButton variant="quiet" :to="to('community', {}, { hash: '#support' })">
          {{ t('faq.stuck.support') }}
        </UiButton>
      </div>
    </div>
  </section>

  <SectionBand
    v-for="(band, i) in bands"
    :id="band.id"
    :key="band.id"
    :class="{ 'l-band--alt': i % 2 === 1, 'l-band--line-top': i > 0 }"
    :heading="band.label"
  >
    <template v-if="!searching" #actions>
      <UiButton
        variant="text"
        class="faq__expand"
        :aria-pressed="expandedBands.has(band.id)"
        :aria-label="`${expandedBands.has(band.id) ? t('faq.collapseAll') : t('faq.expandAll')}: ${band.label}`"
        @click="toggleBand(band.id)"
      >
        {{ expandedBands.has(band.id) ? t('faq.collapseAll') : t('faq.expandAll') }}
      </UiButton>
    </template>

    <div class="faq__bandhead">
      <MonoLabel tone="faint">{{ bandCount(band.items.length) }}</MonoLabel>
      <p v-if="band.standfirst && !searching" class="l-lede faq__standfirst">{{ band.standfirst }}</p>
    </div>

    <div class="faq__list">
      <details
        v-for="entry in band.items"
        :id="entry.anchor"
        :key="entry.id"
        class="faq__item"
        tabindex="-1"
        :open="isOpen(entry)"
        @toggle="onToggle(entry, $event)"
      >
        <!-- A summary takes phrasing content or one heading, not both, so the chevron is a ::after and not a child element. -->
        <summary class="faq__summary">
          <h3 class="faq__question">
            <template v-for="part in question(entry)" :key="part.key"
              ><mark v-if="part.hit" class="faq__hit">{{ part.text }}</mark
              ><template v-else>{{ part.text }}</template></template
            >
          </h3>
        </summary>

        <div class="faq__answer">
          <!-- v-html is safe only because the source is repo content plus this page's own <mark>: never user input. -->
          <div class="c-prose faq__prose" v-html="answer(entry)" />

          <MonoLabel v-if="matchNote(entry)" tone="faint" class="faq__note">
            {{ matchNote(entry) }}
          </MonoLabel>

          <div class="faq__actions">
            <UiButton v-if="entry.link" variant="quiet" :to="entry.link.to" :link="entry.link.link">
              {{ entry.link.label }}
            </UiButton>
            <UiButton
              variant="text"
              class="faq__copy"
              :aria-label="`${t('faq.copyQuestion')}: ${entry.question}`"
              @click="copyQuestionLink(entry)"
            >
              {{ copied === entry.id ? t('wayfinding.copied') : t('faq.copyLabel') }}
            </UiButton>
          </div>
        </div>
      </details>
    </div>

    <BandFoot :link="band.exit" :label="band.exitLabel" />
  </SectionBand>

  <section class="l-band l-band--tight l-band--line-top">
    <div class="l-wrap l-wrap--reading faq__stuck">
      <h2 class="faq__stuck-title">{{ t('faq.stuck.title') }}</h2>
      <p class="faq__stuck-body">{{ t('faq.stuck.body') }}</p>
      <div class="l-row faq__stuck-row">
        <UiButton variant="secondary" :to="to('community', {}, { hash: '#discord' })">
          {{ t('faq.stuck.discord') }}
        </UiButton>
        <UiButton variant="secondary" :to="to('community', {}, { hash: '#support' })">
          {{ t('faq.stuck.support') }}
        </UiButton>
      </div>
    </div>
  </section>
</template>

<style>
/* The copy here spans the full width, so the washed art's right side stays darker than PageHero's default to keep it at 4.5:1. */
.faq__hero {
  --wash-mid: 0.82;
  --wash-edge: 0.62;
}

.faq__lede {
  margin-top: var(--space-5);
}

.faq__search {
  margin-top: var(--space-8);
  display: grid;
  gap: var(--space-3);
}

/* Two classes, so this holds whichever of the two components' CSS loads first. */
.c-btn--text.faq__expand,
.c-btn--text.faq__copy {
  padding-inline: var(--space-3);
}

.faq__routing {
  margin-top: var(--space-8);
  padding-top: var(--space-6);
  border-top: 1px solid var(--color-line);
}

.faq__routing-grid {
  margin-top: var(--space-4);
}

.faq__route-case {
  font-size: var(--size-m);
  line-height: 1.5;
  color: var(--color-ink-soft);
}

.faq__route-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  font-size: var(--size-m);
  color: var(--color-accent-text);
}

.faq__bandhead {
  margin-top: calc(var(--space-6) * -1);
  margin-bottom: var(--space-6);
}

.faq__standfirst {
  margin-top: var(--space-3);
}

.faq__list {
  border-top: 1px solid var(--color-line);
}

.faq__item {
  border-bottom: 1px solid var(--color-line);
}

.faq__summary {
  display: flex;
  gap: var(--space-4);
  align-items: baseline;
  justify-content: space-between;
  min-height: 2.75rem;
  padding-block: var(--space-4);
  cursor: pointer;
  list-style: none;
}

/* Safari still paints the default triangle without this. */
.faq__summary::-webkit-details-marker {
  display: none;
}

.faq__summary::after {
  content: '▾';
  flex: 0 0 auto;
  color: var(--color-ink-faint);
  font-size: var(--size-label-m);
  transition: rotate var(--dur-2) var(--ease-out);
}

.faq__item[open] .faq__summary::after {
  rotate: 180deg;
}

.faq__question {
  font-size: var(--size-h3);
  font-weight: 700;
  line-height: 1.4;
  color: var(--color-ink);
}

.faq__answer {
  padding-bottom: var(--space-6);
  max-width: var(--width-reading);
}

.faq__prose {
  font-size: var(--size-body);
}

.faq__note {
  margin-top: var(--space-3);
}

.faq__actions {
  margin-top: var(--space-4);
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-6);
  align-items: center;
}

.faq__hit,
.faq__prose mark {
  background: var(--color-accent-wash);
  color: var(--color-ink);
  border-radius: var(--radius-s);
  padding-inline: 0.125rem;
}

.faq__stuck-title {
  font-size: var(--size-h3);
}

.faq__stuck-body {
  margin-top: var(--space-3);
  font-size: var(--size-m);
  line-height: 1.6;
  color: var(--color-ink-soft);
}

.faq__stuck-row {
  margin-top: var(--space-5);
}

.faq__routes {
  margin-top: var(--space-5);
  justify-content: center;
}

@media (prefers-reduced-motion: reduce) {
  .faq__summary::after {
    transition: none;
  }
}
</style>
