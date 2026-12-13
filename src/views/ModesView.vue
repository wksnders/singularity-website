<script setup lang="ts">
/* Each band id is the public URL /learn/modes#<id>. */
import { computed, onMounted } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import BandFoot from '@/components/molecules/BandFoot.vue';
import Breadcrumbs from '@/components/molecules/Breadcrumbs.vue';
import ScrollSpyRail from '@/components/molecules/ScrollSpyRail.vue';
import SectionBand from '@/components/molecules/SectionBand.vue';
import SectionIndex from '@/components/molecules/SectionIndex.vue';
import PageHero from '@/components/organisms/PageHero.vue';
import { t } from '@/content';
import { faqHeroArt } from '@/data/universe';
import { provideSections } from '@/composables/useSections';
import { pictureSources, to } from '@/site/links';
import { MODE_FIGURES, assertModesShape, modeGuides } from '@/site/modes';
import type { GuideBlock, GuidePart } from '@/site/modes';
import { scaledSizes } from '@/site/pageScale';
import type { SectionEntry } from '@/site/sections';

/* FaqView's art, shown unwashed; it is 14:9 like LearnView's, so the same crop and drawn width apply. */
const HERO_MIN_HEIGHT = 'max(min(100svh, 64.3vw), min(72svh, 155vw))';
const HERO_SIZES = '(orientation: portrait) 241vw, 100vw';
const heroSources = pictureSources(faqHeroArt.src);

/* The figure's drawn width, the same beside the steps as under them; change with .modes__figure's max-width and padding. */
const FIGURE_SIZES = '328px';

type FigureBlock = Extract<GuideBlock, { kind: 'figure' }>;

/** A part's figure is pulled out of the flow so it can sit beside the other blocks on wide screens. */
function split(part: GuidePart) {
  const figure = part.blocks.find((block): block is FigureBlock => block.kind === 'figure');
  const file = figure ? MODE_FIGURES[figure.id] : undefined;
  return {
    flow: part.blocks.filter((block) => block.kind !== 'figure'),
    figure: figure && file ? { ...figure, ...file, sources: pictureSources(file.src) } : null,
  };
}

const guides = computed(() =>
  modeGuides().map((guide) => ({
    ...guide,
    parts: guide.parts.map((part) => ({ title: part.title, ...split(part) })),
  })),
);

const sections = computed<SectionEntry[]>(() =>
  guides.value.map((guide) => ({ id: guide.id, label: guide.name })),
);

provideSections(sections);

onMounted(assertModesShape);
</script>

<template>
  <PageHero
    id="modes-hero"
    :art="faqHeroArt"
    :sources="heroSources"
    :sizes="HERO_SIZES"
    :min-height="HERO_MIN_HEIGHT"
    tone="bright"
  >
    <Breadcrumbs
      :crumbs="[{ label: t('ia.learn.label'), to: to('learn') }, { label: t('modes.hero.crumb') }]"
    />
    <h1 class="l-page-title">{{ t('modes.hero.title') }}</h1>
    <p class="l-lede l-lede--wide modes__lede">{{ t('modes.hero.lede') }}</p>
    <SectionIndex :sections="sections" />
  </PageHero>

  <ScrollSpyRail :sections="sections" />

  <SectionBand
    v-for="(guide, i) in guides"
    :id="guide.id"
    :key="guide.id"
    class="l-band--line-top"
    :class="{ 'l-band--alt': i % 2 === 1 }"
    :heading="guide.name"
  >
    <MonoLabel tone="faint">{{ guide.players }}</MonoLabel>
    <p v-for="(text, n) in guide.intro" :key="n" class="l-lede l-lede--wide modes__intro">
      {{ text }}
    </p>

    <div class="modes__parts">
      <div v-for="(part, p) in guide.parts" :key="p" class="modes__part">
        <h3 v-if="part.title" class="modes__title">{{ part.title }}</h3>

        <div class="modes__body" :class="{ 'modes__body--figure': part.figure }">
          <div class="modes__flow">
            <template v-for="(block, b) in part.flow" :key="b">
              <p v-if="block.kind === 'text'" class="modes__text">{{ block.text }}</p>

              <component
                :is="block.kind === 'steps' ? 'ol' : 'ul'"
                v-else-if="block.kind === 'steps' || block.kind === 'points'"
                class="modes__list"
                :class="`modes__list--${block.kind}`"
              >
                <li v-for="(item, n) in block.items" :key="n" class="modes__item">
                  {{ item.text }}
                  <ul v-if="item.items?.length" class="modes__sub">
                    <li v-for="(line, s) in item.items" :key="s">{{ line }}</li>
                  </ul>
                </li>
              </component>

              <div v-else-if="block.kind === 'note'" class="modes__note">
                <MonoLabel tone="faint">{{ t('modes.note') }}</MonoLabel>
                <p class="modes__note-body">{{ block.text }}</p>
              </div>

              <div v-else-if="block.kind === 'strategy'" class="modes__strategy">
                <MonoLabel tone="accent">{{ t('modes.strategy') }}</MonoLabel>
                <p v-if="block.title" class="modes__strategy-title">{{ block.title }}</p>
                <p class="modes__strategy-body">{{ block.text }}</p>
              </div>
            </template>
          </div>

          <figure v-if="part.figure" class="modes__figure">
            <ArtFrame
              :art="{ src: part.figure.src, alt: part.figure.alt }"
              :ratio="`${part.figure.width} / ${part.figure.height}`"
              natural
              fit="contain"
              :sources="part.figure.sources"
              :sizes="scaledSizes(FIGURE_SIZES)"
            />
            <figcaption v-if="part.figure.caption" class="modes__caption">
              {{ part.figure.caption }}
            </figcaption>
          </figure>
        </div>
      </div>
    </div>

    <BandFoot :to="to('rules')" :label="t('modes.exit')" />
  </SectionBand>
</template>

<style>
.modes__lede {
  margin-top: var(--space-5);
}

.modes__intro {
  margin-top: var(--space-3);
}

.modes__parts {
  margin-top: var(--space-8);
  border-bottom: 1px solid var(--color-line);
}

.modes__part {
  display: grid;
  gap: var(--space-3) var(--space-8);
  padding-block: var(--space-6);
  border-top: 1px solid var(--color-line);
}

.modes__title {
  font-size: var(--size-h3);
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  line-height: 1.3;
}

.modes__body {
  max-width: var(--width-reading);
}

.modes__flow > * + * {
  margin-top: var(--space-4);
}

.modes__text,
.modes__item {
  font-size: var(--size-body);
  line-height: 1.7;
  color: var(--color-ink);
}

.modes__list {
  padding-left: var(--space-8);
  list-style: none;
}

.modes__list--steps {
  counter-reset: modes-step;
}

.modes__item {
  position: relative;
}

.modes__item + .modes__item {
  margin-top: var(--space-3);
}

.modes__item::before {
  position: absolute;
  left: calc(var(--space-8) * -1);
  color: var(--color-ink-faint);
}

.modes__list--points > .modes__item::before {
  content: '›';
}

/* Never zero-padded: the rules text cites these numerals ("continue from step 1"). */
.modes__list--steps > .modes__item::before {
  counter-increment: modes-step;
  content: counter(modes-step);
  font-family: var(--font-label);
  font-weight: 600;
  letter-spacing: var(--track-label);
}

.modes__sub {
  margin-top: var(--space-2);
  padding-left: var(--space-4);
  border-left: 1px solid var(--color-line-strong);
  list-style: none;
  font-size: var(--size-body-s);
  color: var(--color-ink-muted);
}

.modes__sub li + li {
  margin-top: var(--space-1);
}

.modes__note {
  padding-left: var(--space-4);
  border-left: 1px solid var(--color-line-strong);
}

.modes__note-body {
  margin-top: var(--space-1);
  font-size: var(--size-body-s);
  line-height: 1.65;
  color: var(--color-ink-muted);
}

.modes__strategy {
  padding: var(--space-4);
  border: 1px solid rgba(var(--rgb-accent), 0.28);
  border-radius: var(--radius-m);
  background: var(--color-accent-wash);
}

.modes__strategy-title {
  margin-top: var(--space-2);
  font-family: var(--font-display);
  font-size: var(--size-h3);
  font-weight: 700;
  line-height: 1.3;
}

.modes__strategy-body {
  margin-top: var(--space-2);
  font-size: var(--size-body);
  line-height: 1.7;
  color: var(--color-ink);
}

.modes__figure {
  max-width: 22.5rem;
  margin: var(--space-6) 0 0;
  padding: var(--space-4);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-m);
  background: var(--color-surface);
}

.modes__caption {
  margin-top: var(--space-3);
  font-size: var(--size-s);
  line-height: 1.5;
  color: var(--color-ink-soft);
}

@media (min-width: 47.5em) {
  /* Under the steps, lined up with their text rather than their numbers. */
  .modes__figure {
    margin-left: var(--space-8);
  }
}

/* Wide screens: the figure stands beside the part's other blocks at the same size as under them, so the part grows past the reading width instead of shrinking the diagram. */
@media (min-width: 85em) {
  .modes__body--figure {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 22.5rem;
    gap: var(--space-8);
    align-items: start;
    max-width: none;
  }

  .modes__body--figure > .modes__figure {
    margin: 0;
  }
}

@media (min-width: 60em) {
  .modes__part {
    grid-template-columns: 14rem minmax(0, 1fr);
  }

  .modes__body {
    grid-column: 2;
  }
}
</style>
