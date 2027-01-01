<script setup lang="ts">
/* Module order below the hero is fixed and the count is a ceiling, not a target: adding one is an editorial decision. */
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import BggMark from '@/components/atoms/BggMark.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import ContentCard from '@/components/molecules/ContentCard.vue';
import CommunityBand from '@/components/organisms/CommunityBand.vue';
import HomeCastRail from '@/components/organisms/HomeCastRail.vue';
import HomeClipsBand from '@/components/organisms/HomeClipsBand.vue';
import HomeFactionBand from '@/components/organisms/HomeFactionBand.vue';
import HomeHero from '@/components/organisms/HomeHero.vue';
import HomeTrailerCast from '@/components/organisms/HomeTrailerCast.vue';
import IncursionsBand from '@/components/organisms/IncursionsBand.vue';
import TryItBand from '@/components/organisms/TryItBand.vue';
import WaysToPlayBand from '@/components/organisms/WaysToPlayBand.vue';
import TrailerPlayer from '@/components/organisms/TrailerPlayer.vue';
import { useChrome } from '@/composables/useChrome';
import { viewHeight } from '@/composables/useMediaQuery';
import { provideWarmArt } from '@/composables/useWarmArt';
import { getDoc, getDocs, metaString, t } from '@/content';
import {
  chapters,
  coreProduct,
  game,
} from '@/data/universe';
import { pad } from '@/site/format';
import { afterGlide, glideToElement } from '@/site/glide';
import { chapterHash, isHidden, outbound, to } from '@/site/links';
import { tokenPx } from '@/site/tokens';

/* The newest PUBLISHED chapter, deliberately not the newest product. */
const currentChapter = computed(
  () => [...chapters].reverse().find((c) => c.status === 'published') ?? chapters[0],
);
const currentChapterTitle = computed(() =>
  metaString(getDoc(`story/${currentChapter.value.id}`), 'title', currentChapter.value.title),
);

const latestNews = computed(() =>
  getDocs('news/')
    .sort((a, b) => String(b.meta.date ?? '').localeCompare(String(a.meta.date ?? '')))
    .slice(0, 3),
);

const claim = computed(() => t('home.zero.title').match(/[^.!?]+[.!?]*/g)?.map((part) => part.trim()) ?? []);

const route = useRoute();
const { heroIntro } = useChrome();
/* After the hero's entrance, so the bands below never compete with its art. */
provideWarmArt(computed(() => heroIntro.value === null));
const trailer = ref<InstanceType<typeof TrailerPlayer> | null>(null);

/* Where the heading would push the player below the fold, the section's scroll margin aims the player instead; glides and anchor jumps read it. */
function aimTrailer(): void {
  const section = document.getElementById('trailer');
  const player = trailer.value?.$el as HTMLElement | undefined;
  if (!section || !player) return;
  section.style.removeProperty('scroll-margin-top');
  const css = getComputedStyle(section);
  const nav = tokenPx('--nav-height');
  /* Flush once its own padding clears the nav: a margin would leave the lid's foot under the header. */
  const margin = parseFloat(css.paddingTop) >= nav ? 0 : parseFloat(css.scrollMarginTop) || 0;
  const box = player.getBoundingClientRect();
  const offset = box.top - section.getBoundingClientRect().top;
  /* Not offsetHeight: the trailer block zooms the player, so its own px are not the window's. */
  const height = box.height;
  const room = viewHeight();
  if (margin + offset + height <= room) {
    section.style.scrollMarginTop = `${margin}px`;
    return;
  }
  /* Centred, and below the nav when it fits there: the nav hides on the way down. */
  const top = Math.max(height <= room - nav ? nav : 0, (room - height) / 2);
  section.style.scrollMarginTop = `${top - offset}px`;
}

/* After Vue's update: the hero's overhang, which pads the section, follows the same resize. */
function aimLater(): void {
  void nextTick(aimTrailer);
}

/* Already at #trailer, the router won't navigate, so the glide starts here. */
async function watchTrailer(): Promise<void> {
  aimTrailer();
  const target = document.getElementById('trailer');
  const arrived = route.hash === '#trailer' && target ? await glideToElement(target) : await afterGlide();
  if (arrived) trailer.value?.play();
}

onMounted(() => {
  aimTrailer();
  window.addEventListener('resize', aimLater);
  void document.fonts?.ready.then(aimTrailer);
});

onBeforeUnmount(() => window.removeEventListener('resize', aimLater));
</script>

<template>
  <HomeHero class="home" @watch="watchTrailer">
    <section id="trailer" tabindex="-1" class="l-band l-band--line-bottom home__claim">
      <div class="l-wrap l-wrap--reading home__center home__claim-head">
        <MonoLabel>{{ t('home.zero.kicker') }}</MonoLabel>
        <h2 class="home__h2 home__h2--claim">
          <template v-for="(part, i) in claim" :key="i">
            <span class="home__claim-part">{{ part }}</span>{{ i < claim.length - 1 ? ' ' : '' }}
          </template>
        </h2>
      </div>
      <HomeTrailerCast>
        <TrailerPlayer
          ref="trailer"
          :you-tube-id="game.trailerYouTubeId"
          :poster="game.trailerPoster"
          :defer-poster="heroIntro !== null"
          :title="t('home.zero.trailerTitle')"
          :placeholder="t('home.zero.trailerPlaceholder')"
        />
        <MonoLabel class="home__center home__caption">
          <span class="home__caption-pad">{{ t('home.zero.caption') }}</span>
        </MonoLabel>
      </HomeTrailerCast>
    </section>

    <section class="home__offer">
      <h2 class="l-sr-only">{{ t('home.offer.title') }}</h2>
      <p class="l-wrap home__offer-line">
        <span class="home__offer-state">
          <span class="home__offer-dot" aria-hidden="true"></span>{{ t('home.offer.badge') }}
        </span>
        <span v-if="coreProduct.price" class="home__offer-price">
          <strong>{{ t('home.offer.from') }} {{ coreProduct.price }}</strong>
          {{ t('home.offer.priceQualifier') }}
        </span>
        <BaseLink :link="outbound('buy')" class="home__offer-cta">
          {{ t('home.offer.cta') }} →
        </BaseLink>
        <BaseLink :link="outbound('boardgamegeek')" class="home__offer-bgg">
          <BggMark />{{ t('home.offer.bgg') }}
        </BaseLink>
      </p>
    </section>

    <WaysToPlayBand />

    <HomeCastRail />

    <HomeFactionBand />

    <IncursionsBand />

    <section v-if="!isHidden(to('story'))" id="story" class="l-band">
      <div class="l-wrap">
        <MonoLabel tone="accent">{{ t('home.chapter.kicker') }}</MonoLabel>
        <div class="l-surface l-surface--pad home__chapter">
          <div class="home__chapter-art">
            <ArtFrame :art="null" ratio="4 / 3" radius="m" :placeholder="t('home.chapter.artPlaceholder')" />
          </div>
          <div class="home__chapter-body">
            <MonoLabel tone="muted">
              {{ t('home.chapter.label') }} {{ pad(currentChapter.number) }}
            </MonoLabel>
            <h2 class="home__h3">{{ currentChapterTitle }}</h2>
            <p class="l-lede home__body">{{ t('home.chapter.body') }}</p>
            <UiButton
              :to="to('story', {}, { hash: chapterHash(currentChapter.number) })"
              class="home__spacer"
            >
              {{ t('home.chapter.cta') }}
            </UiButton>
          </div>
        </div>
      </div>
    </section>

    <HomeClipsBand />

    <!-- Holds the only filled CTA below the fold. -->
    <TryItBand />

    <section v-if="latestNews.length && !isHidden(to('news'))" id="news" class="l-band">
      <div class="l-wrap">
        <div class="home__news-head">
          <h2 class="home__h2">{{ t('home.news.title') }}</h2>
          <UiButton variant="quiet" :to="to('news')">{{ t('home.news.link') }}</UiButton>
        </div>
        <div class="l-grid l-grid--wide home__spacer">
          <ContentCard
            v-for="post in latestNews"
            :key="post.slug"
            :to="to('news')"
            :kicker="`${metaString(post, 'category')} · ${metaString(post, 'date', t('home.news.dateTbd'))}`"
            :title="metaString(post, 'title')"
            :placeholder="t('home.news.artPlaceholder')"
          />
        </div>
      </div>
    </section>

    <CommunityBand />
  </HomeHero>
</template>

<style>
/* Height is set by the 44px tap target inside, so this bar never takes --band-y padding. */
.home__offer {
  border-top: 1px solid rgba(var(--rgb-accent), 0.2);
  border-bottom: 1px solid rgba(var(--rgb-accent), 0.2);
  background: rgba(var(--rgb-accent), 0.07);
}

.home__offer-line {
  padding-block: var(--space-3);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-1) var(--space-4);
  text-align: center;
  font-size: var(--size-body);
  line-height: 1.5;
  color: var(--color-ink-muted);
}

.home__offer-state {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-weight: 700;
  white-space: nowrap;
}

.home__offer-dot {
  width: 0.4375rem;
  height: 0.4375rem;
  border-radius: var(--radius-pill);
  background: var(--color-accent);
  box-shadow: 0 0 0.625rem 1px rgba(var(--rgb-accent), 0.7);
}

.home__offer-price {
  color: var(--color-ink-soft);
}

.home__offer-price::before {
  content: '·';
  margin-inline-end: var(--space-4);
  color: rgba(var(--rgb-ink), 0.28);
}

/* Where the price sits on its own line. */
@media (max-width: 26.5em) {
  .home__offer-price::before {
    content: none;
  }
}

.home__offer-price strong {
  font-weight: 700;
  color: var(--color-ink-muted);
}

.home__offer-cta {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  font-weight: 500;
  white-space: nowrap;
}

.home__offer-bgg {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  padding-inline-start: var(--space-4);
  font-weight: 500;
  white-space: nowrap;
  color: var(--color-ink-muted);
}

.home__offer-bgg:hover {
  color: var(--color-ink);
}

.home__offer-bgg::before {
  content: '';
  position: absolute;
  inset-inline-start: 0;
  height: 1.25rem;
  border-inline-start: 1px solid rgba(var(--rgb-ink), 0.2);
}

/* Phones keep the bar to the offer alone. */
@media (max-width: 47.99em) {
  .home__offer-bgg {
    display: none;
  }
}

.home__h2 {
  margin-top: var(--space-4);
  font-size: var(--size-h2);
}

.home__h3 {
  margin-top: var(--space-3);
  font-size: clamp(1.444rem, 3.57vw, 2.1rem);
}

.home__body {
  margin-top: var(--space-5);
}

.home__center {
  text-align: center;
}

.home__claim {
  /* Clears the art HomeHero hangs over this band's top. */
  --claim-pad: max(var(--band-y), calc(var(--hero-overhang, 0px) + var(--space-6)));

  position: relative;
  /* The trailer's traces and spine run past the page edge. Clip, not hidden: hidden makes a scroll container. */
  overflow-x: clip;
  padding-top: var(--claim-pad);
  background: var(--color-bg);
}

.home__claim-head {
  position: relative;
  z-index: var(--z-raised);
  text-shadow: 0 0.125rem 1.125rem rgba(0, 0, 0, 0.85);
}

/* Phones: the spine from the band's top to the player (HomeHeroBand draws the hero's half); the bottom inset must equal the cast grid's top margin. Off under HomeHero's SIDE_QUERY, below. */
.home__claim-head::before,
.home__claim-head::after {
  content: '';
  position: absolute;
  z-index: -1;
  top: calc(-1 * var(--claim-pad));
  bottom: calc(-1 * var(--space-7));
  pointer-events: none;
}

.home__claim-head::before {
  left: calc(50% - 2.25rem);
  width: 4.5rem;
  background: var(--spine-grille);
}

/* Scrim: keeps the heading readable over the grille. */
.home__claim-head::after {
  left: calc(50% - 4.75rem);
  width: 9.5rem;
  background: radial-gradient(60% 40% at 50% 62%, rgba(var(--rgb-bg), 0.9), rgba(var(--rgb-bg), 0.55) 60%, transparent);
}

/* HomeHero's SIDE_QUERY. */
@media (min-width: 47.5em), (orientation: landscape) and (min-width: 34em) {
  .home__claim-head::before,
  .home__claim-head::after {
    content: none;
  }
}

.home__h2--claim {
  margin-top: var(--space-3);
}

.home__claim-part {
  display: inline-block;
}

/* Above the trunks that run down behind it. */
.home__caption {
  position: relative;
  z-index: var(--z-raised);
  margin-top: var(--space-3);
}

.home__caption-pad {
  padding: 0 0.625rem;
  background: var(--color-bg);
}

.home__spacer {
  margin-top: var(--space-5);
}

.home__chapter {
  margin-top: var(--space-6);
  display: flex;
  flex-wrap: wrap;
  gap: clamp(1.5rem, 4vw, 3rem);
  align-items: center;
}

.home__chapter-art {
  flex: 0 0 min(100%, 18.75rem);
}

.home__chapter-body {
  flex: 1 1 20rem;
  min-width: 0;
}

.home__news-head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
  align-items: flex-end;
  justify-content: space-between;
}
</style>
