<script setup lang="ts">
/* Step ids in content/en/learn-play.json are public anchors (#setup-first-player): renaming one breaks every link already shared. */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import BaseLink from '@/components/atoms/BaseLink.vue';
import CardGlyph from '@/components/atoms/CardGlyph.vue';
import SiteMark from '@/components/atoms/SiteMark.vue';
import StencilNumber from '@/components/atoms/StencilNumber.vue';
import Breadcrumbs from '@/components/molecules/Breadcrumbs.vue';
import LearnStep from '@/components/molecules/LearnStep.vue';
import LearnTurnTrack from '@/components/molecules/LearnTurnTrack.vue';
import SectionMarker from '@/components/molecules/SectionMarker.vue';
import LearnBoard from '@/components/organisms/LearnBoard.vue';
import LearnQuickRef from '@/components/organisms/LearnQuickRef.vue';
import LearnStepBar from '@/components/organisms/LearnStepBar.vue';
import PageHero from '@/components/organisms/PageHero.vue';
import { t } from '@/content';
import { useChrome } from '@/composables/useChrome';
import { useMediaQuery, viewHeight } from '@/composables/useMediaQuery';
import { provideWarmArt } from '@/composables/useWarmArt';
import { learnHeroArt } from '@/data/universe';
import { gliding } from '@/site/glide';
import { LEARN_CHAPTERS, LEARN_PREAMBLE, TURN_PHASES, learnSteps } from '@/site/learnPlay';
import type { TurnPhase } from '@/site/learnPlay';
import { pictureSources, to } from '@/site/links';
import { patternUrl } from '@/site/patterns';

const route = useRoute();
const { navHidden } = useChrome();
const wide = useMediaQuery('(min-width: 50em)');
/* Preload art on desktop only: there the pinned board swaps its art at every step, but a phone mounts all 40 boards and would start hundreds of image loads. */
provideWarmArt(wide);

const heroSources = pictureSources(learnHeroArt.src);
const common = patternUrl('common-texture');

const steps = computed(() => learnSteps());
const band = (id: string, n: number) => ({ id, n, label: t(`learnPlay.chapters.${id}`), steps: steps.value.filter((s) => s.chapter === id) });
const chapters = computed(() => LEARN_CHAPTERS.map((id, i) => band(id, i + 1)));
/* The preamble (n 0) leads the bands but stays off the rail. */
const bands = computed(() => [band(LEARN_PREAMBLE, 0), ...chapters.value]);

const ids = computed(() => Object.fromEntries(steps.value.map((s) => [s.key, s.id])));
const titles = computed(() => Object.fromEntries(steps.value.map((s) => [s.key, { id: s.id, title: s.title }])));

const currentId = ref(steps.value[0]?.id ?? '');
const current = computed(() => steps.value.find((s) => s.id === currentId.value) ?? steps.value[0]);

const walk = ref<HTMLElement | null>(null);
const inWalk = ref(false);

const phase = computed(() => current.value?.phase ?? null);
const inTurn = computed(() => current.value?.chapter === 'turn');
const phaseLinks = computed(
  () => Object.fromEntries(TURN_PHASES.map((p) => [p, steps.value.find((s) => s.phase === p)?.id ?? ''])) as Record<TurnPhase, string>,
);

/* Each observer report re-measures every step, since a jump (End, a dragged scrollbar) can carry one past the line unreported; a glide is measured once at its end, or every step it passes would light. */
function light(): void {
  if (gliding.value) return;
  const line = viewHeight() * 0.45;
  let lit = steps.value[0]?.id ?? '';
  for (const step of steps.value) {
    const el = document.getElementById(step.id);
    if (el && el.getBoundingClientRect().top <= line) lit = step.id;
  }
  currentId.value = lit;
}
watch(gliding, (now) => {
  if (!now) light();
});

/* The phone bar names the step being read, so it shows only while the walkthrough covers the top half of the window: not over the hero or the quick reference. */
const inTopHalf = new Set<string>();

let stepObserver: IntersectionObserver | null = null;
let halfObserver: IntersectionObserver | null = null;

function fromHash(): void {
  const id = route.hash.replace(/^#/, '');
  if (steps.value.some((s) => s.id === id)) currentId.value = id;
}
watch(() => route.hash, fromHash);

onMounted(() => {
  stepObserver = new IntersectionObserver(light, { rootMargin: '0px 0px -55% 0px' });
  for (const step of steps.value) {
    const el = document.getElementById(step.id);
    if (el) stepObserver.observe(el);
  }

  const parts = new Map<Element, string>();
  for (const [key, el] of [
    ['walk', walk.value],
    ['hero', document.getElementById('learn-play-hero')],
    ['quick', document.getElementById('quick-reference')],
  ] as const) {
    if (el) parts.set(el, key);
  }
  halfObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const key = parts.get(entry.target);
        if (!key) continue;
        if (entry.isIntersecting) inTopHalf.add(key);
        else inTopHalf.delete(key);
      }
      inWalk.value = inTopHalf.has('walk') && !inTopHalf.has('hero') && !inTopHalf.has('quick');
      light();
    },
    { rootMargin: '0px 0px -50% 0px' },
  );
  for (const el of parts.keys()) halfObserver.observe(el);

  fromHash();
});
onBeforeUnmount(() => {
  stepObserver?.disconnect();
  halfObserver?.disconnect();
});

/* The preamble reads "What is [logo]?": the string carries {mark} where the logo goes, so a translation can move it. */
const marked = computed(() => t('learnPlay.chapters.whatMarked').split('{mark}'));

const firstOf = (chapter: string) => steps.value.find((s) => s.chapter === chapter)?.id ?? '';
</script>

<template>
  <PageHero
    id="learn-play-hero"
    class="lplay__hero"
    :art="learnHeroArt"
    :sources="heroSources"
    min-height="auto"
    tone="washed"
  >
    <Breadcrumbs :crumbs="[{ label: t('ia.learn.label'), to: to('learn') }, { label: t('learnPlay.hero.crumb') }]" />
    <div class="lplay__title-row">
      <h1 class="l-page-title">{{ t('learnPlay.hero.title') }}</h1>
      <BaseLink :to="{ hash: '#quick-reference' }" class="lplay__quick">
        {{ t('learnPlay.quick.title') }} <CardGlyph name="arrow-right" />
      </BaseLink>
    </div>
  </PageHero>

  <LearnStepBar v-if="!wide && current" :steps="steps" :current="current" :shown="navHidden && inWalk" />
  <Transition name="lplay-track">
    <LearnTurnTrack v-if="!wide && inWalk && inTurn" class="lplay__phone-track" :current="phase" :links="phaseLinks" />
  </Transition>

  <!-- --learn-common is the neutral texture every plate on this page masks in: the board, the steps and the quick reference. -->
  <div class="lplay" :style="{ '--learn-common': common ? `url(${common})` : 'none' }">
    <span class="lplay__texture" aria-hidden="true" />
    <div class="l-wrap lplay__wrap">
      <section ref="walk" class="lplay__walk" :aria-label="t('learnPlay.walkthrough')">
        <div v-if="wide && current" class="lplay__stage">
          <!-- Hidden, not removed, outside the turn chapter: the board keeps one size when the chapter starts. -->
          <LearnTurnTrack class="lplay__track" :class="{ 'is-away': !inTurn }" :current="phase" />
          <div class="lplay__board">
            <LearnBoard :step-key="current.key" fit-height />
          </div>
        </div>

        <nav v-if="wide && current" class="lplay__rail" :aria-label="t('learnPlay.chaptersLabel')">
          <RouterLink
            v-for="chapter in chapters"
            :key="chapter.id"
            :to="{ hash: `#${firstOf(chapter.id)}` }"
            class="lplay__chapter"
            :class="{ 'is-current': chapter.id === current.chapter }"
            :aria-label="t('learnPlay.chapterLabel', { n: chapter.n, name: chapter.label })"
            :aria-current="chapter.id === current.chapter ? 'step' : undefined"
            :title="chapter.label"
          >
            <StencilNumber :value="chapter.n" />
          </RouterLink>
        </nav>

        <div class="lplay__steps">
          <section v-for="chapter in bands" :id="`ch-${chapter.id}`" :key="chapter.id" class="lplay__chapter-band">
            <SectionMarker :heading="chapter.label">
              <template #heading>
                <span v-if="chapter.n" class="lplay__chapter-title">
                  <span class="lplay__badge"><StencilNumber :value="chapter.n" /></span>
                  <span>{{ chapter.label }}</span>
                </span>
                <template v-else>{{ marked[0] }}<SiteMark class="lplay__mark" />{{ marked[1] }}</template>
              </template>
            </SectionMarker>
            <LearnStep
              v-for="step in chapter.steps"
              :key="step.id"
              class="lplay__step"
              :step="step"
              :lit="!wide || step.id === current?.id"
              :titles="titles"
            >
              <template v-if="!wide" #board>
                <div class="lplay__phone-board">
                  <LearnBoard :step-key="step.key" crop />
                </div>
              </template>
            </LearnStep>
          </section>
        </div>
      </section>

      <LearnQuickRef :ids="ids" />
    </div>
  </div>
</template>

<style>
.lplay__title-row {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
}

@media (min-width: 50em) {
  .lplay__title-row {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--space-6);
  }
}

.lplay__quick {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  color: var(--color-accent-text);
  font-weight: 600;
  text-decoration: none;
}

.lplay__quick:hover {
  color: var(--color-ink-bright);
}

.lplay__mark.c-sitemark {
  display: inline-block;
  height: 0.8em;
  vertical-align: -0.05em;
  margin-inline: 0.12em 0.04em;
}

.lplay {
  position: relative;
  padding: var(--space-3) 0 var(--space-12);
}

.lplay__texture {
  position: absolute;
  inset: 0 0 auto;
  height: 56rem;
  pointer-events: none;
  background: var(--color-ink);
  opacity: 0.07;
  mask-image: var(--learn-common), linear-gradient(to bottom, #000 0, rgba(0, 0, 0, 0.55) 40%, transparent 100%);
  mask-size: 24.375rem, 100% 100%;
  mask-composite: intersect;
}

.lplay__wrap {
  position: relative;
}

.lplay__walk {
  display: flex;
  flex-direction: column;
}

.lplay__step {
  margin-bottom: var(--space-8);
}

.c-ltrack.lplay__phone-track {
  position: fixed;
  inset: auto 0 0;
  z-index: var(--z-sticky);
  justify-content: space-between;
  gap: var(--space-1);
  padding: 0 var(--space-2) env(safe-area-inset-bottom);
  border-width: 1px 0 0;
  background: rgba(var(--rgb-bg-alt), 0.96);
  backdrop-filter: blur(0.75rem);
  clip-path: none;
}

.lplay__phone-track .c-ltrack__phase {
  padding-inline: 0.375rem;
}

.lplay-track-enter-active,
.lplay-track-leave-active {
  transition: translate var(--dur-3) var(--ease-out);
}

.lplay-track-enter-from,
.lplay-track-leave-to {
  translate: 0 100%;
}

@media (prefers-reduced-motion: reduce) {
  .lplay-track-enter-active,
  .lplay-track-leave-active {
    transition: none;
  }
}

.lplay__phone-board {
  margin: var(--space-3) calc(-1 * var(--space-3)) var(--space-2);
}

.lplay__chapter-band {
  padding-top: var(--space-1);
  padding-bottom: var(--space-6);
}

.lplay__chapter-band + .lplay__chapter-band {
  margin-top: var(--space-12);
}

.lplay__chapter-title {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.lplay__badge {
  position: relative;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 3rem;
  height: 3rem;
  color: var(--color-accent-text);
  font-size: 1rem;
}

.lplay__badge::before {
  content: '';
  position: absolute;
  inset: 0.5rem;
  rotate: 45deg;
  border: 1.5px solid var(--color-accent);
  border-radius: 3px;
}

.lplay__badge > * {
  position: relative;
}

@media (min-width: 50em) {
  .lplay__walk {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 2.125rem clamp(17.5rem, 27vw, 23.125rem);
    gap: var(--space-6);
    align-items: start;
  }

  .lplay__stage,
  .lplay__rail {
    position: sticky;
    top: calc(var(--nav-height) + var(--space-3));
  }

  /* The pinned board's height: the window below the nav. LearnBoard's fit-height fills it. */
  .lplay__stage {
    min-width: 0;
    height: calc(100dvh - var(--nav-height) - 2 * var(--space-3));
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .lplay__track {
    align-self: center;
    transition:
      opacity var(--dur-3),
      visibility var(--dur-3);
  }

  .lplay__track.is-away {
    opacity: 0;
    visibility: hidden;
  }

  .lplay__board {
    flex: 1;
    min-height: 0;
  }

  .lplay__step {
    margin-bottom: var(--space-16);
  }

  .lplay__chapter-band + .lplay__chapter-band {
    margin-top: 6rem;
  }

  /* Room below the last step, so the pinned board stays whole while that step is read at the 30% line. */
  .lplay__chapter-band:last-child .lplay__step:last-child {
    margin-bottom: 60dvh;
  }
}

.lplay__rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  padding-top: var(--space-7);
}

.lplay__rail::before {
  content: '';
  position: absolute;
  top: var(--space-7);
  bottom: 0;
  left: 50%;
  width: 1px;
  background: var(--color-line);
}

/* The link stays a 44px square and its rotated ::before draws the diamond, so the numeral stays upright. */
.lplay__chapter {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  color: var(--color-ink-muted);
  font-size: 0.75rem;
  text-decoration: none;
}

.lplay__chapter::before {
  content: '';
  position: absolute;
  inset: 0.6875rem;
  rotate: 45deg;
  border: 1.5px solid rgba(var(--rgb-ink), 0.28);
  border-radius: 3px;
  background: var(--color-bg);
}

.lplay__chapter > * {
  position: relative;
}

.lplay__chapter:hover {
  color: var(--color-ink);
  text-decoration: none;
}

.lplay__chapter:hover::before {
  border-color: rgba(var(--rgb-ink), 0.6);
}

.lplay__chapter.is-current {
  color: var(--color-on-accent);
}

.lplay__chapter.is-current::before {
  border-color: var(--color-accent);
  background: var(--color-accent);
  box-shadow: var(--glow-accent);
}
</style>
