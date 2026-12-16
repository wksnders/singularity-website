<script setup lang="ts">

import { computed } from 'vue';
import BrandMark from '@/components/atoms/BrandMark.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import TbdValue from '@/components/atoms/TbdValue.vue';
import BandFoot from '@/components/molecules/BandFoot.vue';
import Breadcrumbs from '@/components/molecules/Breadcrumbs.vue';
import EmptyState from '@/components/molecules/EmptyState.vue';
import MarkdownBlock from '@/components/molecules/MarkdownBlock.vue';
import ScrollSpyRail from '@/components/molecules/ScrollSpyRail.vue';
import SectionIndex from '@/components/molecules/SectionIndex.vue';
import SectionBand from '@/components/molecules/SectionBand.vue';
import CalebrenaHero from '@/components/organisms/CalebrenaHero.vue';
import CalebrenaPage from '@/components/organisms/CalebrenaPage.vue';
import InvaderHero from '@/components/organisms/InvaderHero.vue';
import PageHero from '@/components/organisms/PageHero.vue';
import PathsPage from '@/components/organisms/PathsPage.vue';
import TerminusHero from '@/components/organisms/TerminusHero.vue';
import { provideCalebrenaRow } from '@/composables/useCalebrenaRow';
import { useDocumentTitle } from '@/composables/useDocumentTitle';
import { useEntityDoc } from '@/composables/useEntityDoc';
import { provideSections } from '@/composables/useSections';
import { t } from '@/content';
import { game, rogueAIById, rogueAIs } from '@/data/universe';
import { pad } from '@/site/format';
import { to } from '@/site/links';
import type { SectionEntry } from '@/site/sections';

const props = defineProps<{ aiId: string }>();

const ai = computed(() => rogueAIById(props.aiId));
const position = computed(() => rogueAIs.findIndex((entry) => entry.id === props.aiId) + 1);

const others = computed(() => rogueAIs.filter((entry) => entry.id !== props.aiId));

const slug = computed(() => `universe/incursions/${props.aiId}`);
const { has: hasLore, meta } = useEntityDoc(() => slug.value);
const challenge = computed(() => meta('challenge', t('incursion.challengePlaceholder')));

const OWN_HEROES: Partial<Record<string, 'terminus' | 'calebrena' | 'invader'>> = { 'paths-of-terminus': 'terminus', calebrena: 'calebrena', invader: 'invader' };
const ownHero = computed(() => OWN_HEROES[props.aiId]);
const isPaths = computed(() => props.aiId === 'paths-of-terminus');
const isCalebrena = computed(() => props.aiId === 'calebrena');

const heroFacts = computed(() => [
  `${game.incursionsPlayers} ${t('home.incursions.players')}`,
  t('incursion.hero.playTime', { minutes: game.minutesPerPlayer }),
]);

const coming = computed(() => ({
  from: t('incursion.paths.titleFrom'),
  keep: t('incursion.paths.titleKeep'),
  to: t('incursion.paths.titleTo'),
  tail: t('incursion.paths.titleTail'),
}));

const heroCrumbs = computed(() => [
  { label: t('ia.universe.incursions.label'), to: to('incursions') },
  { label: ai.value?.name ?? '' },
]);

const sections = computed<SectionEntry[]>(() => [
  { id: 'lore', label: t('incursion.sections.lore') },
  { id: 'challenge', label: t('incursion.sections.challenge') },
  { id: 'fights', label: t('incursion.sections.fights') },
  { id: 'exits', label: t('incursion.sections.exits') },
]);

provideSections(sections);
provideCalebrenaRow();

useDocumentTitle(() => ai.value?.name ?? t('incursion.missingTitle'));
</script>

<template>
  <div v-if="ai" class="inc1">
    <TerminusHero v-if="ownHero === 'terminus'" id="encounter-hero" :title="ai.name" :mark="ai.brand" :coming="isPaths ? coming : undefined">
      <Breadcrumbs :crumbs="heroCrumbs" />
    </TerminusHero>

    <CalebrenaHero v-else-if="ownHero === 'calebrena'" id="encounter-hero" :title="ai.name">
      <Breadcrumbs :crumbs="heroCrumbs" />
    </CalebrenaHero>

    <InvaderHero v-else-if="ownHero === 'invader'" id="encounter-hero" :title="ai.name" :mark="ai.brand" :lede="challenge" :facts="heroFacts">
      <Breadcrumbs :crumbs="heroCrumbs" />
    </InvaderHero>

    <PageHero
      v-else
      :art="ai.art"
      :placeholder="t('incursion.hero.artPlaceholder')"
      :pending-note="t('incursion.hero.pending')"
      glow="100% 80% at 24% 6%"
      min-height="min(72dvh, 40rem)"
    >
      <Breadcrumbs
        :crumbs="[
          { label: t('ia.universe.label'), to: to('universe') },
          { label: t('ia.universe.incursions.label'), to: to('incursions') },
          { label: ai.name },
        ]"
      />
      <MonoLabel tone="faint">{{ t('incursion.hero.kind') }}</MonoLabel>
      <h1 class="inc1__title">
        <BrandMark :icon="ai.brand" :name="ai.name" :size="44" />
        {{ ai.name }}
      </h1>
      <p class="inc1__lede">{{ t('incursion.hero.taglinePlaceholder') }}</p>

      <p class="inc1__facts">
        <span>{{ t('ia.universe.incursions.label') }}</span>
        <span>{{ game.incursionsPlayers }} {{ t('home.incursions.players') }}</span>
        <span>{{ t('incursion.hero.playTime', { minutes: game.minutesPerPlayer }) }}</span>
        <span>
          {{ t('incursion.hero.position') }} {{ pad(position) }}
          {{ t('brand.of') }} {{ pad(rogueAIs.length) }}
        </span>
      </p>

      <SectionIndex :sections="sections" />
    </PageHero>

    <!-- The Paths page has its own sections (#paths, #setup, #fight, #rules, #story) in place of the four below; those ids are its public anchors. -->
    <PathsPage v-if="isPaths" :ai-id="aiId" :mark="ai.brand" />

    <!-- Calebrena's own sections (#bastion, #setup, #read-a-hand, #phase, #rules, #story, #sendoff) replace the four below, and those ids are her page's public anchors. -->
    <CalebrenaPage v-else-if="isCalebrena" :ai-id="aiId" :mark="ai.brand" />

    <template v-else>
      <ScrollSpyRail :key="aiId" :sections="sections" :hide-over-ids="ownHero ? ['encounter-hero'] : undefined" />

      <SectionBand id="lore" class="l-band--line-top" :heading="t('incursion.sections.lore')">
        <MonoLabel tone="faint">{{ t('incursion.loreNote') }}</MonoLabel>
        <MarkdownBlock v-if="hasLore" :slug="slug" measure class="inc1__lore" />
        <p v-else class="inc1__body">{{ t('incursion.lorePlaceholder') }}</p>

        <BandFoot :to="to('learn', {}, { hash: '#paths' })" :label="t('incursions.exitHow')" />
      </SectionBand>

      <SectionBand
        id="challenge"
        class="l-band--alt l-band--line-top"
        :heading="t('incursion.sections.challenge')"
      >
        <MonoLabel tone="faint">{{ t('incursion.challengeNote') }}</MonoLabel>
        <p class="inc1__body inc1__challenge">{{ challenge }}</p>
      </SectionBand>

      <SectionBand id="fights" class="l-band--line-top" :heading="t('incursion.sections.fights')">
        <MonoLabel tone="faint">{{ t('incursion.fightsNote') }}</MonoLabel>
        <p class="inc1__body">{{ t('incursion.fightsPlaceholder') }}</p>

        <div class="l-split">
          <div class="l-split__main">
            <MonoLabel tone="faint">{{ t('incursion.decidesNote') }}</MonoLabel>
            <p class="inc1__body">{{ t('incursion.decidesPlaceholder') }}</p>
          </div>

          <div class="l-split__aside inc1__mutations">
            <MonoLabel tone="faint">{{ t('incursion.mutationsLabel') }}</MonoLabel>
            <TbdValue />
            <p class="inc1__aside">{{ t('incursion.mutationsNote') }}</p>
          </div>
        </div>

        <BandFoot
          :to="to('incursions', {}, { hash: '#mutations' })"
          :label="t('incursions.sections.mutations')"
        />
      </SectionBand>

      <SectionBand
        id="exits"
        class="l-band--alt l-band--line-top"
        :heading="t('incursion.sections.exits')"
      >
        <MonoLabel tone="faint">{{ t('incursion.exitsOthers') }}</MonoLabel>

        <ul class="l-grid">
          <li v-for="other in others" :key="other.id" class="inc1__exit">
            <MonoLabel tone="faint">{{ t('incursion.hero.kind') }}</MonoLabel>
            <h3 class="inc1__exit-name">
              <RouterLink :to="to('incursion', { aiId: other.id })">{{ other.name }}</RouterLink>
            </h3>
            <p class="inc1__body">{{ t('incursion.hero.taglinePlaceholder') }}</p>
          </li>

          <li class="inc1__exit">
            <MonoLabel tone="faint">{{ t('incursion.exitsMode') }}</MonoLabel>
            <h3 class="inc1__exit-name">
              <RouterLink :to="to('incursions')">{{ t('incursion.modeTitle') }}</RouterLink>
            </h3>
            <p class="inc1__body">{{ t('incursion.modeBody') }}</p>
          </li>
        </ul>

        <BandFoot
          :to="to('learn', {}, { hash: '#paths' })"
          :label="t('incursion.exitLearn')"
        />
      </SectionBand>
    </template>
  </div>

  <section v-else class="l-band">
    <div class="l-wrap l-wrap--reading">
      <EmptyState :title="t('incursion.missingTitle')" :body="t('incursion.missingBody')" />
    </div>
  </section>
</template>

<style>
.inc1 {
  --faction: var(--color-threat);
  --faction-text: var(--color-threat-text);
}

.inc1__title {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  margin-top: var(--space-4);
  font-size: clamp(2.1rem, 6.72vw, 4.2rem);
}

.inc1__lede {
  margin-top: var(--space-4);
  max-width: 60ch;
  font-size: var(--size-body-l);
  color: var(--color-ink-muted);
}

.inc1__facts {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-5);
  margin-top: var(--space-5);
  font-family: var(--font-label);
  font-weight: 500;
  font-size: var(--size-s);
  color: var(--color-ink-soft);
}

.inc1__body,
.inc1__lore {
  margin-top: var(--space-4);
  max-width: 62ch;
}

.inc1__mutations {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}

.inc1__aside {
  color: var(--color-ink-soft);
}

.inc1__exit {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.inc1__exit-name {
  font-size: var(--size-body-l);
}

.inc1__challenge {
  font-size: var(--size-body-l);
  color: var(--color-ink);
}
</style>
