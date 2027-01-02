<script setup lang="ts">

import { computed, reactive } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import BggMark from '@/components/atoms/BggMark.vue';
import JumpChip from '@/components/atoms/JumpChip.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import TbdValue from '@/components/atoms/TbdValue.vue';
import TextLink from '@/components/atoms/TextLink.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import BandFoot from '@/components/molecules/BandFoot.vue';
import MarkdownBlock from '@/components/molecules/MarkdownBlock.vue';
import ScrollSpyRail from '@/components/molecules/ScrollSpyRail.vue';
import SectionBand from '@/components/molecules/SectionBand.vue';
import SectionIndex from '@/components/molecules/SectionIndex.vue';
import PageHero from '@/components/organisms/PageHero.vue';
import SupportForm from '@/components/organisms/SupportForm.vue';
import { t } from '@/content';
import {
  avatarZip,
  avatars,
  bosses,
  buyStoreName,
  characterById,
  characters,
  communityDiscordArt,
  communityHeroArt,
  game,
  phoneWallpaper,
  pressGroups,
  pressKit,
  teamGroups,
  teamOf,
  wallpaperSizes,
  wallpapers,
} from '@/data/universe';
import { useCopy } from '@/composables/useCopy';
import { provideSections } from '@/composables/useSections';
import { ruleset } from '@/site/competition';
import { kb, pad } from '@/site/format';
import { asset, outbound, pictureSources, to } from '@/site/links';
import { scaledSizes } from '@/site/pageScale';
import type { PressGroup } from '@/data/types';
import type { SectionEntry } from '@/site/sections';

const mb = (bytes: number) => `${(bytes / 1048576).toFixed(1)} MB`;

const pressSources = (src: string | null) => pictureSources(src);

const heroSources = pictureSources(communityHeroArt.src);
const HERO_MIN_HEIGHT = 'max(min(100svh, 70.8vw), min(72svh, 155vw))';
/* Change with HERO_MIN_HEIGHT: the cover-cropped art is drawn wider than the window. */
const HERO_SIZES = '(orientation: portrait) 219vw, 100vw';

const fileCount = (files: number) => `${files} ${t(files === 1 ? 'community.wallpapers.countOne' : 'community.wallpapers.count')}`;

/* A document's href, size and pages come from its record in site/competition.ts; pressGroups holds none of them. */
const groupDoc = (group: PressGroup) => {
  if (group.file !== 'ruleset') return null;
  const { pdf } = ruleset();
  return { href: asset(pdf.href), size: kb(pdf.bytes), pages: t('community.press.pages', { pages: pdf.pages }), read: to('competition') };
};

const groupMeta = (group: PressGroup, doc: ReturnType<typeof groupDoc>) => {
  if (group.state === 'pending') return t('community.press.pending');
  if (group.state === 'empty') return fileCount(0);
  return [fileCount(group.files), group.size, doc?.pages, group.formats].filter(Boolean).join(' · ');
};

const pressCards = computed(() =>
  pressGroups.map((group) => {
    const doc = groupDoc(group);
    return { ...group, doc, meta: groupMeta(group, doc) };
  }),
);

const boilerplate = computed(
  () => `${game.name} ${t('community.press.boilerplateBody', { count: characters.length })}`,
);

const { copied, copy } = useCopy();
const copyBoilerplate = () => void copy(boilerplate.value);

const sections = computed<SectionEntry[]>(() => [
  { id: 'wallpapers', label: t('community.sections.wallpapers') },
  { id: 'press', label: t('community.sections.press') },
  { id: 'discord', label: t('community.sections.discord'), accent: true },
  { id: 'support', label: t('community.sections.support') },
  { id: 'team', label: t('community.sections.team') },
]);

provideSections(sections);

const WALLPAPER_SIZES = {
  desktop: { viewer: '(min-width: 70em) 790px, 70vw', thumb: '(min-width: 70em) 150px, 13vw', rail: '72vw' },
  phone: { viewer: '(min-width: 70em) 250px, 22vw', thumb: '56px', rail: '40vw' },
};
const AVATAR_SIZES = '(min-width: 70em) 66px, (min-width: 48em) 6vw, 24vw';

const wallpaperGroups = (['desktop', 'phone'] as const).map((kind) => ({
  kind,
  sizes: WALLPAPER_SIZES[kind],
  tiles: wallpapers
    .filter((wallpaper) => wallpaper.kind === kind)
    .map((wallpaper) => ({
      ...wallpaper,
      meta: `${wallpaperSizes[kind]} · ${mb(wallpaper.bytes)}`,
      preview: kind === 'desktop' ? `/community/wallpapers/${wallpaper.id}-960.webp` : phoneWallpaper(wallpaper.id),
      file: `/downloads/${kind === 'desktop' ? 'wallpapers' : 'wallpapers-phone'}/singularity-wallpaper-${wallpaper.id}.jpg`,
    })),
}));

const shownId = reactive({ desktop: wallpaperGroups[0].tiles[0].id, phone: wallpaperGroups[1].tiles[0].id });
const shown = (group: (typeof wallpaperGroups)[number]) => group.tiles.find((tile) => tile.id === shownId[group.kind]) ?? group.tiles[0];

const avatarTiles = computed(() => {
  const labelled = avatars.map((avatar) => {
    const name = (avatar.characterId ? characterById(avatar.characterId)?.name : bosses.find((boss) => boss.id === avatar.bossId)?.name) ?? avatar.id;
    return { avatar, base: avatar.framed ? `${name} · ${t('community.wallpapers.framed')}` : name };
  });
  const seen = new Map<string, number>();
  return labelled.map(({ avatar, base }) => {
    const repeats = labelled.filter((other) => other.base === base).length > 1;
    const number = (seen.get(base) ?? 0) + 1;
    seen.set(base, number);
    return {
      ...avatar,
      label: repeats ? `${base} ${number}` : base,
      preview: avatar.framed ? `/community/avatars-framed/${avatar.id}-184.webp` : `/community/avatars/${avatar.id}-512.webp`,
      file: `/downloads/avatars/singularity-avatar-${avatar.id}.png`,
    };
  });
});


const factSheet = computed(() => [
  { label: t('community.facts.players'), value: game.players, reserved: false },
  { label: t('community.facts.length'), value: t('community.facts.lengthValue', { minutes: game.minutesPerPlayer }), reserved: false },
  { label: t('community.facts.ages'), value: game.ageRating, reserved: true },
  { label: t('community.facts.available'), value: buyStoreName, reserved: false, link: outbound('buy') },
  { label: t('chrome.boardgamegeek'), value: game.name, reserved: false, link: outbound('boardgamegeek') },
  {
    label: t('community.facts.publisher'),
    value: `${game.studio} · ${t('footer.publishedBy').toLowerCase()} ${game.publisher}`,
    reserved: false,
  },
]);
</script>

<template>
  <PageHero
    id="community-hero"
    :art="communityHeroArt"
    :sources="heroSources"
    :sizes="HERO_SIZES"
    :min-height="HERO_MIN_HEIGHT"
    tone="bright"
  >
    <h1 class="l-page-title">{{ t('community.hero.title') }}</h1>
    <SectionIndex :sections="sections" />
  </PageHero>

  <ScrollSpyRail :sections="sections" :hide-over-ids="['community-hero', 'discord']" />

  <SectionBand
    id="wallpapers"
    class="l-band--alt l-band--line-top"
    :heading="t('community.sections.wallpapers')"
  >
    <div class="comm__viewers">
      <div v-for="group in wallpaperGroups" :key="group.kind" class="comm__viewer" :class="`comm__viewer--${group.kind}`">
        <h3 class="comm__dl-title">{{ t(`community.wallpapers.${group.kind}`) }}</h3>
        <ArtFrame
          class="comm__viewer-art"
          :art="{ src: shown(group).preview, alt: t('community.wallpapers.wallpaperAlt', { name: shown(group).name }) }"
          :ratio="group.kind === 'desktop' ? '16 / 9' : '1290 / 2796'"
          radius="m"
          placeholder=""
          :sources="pictureSources(shown(group).preview)"
          :sizes="scaledSizes(group.sizes.viewer)"
        />
        <div class="comm__viewer-bar">
          <p class="comm__dl-cap">
            <span class="comm__dl-name">{{ shown(group).name }}</span>
            <span class="comm__dl-meta">JPG · {{ shown(group).meta }}</span>
          </p>
          <UiButton
            variant="quiet"
            :href="asset(shown(group).file)"
            :download="group.kind === 'desktop' ? '' : undefined"
            :target="group.kind === 'phone' ? '_blank' : undefined"
          >
            {{ t('community.wallpapers.download') }}<span class="l-sr-only"> {{ shown(group).name }}</span>
          </UiButton>
        </div>
        <ul class="comm__thumbs">
          <li v-for="tile in group.tiles" :key="tile.id">
            <button
              type="button"
              class="comm__thumb"
              :aria-pressed="tile.id === shownId[group.kind]"
              :aria-label="t('community.wallpapers.show', { name: tile.name })"
              @click="shownId[group.kind] = tile.id"
            >
              <ArtFrame
                :art="{ src: tile.preview, alt: '' }"
                :ratio="group.kind === 'desktop' ? '16 / 9' : '1 / 1'"
                radius="s"
                placeholder=""
                :sources="pictureSources(tile.preview)"
                :sizes="scaledSizes(group.sizes.thumb)"
              />
            </button>
          </li>
        </ul>
      </div>
    </div>

    <div v-for="group in wallpaperGroups" :key="group.kind" class="comm__dl-group comm__dl-group--rail">
      <h3 class="comm__dl-title">{{ t(`community.wallpapers.${group.kind}`) }}</h3>
      <ul class="comm__rail" :class="`comm__rail--${group.kind}`">
        <li v-for="tile in group.tiles" :key="tile.id">
          <a
            class="comm__dl"
            :href="asset(tile.file)"
            :download="group.kind === 'desktop' ? '' : undefined"
            :target="group.kind === 'phone' ? '_blank' : undefined"
          >
            <ArtFrame
              :art="{ src: tile.preview, alt: t('community.wallpapers.wallpaperAlt', { name: tile.name }) }"
              :ratio="group.kind === 'desktop' ? '16 / 9' : '1290 / 2796'"
              radius="m"
              placeholder=""
              :sources="pictureSources(tile.preview)"
              :sizes="scaledSizes(group.sizes.rail)"
            />
            <span class="comm__dl-cap">
              <span class="comm__dl-name">{{ tile.name }}</span>
              <span class="comm__dl-meta">{{ tile.meta }}</span>
            </span>
          </a>
        </li>
      </ul>
    </div>

    <div class="comm__dl-group">
      <div class="comm__dl-head">
        <h3 class="comm__dl-title">{{ t('community.wallpapers.avatars') }}</h3>
        <a class="comm__dl-all" :href="asset(avatarZip.href)" download>
          {{ t('community.wallpapers.allAvatars') }}
          <span class="comm__dl-meta">ZIP · {{ avatarZip.files }} {{ t('community.wallpapers.count') }} · {{ mb(avatarZip.zipBytes) }}</span>
        </a>
      </div>
      <ul class="comm__rail comm__rail--avatar">
        <li v-for="avatar in avatarTiles" :key="avatar.id">
          <a class="comm__dl" :href="asset(avatar.file)" :title="avatar.label" download>
            <ArtFrame
              :art="{ src: avatar.preview, alt: t('community.wallpapers.avatarAlt', { name: avatar.label }) }"
              ratio="1 / 1"
              radius="m"
              placeholder=""
              :sources="pictureSources(avatar.preview)"
              :sizes="scaledSizes(AVATAR_SIZES)"
            />
            <span class="comm__dl-cap">
              <span class="comm__dl-name">{{ avatar.label }}</span>
              <span class="comm__dl-meta">PNG · {{ avatar.px }} × {{ avatar.px }} · {{ kb(avatar.bytes) }}</span>
            </span>
          </a>
        </li>
      </ul>
    </div>

    <div class="comm__avatar-terms">
      <p>{{ t('community.wallpapers.usageWelcome') }}</p>
      <p>
        {{ t('community.wallpapers.usageLimits') }}
        <RouterLink :to="{ hash: '#support' }">{{ t('community.wallpapers.usageAsk') }}</RouterLink>
      </p>
    </div>
  </SectionBand>

  <SectionBand id="press" class="l-band--line-top" :heading="t('community.sections.press')">
    <div class="comm__press-head">
      <div class="comm__press-lede">
        <p class="l-lede l-lede--wide comm__body">{{ t('community.press.intro') }}</p>
      </div>
      <div class="comm__press-get">
        <UiButton variant="primary" :href="asset(pressKit.href)">
          {{ t('community.press.cta') }}
        </UiButton>
        <MonoLabel tone="faint">
          {{ pressKit.files }} {{ t('community.press.kitMeta') }} · {{ mb(pressKit.zipBytes) }}
        </MonoLabel>
      </div>
    </div>

    <ul class="l-grid l-grid--wide comm__press-groups">
      <li
        v-for="group in pressCards"
        :key="group.id"
        class="comm__press-card"
        :class="{ 'is-waiting': group.state !== 'ready' }"
      >
        <div class="comm__press-cover" :class="{ 'is-empty': !group.cover }">
          <ArtFrame
            v-if="group.cover"
            :art="group.cover"
            ratio="16 / 9"
            :fit="group.fit"
            sizes="(min-width: 900px) 360px, 100vw"
            :sources="pressSources(group.cover.src)"
            :placeholder="t('community.press.pending')"
          />
        </div>
        <div class="comm__press-body">
          <h3 class="comm__h3">{{ t(`community.press.groups.${group.id}.name`) }}</h3>
          <p class="l-lede l-lede--wide comm__body comm__press-grow">{{ t(`community.press.groups.${group.id}.body`) }}</p>
          <MonoLabel tone="faint">{{ group.meta }}</MonoLabel>
          <UiButton v-if="group.zipBytes" :href="asset(`/press/${group.id}.zip`)">
            {{ t('community.press.zipVerb') }} · {{ mb(group.zipBytes) }}
          </UiButton>
          <div v-else-if="group.doc" class="comm__press-acts">
            <UiButton :href="group.doc.href">{{ t('community.press.pdfVerb') }} · {{ group.doc.size }}</UiButton>
            <TextLink :to="group.doc.read" tone="accent" size="m" arrow>{{ t('community.press.readOnline') }}</TextLink>
          </div>
        </div>
      </li>
    </ul>

    <div class="l-grid l-grid--wide">
      <div class="l-surface l-surface--pad">
        <div class="comm__press-row">
          <MonoLabel tone="faint">{{ t('community.press.boilerplate') }}</MonoLabel>
          <UiButton variant="text" @click="copyBoilerplate">
            {{ copied ? t('community.press.copied') : t('community.press.copy') }}
          </UiButton>
        </div>
        <p class="l-lede l-lede--wide comm__body">{{ boilerplate }}</p>
      </div>

      <div class="l-surface l-surface--pad">
        <MonoLabel tone="faint">{{ t('community.press.factSheet') }}</MonoLabel>
        <dl class="comm__facts">
          <div v-for="fact in factSheet" :key="fact.label">
            <MonoLabel as="dt" size="xs" tone="faint">{{ fact.label }}</MonoLabel>
            <dd>
              <TbdValue v-if="fact.reserved" :value="fact.value" />
              <BaseLink v-else-if="fact.link" :link="fact.link">{{ fact.value }}</BaseLink>
              <template v-else>{{ fact.value }}</template>
            </dd>
          </div>
        </dl>
        <p class="comm__meta">{{ t('community.press.crossover') }} {{ game.crossoverGame }}.</p>
        <p class="comm__meta comm__gap">
          {{ t('community.press.contact') }}
          <a :href="`mailto:${game.enquiriesEmail}`">{{ game.enquiriesEmail }}</a>
        </p>
      </div>
    </div>
  </SectionBand>

  <section id="discord" tabindex="-1" class="comm__discord">
    <div class="comm__discord-art" aria-hidden="true">
      <ArtFrame :art="communityDiscordArt" ratio="auto" :sources="pictureSources(communityDiscordArt.src)" />
    </div>
    <div class="l-wrap comm__discord-in">
      <h2 class="comm__discord-title">{{ t('community.discord.heading') }}</h2>
      <p class="l-lede comm__body">{{ t('community.discord.body') }}</p>
      <UiButton variant="primary" :link="outbound('discord')" class="comm__gap">
        {{ t('community.discord.cta') }}
      </UiButton>
    </div>
    <MonoLabel v-if="communityDiscordArt.artist" size="xs" tone="faint" class="comm__discord-credit">
      {{ communityDiscordArt.artist }}
    </MonoLabel>
  </section>

  <SectionBand
    id="support"
    class="l-band--alt l-band--line-top"
    wrap="reading"
    :heading="t('community.sections.support')"
  >
    <p class="l-lede l-lede--wide comm__body">
      {{ t('community.support.triage1') }}
      <BaseLink :to="to('faq')">{{ t('ia.learn.faq.label') }}</BaseLink>
      {{ t('community.support.and') }}
      <BaseLink :link="outbound('discord')">{{ t('chrome.social.discord') }}</BaseLink>
      {{ t('community.support.triage2') }}
    </p>

    <SupportForm />

    <BandFoot :to="to('faq')" :label="t('community.support.exit')" />
  </SectionBand>

  <SectionBand id="team" class="l-band--line-top" :heading="t('community.sections.team')">
    <p class="l-lede l-lede--wide comm__body">{{ t('community.team.body') }}</p>

    <nav :aria-label="t('community.team.groupNav')" class="l-row comm__team-nav">
      <JumpChip
        v-for="(group, index) in teamGroups"
        :key="group"
        :to="{ hash: `#team-${group}` }"
        :index="pad(index + 1)"
      >
        {{ t(`community.team.groups.${group}.title`) }}
      </JumpChip>
    </nav>

    <div
      v-for="group in teamGroups"
      :id="`team-${group}`"
      :key="group"
      tabindex="-1"
      class="comm__team-group"
      :class="`comm__team-group--${group}`"
    >
      <div class="comm__team-head">
        <h3 class="comm__team-title">{{ t(`community.team.groups.${group}.title`) }}</h3>
        <MonoLabel tone="faint">
          {{ pad(teamOf(group).length) }} · {{ t(`community.team.groups.${group}.kicker`) }}
        </MonoLabel>
      </div>
      <p class="l-lede l-lede--wide comm__body">{{ t(`community.team.groups.${group}.body`) }}</p>

      <div class="comm__roster">
        <div v-for="member in teamOf(group)" :key="member.id" class="comm__member">
          <div class="comm__member-text">
            <h4 class="comm__member-name">{{ member.name }}</h4>
            <p class="comm__member-role">{{ member.role }}</p>
            <BaseLink v-if="'artTo' in member" :to="to(member.artTo, {}, { query: member.artQuery })" class="c-mono c-mono--xs comm__member-art">
              {{ t('community.team.seeTheArt') }}
            </BaseLink>
          </div>
        </div>
      </div>

      <details v-if="group === 'artists'" class="l-surface comm__statement">
        <summary class="comm__statement-summary">
          <span class="comm__statement-text">
            <MonoLabel tone="faint">{{ t('community.team.aiKicker') }}</MonoLabel>
            <span class="comm__statement-line">{{ t('community.team.aiSummary') }}</span>
          </span>
          <span class="comm__chevron" aria-hidden="true">▾</span>
        </summary>
        <MarkdownBlock slug="community/ai-statement" measure class="comm__statement-body" />
        <BaseLink :to="to('faq', {}, { hash: '#faq-ai-art' })" class="c-mono c-mono--xs comm__member-art">
          {{ t('community.team.aiFaq') }}
        </BaseLink>
      </details>
    </div>

    <div class="l-surface comm__credit-note">
      <MonoLabel tone="faint">{{ t('community.team.creditKicker') }}</MonoLabel>
      <p class="l-lede l-lede--wide comm__body">{{ t('community.team.credits') }}</p>
    </div>

    <p class="comm__meta">{{ t('footer.publishedBy') }} {{ game.publisher }}.</p>

    <div class="comm__feedback">
      <h3 class="comm__feedback-title">{{ t('community.team.feedback.title') }}</h3>
      <p class="comm__feedback-body">
        {{ t('community.team.feedback.body') }}
        <BaseLink :link="outbound('boardgamegeek')" class="comm__feedback-link"><BggMark />{{ t('chrome.boardgamegeek') }}</BaseLink>
      </p>
    </div>
  </SectionBand>
</template>

<style>
.comm__team-nav {
  margin-top: var(--space-5);
}

.comm__team-group {
  margin-top: var(--space-8);
  padding-top: var(--space-6);
  border-top: 1px solid var(--color-line);
  scroll-margin-top: calc(var(--nav-height) + var(--space-4));
}

.comm__team-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-2) var(--space-4);
}

.comm__team-title {
  font-size: var(--size-h3);
}

.comm__roster {
  margin-top: var(--space-6);
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(19rem, 100%), 1fr));
  gap: var(--space-5) var(--space-7);
}

.comm__team-group--artists .comm__roster {
  grid-template-columns: repeat(auto-fill, minmax(min(20rem, 100%), 1fr));
}

.comm__member {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
  min-width: 0;
}

.comm__member-text {
  min-width: 0;
}

.comm__member-role {
  margin-top: var(--space-1);
  font-size: var(--size-s);
  color: var(--color-ink-muted);
}

.comm__team-group--friends .comm__roster {
  grid-template-columns: repeat(auto-fill, minmax(min(17rem, 100%), 1fr));
  gap: 0 var(--space-7);
}

.comm__team-group--friends .comm__member {
  padding: var(--space-4) 0;
  border-top: 1px solid var(--color-line);
}

.comm__member-art {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
}

.comm__statement {
  margin-top: var(--space-6);
  max-width: 47.5rem;
}

.comm__statement-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-4) var(--space-5);
  min-height: 2.75rem;
  cursor: pointer;
  list-style: none;
}

.comm__statement-summary::-webkit-details-marker {
  display: none;
}

.comm__statement-text {
  min-width: 0;
}

.comm__statement-line {
  display: block;
  margin-top: var(--space-1);
  font-size: var(--size-body-l);
}

.comm__chevron {
  flex: 0 0 auto;
  width: 1.75rem;
  height: 1.75rem;
  display: grid;
  place-items: center;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-pill);
  color: var(--color-ink-muted);
  transition: transform var(--dur-2) var(--ease-out);
}

.comm__statement[open] .comm__chevron {
  transform: rotate(180deg);
}

.comm__statement-body,
.comm__statement > .comm__member-art {
  margin: 0 var(--space-5);
}

.comm__statement-body {
  padding-bottom: var(--space-2);
}

.comm__credit-note {
  margin-top: var(--space-7);
  padding: var(--space-5);
}

.comm__body {
  margin-top: var(--space-4);
}

.comm__gap {
  margin-top: var(--space-6);
}

.comm__discord {
  --arc-rise: 0.066;

  position: relative;
  isolation: isolate;
  overflow: hidden;
  container-type: inline-size;
  display: flex;
  align-items: flex-end;
  min-height: calc(clamp(30rem, 44vw, 36rem) + var(--arc-rise) * 100vw / 3);
}

.comm__discord-art {
  --arc-r: calc((0.25 + var(--arc-rise) * var(--arc-rise)) / (2 * var(--arc-rise)) * 100cqw);

  position: absolute;
  inset: 0;
  z-index: -2;
  clip-path: circle(var(--arc-r) at 50% var(--arc-r));
}

.comm__discord-art::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(
    circle var(--arc-r) at 50% var(--arc-r),
    transparent calc(100% - 0.1562rem),
    rgba(var(--rgb-accent-text), 0.65) calc(100% - 0.0938rem)
  );
  pointer-events: none;
}

.comm__discord-art > .c-art {
  height: 100%;
}

/* Holds the copy at 4.5:1 over the brightest pink; change with the copy's position. */
.comm__discord::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: linear-gradient(
    to top,
    var(--color-bg) 0%,
    rgba(var(--rgb-bg), 0.88) 28%,
    rgba(var(--rgb-bg), 0.35) 55%,
    transparent 75%
  );
}

.comm__discord-in {
  padding-bottom: clamp(3rem, 6vw, 4rem);
  text-align: center;
}

.comm__discord-title {
  font-size: clamp(1.875rem, 5.2vw, 3.25rem);
  text-shadow: var(--shadow-on-art);
}

.comm__discord-in .comm__body {
  margin-inline: auto;
}

.comm__discord-credit {
  position: absolute;
  right: var(--gutter);
  bottom: var(--space-3);
}

.comm__press-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
  margin-top: var(--space-5);
}

.comm__press-lede {
  max-width: 56ch;
}

.comm__press-get {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
}

.comm__press-groups {
  list-style: none;
  padding: 0;
}

.comm__press-card {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-m);
  overflow: hidden;
  background: var(--color-surface);
}

.comm__press-card.is-waiting {
  border-style: dashed;
  background: transparent;
}

.comm__press-cover.is-empty {
  aspect-ratio: 16 / 9;
  background: repeating-linear-gradient(
    135deg,
    var(--color-line) 0 0.625rem,
    transparent 0.625rem 1.25rem
  );
}

.comm__press-body {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  flex: 1;
  padding: var(--space-4);
}

.comm__press-grow {
  flex: 1;
}

.comm__press-acts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-5);
}

.comm__press-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.comm__h3 {
  font-family: var(--font-display);
  font-size: var(--size-h3);
  font-weight: 700;
}

.comm__feedback {
  margin-top: var(--space-8);
}

.comm__feedback-title {
  font-size: 1.75rem;
  line-height: 1.15;
}

.comm__feedback-body {
  margin-top: var(--space-3);
  color: var(--color-ink-soft);
}

/* Padding rather than a min-height: it gives the 44px target and leaves the link on its sentence's baseline. */
.comm__feedback-link {
  padding-block: 0.8rem;
  font-weight: 500;
  white-space: nowrap;
}

.comm__feedback-link svg {
  display: inline-block;
  margin-right: 0.35rem;
  vertical-align: -0.125em;
}

.comm__meta {
  margin-top: var(--space-4);
  font-size: var(--size-m);
  line-height: 1.6;
  color: var(--color-ink-faint);
}

.comm__facts {
  margin: var(--space-4) 0 0;
  display: grid;
  gap: var(--space-3);
}

.comm__facts > div {
  display: grid;
  grid-template-columns: 7.5rem minmax(0, 1fr);
  gap: var(--space-3);
  align-items: baseline;
}

.comm__facts dd {
  margin: 0;
  font-size: var(--size-m);
  color: var(--color-ink-soft);
}

.comm__dl-group {
  margin-top: var(--space-6);
}

.comm__dl-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-2) var(--space-5);
  margin-bottom: var(--space-3);
}

.comm__dl-title {
  margin-right: auto;
  margin-bottom: var(--space-3);
  font-family: var(--font-display);
  font-size: var(--size-body-l);
  font-weight: 700;
}

.comm__dl-head .comm__dl-title {
  margin-bottom: 0;
}

.comm__dl-all {
  font-weight: 600;
}

.comm__dl-meta {
  font-family: var(--font-label);
  font-size: var(--size-label-xs);
  font-weight: 400;
  letter-spacing: var(--track-label);
  text-transform: uppercase;
  color: var(--color-ink-muted);
}

.comm__dl {
  display: grid;
  gap: var(--space-1);
  color: inherit;
  text-decoration: none;
}

.comm__dl:hover .c-art {
  outline: 2px solid var(--color-ink-soft);
  outline-offset: 2px;
}

.comm__dl-cap {
  display: grid;
  line-height: 1.3;
}

.comm__dl-name {
  overflow: hidden;
  font-size: var(--size-s);
  font-weight: 600;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.comm__rail {
  display: flex;
  gap: var(--space-3);
  margin: 0;
  padding: 0 0 var(--space-3);
  list-style: none;
  overflow-x: auto;
  scroll-snap-type: x proximity;
}

.comm__rail > li {
  flex: none;
  scroll-snap-align: start;
}

.comm__rail--desktop > li {
  width: 72%;
}

.comm__rail--phone > li {
  width: 40%;
}

.comm__rail--avatar > li {
  width: 24%;
}

@media (min-width: 48em) {
  .comm__rail--avatar {
    overflow: visible;
    padding-bottom: 0;
  }

  .comm__rail--avatar > li {
    flex: 1 1 0;
    min-width: 0;
    width: auto;
  }

  .comm__rail--avatar .comm__dl-cap {
    display: none;
  }
}

.comm__viewers {
  display: none;
}

@media (min-width: 60em) {
  .comm__viewers {
    display: grid;
    grid-template-columns: minmax(0, 2.6fr) minmax(0, 1fr);
    gap: var(--space-8);
    align-items: start;
    margin-top: var(--space-6);
  }

  .comm__dl-group--rail {
    display: none;
  }
}

.comm__viewer {
  display: grid;
  gap: var(--space-3);
}

.comm__viewer .comm__dl-title {
  margin-bottom: 0;
}

.comm__viewer--phone {
  grid-template-columns: minmax(0, 1fr) 3.5rem;
  grid-template-areas: 'title title' 'art thumbs' 'bar bar';
}

.comm__viewer--phone .comm__dl-title {
  grid-area: title;
}

.comm__viewer--phone .comm__viewer-art {
  grid-area: art;
}

.comm__viewer--phone .comm__thumbs {
  grid-area: thumbs;
  grid-template-columns: 1fr;
  align-content: start;
}

.comm__viewer--phone .comm__viewer-bar {
  grid-area: bar;
}

.comm__viewer-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.comm__viewer-bar .comm__dl-cap {
  margin: 0;
}

.comm__thumbs {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.comm__thumb {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  border-radius: var(--radius-s);
  background: none;
  cursor: pointer;
  opacity: 0.55;
  transition: opacity var(--dur-2) var(--ease-out);
}

.comm__thumb:hover,
.comm__thumb[aria-pressed='true'] {
  opacity: 1;
}

.comm__thumb[aria-pressed='true'] {
  outline: 2px solid var(--color-ink);
  outline-offset: 2px;
}

.comm__avatar-terms {
  margin-top: var(--space-6);
  max-width: var(--width-reading);
  font-size: var(--size-s);
  line-height: 1.6;
  color: var(--color-ink-muted);
}

.comm__member-name {
  font-family: var(--font-display);
  font-size: var(--size-body);
  font-weight: 700;
}

</style>
