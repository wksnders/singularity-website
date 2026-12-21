<script setup lang="ts">

import { computed } from 'vue';
import Breadcrumbs from '@/components/molecules/Breadcrumbs.vue';
import EmptyState from '@/components/molecules/EmptyState.vue';
import CalebrenaHero from '@/components/organisms/CalebrenaHero.vue';
import CalebrenaPage from '@/components/organisms/CalebrenaPage.vue';
import InvaderHero from '@/components/organisms/InvaderHero.vue';
import InvaderPage from '@/components/organisms/InvaderPage.vue';
import PathsPage from '@/components/organisms/PathsPage.vue';
import TerminusHero from '@/components/organisms/TerminusHero.vue';
import { provideCalebrenaRow } from '@/composables/useCalebrenaRow';
import { useDocumentTitle } from '@/composables/useDocumentTitle';
import { useEntityDoc } from '@/composables/useEntityDoc';
import { t } from '@/content';
import { game, invader, rogueAIById } from '@/data/universe';
import { realStory } from '@/site/invader';
import { to } from '@/site/links';

const props = defineProps<{ aiId: string }>();

const ai = computed(() => rogueAIById(props.aiId));
const slug = computed(() => `universe/incursions/${props.aiId}`);
const { meta } = useEntityDoc(() => slug.value);
const challenge = computed(() => realStory(meta('challenge', t('incursion.challengePlaceholder'))));

const heroFacts = computed(() => [
  `${game.incursionsPlayers} ${t('home.incursions.players')}`,
  t('incursion.hero.playTime', { minutes: invader.minutesPerPlayer }),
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

provideCalebrenaRow();

useDocumentTitle(() => ai.value?.name ?? t('incursion.missingTitle'));
</script>

<template>
  <div v-if="ai" class="inc1">
    <!-- Its own sections (#paths, #setup, #fight, #rules, #story); those ids are the page's public anchors. -->
    <template v-if="aiId === 'paths-of-terminus'">
      <TerminusHero id="encounter-hero" :title="ai.name" :mark="ai.brand" :coming="coming">
        <Breadcrumbs :crumbs="heroCrumbs" />
      </TerminusHero>
      <PathsPage :ai-id="aiId" :mark="ai.brand" />
    </template>

    <!-- Her own sections (#bastion, #setup, #read-a-hand, #phase, #rules, #story, #sendoff); those ids are the page's public anchors. -->
    <template v-else-if="aiId === 'calebrena'">
      <CalebrenaHero id="encounter-hero" :title="ai.name">
        <Breadcrumbs :crumbs="heroCrumbs" />
      </CalebrenaHero>
      <CalebrenaPage :ai-id="aiId" :mark="ai.brand" />
    </template>

    <!-- His own sections (#setup, #phase, #rules, #story, #sendoff); those ids are the page's public anchors. -->
    <template v-else-if="aiId === 'invader'">
      <InvaderHero id="encounter-hero" :title="ai.name" :mark="ai.brand" :lede="challenge" :facts="heroFacts">
        <Breadcrumbs :crumbs="heroCrumbs" />
      </InvaderHero>
      <InvaderPage :ai-id="aiId" :mark="ai.brand" />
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
</style>
