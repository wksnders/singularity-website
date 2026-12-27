<script setup lang="ts">
/** The one page a faction takes over whole; --faction / --faction-text come from data records, never per-faction CSS. */
import { computed } from 'vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import Breadcrumbs from '@/components/molecules/Breadcrumbs.vue';
import BrandTile from '@/components/molecules/BrandTile.vue';
import ContentCard from '@/components/molecules/ContentCard.vue';
import EmptyState from '@/components/molecules/EmptyState.vue';
import EntityTile from '@/components/molecules/EntityTile.vue';
import MarkdownBlock from '@/components/molecules/MarkdownBlock.vue';
import PageHero from '@/components/organisms/PageHero.vue';
import { useDocumentTitle } from '@/composables/useDocumentTitle';
import { useEntityDoc } from '@/composables/useEntityDoc';
import { t } from '@/content';
import {
  brandsOfFaction,
  factionById,
  factions,
  membersOfFaction,
  programsOfBrand,
  ringNeighbours,
} from '@/data/universe';
import { brandOneLiner, brandRowNote } from '@/site/brands';
import { cardRows, defaultFacets, inFacets } from '@/site/cards';
import { factionTags } from '@/site/characters';
import { environmentSources, isHidden, to } from '@/site/links';
import type { Character } from '@/data/types';

const props = defineProps<{ factionId: string }>();

const faction = computed(() => factionById(props.factionId));
const { has: hasLore, meta } = useEntityDoc(() => `universe/factions/${props.factionId}`);

const name = computed(() => meta('name', faction.value?.name ?? ''));
const tagline = computed(() => meta('tagline', faction.value?.tagline ?? ''));
const shortName = computed(() => meta('shortName', name.value));

useDocumentTitle(() => name.value);

const brands = computed(() => (faction.value ? brandsOfFaction(faction.value.id) : []));
const programTotal = computed(() =>
  brands.value.reduce((total, brand) => total + programsOfBrand(brand.id).length, 0),
);

/* Counted through the gallery's own filter, so the exit card cannot drift from what the link lands on: it takes characters and any-faction cards too, not just this faction's programs. */
const galleryTotal = computed(
  () =>
    cardRows.filter((row) => inFacets(row, { ...defaultFacets(), faction: props.factionId }))
      .length,
);

const cast = computed<Character[]>(() => (faction.value ? membersOfFaction(faction.value.id) : []));

const neighbours = computed(() => {
  const ring = ringNeighbours(factions, factions.findIndex((f) => f.id === props.factionId));
  if (!ring) return { prev: null, next: null, position: null };
  const { prev, next, position } = ring;
  return {
    prev: { label: prev.name, to: to('faction', { factionId: prev.id }) },
    next: { label: next.name, to: to('faction', { factionId: next.id }) },
    position: { label: t('faction.hero.position'), ...position },
  };
});

/* The hero's height times the painting's 2.37 to 1 shape: keep in step with `min-height` below. */
const HERO_SIZES = 'max(100vw, min(190vh, 1707px))';

const heroSources = computed(() =>
  faction.value?.environment ? environmentSources(faction.value.id) : [],
);

const HERO_FOCAL = { x: 0.5, y: 0.58 };
</script>

<template>
  <div
    v-if="faction"
    class="faction"
    :style="{ '--faction': faction.color, '--faction-text': faction.colorText }"
  >
    <PageHero
      :art="faction.environment"
      :sources="heroSources"
      :focal="HERO_FOCAL"
      :placeholder="t('faction.hero.artPlaceholder')"
      :pending-note="faction.environment ? undefined : t('faction.hero.pending')"
      glow="110% 80% at 76% 8%"
      min-height="min(80dvh, 45rem)"
      :sizes="HERO_SIZES"
    >
      <Breadcrumbs
        :crumbs="[{ label: t('ia.universe.label'), to: to('universe') }, { label: name }]"
        :prev="neighbours.prev"
        :next="neighbours.next"
        :position="neighbours.position"
      />
      <h1 class="faction__name">{{ name }}</h1>
      <p class="faction__tagline">{{ tagline }}</p>

      <MarkdownBlock v-if="hasLore" :slug="`universe/factions/${factionId}`" measure class="faction__lore" />
      <p v-else class="l-lede faction__lore-placeholder">{{ t('faction.hero.lorePlaceholder') }}</p>

      <p class="faction__stats">
        <span>{{ brands.length }} {{ t('faction.stats.brands') }}</span>
        <span>{{ programTotal }} {{ t('faction.stats.programs') }}</span>
        <span>{{ cast.length }} {{ t('faction.stats.characters') }}</span>
      </p>
    </PageHero>

    <section id="characters" tabindex="-1" class="l-band l-band--line-top">
      <div class="l-wrap">
        <h2 class="faction__h2">{{ t('faction.cast.title') }} {{ shortName }}</h2>
        <div class="l-grid l-grid--tiles faction__gap">
          <EntityTile
            v-for="character in cast"
            :key="character.id"
            :to="to('character', { characterId: character.id }, { query: { faction: faction.id } })"
            :art="character.cardArt"
            :epithet="character.epithet"
            :name="character.name"
            :tags="factionTags(character)"
            :placeholder="t('character.cardArtPlaceholder')"
          />
        </div>
      </div>
    </section>

    <section class="l-band l-band--alt l-band--line-top">
      <div class="l-wrap">
        <h2 class="faction__h2">{{ t('faction.brands.title') }}</h2>
        <MonoLabel tone="faint">{{ t('faction.brands.note') }}</MonoLabel>
        <div class="l-grid l-grid--wide faction__gap">
          <BrandTile
            v-for="brand in brands"
            :key="brand.id"
            :brand="brand"
            :faction="faction"
            :descriptor="brandOneLiner(brand)"
            :note="brandRowNote(brand)"
          />
        </div>
      </div>
    </section>

    <section class="l-band l-band--line-top">
      <div class="l-wrap l-grid l-grid--wide">
        <ContentCard
          v-if="!isHidden(to('story'))"
          :heading-level="2"
          :to="to('story', {}, { hash: '#chapters' })"
          :kicker="t('ia.story.label')"
          :title="`${shortName} ${t('faction.exits.storyTitle')}`"
          :body="t('faction.exits.storyBody')"
        />
        <ContentCard
          :heading-level="2"
          :to="to('cards', {}, { query: { faction: faction.id } })"
          :kicker="t('faction.exits.cardsKicker')"
          :title="`${galleryTotal} ${shortName} ${t('faction.exits.cardsUnit')}`"
          :body="t('faction.exits.cardsBody')"
        />
      </div>
    </section>
  </div>

  <section v-else class="l-band">
    <div class="l-wrap l-wrap--reading">
      <EmptyState
        :title="t('faction.missingTitle')"
        :body="t('faction.missingBody')"
      />
    </div>
  </section>
</template>

<style>
.faction__name {
  margin-top: var(--space-6);
  font-family: var(--font-faction);
  font-size: min(clamp(2rem, 6.4vw, 4rem), 15vw);
  font-weight: 400;
  letter-spacing: normal;
}

.faction__tagline {
  margin-top: var(--space-2);
  font-size: var(--size-body-l);
  color: var(--faction-text);
}

/* Not `.l-lede`: that loads before MarkdownBlock's `.c-prose`, which would win back its 1.65 and the reading width. */
.faction__lore {
  margin-top: var(--space-6);
  max-width: 60ch;
  font-size: var(--size-body-l);
  line-height: 1.6;
  color: var(--color-ink-soft);
}

.faction__lore-placeholder {
  margin-top: var(--space-6);
}

.faction__stats {
  margin-top: var(--space-6);
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  font-family: var(--font-label);
  font-weight: 600;
  font-size: var(--size-label-s);
  letter-spacing: var(--track-label-tight);
  text-transform: uppercase;
  color: var(--color-ink-muted);
}

.faction__stats span {
  padding: var(--space-2) var(--space-4);
  border: 1px solid rgba(var(--rgb-ink), 0.2);
  border-radius: var(--radius-pill);
  white-space: nowrap;
}

.faction__h2 {
  font-size: var(--size-h2);
}

.faction__gap {
  margin-top: var(--space-6);
}
</style>
