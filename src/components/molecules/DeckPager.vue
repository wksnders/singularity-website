<script setup lang="ts">
/* Phones only. The bar is sticky, so it must share a parent with the open deck to leave the screen with it. */
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import DeckList from '@/components/molecules/DeckList.vue';
import type { DeckGroup } from '@/components/molecules/DeckList.vue';
import { useModal } from '@/composables/useModal';
import { t } from '@/content';
import { factionInks } from '@/site/factionInks';
import { environmentSources } from '@/site/links';

const props = defineProps<{ groups: DeckGroup[]; picked: string }>();
const emit = defineEmits<{ pick: [id: string] }>();

const row = computed(() => props.groups.flatMap(({ faction, decks }) => decks.map(({ id, name }) => ({ id, name, faction }))));
const at = computed(() => row.value.findIndex((deck) => deck.id === props.picked));
const now = computed(() => row.value[at.value]);
const beside = (step: number) => row.value[(at.value + step + row.value.length) % row.value.length];
const prev = computed(() => beside(-1));
const next = computed(() => beside(1));

const open = ref(false);
defineExpose({ open });
/* Forward can bring a card back over the sheet, and useModal holds one layer at a time. */
const route = useRoute();
watch(() => route.fullPath, () => (open.value = false));
const { dialog } = useModal({
  open: () => open.value,
  close: () => (open.value = false),
  initialFocus: () => dialog.value?.querySelector<HTMLElement>('[aria-pressed="true"]'),
});

/* Safari gives a pressed button no focus, and the sheet hands focus back to whatever had it. */
function show(event: MouseEvent): void {
  (event.currentTarget as HTMLElement).focus();
  open.value = true;
}

function choose(id: string): void {
  open.value = false;
  emit('pick', id);
}
</script>

<template>
  <nav class="c-deck-pager" :aria-label="t('deckBuilding.decks.pick')" :style="factionInks(now.faction)">
    <span class="c-deck-pager__painting" aria-hidden="true">
      <ArtFrame :art="now.faction.environment" :sources="environmentSources(now.faction.id)" ratio="auto" sizes="100vw" />
    </span>
    <button type="button" class="c-deck-pager__button" :aria-label="`${t('deckBuilding.decks.prev')}: ${prev.name}`" @click="emit('pick', prev.id)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
    </button>
    <button type="button" class="c-deck-pager__button c-deck-pager__button--all" aria-haspopup="dialog" @click="show">
      <span class="c-deck-pager__name">{{ now.name }}</span>
      <span class="c-deck-pager__count"
        >{{ t('deckBuilding.decks.position', { n: at + 1, total: row.length }) }} · {{ t('deckBuilding.decks.all') }}
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15l7-7 7 7" /></svg
      ></span>
    </button>
    <button type="button" class="c-deck-pager__button" :aria-label="`${t('deckBuilding.decks.next')}: ${next.name}`" @click="emit('pick', next.id)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </button>
  </nav>

  <Teleport to="body">
    <Transition name="c-deck-pager-sheet">
      <div
        v-if="open"
        ref="dialog"
        class="c-deck-pager-sheet"
        role="dialog"
        aria-modal="true"
        :aria-label="t('deckBuilding.decks.pick')"
        @click.self="open = false"
      >
        <div class="c-deck-pager-sheet__panel">
          <div class="c-deck-pager-sheet__head">
            <h2 class="c-deck-pager-sheet__title">{{ t('deckBuilding.decks.pick') }}</h2>
            <button type="button" class="c-deck-pager__button" :aria-label="t('cardZoom.close')" @click="open = false">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
          <DeckList :groups="groups" :picked="picked" @pick="choose" />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style>
.c-deck-pager {
  position: sticky;
  bottom: calc(var(--pager-gap) + env(safe-area-inset-bottom, 0px));
  z-index: var(--z-above);
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  margin-top: var(--space-6);
  border: 1px solid color-mix(in srgb, var(--faction) 60%, var(--color-bg));
  border-radius: var(--radius-pill);
  background: var(--color-hardware);
  box-shadow: 0 0.5rem 1.75rem rgba(var(--rgb-shade), 0.8);
}

.c-deck-pager__painting {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  border-radius: inherit;
  pointer-events: none;
}

.c-deck-pager__painting > .c-art {
  position: absolute;
  inset: 0;
}

.c-deck-pager__painting::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(to right, rgba(var(--rgb-bg), 0.55), rgba(var(--rgb-bg), 0.9) 35%, rgba(var(--rgb-bg), 0.9) 65%, rgba(var(--rgb-bg), 0.55));
}

.c-deck-pager__button {
  display: grid;
  place-items: center;
  width: 3.25rem;
  height: 3.25rem;
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-ink);
  font: inherit;
  cursor: pointer;
}

.c-deck-pager__button svg {
  width: 1.5rem;
  height: 1.5rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.c-deck-pager__button--all {
  display: block;
  width: auto;
  height: auto;
  min-height: var(--pager-height);
  padding: 0.3rem 0;
  text-align: center;
}

.c-deck-pager__button--all svg {
  width: 0.8rem;
  height: 0.8rem;
  vertical-align: -0.05rem;
}

.c-deck-pager__name {
  display: block;
  font-weight: 600;
  line-height: 1.2;
  color: var(--faction-text);
}

.c-deck-pager__count {
  display: block;
  font-size: var(--size-s);
  line-height: 1.3;
  color: var(--color-ink-muted);
}

.c-deck-pager-sheet {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  display: grid;
  align-items: end;
  background: rgba(var(--rgb-shade), 0.65);
}

.c-deck-pager-sheet__panel {
  max-height: 90dvh;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: var(--space-3) var(--gutter) calc(var(--space-6) + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid var(--color-line-strong);
  border-radius: 1rem 1rem 0 0;
  background: var(--color-hardware);
}

.c-deck-pager-sheet__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-right: -0.75rem;
  margin-bottom: var(--space-2);
}

.c-deck-pager-sheet__title {
  font-size: 1.375rem;
}

.c-deck-pager-sheet-enter-active,
.c-deck-pager-sheet-leave-active {
  transition: background-color var(--dur-2) var(--ease-out);
}

.c-deck-pager-sheet-enter-active .c-deck-pager-sheet__panel,
.c-deck-pager-sheet-leave-active .c-deck-pager-sheet__panel {
  transition: transform var(--dur-2) var(--ease-out);
}

.c-deck-pager-sheet-enter-from,
.c-deck-pager-sheet-leave-to {
  background-color: transparent;
}

.c-deck-pager-sheet-enter-from .c-deck-pager-sheet__panel,
.c-deck-pager-sheet-leave-to .c-deck-pager-sheet__panel {
  transform: translateY(100%);
}

/* Large browser text on a phone: a sticky bar would cover too much of the deck. */
@media (max-width: 18em) {
  .c-deck-pager {
    position: relative;
    bottom: auto;
    border-radius: var(--radius-m);
  }

  .c-deck-pager__button--all {
    grid-row: 2;
    grid-column: 1 / -1;
  }

  .c-deck-pager > .c-deck-pager__button:last-child {
    grid-column: 3;
  }
}
</style>
