<script setup lang="ts">
import { computed, ref } from 'vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import TextureBand from '@/components/atoms/TextureBand.vue';
import BandFoot from '@/components/molecules/BandFoot.vue';
import ContentCard from '@/components/molecules/ContentCard.vue';
import LearnJumpBar from '@/components/molecules/LearnJumpBar.vue';
import ScrollSpyRail from '@/components/molecules/ScrollSpyRail.vue';
import TryFreeCard from '@/components/molecules/TryFreeCard.vue';
import LearnPracticeTurn from '@/components/organisms/LearnPracticeTurn.vue';
import LearnReader from '@/components/organisms/LearnReader.vue';
import LearnTutorial from '@/components/organisms/LearnTutorial.vue';
import PageHero from '@/components/organisms/PageHero.vue';
import TrailerPlayer from '@/components/organisms/TrailerPlayer.vue';
import { t } from '@/content';
import { game, learnHeroArt } from '@/data/universe';
import { LEARN_SECTIONS } from '@/site/learnLanding';
import type { LearnSection, LessonChapter } from '@/site/learnLanding';
import { learnText, learnTexts } from '@/site/learnPlay';
import { isHidden, outbound, pictureSources, soon, to } from '@/site/links';
import { learnTexture } from '@/site/patterns';
import type { SectionEntry } from '@/site/sections';

const LABELS: Record<LearnSection, string> = {
  read: 'learnPlay.chapters.cards',
  setup: 'learnPlay.chapters.setup',
  turn: 'learnPlay.chapters.turn',
  end: 'learnPlay.chapters.end',
  move: 'learn.move.jump',
  try: 'learn.try.heading',
  rules: 'learn.sections.rules',
};
const sections = computed<SectionEntry[]>(() => LEARN_SECTIONS.map((id) => ({ id, label: t(LABELS[id]) })));

const LESSONS: LessonChapter[] = ['setup', 'turn', 'end'];
const after = (id: string): SectionEntry => sections.value[sections.value.findIndex((section) => section.id === id) + 1];

const texture = learnTexture();
const heroSources = pictureSources(learnHeroArt.src);
const goal = computed(() => learnText('top', 'goal'));

const video = game.learnVideo ?? { youTubeId: game.trailerYouTubeId, poster: game.trailerPoster };
const videoStart = game.learnVideo ? 0 : game.trailerStart;
/* The video's column: 8 of 13 shares beside the words, the full width below 60em. Change with the grid. */
const VIDEO_SIZES = '(min-width: 76em) 630px, (min-width: 60em) 55vw, 92vw';
const played = ref(false);
const story = computed(() => learnTexts('top', 'story'));

const rulesHub = [
  { key: 'modes', title: 'ia.learn.modes.label', to: to('modes') },
  { key: 'reference', title: 'learn.rules.reference.title', to: to('rules') },
  { key: 'errata', title: 'learn.rules.errata.title', to: soon('#errata') },
  { key: 'competition', title: 'learn.rules.competition.title', to: to('competition') },
  { key: 'faq', title: 'learn.rules.faq.title', to: to('faq') },
] as const;
</script>

<template>
  <div class="learn" :style="texture">
    <PageHero id="learn-hero" class="learn__hero" :art="learnHeroArt" :sources="heroSources" min-height="auto" tone="washed">
      <div class="learn__top">
        <div>
          <h1 class="l-page-title learn__title">{{ t('learn.hero.title') }}</h1>
          <p class="learn__goal">{{ goal }}</p>
        </div>
        <div id="video" class="learn__video" tabindex="-1">
          <TrailerPlayer
            :you-tube-id="video.youTubeId"
            :poster="video.poster"
            :start="videoStart"
            :sizes="VIDEO_SIZES"
            :title="t('learn.video.title')"
            :caption="t('learn.video.title')"
            @play="played = true"
          />
        </div>
        <div v-if="played" class="learn__story">
          <p v-for="(text, i) in story" :key="i">{{ text }}</p>
        </div>
      </div>
    </PageHero>

    <LearnJumpBar :sections="sections" />
    <ScrollSpyRail :sections="sections" :hide-over-ids="['learn-hero']" />

    <TextureBand id="read" as="section" class="learn__band">
      <div class="l-wrap">
        <h2 class="learn__heading">{{ t('learn.read.heading') }}</h2>
        <p class="learn__lead learn__lead--wide">{{ learnText('cards', 'cards') }}</p>
        <LearnReader class="learn__block" />
      </div>
    </TextureBand>

    <TextureBand v-for="id in LESSONS" :id="id" :key="id" as="section" class="learn__band learn__band--lesson">
      <div class="l-wrap">
        <h2 class="learn__heading">{{ t(LABELS[id]) }}</h2>
        <p v-if="id === 'turn'" class="learn__lead">{{ learnText('turn', 'turn') }}</p>
        <LearnTutorial class="learn__lesson" :chapter="id" :next="after(id)" />
      </div>
    </TextureBand>

    <TextureBand id="move" as="section" class="learn__band">
      <div class="l-wrap">
        <h2 class="learn__heading">{{ t('learn.move.heading') }}</h2>
        <p class="learn__lead">{{ t('learn.move.lead') }}</p>
        <LearnPracticeTurn class="learn__block" />
      </div>
    </TextureBand>

    <section id="try" class="learn__band">
      <div class="l-wrap">
        <h2 class="learn__heading">{{ t('learn.try.heading') }}</h2>
        <div class="learn__try">
          <TryFreeCard route="tts" />
          <TryFreeCard route="printAndPlay" />
        </div>
        <BandFoot v-if="!isHidden(to('story'))" :to="to('story', {}, { hash: '#chapters' })" :label="t('learn.try.exit')" />
        <BandFoot v-else :to="to('cards')" :label="t('learn.try.cardsExit')" />
      </div>
    </section>

    <TextureBand id="rules" as="section" class="learn__band">
      <div class="l-wrap">
        <h2 class="learn__heading">{{ t('learn.sections.rules') }}</h2>
        <div class="l-grid">
          <ContentCard
            v-for="item in rulesHub"
            :key="item.key"
            :to="item.to"
            :title="t(item.title)"
            :body="t(`learn.rules.${item.key}.body`)"
          />
        </div>

        <p class="learn__note">
          {{ t('learn.rules.booklet') }}
          <BaseLink :link="outbound('rulebook')">{{ t('learn.rules.bookletLink') }}</BaseLink>
          ·
          <BaseLink :link="outbound('rulesReference')">
            {{ t('learn.rules.referenceLink') }}
          </BaseLink>
        </p>
      </div>
    </TextureBand>
  </div>
</template>

<style>
/* A rollover is laid out before it is moved inside the window. Unclipped, that one frame widens a phone's layout viewport and the page zooms out. */
.learn {
  overflow-x: clip;
}

.learn__hero .c-hero__body {
  padding-block: calc(var(--nav-height) + var(--space-7)) var(--space-9);
}

.learn__top {
  display: grid;
  gap: var(--space-7);
  align-items: center;
}

.learn__title {
  margin-top: 0;
}

.learn__goal,
.learn__lead,
.learn__story {
  font-size: clamp(1.0625rem, 1.35vw, 1.25rem);
  line-height: 1.5;
}

.learn__goal {
  margin-top: var(--space-4);
  max-width: 26rem;
}

.learn__video {
  min-width: 0;
}

.learn__story {
  display: grid;
  gap: var(--space-3);
  max-width: 34rem;
  color: var(--color-ink-muted);
  animation: learn-story var(--dur-4) var(--ease-out);
}

@keyframes learn-story {
  from {
    opacity: 0;
  }
}

.learn__band {
  /* A band's texture must not reach over the band above it. */
  --tex-top: 0rem;
  --tex-fade: linear-gradient(#000, #000);

  position: relative;
  border-bottom: 1px solid var(--color-line);
  padding-block: clamp(3.5rem, 8vw, 6.5rem);
}

/* An open rollover hangs past its band's foot. */
.learn__band:has(.c-term__tip) {
  z-index: var(--z-raised);
}

.learn__heading {
  font-size: var(--size-h2);
}

.learn__lead {
  margin-top: var(--space-3);
  max-width: 34rem;
  color: var(--color-ink-muted);
}

.learn__lead--wide {
  max-width: none;
}

.learn__band--lesson {
  padding-block: 2.75rem;
}

.learn__lesson {
  margin-top: 1.1rem;
}

.learn__block,
.learn__try,
.learn__band > .l-wrap > .l-grid {
  margin-top: clamp(1.5rem, 3vw, 2.5rem);
}

.learn__try {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.625rem;
}

.learn__note {
  margin-top: var(--space-6);
  max-width: 68ch;
  font-size: var(--size-m);
  line-height: 1.6;
  color: var(--color-ink-faint);
}

@media (min-width: 45em) {
  .learn__try {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--space-4);
  }
}

@media (min-width: 60em) {
  .learn__hero .c-hero__body {
    padding-top: calc(var(--nav-height) + var(--space-10));
  }

  .learn__top {
    grid-template-columns: minmax(0, 5fr) minmax(0, 8fr);
    gap: var(--space-5) 3.5rem;
  }

  .learn__story {
    grid-column: 2;
  }

  .learn__band--lesson {
    padding-block: 3.25rem 4.5rem;
  }

  .learn__lesson {
    margin-top: var(--space-5);
  }
}

@media (prefers-reduced-motion: reduce) {
  .learn__story {
    animation: none;
  }
}
</style>
