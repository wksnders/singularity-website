<script setup lang="ts">
// Chrome shows faction colour only on the faction links in the desktop and mobile menus.
import MegaPanel from './MegaPanel.vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import DiscordMark from '@/components/atoms/DiscordMark.vue';
import SiteMark from '@/components/atoms/SiteMark.vue';
import { t } from '@/content';
import { primaryNav } from '@/site/ia';
import { outbound, to } from '@/site/links';
import { useChrome } from '@/composables/useChrome';
import { useCurrentSection } from '@/composables/useCurrentSection';
import { useMenuLanding } from '@/composables/useMenuLanding';
import type { IaSection } from '@/site/ia';
import { useRoute, useRouter } from 'vue-router';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';

const {
  wide,
  scrolled,
  heroGone,
  heroMarkGone,
  navEcho,
  heroIntro,
  navHidden,
  megaOpen,
  megaHeld,
  menuOpen,
  openMega,
  toggleMega,
  closeMega,
  toggleMenu,
} = useChrome();

const route = useRoute();
const router = useRouter();

const { here, place, currentSection } = useCurrentSection(primaryNav);

function ariaCurrent(section: IaSection): 'page' | 'true' | undefined {
  if (currentSection.value !== section) return undefined;
  return place(section.to)?.path === here.value ? 'page' : 'true';
}

const header = ref<HTMLElement | null>(null);

/** In ms; `settle` is how long a chevron click can't shut a menu that hover just opened. */
const HOVER = { open: 400, swap: 120, close: 300, settle: 500 };
let hoverTimer = 0;
let hoverOpenedAt = -Infinity;
let entered: string | null = null;

function cancelHover(): void {
  window.clearTimeout(hoverTimer);
}

function after(ms: number, act: () => void): void {
  cancelHover();
  hoverTimer = window.setTimeout(act, ms);
}

function close(): void {
  cancelHover();
  hoverOpenedAt = -Infinity;
  closeMega();
}

/* pointermove, not pointerenter: a bar sliding back under a still pointer must not open a menu. */
function onItemMove(section: IaSection, event: PointerEvent): void {
  if (event.pointerType !== 'mouse' || megaHeld.value || entered === section.key) return;
  entered = section.key;
  after(megaOpen.value ? HOVER.swap : HOVER.open, () => {
    if (megaOpen.value === section.key) return;
    if (!section.menu) return close();
    openMega(section.key);
    hoverOpenedAt = performance.now();
  });
}

function onItemLeave(): void {
  entered = null;
  cancelHover();
}

/* Lifting a finger or a pen fires pointerleave, which would close the menu a tap just opened. */
function onHeaderLeave(event: PointerEvent): void {
  if (event.pointerType !== 'mouse') return;
  after(HOVER.close, () => {
    if (!megaHeld.value) close();
  });
}

function onChevron(key: string): void {
  cancelHover();
  if (megaOpen.value === key && performance.now() - hoverOpenedAt < HOVER.settle) return;
  hoverOpenedAt = -Infinity;
  toggleMega(key);
}

watch(() => route.fullPath, close);

function onPointerDown(event: PointerEvent): void {
  if (megaOpen.value && !header.value?.contains(event.target as Node)) close();
}

const { landFrom } = useMenuLanding();

function onLinkClick(event: MouseEvent): void {
  if ((event.target as Element | null)?.closest('a')) close();
}

onMounted(() => document.addEventListener('pointerdown', onPointerDown));
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointerDown);
  cancelHover();
});

function onFocusOut(event: FocusEvent): void {
  const next = event.relatedTarget as Node | null;
  if (next && !(event.currentTarget as HTMLElement).contains(next)) close();
}

/* The app mounts before the first navigation resolves: until then, read the address it will land on. A failed first navigation counts as not Home. */
const ready = ref(false);
router.isReady().then(
  () => (ready.value = true),
  () => (ready.value = true),
);
const onHome = computed(() => (ready.value ? route.name : router.resolve(router.options.history.location).name) === 'home');
const solid = computed(() => (onHome.value ? heroGone.value : scrolled.value));
const markHidden = computed(() => onHome.value && !heroMarkGone.value && megaOpen.value === null);
const overArt = computed(() => onHome.value && !solid.value && megaOpen.value === null);
const intro = computed(() => (onHome.value ? heroIntro.value : null));
</script>

<template>
  <header
    ref="header"
    class="c-nav"
    :class="{
      'is-solid': solid || megaOpen !== null,
      'is-hidden': navHidden,
      'is-mega': megaOpen !== null,
      'is-over-art': overArt,
      'is-intro-wait': intro === 'wait',
      'is-intro-play': intro === 'play',
    }"
    @pointerenter="cancelHover()"
    @pointerleave="onHeaderLeave"
    @focusout="onFocusOut"
  >
    <div class="c-nav__bar l-wrap" @click.capture="landFrom">
      <RouterLink :to="to('home')" class="c-nav__brand" :class="{ 'is-quiet': markHidden }">
        <SiteMark />
      </RouterLink>

      <nav v-if="wide" class="c-nav__links" :aria-label="t('chrome.mainNav')" @click="onLinkClick">
        <span
          v-for="section in primaryNav"
          :key="section.key"
          class="c-nav__item"
          :class="{ 'is-echo': navEcho === section.key, 'is-open': megaOpen === section.key }"
          @pointermove="onItemMove(section, $event)"
          @pointerleave="onItemLeave()"
        >
          <RouterLink
            :to="section.to"
            class="c-nav__link"
            :class="{ 'is-current': currentSection === section }"
            :aria-current="ariaCurrent(section)"
          >
            {{ t(`ia.${section.key}.label`) }}
          </RouterLink>
          <button
            v-if="section.menu"
            type="button"
            class="c-nav__chevron"
            :data-mega-trigger="section.key"
            :aria-controls="`mega-${section.key}`"
            :aria-expanded="megaOpen === section.key"
            :aria-label="t(`ia.${section.key}.label`) + ' ' + t('chrome.sections')"
            @click="onChevron(section.key)"
          >
            <svg viewBox="0 0 10 7" aria-hidden="true"><path d="M1 1l4 4 4-4" /></svg>
          </button>

          <!-- The panel must sit inside its own trigger's span and stay mounted while closed so `aria-controls` resolves. -->
          <MegaPanel
            v-if="section.menu"
            v-show="megaOpen === section.key"
            :id="`mega-${section.key}`"
            :section="section"
            :open="megaOpen === section.key"
          />
        </span>
      </nav>

      <div class="c-nav__spacer" />
      <div class="c-nav__acts">
        <BaseLink :link="outbound('discord')" class="c-nav__discord" :aria-label="t('chrome.joinDiscord')">
          <DiscordMark :size="20" />
          <span class="c-nav__discord-full">{{ t('chrome.joinDiscord') }}</span>
          <span class="c-nav__discord-short">{{ t('chrome.social.discord') }}</span>
        </BaseLink>
        <BaseLink :link="outbound('buy')" class="c-nav__buy">
          {{ wide ? t('chrome.buy') : t('chrome.buyShort') }}
        </BaseLink>
      </div>

      <button
        v-if="!wide"
        type="button"
        class="c-nav__burger"
        :aria-label="t('chrome.menu')"
        :aria-expanded="menuOpen"
        @click="toggleMenu()"
      >
        <span class="c-nav__burger-bars" aria-hidden="true" />
      </button>
    </div>
  </header>
  <!-- Outside the header, whose transform would size a fixed child to the bar. -->
  <div class="c-nav-dim" :class="{ 'is-on': megaOpen !== null }" aria-hidden="true"></div>
</template>

<style>
.c-nav {
  position: fixed;
  inset: 0 0 auto;
  z-index: var(--z-nav);
  border-bottom: 1px solid transparent;
  background: transparent;
  transform: translateY(0);
  transition:
    background var(--dur-2) var(--ease-out),
    border-color var(--dur-2) var(--ease-linear),
    backdrop-filter var(--dur-2) var(--ease-out),
    transform var(--dur-3) var(--ease-out);
}

.c-nav.is-solid {
  background: rgba(var(--rgb-bg), 0.88);
  border-bottom-color: var(--color-line);
  backdrop-filter: blur(0.875rem);
  -webkit-backdrop-filter: blur(0.875rem);
}

.c-nav:not(.is-solid)::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: linear-gradient(to bottom, rgba(var(--rgb-bg), 0.62), transparent);
}

.c-nav.is-over-art::before {
  background: linear-gradient(
    to bottom,
    rgba(var(--rgb-bg), 0.78),
    rgba(var(--rgb-bg), 0.42) 60%,
    transparent
  );
}

.c-nav.is-over-art .c-nav__link,
.c-nav.is-over-art .c-nav__chevron {
  color: var(--color-ink);
  text-shadow:
    0 1px 0.125rem rgba(var(--rgb-bg), 0.9),
    0 0 0.75rem rgba(var(--rgb-bg), 0.7);
}

/* Must match MegaPanel's fill. */
.c-nav.is-mega {
  background: var(--color-surface);
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
  border-bottom-color: transparent;
}

.c-nav.is-hidden {
  transform: translateY(-100%);
}

/* Covers the page even while unseen, so it must never take the pointer. */
.c-nav-dim {
  position: fixed;
  inset: 0;
  z-index: var(--z-dim);
  pointer-events: none;
  background: rgba(var(--rgb-bg), 0.35);
  opacity: 0;
  transition: opacity var(--dur-3) var(--ease-out);
}

.c-nav-dim.is-on {
  opacity: 1;
}

@media print {
  .c-nav-dim {
    display: none;
  }
}

.c-nav__links,
.c-nav__acts,
.c-nav__discord,
.c-nav__burger {
  transition: opacity var(--dur-4) var(--ease-out);
}

/* Home's entrance: hidden until the art arrives, links quiet until the badge shows. Hover and focus override both so the nav stays reachable. */
.c-nav.is-intro-wait:not(:hover, :focus-within) :is(.c-nav__links, .c-nav__acts, .c-nav__burger) {
  opacity: 0;
}

.c-nav.is-intro-play:not(:hover, :focus-within) :is(.c-nav__links, .c-nav__discord, .c-nav__burger) {
  opacity: 0.75;
}

.c-nav:is(:hover, :focus-within) :is(.c-nav__links, .c-nav__acts, .c-nav__discord, .c-nav__burger) {
  transition-duration: 0s;
}

.c-nav__bar {
  display: flex;
  align-items: center;
  gap: var(--space-6);
  height: var(--nav-height);
}

.c-nav__brand:hover {
  text-decoration: none;
  color: var(--color-ink);
}

.c-nav__brand.is-quiet {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}

.c-nav__links {
  display: flex;
  flex: 1 1 auto;
  gap: var(--space-1);
  align-items: center;
  justify-content: center;
}

.c-nav__item {
  display: flex;
  align-items: center;
  border-radius: var(--radius-s);
  transition:
    background var(--dur-2) var(--ease-linear),
    box-shadow var(--dur-2) var(--ease-linear);
}

.c-nav__item.is-echo {
  border-radius: var(--radius-s) var(--radius-s) 0 0;
  background: rgba(var(--rgb-accent), 0.22);
  box-shadow:
    inset 0 -0.1875rem 0 var(--color-accent),
    0 0.5rem 1.375rem -0.375rem rgba(var(--rgb-accent), 0.85);
}

.c-nav__item.is-echo .c-nav__link {
  color: var(--color-ink-bright);
}

/* Undoes base.css's reduced-motion cut: the echo only fades colour, in step with HomeHero's .c-lid__word. */
@media (prefers-reduced-motion: reduce) {
  .c-nav__item {
    transition-duration: var(--dur-2) !important;
  }
}

.c-nav__link {
  position: relative;
  padding: var(--space-3);
  font-size: var(--size-m);
  font-weight: 500;
  color: var(--color-ink-muted);
  border-radius: var(--radius-s);
}

.c-nav__item:is(:hover, .is-open) {
  background: rgba(var(--rgb-ink), 0.07);
}

.c-nav__link:hover,
.c-nav__link.is-current {
  color: var(--color-ink);
  text-decoration: none;
}

.c-nav__link.is-current::after {
  content: '';
  position: absolute;
  inset: auto var(--space-1) var(--space-1) var(--space-3);
  border-bottom: 2px solid var(--color-accent);
}

.c-nav__item:has(.c-nav__chevron) .c-nav__link {
  padding-right: var(--space-1);
}

.c-nav__chevron {
  width: 2.75rem;
  height: 2.75rem;
  margin-left: -0.875rem;
  display: grid;
  place-items: center;
  border: 0;
  background: transparent;
  color: var(--color-ink-muted);
  cursor: pointer;
}

.c-nav__chevron svg {
  width: 0.625rem;
  height: 0.4375rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
}

.c-nav__acts {
  flex: 0 0 auto;
  display: flex;
  gap: var(--space-3);
}

.c-nav__discord {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-width: 2.75rem;
  min-height: 2.75rem;
  padding-inline: var(--space-4);
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-pill);
  color: var(--color-ink);
  font-size: var(--size-m);
  font-weight: 600;
  white-space: nowrap;
}

.c-nav:not(.is-solid) .c-nav__discord {
  background: rgba(var(--rgb-bg), 0.35);
}

.c-nav .c-nav__discord:hover {
  background: rgba(var(--rgb-ink), 0.08);
  color: var(--color-ink);
  text-decoration: none;
}

.c-nav__discord-short {
  display: none;
}

/* The bar's links leave no room for the full label. */
@media (min-width: 56.25em) and (max-width: 63.99em) {
  .c-nav__discord-full {
    display: none;
  }

  .c-nav__discord-short {
    display: inline;
  }
}

/* The mark is white, and so is the bar in a light high-contrast theme. */
@media (forced-colors: active) {
  .c-nav__discord svg {
    fill: CanvasText;
  }
}

@media (max-width: 29.99em) {
  .c-nav__discord {
    padding-inline: 0;
  }

  .c-nav__discord-full {
    display: none;
  }
}

.c-nav__buy {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding-inline: var(--space-5);
  border-radius: var(--radius-pill);
  background: var(--color-accent);
  color: var(--color-on-accent);
  font-size: var(--size-m);
  font-weight: 700;
  white-space: nowrap;
  box-shadow: var(--glow-accent);
}

.c-nav__buy:hover {
  color: var(--color-on-accent);
  text-decoration: none;
}

.c-nav__spacer {
  flex: 1 1 auto;
}

.c-nav__burger {
  width: 2.75rem;
  height: 2.75rem;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border: 1px solid rgba(var(--rgb-ink), 0.16);
  border-radius: 0.625rem;
  background: transparent;
  cursor: pointer;
}

.c-nav__burger-bars {
  display: block;
  width: 1.125rem;
  height: 0.0938rem;
  background: var(--color-ink);
  box-shadow:
    0 0.375rem 0 var(--color-ink),
    0 -0.375rem 0 var(--color-ink);
}
.c-nav__brand {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  color: var(--color-ink);
  transition:
    opacity var(--dur-2) var(--ease-out),
    visibility var(--dur-2) var(--ease-linear);
}

@media (max-width: 56.1875em) {
  .c-nav__bar {
    gap: var(--space-3);
  }

  .c-nav__brand {
    flex: 0 1 auto;
    min-width: 0;
  }


  .c-nav__buy {
    padding-inline: var(--space-3);
  }
}

/* Same breakpoint as useChrome's WIDE_QUERY: a frame painted before its change event runs must still show the right bar. */
@media (max-width: 56.1875em) {
  .c-nav__links {
    display: none;
  }
}

@media (min-width: 56.25em) {
  .c-nav__burger {
    display: none;
  }
}

@media (max-width: 25em) {
  .c-nav__bar,
  .c-nav__acts {
    gap: var(--space-2);
  }
}
</style>
