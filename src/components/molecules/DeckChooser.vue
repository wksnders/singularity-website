<script setup lang="ts">
/* Phones only: wider screens show DeckList. */
import { computed, ref } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import ChamferPlate from '@/components/atoms/ChamferPlate.vue';
import DeckArt from '@/components/atoms/DeckArt.vue';
import type { DeckGroup } from '@/components/molecules/DeckList.vue';
import { t } from '@/content';
import { factionInks } from '@/site/factionInks';
import { environmentSources } from '@/site/links';

const props = defineProps<{ groups: DeckGroup[]; picked: string }>();
/** `faction` carries the id of that faction's first deck. */
defineEmits<{ pick: [id: string]; faction: [id: string] }>();

const here = computed(() => props.groups.find(({ decks }) => decks.some((deck) => deck.id === props.picked))!);
const tiles = ref<HTMLElement | null>(null);
defineExpose({ focusPicked: () => tiles.value?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true }) });
</script>

<template>
  <nav class="c-deck-chooser" :aria-label="t('deckBuilding.decks.pick')" :style="factionInks(here.faction)">
    <div class="c-deck-chooser__factions">
      <button
        v-for="group in groups"
        :key="group.faction.id"
        type="button"
        class="c-deck-chooser__button"
        :aria-pressed="group === here"
        :style="factionInks(group.faction)"
        @click="$emit('faction', group.decks[0].id)"
      >
        <ChamferPlate as="span" :tabbed="false" :textured="false" sheen class="c-deck-chooser__plate c-deck-chooser__faction">
          <span class="c-deck-chooser__detail" aria-hidden="true">
            <ArtFrame :art="group.faction.environment" :sources="environmentSources(group.faction.id)" ratio="auto" sizes="50vw" />
          </span>
          {{ group.faction.name }}
        </ChamferPlate>
      </button>
    </div>
    <ul ref="tiles" class="c-deck-chooser__decks">
      <li v-for="deck in here.decks" :key="deck.id">
        <button type="button" class="c-deck-chooser__button" :aria-pressed="deck.id === picked" @click="$emit('pick', deck.id)">
          <ChamferPlate as="span" :tabbed="false" :textured="false" sheen class="c-deck-chooser__plate c-deck-chooser__deck">
            <span class="c-deck-chooser__detail" aria-hidden="true" />
            <DeckArt :deck-id="deck.id" class="c-deck-chooser__art" sizes="160px" />
            <span class="c-deck-chooser__name">{{ deck.name }}</span>
            <span v-if="deck.note" class="c-deck-chooser__note">{{ deck.note }}</span>
          </ChamferPlate>
        </button>
      </li>
    </ul>
  </nav>
</template>

<style>
.c-deck-chooser__button {
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-ink);
  font: inherit;
  text-align: center;
  cursor: pointer;
}

.c-deck-chooser__factions,
.c-deck-chooser__decks {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2) var(--space-3);
}

/* The row gap holds the art that rises over each tile. */
.c-deck-chooser__decks {
  row-gap: 1.75rem;
  margin-top: 2.5rem;
  list-style: none;
}

.c-deck-chooser__decks li:last-child:nth-child(odd) {
  grid-column: 1 / -1;
}

.c-plate.c-deck-chooser__plate {
  --chamfer: 0.75rem;
  --plate-edge: var(--color-line-strong);
}

[aria-pressed='true'] > .c-plate.c-deck-chooser__plate {
  --plate-edge: var(--faction);
}

.c-deck-chooser__faction {
  display: grid;
  align-items: end;
  min-height: 5rem;
  padding: var(--space-2) 0;
  font-family: var(--font-faction);
  font-size: 0.875rem;
  line-height: 1.2;
  color: var(--faction-text);
}

.c-deck-chooser__deck {
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
  padding: 0 var(--space-2) var(--space-3);
}

.c-deck-chooser__art {
  width: calc(6rem * var(--shape));
  margin: -1.25rem 0 var(--space-2);
}

.c-deck-chooser__name {
  font-weight: 600;
  line-height: 1.2;
}

[aria-pressed='true'] .c-deck-chooser__name {
  color: var(--faction-text);
}

.c-deck-chooser__note {
  margin-top: 0.15rem;
  font-size: var(--size-s);
  line-height: 1.25;
  color: var(--color-ink-muted);
}

/* Over the plate's fill, under its content. */
.c-deck-chooser__detail {
  position: absolute;
  inset: 1px;
  z-index: -2;
  clip-path: var(--plate);
  pointer-events: none;
}

.c-deck-chooser__factions [aria-pressed='false'] .c-deck-chooser__detail {
  opacity: 0.45;
}

.c-deck-chooser__detail > .c-art {
  position: absolute;
  inset: 0;
}

.c-deck-chooser__faction > .c-deck-chooser__detail::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, var(--color-hardware) 15%, rgba(var(--rgb-bg), 0.7) 40%, transparent 85%);
}

/* The mask centres the texture's one shape (`--motif-x`, `--motif-y`) across the tile, and fades it out before the words. */
.c-deck-chooser__deck > .c-deck-chooser__detail::before {
  --wide: 30rem;
  --middle: 3.25rem;

  content: '';
  position: absolute;
  inset: 0;
  background: var(--faction-text);
  opacity: 0.5;
  mask:
    var(--faction-texture) calc(50% + var(--wide) * (0.5 - var(--motif-x))) calc(var(--middle) - var(--wide) * var(--motif-y)) / var(--wide),
    radial-gradient(7rem 5.5rem at 50% var(--middle), #000 40%, transparent),
    linear-gradient(to bottom, #000 3.25rem, transparent 4.75rem);
  mask-composite: intersect;
}

/* Large browser text on a phone: two names do not fit side by side. */
@media (max-width: 18em) {
  .c-deck-chooser__factions,
  .c-deck-chooser__decks {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (forced-colors: active) {
  .c-deck-chooser__button[aria-pressed='true'] {
    outline: 2px solid;
  }
}
</style>
