<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import FactionBoard from '@/components/atoms/FactionBoard.vue';
import TextureBand from '@/components/atoms/TextureBand.vue';
import Breadcrumbs from '@/components/molecules/Breadcrumbs.vue';
import { t } from '@/content';
import { useIntersection } from '@/composables/useIntersection';
import { useMediaQuery } from '@/composables/useMediaQuery';
import { competitionArt, pdfMeta, ruleset } from '@/site/competition';
import { asset, logoSrcset, pictureSources, to } from '@/site/links';

/* Must match the 47.5em breakpoint and the painting widths in the styles. */
const PHONE = '(max-width: 47.5em)';
const PAINTING_SIZES = '(max-width: 47.5em) 100vw, 50vw';
const LOGO_SIZES = '(max-width: 47.5em) 304px, (max-width: 50em) 288px, (max-width: 100em) 36vw, 576px';
const ADVANCE_MS = 8000;

const paintings = computed(() => competitionArt().map((art) => ({ art, sources: pictureSources(art.src) })));
const doc = computed(ruleset);
const crumbs = computed(() => [{ label: t('ia.learn.label'), to: to('learn') }, { label: t('competition.hero.crumb') }]);

const phone = useMediaQuery(PHONE);
const still = useMediaQuery('(prefers-reduced-motion: reduce)');

const stage = ref<HTMLElement | null>(null);
const pair = ref<HTMLElement | null>(null);
const frames = ref<HTMLElement[]>([]);

let queued = false;
let listening = false;

function pan() {
  queued = false;
  const box = stage.value;
  if (!box) return;
  const p = Math.min(1, Math.max(0, window.scrollY / box.offsetHeight));
  /* At p = 0 the static object-position draws the same frame, without a transformed layer's resampling. */
  const on = !phone.value && !still.value && p > 0;
  for (const frame of frames.value) {
    const img = frame.querySelector('img');
    if (!img) continue;
    const drawn = img.naturalWidth ? (frame.clientWidth * img.naturalHeight) / img.naturalWidth : 0;
    const crop = drawn - frame.clientHeight;
    if (on && crop > 1) {
      img.style.height = `${drawn}px`;
      const focus = Number(frame.dataset.focus);
      img.style.transform = `translateY(${-Math.round(crop * (focus + (1 - focus) * p))}px)`;
    } else {
      img.style.height = '';
      img.style.transform = '';
    }
  }
}

function ask() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(pan);
}

function listen(on: boolean) {
  if (on === listening) return;
  listening = on;
  if (on) window.addEventListener('scroll', ask, { passive: true });
  else window.removeEventListener('scroll', ask);
}

const shown = ref(0);
/* Re-keys the lit bar, so its fill starts again. */
const cycle = ref(0);
const inView = ref(true);
const tabShown = ref(true);
/* A reader who picked a painting keeps it: the rotation stops for good. */
const held = ref(false);
const rotating = computed(() => phone.value && !still.value && !held.value);
const running = computed(() => rotating.value && inView.value && tabShown.value);

let timer = 0;
let left = ADVANCE_MS;
let since = 0;

function arm() {
  window.clearTimeout(timer);
  timer = 0;
  if (!running.value) return;
  since = performance.now();
  timer = window.setTimeout(() => show((shown.value + 1) % paintings.value.length), left);
}

function halt() {
  if (!timer) return;
  window.clearTimeout(timer);
  timer = 0;
  left = Math.max(0, left - (performance.now() - since));
}

function pick(i: number) {
  held.value = true;
  show(i);
}

function show(i: number) {
  shown.value = i;
  cycle.value++;
  left = ADVANCE_MS;
  arm();
}

watch(running, (on) => (on ? arm() : halt()));
watch([phone, still], ask);

useIntersection(stage, (entry) => {
  inView.value = entry.isIntersecting;
  listen(entry.isIntersecting);
  if (entry.isIntersecting) ask();
});

const onVisibility = () => (tabShown.value = document.visibilityState === 'visible');
let resize: ResizeObserver | undefined;

onMounted(() => {
  onVisibility();
  document.addEventListener('visibilitychange', onVisibility);
  resize = new ResizeObserver(ask);
  if (pair.value) resize.observe(pair.value);
  arm();
});

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibility);
  resize?.disconnect();
  listen(false);
  window.clearTimeout(timer);
});
</script>

<template>
  <section
    class="c-comp-hero"
    :class="{ 'is-paused': rotating && !running, 'is-held': held }"
    :style="{ '--advance': `${ADVANCE_MS}ms` }"
    aria-labelledby="competition-title"
  >
    <div ref="stage" class="c-comp-hero__stage">
      <div ref="pair" class="c-comp-hero__pair">
        <template v-for="(painting, i) in paintings" :key="i">
          <div v-if="i > 0" class="c-comp-hero__seam">
            <FactionBoard faction-id="celestial-shogunate" />
          </div>
          <figure
            ref="frames"
            class="c-comp-hero__painting"
            :class="{ 'is-shown': shown === i }"
            :data-focus="painting.art.focal?.y ?? 0.5"
            @load.capture="ask"
          >
            <ArtFrame
              :art="painting.art"
              ratio="auto"
              :sources="painting.sources"
              :sizes="PAINTING_SIZES"
              :eager="i === 0"
            />
          </figure>
        </template>
      </div>
      <div class="c-comp-hero__shade" aria-hidden="true" />
      <div class="c-comp-hero__crumbs l-wrap">
        <Breadcrumbs :crumbs="crumbs" />
      </div>
      <div class="c-comp-hero__over">
        <h1 id="competition-title" class="c-comp-hero__title">
          <picture>
            <source type="image/webp" :srcset="logoSrcset('singularity-logo-exe-center', 'webp')" :sizes="LOGO_SIZES" />
            <img
              class="c-comp-hero__logo"
              :src="asset('/logo/singularity-logo-exe-center.png')"
              :srcset="logoSrcset('singularity-logo-exe-center', 'png')"
              :sizes="LOGO_SIZES"
              :alt="t('chrome.logoAlt')"
              width="720"
              height="254"
              loading="eager"
              fetchpriority="high"
            />
          </picture>
          <span class="c-comp-hero__name">{{ t('competition.hero.title') }}</span>
        </h1>
      </div>
    </div>

    <TextureBand class="c-comp-hero__strip">
      <div class="c-comp-hero__switch" role="group" :aria-label="t('competition.switch.label')">
        <button
          v-for="(_, i) in paintings"
          :key="i"
          type="button"
          class="c-comp-hero__bar"
          :aria-pressed="shown === i"
          :aria-label="t('competition.switch.item', { n: i + 1, total: paintings.length })"
          @click="pick(i)"
        >
          <span class="c-comp-hero__track"><i :key="shown === i ? cycle : -1" class="c-comp-hero__fill" /></span>
        </button>
      </div>
      <p class="c-comp-hero__doc">
        <span>{{ t('competition.doc.version') }}<b class="c-comp-hero__version">{{ doc.version }}</b></span>
        <span class="c-comp-hero__rule" aria-hidden="true" />
        <BaseLink class="c-comp-hero__pdf" :href="asset(doc.pdf.href)"
          >{{ t('competition.doc.download') }} <span class="c-comp-hero__pdf-meta">{{ pdfMeta(doc.pdf) }}</span></BaseLink
        >
      </p>
    </TextureBand>
  </section>
</template>

<style>
/* --art-aspect is one painting's (4200 × 5400); 1.3 caps how far the pair stretches past their combined width. */
.c-comp-hero {
  --art-aspect: calc(4200 / 5400);
  --ph: min(64vw, max(calc(100svh - 8rem), 32rem));
  --seam: clamp(3.5rem, 6.5vw, 7rem);
}

.c-comp-hero__stage {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  height: var(--ph);
  background: var(--color-bg);
}

.c-comp-hero__pair {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  z-index: -2;
  display: grid;
  grid-template-columns: minmax(0, 1fr) var(--seam) minmax(0, 1fr);
  width: min(100%, calc(var(--ph) * 2 * var(--art-aspect) * 1.3 + var(--seam)));
  translate: -50% 0;
  -webkit-mask-image: linear-gradient(to right, transparent, #000 2rem, #000 calc(100% - 2rem), transparent);
  mask-image: linear-gradient(to right, transparent, #000 2rem, #000 calc(100% - 2rem), transparent);
}

.c-comp-hero__painting {
  position: relative;
  overflow: hidden;
  margin: 0;
}

.c-comp-hero__painting .c-art {
  height: 100%;
  background: var(--color-bg);
}

.c-comp-hero__seam {
  position: relative;
  overflow: hidden;
}

.c-comp-hero__seam::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  box-shadow:
    inset 1px 0 0 rgba(var(--rgb-ink), 0.14),
    inset -1px 0 0 rgba(var(--rgb-ink), 0.14),
    inset 0.75rem 0 1rem -0.5rem rgba(var(--rgb-bg), 0.55),
    inset -0.75rem 0 1rem -0.5rem rgba(var(--rgb-bg), 0.55);
}

/* The foot's stops are PageHero's clear scrim, so the texture band overlaps it the same way. */
.c-comp-hero__shade {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background:
    radial-gradient(46% 34% at 50% 100%, rgba(var(--rgb-bg), 0.85), rgba(var(--rgb-bg), 0.4) 60%, transparent 90%),
    linear-gradient(to top, var(--color-bg) 0, var(--color-bg) 0.5rem, rgba(var(--rgb-bg), 0.6) 2rem, transparent 9rem),
    linear-gradient(rgba(var(--rgb-bg), 0.8), rgba(var(--rgb-bg), 0.45) 9rem, transparent 14rem);
}

.c-comp-hero__crumbs {
  position: absolute;
  top: calc(var(--nav-height) + 1.25rem);
  right: 0;
  left: 0;
  z-index: 3;
}

/* With the full-ink current crumb and the shade's top stop, holds the crumbs at 4.5:1 over the art; change them together. */
.c-comp-hero__crumbs .c-crumbs {
  text-shadow: 0 0.1rem 0.8rem rgba(var(--rgb-bg), 0.9);
}

.c-comp-hero__crumbs .c-crumbs__current {
  color: var(--color-ink);
}

.c-comp-hero__over {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 3;
  padding: 0 var(--gutter) clamp(2rem, 6vh, 3.5rem);
}

.c-comp-hero__title {
  display: grid;
  justify-items: center;
  font: inherit;
}

.c-comp-hero__title picture {
  display: contents;
}

.c-comp-hero__logo {
  width: clamp(18rem, 36vw, 36rem);
  height: auto;
  filter: drop-shadow(0 0.6rem 1.8rem rgba(var(--rgb-bg), 0.75));
}

/* The left padding is the tracking after the last letter, so the words sit centred. */
.c-comp-hero__name {
  display: flex;
  align-items: center;
  gap: 1.1em;
  margin-top: 0.35rem;
  padding-left: 0.38em;
  font-family: var(--font-label);
  font-weight: 600;
  font-size: clamp(1rem, 1.7vw, 1.6rem);
  letter-spacing: 0.38em;
  line-height: 1;
  text-transform: uppercase;
  text-shadow: 0 0.1rem 1.2rem rgba(var(--rgb-bg), 0.95);
}

.c-comp-hero__name::before,
.c-comp-hero__name::after {
  content: '';
  width: clamp(2rem, 5vw, 4.5rem);
  height: 1px;
  background: rgba(var(--rgb-accent), 0.7);
}

.c-comp-hero__strip {
  padding: 1.125rem var(--gutter);
}

.c-comp-hero__doc {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-2) 1.1rem;
  min-height: 2.75rem;
  margin: 0;
  font-family: var(--font-label);
  font-weight: 600;
  font-size: var(--size-s);
  letter-spacing: var(--track-label);
  text-transform: uppercase;
  color: var(--color-ink-soft);
}

.c-comp-hero__version {
  margin-left: var(--space-2);
  font-weight: 600;
  color: var(--color-ink);
}

.c-comp-hero__rule {
  width: 1px;
  height: 0.9rem;
  background: var(--color-line-strong);
}

.c-comp-hero__pdf {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  color: var(--color-accent-text);
  text-decoration: none;
}

.c-comp-hero__pdf::before {
  content: '↓' / '';
  font-family: var(--font-body);
  font-weight: 600;
}

.c-comp-hero__pdf:hover {
  color: var(--color-ink);
}

.c-comp-hero__pdf-meta {
  color: var(--color-ink-faint);
  letter-spacing: var(--track-label-tight);
}

.c-comp-hero__switch {
  display: none;
  justify-content: center;
  gap: var(--space-2);
  margin: -0.5rem 0 0.25rem;
}

.c-comp-hero__bar {
  display: grid;
  align-items: center;
  width: 3.5rem;
  height: 2.75rem;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}

.c-comp-hero__track {
  display: block;
  height: 3px;
  overflow: hidden;
  border-radius: 2px;
  background: var(--color-line-strong);
}

.c-comp-hero__fill {
  display: block;
  width: 0;
  height: 100%;
  background: var(--color-accent);
}

.c-comp-hero__bar[aria-pressed='true'] .c-comp-hero__fill {
  animation: c-comp-hero-fill var(--advance) linear forwards;
}

.c-comp-hero.is-paused .c-comp-hero__fill {
  animation-play-state: paused;
}

@keyframes c-comp-hero-fill {
  to {
    width: 100%;
  }
}

@media (max-width: 47.5em) {
  .c-comp-hero__stage {
    display: flex;
    flex-direction: column;
    height: auto;
  }

  .c-comp-hero__pair {
    position: relative;
    left: auto;
    display: block;
    width: 100%;
    aspect-ratio: var(--art-aspect);
    translate: none;
    -webkit-mask-image: none;
    mask-image: none;
  }

  /* The first layer is in rem, not %, so it stays behind the header and crumbs at any phone width and holds them at 4.5:1. */
  .c-comp-hero__pair::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
    background:
      linear-gradient(rgba(var(--rgb-bg), 0.4), rgba(var(--rgb-bg), 0.4) 6.5rem, transparent 9rem),
      linear-gradient(
        to top,
        var(--color-bg) 0,
        var(--color-bg) 0.5rem,
        rgba(var(--rgb-bg), 0.6) 2rem,
        rgba(var(--rgb-bg), 0.85) 7rem,
        rgba(var(--rgb-bg), 0.2) 55%,
        rgba(var(--rgb-bg), 0.2) 75%,
        rgba(var(--rgb-bg), 0.7) 100%
      );
  }

  .c-comp-hero__painting {
    position: absolute;
    inset: 0;
    opacity: 0;
    transition: opacity 1.2s var(--ease-in-out);
  }

  .c-comp-hero__painting.is-shown {
    opacity: 1;
  }

  .c-comp-hero__seam,
  .c-comp-hero__shade {
    display: none;
  }

  .c-comp-hero__crumbs {
    top: calc(var(--nav-height) + 0.75rem);
  }

  .c-comp-hero__over {
    position: relative;
    margin-top: calc(-1 * clamp(7rem, 36vw, 10rem));
    padding: 0 var(--gutter) 2rem;
  }

  .c-comp-hero__logo {
    width: min(19rem, 82%);
  }

  .c-comp-hero__name {
    gap: 0.8em;
    margin-top: 0.2rem;
    padding-left: 0.3em;
    font-size: clamp(0.8125rem, 3.6vw, 1rem);
    letter-spacing: 0.3em;
  }

  .c-comp-hero__name::before,
  .c-comp-hero__name::after {
    width: clamp(1rem, 6vw, 2rem);
  }

  .c-comp-hero__switch {
    display: flex;
  }
}

/* Without the countdown the lit bar shows full, or nothing says which painting is up. */
.c-comp-hero.is-held .c-comp-hero__bar[aria-pressed='true'] .c-comp-hero__fill {
  width: 100%;
  animation: none;
}

@media (prefers-reduced-motion: reduce) {
  .c-comp-hero__painting {
    transition: none;
  }

  .c-comp-hero__bar[aria-pressed='true'] .c-comp-hero__fill {
    width: 100%;
    animation: none;
  }
}
</style>
