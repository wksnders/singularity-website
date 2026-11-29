<script setup lang="ts">

import { computed } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import BrandMark from '@/components/atoms/BrandMark.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import BandFoot from '@/components/molecules/BandFoot.vue';
import ScrollSpyRail from '@/components/molecules/ScrollSpyRail.vue';
import SectionBand from '@/components/molecules/SectionBand.vue';
import IncursionsHero from '@/components/organisms/IncursionsHero.vue';
import { getDoc, metaString, t } from '@/content';
import { firstParagraph } from '@/content/excerpt';
import { architechDesigns } from '@/data/programs';
import { bossGroups, bosses, dominationPack, incursionsHeroCards, rogueAIs } from '@/data/universe';
import { asset, isHidden, pictureSources, to } from '@/site/links';
import { scaledSizes } from '@/site/pageScale';
import type { SectionEntry } from '@/site/sections';

/* Matches .inc__bosses: two columns, four from 47.5em, inside the 70rem content column. */
const BOSS_SIZES = '(min-width: 70em) 266px, (min-width: 47.5em) 23vw, 45vw';
const PACK_SIZES = '(min-width: 387px) 240px, 62vw';
const LEVER_CARD_SIZES = { design: '(min-width: 47.5em) 150px, 124px', mutation: '(min-width: 47.5em) 138px, 112px' };
const MUTATION_PILE = 5;

const picture = (path: string) => ({ src: asset(path), sources: pictureSources(path) });
const fromCentre = (index: number, count: number) => index - (count - 1) / 2;

const designFaces = [...incursionsHeroCards.designs]
  .reverse()
  .map((id, index, all) => ({ ...picture(`/incursions/design-${id}-480.webp`), offset: fromCentre(index, all.length) }));
const mutationBack = picture(`/incursions/back-${incursionsHeroCards.mutationBack}-480.webp`);
const mutationPile = Array.from({ length: MUTATION_PILE }, (_, index) => fromCentre(index, MUTATION_PILE));

const architechDesignsInDatabase = to('cards', {}, { query: { game: 'incursions', type: 'architech' } });

const encounters = computed(() =>
  rogueAIs.map((ai) => {
    const doc = getDoc(`universe/incursions/${ai.id}`);
    const ids = bossGroups.find((group) => group.encounterId === ai.id)?.bossIds ?? [];
    return {
      id: ai.id,
      name: ai.name,
      brand: ai.brand,
      challenge: metaString(doc, 'challenge'),
      lore: firstParagraph(doc?.body ?? ''),
      bosses: ids.flatMap((id) => bosses.filter((boss) => boss.id === id)),
    };
  }),
);

const sections = computed<SectionEntry[]>(() => [
  ...encounters.value.map((encounter) => ({ id: encounter.id, label: encounter.name })),
  { id: 'mutations', label: t('incursions.sections.mutations') },
  { id: 'unlocks', label: t('incursions.sections.unlocks') },
  { id: 'next', label: t('incursions.sections.next') },
]);

const exits = computed(() =>
  [
    { key: 'learn', to: to('learn', {}, { hash: '#paths' }) },
    { key: 'cards', to: to('cards') },
    { key: 'story', to: to('story') },
  ]
    .filter((exit) => !isHidden(exit.to))
    .map((exit) => ({
      ...exit,
      kicker: t(`incursions.next.${exit.key}.kicker`),
      title: t(`incursions.next.${exit.key}.title`),
      body: t(`incursions.next.${exit.key}.body`),
    })),
);
</script>

<template>
  <div class="inc">
    <IncursionsHero />

    <ScrollSpyRail :sections="sections" />

    <!-- #roster is a public anchor: the hero and outside links land on the first encounter through it. -->
    <div id="roster" tabindex="-1">
      <SectionBand
        v-for="(encounter, index) in encounters"
        :id="encounter.id"
        :key="encounter.id"
        class="l-band--line-top"
        :class="{ 'l-band--alt': index % 2 }"
        :heading="encounter.name"
      >
        <p v-if="encounter.challenge" class="l-lede inc__body">{{ encounter.challenge }}</p>
        <p v-if="encounter.lore" class="inc__lore">{{ encounter.lore }}</p>

        <ul class="inc__bosses">
          <li v-for="boss in encounter.bosses" :key="boss.id" class="inc__boss">
            <ArtFrame
              :art="boss.art"
              ratio="5 / 7"
              radius="m"
              :placeholder="t('incursions.roster.artPlaceholder')"
              :sources="pictureSources(boss.art.src)"
              :sizes="scaledSizes(BOSS_SIZES)"
            />
            <h3 class="inc__boss-name">
              {{ boss.name }}
              <span class="inc__boss-epithet">{{ boss.epithet }}</span>
            </h3>
          </li>
        </ul>

        <BandFoot :to="to('incursion', { aiId: encounter.id })" :label="t('incursions.encounterMore')" />
      </SectionBand>
    </div>

    <SectionBand
      id="mutations"
      class="l-band--alt l-band--line-top"
      :heading="t('incursions.sections.mutations')"
    >
      <div class="inc__tune">
        <div class="l-surface inc__start">
          <MonoLabel as="span" size="xs" tone="faint">{{ t('incursions.mutations.start.label') }}</MonoLabel>
          <p class="inc__start-pair">
            <span class="inc__start-value inc__easier">{{ t('incursions.mutations.start.designs') }}</span>
            <span class="inc__start-value inc__harder">{{ t('incursions.mutations.start.mutations') }}</span>
          </p>
          <p class="inc__start-ways" aria-hidden="true">
            <MonoLabel as="span" size="xs" class="inc__easier">← {{ t('incursions.mutations.start.easier') }}</MonoLabel>
            <MonoLabel as="span" size="xs" class="inc__harder">{{ t('incursions.mutations.start.harder') }} →</MonoLabel>
          </p>
        </div>

        <div class="inc__lever inc__lever--easier inc__easier">
          <span class="inc__cards" aria-hidden="true">
            <picture
              v-for="card in designFaces"
              :key="card.src"
              class="inc__card inc__card--fanned"
              :style="{ '--offset': card.offset }"
            >
              <source v-for="source in card.sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="scaledSizes(LEVER_CARD_SIZES.design)" />
              <img :src="card.src" alt="" width="480" height="671" loading="lazy" decoding="async" />
            </picture>
          </span>
          <MonoLabel as="span" size="xs" class="inc__lever-label">{{ t('incursions.mutations.designs.label') }}</MonoLabel>
          <p class="inc__lever-count">{{ architechDesigns.length }}</p>
          <h3 class="inc__lever-title">{{ t('incursions.mutations.designs.title') }}</h3>
          <p class="inc__lever-body">{{ t('incursions.mutations.designs.body') }}</p>
          <p class="inc__lever-more">
            <BaseLink :to="architechDesignsInDatabase">{{ t('incursions.mutations.designs.exit') }}</BaseLink>
          </p>
        </div>

        <div class="inc__lever inc__lever--harder inc__harder">
          <span class="inc__cards" aria-hidden="true">
            <picture
              v-for="offset in mutationPile"
              :key="offset"
              class="inc__card inc__card--piled"
              :style="{ '--offset': offset }"
            >
              <source v-for="source in mutationBack.sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="scaledSizes(LEVER_CARD_SIZES.mutation)" />
              <img :src="mutationBack.src" alt="" width="480" height="671" loading="lazy" decoding="async" />
            </picture>
          </span>
          <MonoLabel as="span" size="xs" class="inc__lever-label">{{ t('incursions.mutations.twists.label') }}</MonoLabel>
          <p class="inc__lever-count">{{ t('incursions.mutations.twists.count') }}</p>
          <h3 class="inc__lever-title">{{ t('incursions.mutations.twists.title') }}</h3>
          <p class="inc__lever-body">{{ t('incursions.mutations.twists.body') }}</p>
        </div>
      </div>
    </SectionBand>

    <SectionBand
      id="unlocks"
      class="l-band--line-top inc__prize-band"
      :heading="t('incursions.sections.unlocks')"
    >
      <div class="inc__prize">
        <MonoLabel tone="faint">{{ t('incursions.unlocks.note') }}</MonoLabel>
        <div class="inc__prize-stage">
          <ArtFrame
            class="inc__pack"
            :class="{ 'inc__pack--render': dominationPack.src }"
            :art="{ ...dominationPack, alt: t('incursions.unlocks.packAlt') }"
            ratio="63 / 88"
            :radius="dominationPack.src ? 'none' : 'm'"
            :placeholder="t('incursions.unlocks.packPlaceholder')"
            :sources="pictureSources(dominationPack.src)"
            :sizes="PACK_SIZES"
          />
        </div>
        <h3 class="inc__prize-title">{{ t('incursions.unlocks.packTitle') }}</h3>
        <p class="inc__prize-lede">{{ t('incursions.unlocks.body1') }}</p>
        <ol class="inc__trials">
          <li v-for="encounter in encounters" :key="encounter.id">
            <RouterLink :to="{ hash: `#${encounter.id}` }" class="inc__trial">
              <BrandMark :icon="encounter.brand" :name="encounter.name" :size="44" />
              <span><span class="inc__trial-kicker">{{ t('incursions.unlocks.defeat') }}</span> {{ encounter.name }}</span>
              <span class="inc__trial-go" aria-hidden="true">↑</span>
            </RouterLink>
          </li>
        </ol>
        <p class="inc__prize-small">{{ t('incursions.unlocks.body2') }}</p>
      </div>
    </SectionBand>

    <SectionBand id="next" class="l-band--alt l-band--line-top" :heading="t('incursions.sections.next')">
      <MonoLabel tone="faint">{{ t('incursions.next.note') }}</MonoLabel>
      <p class="inc__aside">{{ t('incursions.next.prereq') }}</p>

      <ul class="l-grid inc__gap">
        <li v-for="exit in exits" :key="exit.key" class="inc__exit">
          <MonoLabel tone="faint">{{ exit.kicker }}</MonoLabel>
          <h3 class="inc__step-title">
            <RouterLink :to="exit.to">{{ exit.title }}</RouterLink>
          </h3>
          <p class="inc__step-body">{{ exit.body }}</p>
        </li>
      </ul>

      <BandFoot :to="to('universe')" :label="t('characters.exitUniverse')" />
    </SectionBand>
  </div>
</template>

<style>
.inc__exit {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.inc {
  --faction: var(--color-threat);
  --faction-text: var(--color-threat-text);
}

.inc__body {
  margin-top: var(--space-5);
}

.inc__gap {
  margin-top: var(--space-6);
}

.inc__step-title {
  margin-top: var(--space-3);
  font-family: var(--font-display);
  font-size: var(--size-h3);
  font-weight: 700;
}

.inc__step-body {
  margin-top: var(--space-2);
  font-size: var(--size-m);
  line-height: 1.55;
  color: var(--color-ink-soft);
}

.inc__aside {
  margin-top: var(--space-6);
  padding: var(--space-4) var(--space-5);
  border-left: 0.125rem solid var(--faction);
  max-width: 68ch;
  font-size: var(--size-m);
  line-height: 1.6;
  color: var(--color-ink-muted);
}

.inc__lore {
  margin-top: var(--space-4);
  max-width: var(--width-reading);
  font-size: var(--size-body);
  line-height: 1.65;
  color: var(--color-ink-soft);
}

.inc__bosses {
  margin-top: var(--space-8);
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-6) var(--space-4);
  padding: 0;
  list-style: none;
}

.inc__boss-name {
  margin-top: var(--space-3);
  font-family: var(--font-display);
  font-size: var(--size-h3);
  font-weight: 700;
}

.inc__boss-epithet {
  display: block;
  margin-top: var(--space-1);
  font-family: var(--font-body);
  font-size: var(--size-m);
  font-weight: 400;
  color: var(--faction-text);
}

@media (min-width: 47.5em) {
  .inc__bosses {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.inc__tune {
  display: grid;
  gap: var(--space-2);
  margin-top: var(--space-7);
}

.inc__easier {
  --lever: var(--color-accent);
  --rgb-lever: var(--rgb-accent);
}

.inc__harder {
  --lever: var(--color-threat-text);
  --rgb-lever: var(--rgb-threat-text);
}

.inc__start {
  margin-bottom: var(--space-5);
  padding: var(--space-6) var(--space-4) var(--space-7);
}

.inc__start-pair {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.inc__start-value {
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-s);
  background: var(--color-surface);
  font-family: var(--font-display);
  font-size: 1.375rem;
  font-weight: 700;
  line-height: 1;
  color: var(--lever);
}

.inc__start-ways {
  display: none;
}

.c-mono.inc__easier,
.c-mono.inc__harder {
  color: var(--lever);
}

/* --fan-reach is the fanned cards' full width over the block's: change it with .inc__card--fanned. */
.inc__cards {
  --mock-px: calc(100cqi / 300);
  --fan-reach: 1.41;

  position: relative;
  display: block;
  container-type: inline-size;
  width: min(15.5rem, 100% / var(--fan-reach));
  aspect-ratio: 300 / 230;
  margin: 0 auto var(--space-6);
}

.inc__card {
  position: absolute;
  left: 50%;
}

.inc__card img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: var(--radius-s);
  box-shadow: var(--elevation-2);
}

.inc__card--fanned {
  top: 50%;
  width: calc(150 * var(--mock-px));
  transform: translate(calc(-50% + var(--offset) * 86 * var(--mock-px)), -50%) rotate(calc(var(--offset) * 11deg));
  transform-origin: 50% 130%;
}

.inc__card--piled {
  bottom: 0;
  width: calc(138 * var(--mock-px));
  transform: translateX(calc(-50% + var(--offset) * 26 * var(--mock-px))) rotate(calc(var(--offset) * 5deg))
    translateY(calc(max(var(--offset), -1 * var(--offset)) * 4 * var(--mock-px)));
}

.c-mono.inc__lever-label {
  display: inline-block;
  padding: var(--space-2) var(--space-3);
  border: 1px solid rgba(var(--rgb-lever), 0.5);
  border-radius: var(--radius-pill);
  letter-spacing: var(--track-label-tight);
  color: var(--lever);
}

.inc__lever-count {
  margin-top: var(--space-4);
  font-family: var(--font-display);
  font-size: 4rem;
  font-weight: 700;
  line-height: 0.82;
  color: var(--lever);
}

.inc__lever-title {
  margin-top: var(--space-3);
  font-family: var(--font-display);
  font-size: 1.375rem;
  font-weight: 700;
  line-height: 1.1;
}

.inc__lever-body {
  margin-top: var(--space-3);
  font-size: var(--size-body);
  line-height: 1.55;
  color: var(--color-ink-soft);
}

.inc__lever-more {
  margin-top: var(--space-6);
}

@media (min-width: 47.5em) {
  .inc__tune {
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr) minmax(0, 1.2fr);
    grid-template-areas: 'easier start harder';
    gap: var(--space-9);
    margin-top: var(--space-12);
  }

  .inc__start {
    grid-area: start;
    align-self: center;
    margin-bottom: 0;
    text-align: center;
  }

  .inc__start-pair {
    justify-content: center;
  }

  .inc__start-ways {
    display: flex;
    justify-content: space-between;
    margin-top: var(--space-4);
  }

  .inc__lever--easier {
    grid-area: easier;
  }

  .inc__lever--harder {
    grid-area: harder;
    text-align: right;
  }

  .inc__cards {
    --cards-width: min(18.75rem, 100% / var(--fan-reach));

    width: var(--cards-width);
    margin-left: calc(var(--cards-width) * (var(--fan-reach) - 1) / 2);
  }

  .inc__lever--harder .inc__cards {
    margin-inline: auto 0;
  }

  .inc__lever-count {
    font-size: 5.25rem;
  }

  .inc__lever-title {
    font-size: 1.625rem;
  }
}

/* From here the page margin is wide enough for the fan to overhang its column. */
@media (min-width: 77.5em) {
  .inc__cards {
    --cards-width: 18.75rem;

    margin-left: 0;
  }
}

/* The glow behind the pack spills past the column; clipped at the band, not the page, or phones scroll sideways. */
.inc__prize-band {
  overflow-x: clip;
}

.inc__prize {
  display: grid;
  justify-items: center;
  gap: var(--space-4);
  text-align: center;
}

.inc__prize-stage {
  position: relative;
  display: grid;
  place-items: center;
  padding-block: var(--space-6);
}

.inc__prize-stage::before {
  content: '';
  position: absolute;
  inset: -10% -60%;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(var(--rgb-threat), 0.5), rgba(var(--rgb-threat), 0.12) 60%, transparent);
  filter: blur(1.5rem);
  pointer-events: none;
}

.inc__pack {
  position: relative;
  width: min(62vw, 15rem);
  rotate: -4deg;
  box-shadow: var(--elevation-2), 0 0 2rem rgba(var(--rgb-threat), 0.55), 0 0 0 1px rgba(var(--rgb-threat), 0.6);
}

.inc__pack.inc__pack--render {
  rotate: none;
  background: transparent;
  box-shadow: none;
  filter: drop-shadow(0 1rem 1.25rem rgba(0, 0, 0, 0.55));
}

.inc__prize-title {
  font-family: var(--font-display);
  font-size: clamp(2.25rem, 6vw, 3.75rem);
  font-weight: 700;
  line-height: 0.95;
  color: var(--color-threat-text);
}

.inc__prize-lede {
  max-width: 34rem;
  font-size: var(--size-body-l);
  line-height: 1.6;
  color: var(--color-ink-soft);
}

.inc__trials {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-3);
  margin-top: var(--space-2);
  padding: 0;
  list-style: none;
}

.inc__trial {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-5) var(--space-2) var(--space-2);
  border: 1px solid rgba(var(--rgb-threat), 0.5);
  border-radius: var(--radius-pill);
  background: rgba(var(--rgb-threat), 0.08);
  font-weight: 600;
  color: var(--color-ink);
  text-decoration: none;
  transition:
    background-color var(--dur-2) var(--ease-out),
    border-color var(--dur-2) var(--ease-out);
}

.inc__trial:hover {
  border-color: var(--color-threat);
  background: rgba(var(--rgb-threat), 0.2);
}

.inc__trial-go {
  color: var(--color-threat-text);
}

.inc__trial-kicker {
  margin-right: var(--space-1);
  font-family: var(--font-label);
  font-size: var(--size-label-xs);
  font-weight: 500;
  letter-spacing: var(--track-label);
  text-transform: uppercase;
  color: var(--color-ink-muted);
}

.inc__prize-small {
  font-size: var(--size-s);
  color: var(--color-ink-muted);
}
</style>
