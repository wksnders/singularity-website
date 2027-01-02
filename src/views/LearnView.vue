<script setup lang="ts">
import { computed, ref } from 'vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import TextureBand from '@/components/atoms/TextureBand.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import BandFoot from '@/components/molecules/BandFoot.vue';
import ContentCard from '@/components/molecules/ContentCard.vue';
import ModesJump from '@/components/molecules/ModesJump.vue';
import type { JumpLink } from '@/components/molecules/ModesJump.vue';
import ScrollSpyRail from '@/components/molecules/ScrollSpyRail.vue';
import TriedItLine from '@/components/molecules/TriedItLine.vue';
import TryFreeCard from '@/components/molecules/TryFreeCard.vue';
import LearnPracticeTurn from '@/components/organisms/LearnPracticeTurn.vue';
import LearnReader from '@/components/organisms/LearnReader.vue';
import LearnTutorial from '@/components/organisms/LearnTutorial.vue';
import PageHero from '@/components/organisms/PageHero.vue';
import TrailerPlayer from '@/components/organisms/TrailerPlayer.vue';
import { t } from '@/content';
import { factionById, game, learnHeroArt, programBySlug } from '@/data/universe';
import { LEARN_SECTIONS } from '@/site/learnLanding';
import type { LearnSection, LessonChapter } from '@/site/learnLanding';
import { learnText, learnTexts } from '@/site/learnPlay';
import { readCharacter } from '@/site/learnReader';
import { asset, isHidden, outbound, pictureSources, soon, to } from '@/site/links';
import { scaledSizes } from '@/site/pageScale';
import { learnTexture, patternImage } from '@/site/patterns';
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

const jumps = computed<JumpLink[]>(() =>
  sections.value.map(({ id, label }) => ({ key: id, name: label, to: { hash: `#${id}` }, apart: id === 'rules' })),
);

/* All three cards in How to read a card are one faction's, so the character's stands for them. */
const cardFaction = factionById(readCharacter().row.factionIds[0]);
const cardGround = {
  '--faction': cardFaction?.color,
  '--faction-text': cardFaction?.colorText,
  '--faction-texture': patternImage(`${cardFaction?.id}-texture`),
};

const PICTURE = { width: 840, height: 1144 };
/* `box` is where the art sits in its PICTURE, as shares of it: measure both again if the art changes. */
const CORNERS = [
  { kind: 'characters', slug: 'pump-it-up', wide: 15, box: { left: 0.131, top: 0.248, width: 0.739, height: 0.528 } },
  { kind: 'programs', slug: 'scrap-and-weld', wide: 19, box: { left: 0.125, top: 0.274, width: 0.731, height: 0.509 } },
] as const;
/* The whole picture's drawn width, at the wider of the two. */
const CORNER_SIZES = '420px';
const corners = CORNERS.flatMap(({ kind, slug, wide, box }) => {
  const src = programBySlug(slug)?.art.src;
  if (!src) return [];
  const style = {
    width: `${wide}rem`,
    aspectRatio: `${box.width * PICTURE.width} / ${box.height * PICTURE.height}`,
    '--art-width': `${100 / box.width}%`,
    '--art-left': `${(-100 * box.left) / box.width}%`,
    '--art-top': `${(-100 * box.top) / box.height}%`,
  };
  return [{ kind, src: asset(src), sources: pictureSources(src), style }];
});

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
  { key: 'deckBuilding', title: 'deckBuilding.title', to: to('deckBuilding') },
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

    <ModesJump class="learn__jump" :links="jumps" :label="t('wayfinding.onThisPage')" />
    <ScrollSpyRail :sections="sections" :hide-over-ids="['learn-hero']" />

    <section id="read" class="learn__band learn__band--cards" :style="cardGround">
      <div class="l-wrap">
        <div class="learn__title-row">
          <h2 class="learn__heading">{{ t('learn.read.heading') }}</h2>
          <UiButton variant="secondary" :to="to('cards')">{{ t('learn.try.cardsExit') }}</UiButton>
        </div>
        <LearnReader class="learn__block">
          <template v-for="corner in corners" :key="corner.kind" #[corner.kind]>
            <span class="learn__corner" aria-hidden="true">
              <picture class="learn__corner-art" :style="corner.style">
                <source v-for="source in corner.sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="scaledSizes(CORNER_SIZES)" />
                <!-- PICTURE's width and height give it a height before it loads: without them it sits outside the clip, and a lazy picture that is clipped away never loads. -->
                <img v-bind="PICTURE" :src="corner.src" alt="" loading="lazy" decoding="async" />
              </picture>
            </span>
          </template>
        </LearnReader>
      </div>
    </section>

    <TextureBand
      v-for="(id, i) in LESSONS"
      :id="id"
      :key="id"
      as="section"
      class="learn__band learn__band--lesson"
      :class="{ 'learn__band--cut': i === 0, 'learn__band--over-table': i === LESSONS.length - 1 }"
    >
      <span v-if="i === 0" class="learn__seam" aria-hidden="true"><span /><span /><span /></span>
      <div class="l-wrap">
        <h2 class="learn__heading">{{ t(LABELS[id]) }}</h2>
        <p v-if="id === 'setup'" class="learn__lead">
          {{ t('learn.decks.squad') }}
          <BaseLink :to="to('deckBuilding')">{{ t('learn.decks.squadLink') }} <span aria-hidden="true">→</span></BaseLink>
        </p>
        <p v-if="id === 'turn'" class="learn__lead">{{ learnText('turn', 'turn') }}</p>
        <LearnTutorial class="learn__lesson" :chapter="id" :next="after(id)">
          <template v-if="id === 'end'" #last>
            <div class="learn__next">
              <h4 class="learn__next-title">{{ t('learn.decks.next') }}</h4>
              <UiButton variant="quiet" :to="to('deckBuilding')">{{ t('learn.decks.nextLink') }}<span aria-hidden="true">&nbsp;→</span></UiButton>
              <UiButton variant="quiet" :to="{ hash: '#try' }">{{ t(LABELS.try) }}<span aria-hidden="true">&nbsp;↓</span></UiButton>
              <UiButton variant="quiet" :to="to('modes')">{{ t('ia.learn.modes.label') }}<span aria-hidden="true">&nbsp;→</span></UiButton>
            </div>
          </template>
        </LearnTutorial>
      </div>
    </TextureBand>

    <section id="move" class="learn__band learn__band--table">
      <span class="learn__table" aria-hidden="true" />
      <span class="learn__seam" aria-hidden="true"><span /><span /><span /></span>
      <span class="learn__seam learn__seam--foot" aria-hidden="true"><span /><span /><span /></span>
      <div class="l-wrap">
        <h2 class="learn__heading">{{ t('learn.move.heading') }}</h2>
        <LearnPracticeTurn class="learn__block" />
      </div>
    </section>

    <section id="try" class="learn__band">
      <div class="l-wrap">
        <h2 class="learn__heading">{{ t('learn.try.heading') }}</h2>
        <div class="learn__try">
          <TryFreeCard route="tts" />
          <TryFreeCard route="printAndPlay" />
        </div>
        <TriedItLine class="learn__tried" />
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
  --seam-step: 1.25rem;
  --cut-top: 0 var(--seam-step), 50% var(--seam-step), calc(50% + var(--seam-step)) 0, 100% 0;
}

/* No stacking context, so the jump bar's texture rises over the painting's foot but stays under the words and the video. Two classes beat PageHero's own rule whatever order a build puts the stylesheets in. */
.learn .learn__hero {
  isolation: auto;
}

.learn__hero .c-hero__body {
  padding-block: calc(var(--nav-height) + var(--space-7)) var(--space-9);
}

.learn .learn__jump {
  --tex-under: 7rem;
  --tex-foot: calc(var(--tex-under) + 1.5rem);

  border-bottom-color: transparent;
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

.learn__band--cards {
  --ground-run: 9rem;
  --ground-tint: color-mix(in srgb, var(--faction) 5%, transparent);

  padding-block: var(--space-8) var(--space-12);
  border-bottom-color: transparent;
  background: linear-gradient(to bottom, transparent, var(--ground-tint) var(--ground-run), var(--ground-tint) calc(100% - var(--ground-run)), transparent);
}

.learn__title-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-6);
  align-items: center;
  justify-content: space-between;
}

.learn__corner {
  position: absolute;
  inset: 1px;
  z-index: -1;
  overflow: hidden;
  clip-path: var(--plate);
  pointer-events: none;
}

.learn__corner-art {
  position: absolute;
  top: -1.25rem;
  right: -2.5rem;
  opacity: 0.3;
  mask-image: linear-gradient(to bottom left, #000 35%, transparent 78%);
}

.learn__corner-art img {
  position: absolute;
  top: var(--art-top);
  left: var(--art-left);
  width: var(--art-width);
  max-width: none;
  height: auto;
}

.learn__band--lesson {
  padding-block: 2.75rem;
}

/* The cut edge: the seam's three pieces trace the same step as the clip-path of both textures and of the table, so change them together. */
.learn__band--cut > .c-texture-band__texture {
  clip-path: polygon(var(--cut-top), 100% 100%, 0 100%);
}

.learn__seam {
  --seam-ink: rgba(var(--rgb-accent), 0.45);

  position: absolute;
  inset: 0 0 auto;
  display: flex;
  align-items: flex-start;
  height: var(--seam-step);
  pointer-events: none;
}

.learn__seam > :first-child {
  flex: 0 0 50%;
  height: 1px;
  margin-top: calc(var(--seam-step) - 1px);
  background: linear-gradient(to right, transparent, var(--seam-ink) 18%);
}

.learn__seam > :nth-child(2) {
  flex: none;
  width: var(--seam-step);
  height: 100%;
  background: var(--seam-ink);
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' preserveAspectRatio='none'%3E%3Cpolyline points='0,19.5 20,.5' fill='none' stroke='%23000' vector-effect='non-scaling-stroke'/%3E%3C/svg%3E") 0 0 / 100% 100% no-repeat;
}

.learn__seam > :last-child {
  flex: 1;
  height: 1px;
  background: linear-gradient(to right, var(--seam-ink) 64%, transparent);
}

.learn__seam--foot {
  inset: auto 0 0;
  rotate: 180deg;
}

.learn .learn__band--over-table {
  --tex-under: var(--seam-step);

  border-bottom-color: transparent;
}

/* Clipped to the cut, as an open rollover lifts this band, texture and all, over the table. */
.learn__band--over-table > .c-texture-band__texture {
  clip-path: polygon(0 0, 100% 0, 100% calc(100% - var(--seam-step)), calc(50% + var(--seam-step)) calc(100% - var(--seam-step)), 50% 100%, 0 100%);
}

.learn__band--table {
  isolation: isolate;
  border-bottom-color: transparent;
}

.learn__table {
  --lamp: radial-gradient(ellipse 22rem 30rem at 50% 62%, rgba(var(--rgb-ink), 0.15), rgba(var(--rgb-ink), 0.05) 58%, transparent);

  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background:
    var(--texture-grain) 0 0 / 15rem,
    var(--lamp),
    linear-gradient(to bottom, rgba(var(--rgb-shade), 0.45), transparent 9rem),
    color-mix(in srgb, var(--color-round-table), var(--color-ink) 6%);
  clip-path: polygon(
    var(--cut-top),
    100% calc(100% - var(--seam-step)),
    50% calc(100% - var(--seam-step)),
    calc(50% - var(--seam-step)) 100%,
    0 100%
  );
}

.learn__lesson {
  margin-top: 1.1rem;
}

.learn__next {
  display: grid;
  justify-items: start;
  gap: var(--space-4);
  margin-top: var(--space-6);
  padding-top: var(--space-5);
  border-top: 1px solid var(--color-line);
}

.learn__next-title {
  margin-bottom: calc(-1 * var(--space-1));
  font-size: var(--size-body-xl);
}

.learn__next .c-btn {
  white-space: normal;
}

.learn__block,
.learn__try,
.learn__band > .l-wrap > .l-grid {
  margin-top: clamp(1.5rem, 3vw, 2.5rem);
}

/* The plates' tabs stand 0.6875rem above them. */
.learn__band--cards .learn__block {
  margin-top: calc(clamp(1.25rem, 2.5vw, 1.75rem) + 0.6875rem);
}

.learn__try {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.625rem;
}

.learn__tried {
  margin-top: var(--space-5);
}

.learn__note {
  margin-top: var(--space-6);
  max-width: 68ch;
  font-size: var(--size-m);
  line-height: 1.6;
  color: var(--color-ink-faint);
}

/* Large browser text on a phone: the button's words do not fit one line. */
@media (max-width: 18em) {
  .learn__title-row .c-btn {
    white-space: normal;
  }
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

  .learn__table {
    --lamp:
      radial-gradient(ellipse 36rem 27rem at 50% 62%, rgba(var(--rgb-ink), 0.15), rgba(var(--rgb-ink), 0.05) 58%, transparent),
      linear-gradient(to right, rgba(var(--rgb-shade), 0.55), transparent 26%, transparent 74%, rgba(var(--rgb-shade), 0.55));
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
