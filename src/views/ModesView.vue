<script setup lang="ts">
import { computed, onMounted } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import ChamferPlate from '@/components/atoms/ChamferPlate.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import BandFoot from '@/components/molecules/BandFoot.vue';
import Breadcrumbs from '@/components/molecules/Breadcrumbs.vue';
import ModesCompare from '@/components/molecules/ModesCompare.vue';
import ModesJump from '@/components/molecules/ModesJump.vue';
import type { JumpLink } from '@/components/molecules/ModesJump.vue';
import ModesText from '@/components/molecules/ModesText.vue';
import ScrollSpyRail from '@/components/molecules/ScrollSpyRail.vue';
import PageHero from '@/components/organisms/PageHero.vue';
import { t } from '@/content';
import { faqHeroArt } from '@/data/universe';
import { provideSections } from '@/composables/useSections';
import { pictureSources, to } from '@/site/links';
import { MODE_FIGURES, MODE_TOKENS, assertModesShape, guideLinks, modeGuides, tokenSources } from '@/site/modes';
import { scaledSizes } from '@/site/pageScale';
import { patternUrl } from '@/site/patterns';
import type { SectionEntry } from '@/site/sections';

const HERO_MIN_HEIGHT = 'min(60svh, 30rem)';
const HERO_SIZES = '(orientation: portrait) 241vw, 100vw';
const heroSources = pictureSources(faqHeroArt.src);
const common = patternUrl('common-texture');
const texture = { '--learn-common': common ? `url(${common})` : 'none' };

/* Must match .modes__figure and .modes__token in the styles. */
const FIGURE_SIZES = '328px';
const TOKEN_SIZES = '(max-width: 30em) 2.75rem, 3.5rem';

const FORMATS_ID = 'formats';
const formatsLink = to('modes', {}, { hash: `#${FORMATS_ID}` });

const figures = Object.fromEntries(
  Object.entries(MODE_FIGURES).map(([id, file]) => [id, { ...file, sources: pictureSources(file.src) }]),
);

const guides = computed(() =>
  modeGuides().map((guide) => ({
    ...guide,
    playerCount: t(`learn.modes.${guide.id}.playerCount`),
    length: t('modes.facts.lengthValue', { minutes: t(`learn.modes.${guide.id}.minutes`) }),
    count: guide.parts.filter((part) => part.title).length,
    parts: guide.parts.map((part) => {
      const token = part.title ? MODE_TOKENS[`${guide.id}|${part.title}`] : undefined;
      return { ...part, token: token ? tokenSources(token) : null };
    }),
  })),
);

const nextFormat = computed(() => {
  const links = guideLinks();
  return new Map(guides.value.slice(1).map((guide, n) => [guides.value[n].id, { name: guide.name, to: links.get(guide.id)! }]));
});

const jumps = computed<JumpLink[]>(() => {
  const links = guideLinks();
  return [
    ...guides.value.map((guide) => ({ key: guide.id, name: guide.name, detail: guide.players, to: links.get(guide.id)! })),
    { key: 'incursions', name: t('modes.jump.incursions'), detail: t('modes.jump.incursionsDetail'), to: to('incursions'), out: true },
  ];
});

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
    tone="clear"
  >
    <Breadcrumbs
      :crumbs="[{ label: t('ia.learn.label'), to: to('learn') }, { label: t('modes.hero.crumb') }]"
    />
    <h1 class="l-page-title">{{ t('modes.hero.title') }}</h1>
  </PageHero>

  <div class="modes" :style="texture">
    <ModesJump :id="FORMATS_ID" tabindex="-1" :links="jumps" :label="t('modes.jump.label')" />

    <div class="modes__compare">
      <div class="l-wrap">
        <ModesCompare />
      </div>
    </div>

    <ScrollSpyRail :sections="sections" />

    <div class="l-wrap modes__walk">
      <section v-for="guide in guides" :id="guide.id" :key="guide.id" tabindex="-1" class="modes__mode">
        <h2 class="modes__heading">{{ guide.name }}</h2>
        <MonoLabel tone="faint" size="xs" class="modes__facts">
          <span>{{ t('modes.facts.players') }}<b class="modes__fact">{{ guide.playerCount }}</b></span>
          <span>{{ t('modes.facts.length') }}<b class="modes__fact">{{ guide.length }}</b></span>
        </MonoLabel>
        <p v-for="(text, n) in guide.intro" :key="n" class="l-lede l-lede--wide modes__intro">
          <ModesText :text="text" />
        </p>

        <ChamferPlate as="article" sheen class="modes__plate">
          <p class="c-plate__tab">
            <MonoLabel as="span" tone="accent" size="xs">{{ t('modes.rules', { count: guide.count }) }}</MonoLabel>
          </p>

          <div v-for="(part, p) in guide.parts" :key="p" class="modes__rule" :class="{ 'modes__rule--aside': !part.title }">
            <img
              v-if="part.token"
              class="modes__token"
              :src="part.token.src"
              :srcset="part.token.srcset"
              :sizes="scaledSizes(TOKEN_SIZES)"
              alt=""
              loading="lazy"
              decoding="async"
            />
            <h3 v-if="part.title" class="modes__title">{{ part.title }}</h3>

            <div class="modes__flow">
              <template v-for="(block, b) in part.blocks" :key="b">
                <p v-if="block.kind === 'text'" class="modes__text"><ModesText :text="block.text" /></p>

                <component
                  :is="block.kind === 'steps' ? 'ol' : 'ul'"
                  v-else-if="block.kind === 'steps' || block.kind === 'points'"
                  class="modes__list"
                  :class="`modes__list--${block.kind}`"
                >
                  <li v-for="(item, n) in block.items" :key="n" class="modes__item">
                    <ModesText :text="item.text" />
                    <ul v-if="item.items?.length" class="modes__sub">
                      <li v-for="(line, s) in item.items" :key="s"><ModesText :text="line" /></li>
                    </ul>
                  </li>
                </component>

                <div v-else-if="block.kind === 'note'" class="modes__note">
                  <MonoLabel as="span" tone="accent" class="modes__note-label">{{ t('modes.note') }}</MonoLabel>
                  <p class="modes__note-body"><ModesText :text="block.text" /></p>
                </div>

                <div v-else-if="block.kind === 'strategy'" class="modes__strategy">
                  <MonoLabel tone="accent" size="xs">{{ t('modes.strategy') }}</MonoLabel>
                  <p v-if="block.title" class="modes__strategy-title">{{ block.title }}</p>
                  <p class="modes__strategy-body"><ModesText :text="block.text" /></p>
                </div>

                <figure v-else-if="block.kind === 'figure' && figures[block.id]" class="modes__figure">
                  <ArtFrame
                    :art="{ src: figures[block.id].src, alt: block.alt }"
                    :ratio="`${figures[block.id].width} / ${figures[block.id].height}`"
                    natural
                    fit="contain"
                    :sources="figures[block.id].sources"
                    :sizes="scaledSizes(FIGURE_SIZES)"
                  />
                  <figcaption v-if="block.caption" class="modes__caption">{{ block.caption }}</figcaption>
                </figure>
              </template>
            </div>
          </div>
        </ChamferPlate>

        <p class="modes__next">
          <template v-if="nextFormat.get(guide.id)">
            <BaseLink :to="nextFormat.get(guide.id)!.to" class="modes__next-link"
              >{{ t('modes.walk.next', { name: nextFormat.get(guide.id)!.name }) }}<span aria-hidden="true">&nbsp;↓</span></BaseLink
            >
            <span class="modes__next-dot" aria-hidden="true">·</span>
          </template>
          <BaseLink :to="formatsLink" class="modes__next-link"
            >{{ t('modes.walk.back') }}<span aria-hidden="true">&nbsp;↑</span></BaseLink
          >
        </p>
      </section>

      <BandFoot class="modes__exit" size="l" :to="to('rules')" :label="t('modes.exit')" />
    </div>
  </div>
</template>

<style>
.modes__compare {
  padding-block: var(--space-4) var(--space-6);
  border-bottom: 1px solid var(--color-line);
}

.modes__walk {
  padding-block: clamp(2.5rem, 6vw, 4rem) var(--band-y);
}

.modes__mode {
  max-width: 48rem;
}

.modes__mode + .modes__mode {
  margin-top: var(--band-y);
}

.modes__heading {
  margin-top: var(--space-3);
  font-size: var(--size-h2);
  line-height: 1.05;
}

.modes__facts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem var(--space-6);
  margin-top: var(--space-3);
}

.modes__fact {
  margin-left: 0.4rem;
  font-weight: 600;
  color: var(--color-ink);
}

.modes__intro {
  margin-top: var(--space-5);
}

.modes__plate {
  margin-top: 2.75rem;
  padding: var(--space-9) clamp(1.25rem, 3vw, 2rem) var(--space-7);
}

.modes__rule + .modes__rule {
  margin-top: var(--space-9);
}

.modes__rule.modes__rule--aside {
  margin-top: var(--space-10);
}

.modes__rule::after {
  content: '';
  display: block;
  clear: both;
}

.modes__title {
  display: flex;
  align-items: flex-start;
  min-height: 2.75rem;
  margin-top: var(--space-1);
  font-size: var(--size-h3);
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  line-height: 1.15;
}

.modes__token {
  float: right;
  width: 3.5rem;
  height: 3.5rem;
  margin: var(--space-1) 0 var(--space-2) var(--space-6);
  object-fit: contain;
  filter: drop-shadow(0 0.3rem 0.6rem rgba(var(--rgb-shade), 0.5));
}

.modes__flow {
  margin-top: var(--space-2);
}

.modes__flow > * + * {
  margin-top: var(--space-4);
}

.modes__text,
.modes__item,
.modes__strategy-body {
  font-size: var(--size-body-l);
  line-height: 1.55;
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
}

.modes__sub {
  margin-top: var(--space-2);
  padding-left: var(--space-4);
  border-left: 1px solid var(--color-line-strong);
  list-style: none;
  font-size: var(--size-body-s);
  color: var(--color-ink-muted);
}

.modes__sub li {
  font-size: var(--size-body-l);
  line-height: 1.55;
}

.modes__note {
  padding: var(--space-3) var(--space-4);
  border-left: 2px solid rgba(var(--rgb-accent-text), 0.6);
  background: rgba(var(--rgb-ink), 0.04);
}

.modes__note-label {
  display: block;
  font-size: var(--size-xs);
}

.modes__note-body {
  margin-top: 0.3rem;
  font-size: var(--size-body);
  line-height: 1.55;
  color: var(--color-ink);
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
}

.modes__figure {
  max-width: 22.5rem;
  margin: 0;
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

.modes__next {
  display: none;
}

.modes__next-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  font-size: var(--size-body);
  font-weight: 600;
  color: var(--color-accent-text);
  text-decoration: underline;
  text-decoration-color: rgba(var(--rgb-accent-text), 0.35);
  text-underline-offset: 0.1875rem;
}

.modes__next-link:hover {
  color: var(--color-ink-bright);
}

.modes__next-dot {
  color: var(--color-ink-faint);
}

.modes__walk > .c-bandfoot {
  margin-top: var(--space-10);
}

/* Matches ModesJump's breakpoint. */
@media (max-width: 47.5em) {
  .modes__next {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: var(--space-3);
    margin-top: var(--space-4);
  }
}

@media (max-width: 30em) {
  .modes__token {
    width: 2.75rem;
    height: 2.75rem;
  }
}

@media (min-width: 75em) {
  .modes__mode {
    max-width: none;
  }

  .modes__rule:not(.modes__rule--aside) {
    display: grid;
    grid-template-columns: 13rem minmax(0, 44rem) minmax(3.5rem, 1fr);
    column-gap: var(--space-10);
    align-items: start;
  }

  .modes__rule:not(.modes__rule--aside)::after {
    display: none;
  }

  .modes__title {
    grid-column: 1;
    grid-row: 1;
    min-height: 0;
    margin-top: 0.2rem;
  }

  .modes__rule > .modes__flow {
    grid-column: 2;
    grid-row: 1;
    margin-top: 0;
  }

  .modes__token {
    grid-column: 3;
    grid-row: 1;
    justify-self: end;
    float: none;
    margin: 0;
  }

  .modes__rule.modes__rule--aside {
    max-width: 44rem;
    margin-left: 15.5rem;
  }

  .modes__rule + .modes__rule {
    margin-top: 2.75rem;
  }
}
</style>
