<script setup lang="ts">
import { ref, useId } from 'vue';
import type { Faction } from '@/data/types';
import { factionInks } from '@/site/factionInks';

export interface DeckGroup {
  faction: Faction;
  decks: { id: string; name: string; note: string | null }[];
}

defineProps<{ groups: DeckGroup[]; picked: string }>();
defineEmits<{ pick: [id: string] }>();

const uid = useId();
const root = ref<HTMLElement | null>(null);
defineExpose({ focusPicked: () => root.value?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true }) });
</script>

<template>
  <div ref="root" class="c-deck-list">
    <div v-for="{ faction, decks } in groups" :key="faction.id" :style="factionInks(faction)">
      <p :id="`${uid}-${faction.id}`" class="c-deck-list__faction">{{ faction.name }}</p>
      <ul class="c-deck-list__decks" :aria-labelledby="`${uid}-${faction.id}`">
        <li v-for="deck in decks" :key="deck.id">
          <button type="button" class="c-deck-list__deck" :aria-pressed="deck.id === picked" @click="$emit('pick', deck.id)">
            <span>{{ deck.name }}</span>
            <span v-if="deck.note" class="c-deck-list__note">{{ deck.note }}</span>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<style>
.c-deck-list {
  display: grid;
  gap: var(--space-5);
}

.c-deck-list__faction {
  font-family: var(--font-faction);
  font-size: 1.125rem;
  color: var(--faction-text);
}

.c-deck-list__decks {
  margin-top: var(--space-1);
  list-style: none;
}

.c-deck-list__deck {
  display: grid;
  align-content: center;
  width: 100%;
  min-height: 2.75rem;
  padding: 0.35rem var(--space-3);
  border: 0;
  border-left: 2px solid var(--color-line-strong);
  background: none;
  color: var(--color-ink);
  font: inherit;
  font-size: var(--size-body);
  line-height: 1.25;
  text-align: left;
  cursor: pointer;
}

.c-deck-list__deck:hover {
  background: rgba(var(--rgb-ink), 0.06);
}

.c-deck-list__deck[aria-pressed='true'] {
  border-color: var(--faction);
  background: color-mix(in srgb, var(--faction) 18%, transparent);
  font-weight: 600;
}

.c-deck-list__note {
  font-size: var(--size-s);
  font-weight: 400;
  color: var(--color-ink-muted);
}

@media (max-width: 59.99em) {
  .c-deck-list {
    grid-template-columns: 1fr 1fr;
    gap: var(--space-5) var(--space-4);
  }
}

@media (max-width: 47.99em) {
  .c-deck-list__faction {
    font-size: 0.875rem;
  }
}

/* Large browser text on a phone: two names do not fit side by side. */
@media (max-width: 18em) {
  .c-deck-list {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (forced-colors: active) {
  .c-deck-list__deck[aria-pressed='true'] {
    outline: 2px solid;
    outline-offset: -2px;
  }
}
</style>
