<script setup lang="ts">

import { computed, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import type { RouteLocationRaw } from 'vue-router';
import BaseLink from '@/components/atoms/BaseLink.vue';
import DiscordMark from '@/components/atoms/DiscordMark.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import SiteMark from '@/components/atoms/SiteMark.vue';
import MenuTile from '@/components/molecules/MenuTile.vue';
import { t } from '@/content';
import { factions } from '@/data/universe';
import { mobileNav, mobileShortcuts, socialKeys } from '@/site/ia';
import type { IaItem, IaSection, ShortcutIcon } from '@/site/ia';
import { outbound, resolveLink, to } from '@/site/links';
import { useChrome } from '@/composables/useChrome';
import { useCurrentSection, within } from '@/composables/useCurrentSection';
import { prefersReducedMotion } from '@/composables/useMediaQuery';
import { useMenuLanding } from '@/composables/useMenuLanding';
import { useModal } from '@/composables/useModal';

const { menuOpen } = useChrome();

const closeButton = ref<HTMLElement | null>(null);

function close(): void {
  menuOpen.value = false;
}

const { dialog } = useModal({
  open: () => menuOpen.value,
  close,
  initialFocus: () => closeButton.value,
});

/* Back-button navigation doesn't call close(), so the sheet must close on route change. */
const route = useRoute();
watch(
  () => route.fullPath,
  () => {
    if (menuOpen.value) close();
  },
);

const { landFrom } = useMenuLanding();

const socials = socialKeys.filter((key): key is Exclude<typeof key, 'discord'> => key !== 'discord');

const ICONS: Record<ShortcutIcon, string[]> = {
  learn: ['M5 4h13v16H7a2 2 0 0 1-2-2z', 'M5 18a2 2 0 0 1 2-2h11'],
  cards: ['M11 4.5a6.5 6.5 0 1 1 0 13a6.5 6.5 0 1 1 0-13z', 'M20 20l-4-4'],
  print: ['M7 9V3h10v6', 'M5 9h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2z', 'M7 14h10v7H7z'],
  players: [
    'M9 11.5a3.25 3.25 0 1 0 0-6.5a3.25 3.25 0 0 0 0 6.5z',
    'M3 19c0-3 2.6-5 6-5s6 2 6 5',
    'M16 5.4a3.25 3.25 0 0 1 0 5.7',
    'M17.5 14.4c2.1.7 3.5 2.3 3.5 4.6',
  ],
};

const LOGOS: Record<(typeof socials)[number], string> = {
  youtube:
    'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
  instagram:
    'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077',
  boardgamegeek:
    'm19.7 4.44-2.38.64L19.65 0 4.53 5.56l.83 6.67-1.4 1.34L8.12 24l8.85-3.26 3.07-7.22-1.32-1.27.98-7.81Z',
};

const label = (item: IaItem) => t(`ia.${item.key}.label`);
const note = (item: IaItem) =>
  item.note ? t(`ia.${item.key}.${item.mobileNote ? 'mobileNote' : 'note'}`, { count: item.count ?? 0 }) : '';

const { here, place, currentSection } = useCurrentSection(mobileNav);

const overviewId = (section: IaSection) => `${section.key}:overview`;
const factionId = (id: string) => `faction:${id}`;

/* Best match wins: page and anchor, then a row's page, then the section's own page, then a page inside a row's. */
const currentRow = computed<{ id: string; exact: boolean } | null>(() => {
  const section = currentSection.value;
  if (!section) return null;
  const rows: { id: string; target?: RouteLocationRaw; overview?: boolean }[] = [
    { id: overviewId(section), target: section.to, overview: true },
    ...(section.mobileFactions
      ? factions.map((faction) => ({ id: factionId(faction.id), target: to('faction', { factionId: faction.id }) }))
      : []),
    ...(section.mobile ?? []).map((item) => ({ id: item.key, target: item.to })),
  ];
  let best: { id: string; exact: boolean } | null = null;
  let bestScore = 0;
  for (const row of rows) {
    const at = place(row.target);
    if (!at) continue;
    let score = 0;
    if (at.hash) score = here.value === at.path && route.hash === at.hash ? 4 : 0;
    else if (here.value === at.path) score = row.overview ? 1.5 : 3;
    else if (!row.overview && within(here.value, at.path)) score = 1;
    if (score > bestScore) {
      best = { id: row.id, exact: score > 1 };
      bestScore = score;
    }
  }
  return best;
});

const isCurrent = (id: string) => currentRow.value?.id === id;
const ariaCurrent = (id: string) => (isCurrent(id) ? (currentRow.value?.exact ? 'page' : 'true') : undefined);

const openSection = ref<string | null>(null);

/* `loading="lazy"` can still fetch a picture inside a closed panel, so a section's art waits for its first opening. */
const opened = reactive(new Set<string>());
watch(openSection, (key) => {
  if (key) opened.add(key);
});

const overviewArt = (section: IaSection) =>
  opened.has(section.key)
    ? (section.mobile?.find((item) => isCurrent(item.key))?.overviewArt ?? section.overviewArt)
    : null;

watch(
  menuOpen,
  (isOpen) => {
    if (!isOpen) return;
    const section = currentSection.value;
    openSection.value = section?.mobile ? section.key : null;
  },
  { immediate: true },
);

function toggleSection(key: string): void {
  openSection.value = openSection.value === key ? null : key;
}

/* The section closing above can carry the tapped heading off the top of a short screen. */
function onPanelSettled(key: string, event: TransitionEvent): void {
  if (event.propertyName !== 'grid-template-rows' || openSection.value !== key) return;
  const row = (event.currentTarget as HTMLElement).previousElementSibling;
  row?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}
</script>

<template>
  <!-- TELEPORTED so the sheet is a direct child of <body>: useModal inerts every body child except the dialog, and inside #app the sheet would be inert with it. -->
  <Teleport to="body">
    <Transition name="c-sheet">
      <div
        v-if="menuOpen"
        ref="dialog"
        class="c-sheet"
        role="dialog"
        aria-modal="true"
        :aria-label="t('chrome.menu')"
        @click.capture="landFrom"
      >
        <!-- Mirrors the page header: Buy, then Close in the menu button's place. -->
        <div class="c-sheet__head">
          <RouterLink :to="to('home')" class="c-sheet__brand" @click="close()">
            <SiteMark />
          </RouterLink>
          <BaseLink :link="outbound('buy')" class="c-sheet__buy" @click="close()">
            <span class="c-sheet__buy-long">{{ t('chrome.buy') }}</span>
            <span class="c-sheet__buy-short">{{ t('chrome.buyShort') }}</span>
          </BaseLink>
          <button
            ref="closeButton"
            type="button"
            class="c-sheet__close"
            :aria-label="t('chrome.close')"
            @click="close()"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        <nav class="c-sheet__nav" :aria-label="t('chrome.siteNav')">
          <template v-if="mobileShortcuts.length">
            <MonoLabel class="c-sheet__label">{{ t('chrome.menuShortcuts') }}</MonoLabel>
            <div class="c-sheet__tiles">
              <!-- aria-current="false": RouterLink ignores the hash, so on /learn it would mark the /learn#paths tile current. -->
              <BaseLink
                v-for="item in mobileShortcuts"
                :key="item.key"
                :link="resolveLink(item)"
                class="c-sheet__tile"
                aria-current="false"
                @click="close()"
              >
                <span class="c-sheet__tile-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path v-for="d in ICONS[item.icon]" :key="d" :d="d" /></svg>
                </span>
                <span class="c-sheet__tile-text">
                  <span class="c-sheet__tile-title">{{ label(item) }}</span>
                  <span class="c-sheet__tile-note">{{ note(item) }}</span>
                </span>
              </BaseLink>
            </div>
          </template>

          <MonoLabel class="c-sheet__label">{{ t('chrome.menuExplore') }}</MonoLabel>

          <div v-for="section in mobileNav" :key="section.key" class="c-sheet__section">
            <template v-if="section.mobile">
              <button
                type="button"
                class="c-sheet__row"
                :class="{ 'is-current': currentSection?.key === section.key }"
                :aria-expanded="openSection === section.key"
                :aria-controls="`sheet-${section.key}`"
                @click="toggleSection(section.key)"
              >
                <span class="c-sheet__row-text">
                  <span class="c-sheet__row-title">{{ t(`ia.${section.key}.label`) }}</span>
                  <span class="c-sheet__row-blurb">{{ t(`ia.${section.key}.blurb`) }}</span>
                </span>
                <span class="c-sheet__row-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" /></svg>
                </span>
              </button>

              <!-- Stays mounted so `aria-controls` resolves; `visibility` drops the closed panel's links from the tab order. -->
              <div
                :id="`sheet-${section.key}`"
                class="c-sheet__panel"
                :class="{ 'is-open': openSection === section.key }"
                @transitionend.self="onPanelSettled(section.key, $event)"
              >
                <div class="c-sheet__panel-clip">
                  <div class="c-sheet__panel-inner">
                    <MenuTile
                      shape="picture"
                      class="c-sheet__overview"
                      :link="{ to: section.to, external: false }"
                      :label="t('chrome.overview', { section: t(`ia.${section.key}.label`) })"
                      :art="overviewArt(section)"
                      :aria-current="ariaCurrent(overviewId(section)) ?? 'false'"
                      arrow
                      sizes="calc(100vw - 66px)"
                      @click="close()"
                    />

                    <div
                      v-if="section.mobileFactions"
                      class="c-sheet__factions"
                      role="group"
                      :aria-label="t('ia.universe.factions.label')"
                    >
                      <RouterLink
                        v-for="faction in factions"
                        :key="faction.id"
                        :to="to('faction', { factionId: faction.id })"
                        class="c-sheet__faction"
                        :class="{ 'is-current': isCurrent(factionId(faction.id)) }"
                        :style="{ '--faction': faction.color }"
                        :aria-current="ariaCurrent(factionId(faction.id))"
                        @click="close()"
                      >
                        {{ faction.name }}
                      </RouterLink>
                    </div>

                    <BaseLink
                      v-for="item in section.mobile"
                      :key="item.key"
                      :link="resolveLink(item)"
                      class="c-sheet__link"
                      :class="{ 'is-current': isCurrent(item.key) }"
                      :aria-current="ariaCurrent(item.key)"
                      @click="close()"
                    >
                      <span>{{ label(item) }}</span>
                      <span v-if="isCurrent(item.key)" class="c-sheet__here">{{ t('chrome.youAreHere') }}</span>
                      <span v-else-if="note(item)" class="c-sheet__note">{{ note(item) }}</span>
                    </BaseLink>
                  </div>
                </div>
              </div>
            </template>

            <RouterLink
              v-else
              :to="section.to"
              class="c-sheet__row"
              :class="{ 'is-current': currentSection?.key === section.key }"
              :aria-current="currentSection?.key === section.key ? 'page' : undefined"
              @click="close()"
            >
              <span class="c-sheet__row-text">
                <span class="c-sheet__row-title">{{ t(`ia.${section.key}.label`) }}</span>
                <span class="c-sheet__row-blurb">{{ t(`ia.${section.key}.blurb`) }}</span>
              </span>
              <span class="c-sheet__row-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </span>
            </RouterLink>
          </div>

          <div class="c-sheet__reach">
            <BaseLink :link="outbound('discord')" class="c-sheet__button" aria-current="false" @click="close()">
              <DiscordMark :size="21" />
              {{ t('chrome.social.discord') }}
            </BaseLink>
            <BaseLink
              :to="to('community', {}, { hash: '#support' })"
              class="c-sheet__button"
              aria-current="false"
              @click="close()"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v12H4zM4 7l8 6 8-6" /></svg>
              {{ t('chrome.contact') }}
            </BaseLink>
          </div>
          <div class="c-sheet__socials">
            <BaseLink
              v-for="key in socials"
              :key="key"
              :link="outbound(key)"
              class="c-sheet__social"
              aria-current="false"
              @click="close()"
            >
              <svg class="c-sheet__logo" viewBox="0 0 24 24" aria-hidden="true"><path :d="LOGOS[key]" /></svg>
              {{ t(`chrome.social.${key}`) }}
            </BaseLink>
          </div>
        </nav>
      </div>
    </Transition>
  </Teleport>
</template>

<style>
.c-sheet {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  display: flex;
  flex-direction: column;
  background: rgba(var(--rgb-bg), 0.94);
  backdrop-filter: blur(1.375rem);
  -webkit-backdrop-filter: blur(1.375rem);
  overflow-y: auto;
  overscroll-behavior: contain;
  scroll-padding-top: calc(var(--nav-height) + var(--space-2));
}

.c-sheet-enter-active,
.c-sheet-leave-active {
  transition:
    opacity var(--dur-2) var(--ease-out),
    transform var(--dur-2) var(--ease-out);
}

.c-sheet-enter-from,
.c-sheet-leave-to {
  opacity: 0;
  transform: translateY(-0.5rem);
}

/* Skips DiscordMark, which sets its own fill. */
.c-sheet svg:where(:not([fill])) {
  width: 1.125rem;
  height: 1.125rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex: 0 0 auto;
}

.c-sheet__head {
  position: sticky;
  top: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex: 0 0 auto;
  height: var(--nav-height);
  padding-inline: var(--gutter);
  border-bottom: 1px solid var(--color-line);
  background: rgba(var(--rgb-bg), 0.96);
  container: sheet-head / inline-size;
}

.c-sheet__brand {
  display: flex;
  align-items: center;
  flex: 0 1 auto;
  min-width: 0;
  color: var(--color-ink);
  margin-right: auto;
}

.c-sheet__buy {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding-inline: var(--space-4);
  border-radius: var(--radius-pill);
  background: var(--color-accent);
  color: var(--color-on-accent);
  font-size: var(--size-m);
  font-weight: 700;
  white-space: nowrap;
  box-shadow: var(--glow-accent);
}

.c-sheet__buy-short {
  display: none;
}

@container sheet-head (max-width: 16rem) {
  .c-sheet__buy-long {
    display: none;
  }

  .c-sheet__buy-short {
    display: inline;
  }
}

@container sheet-head (max-width: 11rem) {
  .c-sheet__buy {
    padding-inline: var(--space-3);
  }
}

.c-sheet__brand .c-sitemark {
  object-fit: contain;
  object-position: left;
}

.c-sheet__buy:hover {
  color: var(--color-on-accent);
  text-decoration: none;
}

.c-sheet__close {
  width: 2.75rem;
  height: 2.75rem;
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  border: 1px solid rgba(var(--rgb-ink), 0.16);
  border-radius: 0.625rem;
  background: transparent;
  color: var(--color-ink);
  cursor: pointer;
}

.c-sheet__nav {
  display: flex;
  flex-direction: column;
  padding: var(--space-4) var(--gutter) var(--space-6);
}

/* Two-class selector: chrome loads in the entry chunk alongside .c-mono, so it cannot rely on order. */
.c-sheet .c-sheet__label {
  margin: 0 0 var(--space-2);
  color: var(--color-ink-soft);
  font-size: var(--size-label-xs);
  letter-spacing: 0.12em;
}

.c-sheet__tiles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, max(8rem, 50% - var(--space-2))), 1fr));
  gap: var(--space-2);
  margin-bottom: var(--space-5);
}

.c-sheet__tile {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  min-height: 3.75rem;
  padding: var(--space-2) 0.625rem;
  border: 1px solid rgba(var(--rgb-ink), 0.12);
  border-radius: var(--radius-m);
  background: var(--color-surface);
  color: var(--color-ink);
}

.c-sheet__tile:hover {
  background: var(--color-surface-raised);
  text-decoration: none;
}

.c-sheet__tile-icon {
  width: 2.125rem;
  height: 2.125rem;
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  border-radius: var(--radius-pill);
  background: rgba(var(--rgb-accent), 0.12);
  color: var(--color-accent);
}

.c-sheet__tile-icon svg {
  stroke-width: 1.8;
}

.c-sheet__tile-text {
  min-width: 0;
}

.c-sheet__tile-title {
  display: block;
  font-weight: 600;
  font-size: var(--size-body-s);
  line-height: 1.15;
}

.c-sheet__tile-note {
  display: block;
  margin-top: 0.125rem;
  font-size: var(--size-xs);
  color: var(--color-ink-muted);
}

.c-sheet__row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 4rem;
  padding: var(--space-2) var(--space-1);
  border: 0;
  border-bottom: 1px solid var(--color-line);
  background: transparent;
  color: var(--color-ink);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.c-sheet__row:hover {
  text-decoration: none;
  color: var(--color-ink);
}

.c-sheet__row-text {
  flex: 1 1 auto;
  min-width: 0;
}

.c-sheet__row-title {
  display: block;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 1.5625rem;
  line-height: 1.05;
}

.c-sheet__row.is-current .c-sheet__row-title {
  color: var(--color-accent);
}

.c-sheet__row-blurb {
  display: block;
  margin-top: 0.125rem;
  font-size: var(--size-s);
  color: var(--color-ink-muted);
}

.c-sheet__row-icon {
  width: 2.375rem;
  height: 2.375rem;
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-pill);
  transition: transform var(--dur-2) var(--ease-out);
}

.c-sheet__row[aria-expanded='true'] .c-sheet__row-icon {
  transform: rotate(180deg);
}

.c-sheet__panel {
  display: grid;
  grid-template-rows: 0fr;
  visibility: hidden;
  transition:
    grid-template-rows var(--dur-3) var(--ease-out),
    visibility 0s linear var(--dur-3);
}

.c-sheet__panel.is-open {
  grid-template-rows: 1fr;
  visibility: visible;
  transition:
    grid-template-rows var(--dur-3) var(--ease-out),
    visibility 0s linear 0s;
}

.c-sheet__panel-clip {
  min-height: 0;
  overflow: hidden;
}

.c-sheet__panel-inner {
  display: flex;
  flex-direction: column;
  margin: var(--space-1) 0 var(--space-3);
  padding: 0.375rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-m);
  background: var(--color-surface);
}

.c-sheet__overview.c-menu-tile {
  --menu-inset: var(--space-3);
  --menu-label: var(--size-body);
  height: clamp(6.5rem, 22vw, 11rem);
  margin: 0.125rem 0.375rem 0.5rem;
  border-radius: 0.625rem;
}

.c-sheet__link {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  column-gap: var(--space-3);
  min-height: 2.875rem;
  padding-inline: var(--space-3);
  border-radius: 0.625rem;
  font-size: var(--size-body);
  font-weight: 500;
  color: var(--color-ink);
}

.c-sheet__link:hover {
  background: rgba(var(--rgb-ink), 0.06);
  text-decoration: none;
}

.c-sheet__link.is-current {
  background: rgba(var(--rgb-accent), 0.12);
  color: var(--color-ink-bright);
  font-weight: 700;
}

.c-sheet__note {
  font-size: var(--size-s);
  font-weight: 400;
  color: var(--color-ink-soft);
  text-align: right;
}

.c-sheet__here {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-family: var(--font-label);
  font-weight: 600;
  font-size: var(--size-label-xs);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--color-accent-text);
  white-space: nowrap;
}

.c-sheet__here::before {
  content: '';
  width: 0.4375rem;
  height: 0.4375rem;
  border-radius: var(--radius-pill);
  background: var(--color-accent);
}

.c-sheet__factions {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, max(7.5rem, 50% - 0.375rem)), 1fr));
  gap: 0.375rem;
  padding: 0 0.375rem 0.375rem;
}

.c-sheet__faction {
  display: flex;
  align-items: center;
  min-height: 3rem;
  padding-inline: 0.625rem;
  border-bottom: 3px solid var(--faction);
  border-radius: 0.625rem;
  background: linear-gradient(
    to top,
    color-mix(in srgb, var(--faction) 26%, transparent),
    color-mix(in srgb, var(--faction) 8%, transparent)
  );
  color: var(--color-ink);
  font-size: var(--size-body-s);
  font-weight: 600;
  line-height: 1.15;
}

.c-sheet__faction:hover {
  color: var(--color-ink-bright);
  text-decoration: none;
}

.c-sheet__faction.is-current:not(:focus-visible) {
  box-shadow: 0 0 0 1px rgba(var(--rgb-accent), 0.55);
}

.c-sheet__reach {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, max(8rem, 50% - var(--space-2))), 1fr));
  gap: var(--space-2);
  margin-top: var(--space-5);
}

.c-sheet__button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.625rem;
  min-height: 3.25rem;
  border: 1px solid rgba(var(--rgb-ink), 0.16);
  border-radius: var(--radius-m);
  background: var(--color-surface-raised);
  color: var(--color-ink);
  font-size: var(--size-body-s);
  font-weight: 600;
}

.c-sheet__socials {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, max(5rem, 33.3%)), 1fr));
  margin-top: var(--space-2);
}

.c-sheet__social {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  min-height: 3.5rem;
  font-family: var(--font-label);
  font-weight: 500;
  font-size: var(--size-label-s);
  letter-spacing: var(--track-label-tight);
  color: var(--color-ink-muted);
}

.c-sheet__button:hover,
.c-sheet__social:hover {
  color: var(--color-ink-bright);
  text-decoration: none;
}

.c-sheet .c-sheet__logo {
  width: 1.3125rem;
  height: 1.3125rem;
  fill: currentColor;
  stroke: none;
}

@media (max-width: 23.375em) {
  .c-sheet__tile {
    gap: var(--space-2);
    padding-inline: 0.5rem;
  }

  .c-sheet__tile-icon {
    width: 1.875rem;
    height: 1.875rem;
  }

  .c-sheet__faction {
    padding-inline: 0.375rem;
  }
}
</style>
