<script setup lang="ts">
// Also the not-found route (`meta.notFound`), and any page of its own that is not written yet (`meta.soon` names its destination).
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import BaseLink from '@/components/atoms/BaseLink.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import Breadcrumbs from '@/components/molecules/Breadcrumbs.vue';
import PageHero from '@/components/organisms/PageHero.vue';
import SecondaryHero from '@/components/organisms/SecondaryHero.vue';
import { t } from '@/content';
import { learnHeroArt } from '@/data/universe';
import { NOT_FOUND, soonDestination } from '@/site/soon';
import { pictureSources, resolveLink, to } from '@/site/links';

const HERO_MIN_HEIGHT = 'min(72svh, 40rem)';
const HERO_SIZES = '(orientation: portrait) 241vw, 100vw';
const heroSources = pictureSources(learnHeroArt.src);

const route = useRoute();
const destination = computed(() =>
  route.meta.notFound ? NOT_FOUND : soonDestination(typeof route.meta.soon === 'string' ? route.meta.soon : route.hash),
);
/* Asked of the route and not the destination, which `/soon#deck-building` shares. */
const painted = computed(() => route.meta.soon === 'deck-building');
const kicker = computed(() => t(`soon.kicker.${destination.value.kind}`));

const title = computed(() => t(`soon.d.${destination.value.id}.title`));
const body = computed(() => t(`soon.d.${destination.value.bodyOf ?? destination.value.id}.body`));
</script>

<template>
  <template v-if="painted">
    <PageHero :art="learnHeroArt" :sources="heroSources" :sizes="HERO_SIZES" :min-height="HERO_MIN_HEIGHT" tone="clear">
      <Breadcrumbs :crumbs="[{ label: t('ia.learn.label'), to: to('learn') }, { label: t('soon.d.deck-building.name') }]" />
      <h1 class="l-page-title">{{ t('soon.d.deck-building.name') }}</h1>
    </PageHero>
    <section class="l-band soon__written">
      <div class="l-wrap l-wrap--reading">
        <MonoLabel tone="accent">{{ kicker }}</MonoLabel>
        <h2 class="soon__title">{{ title }}</h2>
        <p class="l-lede l-lede--narrow soon__body">{{ body }}</p>
      </div>
    </section>
  </template>
  <SecondaryHero v-else glow="80% 60% at 30% 0%">
    <MonoLabel tone="accent">
      {{ kicker }}
    </MonoLabel>
    <h1 class="soon__title">{{ title }}</h1>
    <p class="l-lede l-lede--narrow soon__body">{{ body }}</p>
  </SecondaryHero>

  <section class="l-band">
    <div class="l-wrap l-wrap--reading">
      <MonoLabel tone="faint">{{ t('soon.alsoTitle') }}</MonoLabel>
      <ul class="soon__also">
        <li v-for="item in destination.also" :key="item.key">
          <BaseLink :link="resolveLink(item)">{{ t(item.key) }}</BaseLink>
        </li>
      </ul>
      <UiButton :to="to('home')" class="soon__back">{{ t('soon.back') }}</UiButton>
    </div>
  </section>
</template>

<style>
.soon__title {
  margin-top: var(--space-4);
  font-size: var(--size-h2);
}

.soon__body {
  margin-top: var(--space-5);
}

.soon__written {
  padding-bottom: 0;
}

.soon__also {
  margin-top: var(--space-4);
  display: grid;
  gap: var(--space-3);
  list-style: none;
  font-size: var(--size-body-l);
}

.soon__back {
  margin-top: var(--space-8);
}
</style>
