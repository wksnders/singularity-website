<script setup lang="ts">
import { computed, ref } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import GodRays from '@/components/molecules/GodRays.vue';
import TriedItLine from '@/components/molecules/TriedItLine.vue';
import { useScrollFrame } from '@/composables/useScrollFrame';
import { viewHeight } from '@/composables/useMediaQuery';
import { t } from '@/content';
import { BOSS_PAINTING_HEIGHT_AT_960, bosses, calebrena, game, rogueAIs } from '@/data/universe';
import { RAY_STRENGTH } from '@/site/calebrena';
import { outbound, pictureSources, to } from '@/site/links';

const props = defineProps<{ aiId: string; mark: string }>();

const others = rogueAIs.filter((ai) => ai.id !== props.aiId);
const painting = bosses.find((b) => b.id === 'calebrena-world-builder')?.art.src ?? null;
const sources = pictureSources(painting);

/* In the seal's 1000 × 1000 viewBox. */
const CORNERS: [number, number][] = [[500, 40], [898, 270], [898, 730], [500, 960], [102, 730], [102, 270]];
const FIRST_BLOCK_AT = 0.58;
const BLOCK_STEP = 0.045;
const facts = computed(() => [
  { value: game.incursionsPlayers, label: t('incursion.calebrena.sendoff.playersLabel') },
  { value: calebrena.minutesPerPlayer, label: t('incursion.calebrena.sendoff.minutesLabel') },
  { value: t('incursion.calebrena.sendoff.complexity'), label: t('incursion.calebrena.sendoff.complexityLabel') },
]);

const blocks = CORNERS.map(([x, y], i) => ({ x, y, at: FIRST_BLOCK_AT + i * BLOCK_STEP }));
const hexagon = `M${CORNERS.map((c) => c.join(' ')).join(' ')}Z`;

/* The seal is closed once its centre has risen this fraction of the view height. */
const CLOSED_AT = 0.42;

const root = ref<HTMLElement | null>(null);
const stage = ref<HTMLElement | null>(null);

useScrollFrame(() => [root.value], () => {
  const el = root.value;
  const box = stage.value?.getBoundingClientRect();
  if (!el || !box) return;
  const vh = viewHeight();
  const atEnd = window.scrollY + vh >= document.documentElement.scrollHeight - 2;
  const s = atEnd ? 1 : Math.min(1, Math.max(0, (vh - (box.top + box.height / 2)) / (vh * CLOSED_AT)));
  el.style.setProperty('--sealed-live', s.toFixed(3));
  el.toggleAttribute('data-sealed', s >= 1);
});
</script>

<template>
  <section id="sendoff" ref="root" class="c-cal-sendoff" tabindex="-1" aria-labelledby="sendoff-title">
    <ArtFrame
      v-if="painting"
      class="c-cal-sendoff__art"
      :art="{ src: painting, alt: '' }"
      ratio="auto"
      :focal="{ x: 0.5, y: 0.22 }"
      :size="{ width: 960, height: BOSS_PAINTING_HEIGHT_AT_960 }"
      :sources="sources"
      sizes="100vw"
      aria-hidden="true"
    />
    <div class="c-cal-sendoff__rays">
      <GodRays :strength="RAY_STRENGTH.sendoff" />
    </div>
    <div class="l-wrap c-cal-sendoff__wrap">
      <div ref="stage" class="c-cal-sendoff__seal" aria-hidden="true">
        <svg viewBox="0 0 1000 1000">
          <defs>
            <clipPath id="cal-seal-hex"><path :d="hexagon" /></clipPath>
            <pattern id="cal-seal-grid" width="69.28" height="120" patternUnits="userSpaceOnUse" :x="CORNERS[0][0]" :y="CORNERS[0][1]">
              <path class="c-cal-sendoff__grid-line" d="M0 20 34.64 0 69.28 20M0 20v40l34.64 20 34.64-20V20M34.64 40v40M0 20l34.64 20 34.64-20M0 60v40l34.64 20 34.64-20V60" />
            </pattern>
          </defs>
          <rect class="c-cal-sendoff__grid" width="1000" height="1000" fill="url(#cal-seal-grid)" clip-path="url(#cal-seal-hex)" />
          <path class="c-cal-sendoff__line" pathLength="1" style="--from: 0; --over: 0.35; stroke-width: 3" :d="hexagon" />
          <path class="c-cal-sendoff__line" pathLength="1" style="--from: 0.28; --over: 0.25; stroke-width: 2.5" d="M500 300V40" />
          <path class="c-cal-sendoff__line" pathLength="1" style="--from: 0.32; --over: 0.25; stroke-width: 2.5" d="M673 600 898 730" />
          <path class="c-cal-sendoff__line" pathLength="1" style="--from: 0.36; --over: 0.25; stroke-width: 2.5" d="M327 600 102 730" />
          <g class="c-cal-sendoff__ring">
            <path class="c-cal-sendoff__line" pathLength="1" style="--from: 0.4; --over: 0.3; stroke-width: 3" d="M500 300 673 400 673 600 500 700 327 600 327 400Z" />
            <path class="c-cal-sendoff__line c-cal-sendoff__line--thin" pathLength="1" style="--from: 0.5; --over: 0.25; stroke-width: 1.5" d="M500 330 647 415 647 585 500 670 353 585 353 415Z" />
          </g>
          <g v-for="b in blocks" :key="b.at" class="c-cal-sendoff__block" :style="{ '--from': b.at }">
            <path class="c-cal-sendoff__face c-cal-sendoff__face--top" :d="`M${b.x} ${b.y - 30}l26 15-26 15-26-15Z`" />
            <path class="c-cal-sendoff__face c-cal-sendoff__face--left" :d="`M${b.x - 26} ${b.y - 15}l26 15v30l-26-15Z`" />
            <path class="c-cal-sendoff__face c-cal-sendoff__face--right" :d="`M${b.x + 26} ${b.y - 15}l-26 15v30l26-15Z`" />
          </g>
        </svg>
        <img v-if="mark" class="c-cal-sendoff__mark" :src="mark" alt="" />
      </div>

      <div class="c-cal-sendoff__text">
        <h2 id="sendoff-title" class="c-cal-sendoff__title">{{ t('incursion.calebrena.sendoff.heading') }}</h2>
        <dl class="c-cal-sendoff__facts">
          <div v-for="fact in facts" :key="fact.label">
            <dt>{{ fact.label }}</dt>
            <dd>{{ fact.value }}</dd>
          </div>
        </dl>
        <div class="c-cal-sendoff__ways">
          <UiButton variant="primary" :link="outbound('buy')">{{ t('chrome.buy') }}</UiButton>
          <UiButton v-for="ai in others" :key="ai.id" :to="to('incursion', { aiId: ai.id })">
            {{ t(`incursion.calebrena.sendoff.face.${ai.id}`) }}
          </UiButton>
        </div>
        <TriedItLine class="c-cal-sendoff__tried" />
      </div>
    </div>
  </section>
</template>

<style>
/* --sealed runs from 0 (open) to 1 (sealed), following the scroll's --sealed-live. */
.c-cal-sendoff {
  --sealed: var(--sealed-live, 0);

  position: relative;
  overflow: hidden;
  padding-block: clamp(5rem, 9vw, 7rem) clamp(2.5rem, 5vw, 4rem);
  text-align: center;
}

/* Scoped under the section so it wins over ArtFrame's own frame whatever order their CSS loads in; the painting's scale reaches past its box. */
.c-cal-sendoff .c-cal-sendoff__art {
  position: absolute;
  inset: 0;
  overflow: visible;
  background: none;
}

.c-cal-sendoff__art img {
  filter: saturate(calc(1 - var(--sealed) * 0.75)) brightness(calc(1 - var(--sealed) * 0.45));
  scale: calc(1.08 - var(--sealed) * 0.08);
}

.c-cal-sendoff::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: var(--z-raised);
  background:
    radial-gradient(45% 40% at 50% 38%, transparent, rgba(var(--rgb-bg), 0.55) 70%),
    linear-gradient(var(--color-bg), transparent 18%, transparent 52%, rgba(var(--rgb-bg), 0.92) 78%, var(--color-bg));
}

.c-cal-sendoff__rays {
  position: absolute;
  inset: 0;
  z-index: var(--z-raised);
  opacity: calc(1 - var(--sealed));
}

.c-cal-sendoff__wrap {
  position: relative;
  z-index: var(--z-above);
}

.c-cal-sendoff__seal {
  position: relative;
  width: min(40rem, 88vw, 54svh);
  aspect-ratio: 1;
  margin: 0 auto;
}

.c-cal-sendoff__seal svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.c-cal-sendoff__grid-line {
  fill: none;
  stroke: var(--color-ink);
  stroke-opacity: 0.35;
  stroke-width: 1;
}

.c-cal-sendoff__grid {
  opacity: calc(clamp(0, (var(--sealed) - 0.15) / 0.5, 1) * 0.8);
}

/* Each line draws over its own stretch of --sealed, starting at --from and lasting --over. */
.c-cal-sendoff__line {
  fill: none;
  stroke: var(--color-ink);
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: calc(1 - clamp(0, (var(--sealed) - var(--from)) / var(--over), 1));
  filter: drop-shadow(0 0 4px rgba(var(--rgb-threat), 0.9)) drop-shadow(0 0 12px rgba(var(--rgb-threat), 0.5));
}

.c-cal-sendoff__line--thin {
  stroke-opacity: 0.55;
  filter: drop-shadow(0 0 3px rgba(var(--rgb-threat), 0.8));
}

.c-cal-sendoff__ring {
  transform-origin: 500px 500px;
  rotate: calc((1 - clamp(0, (var(--sealed) - 0.4) / 0.45, 1)) * 60deg);
}

.c-cal-sendoff__block {
  opacity: clamp(0, (var(--sealed) - var(--from)) / 0.06, 1);
  transform-box: fill-box;
  transform-origin: center;
  scale: calc(1.8 - 0.8 * clamp(0, (var(--sealed) - var(--from)) / 0.06, 1));
}

.c-cal-sendoff__face {
  stroke: var(--color-ink);
  stroke-opacity: 0.55;
}

.c-cal-sendoff__face--top {
  fill: var(--color-block-top);
  stroke-opacity: 0.8;
}

.c-cal-sendoff__face--left {
  fill: var(--color-block-left);
}

.c-cal-sendoff__face--right {
  fill: var(--color-block-right);
}

.c-cal-sendoff__mark {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 22%;
  translate: -50% -50%;
  opacity: clamp(0, (var(--sealed) - 0.82) / 0.14, 1);
  filter: drop-shadow(0 0 1.2rem rgba(var(--rgb-threat), 0.9));
}

.c-cal-sendoff[data-sealed] .c-cal-sendoff__seal {
  animation: c-cal-sendoff-lock var(--dur-cal-slow) var(--ease-out);
}

@keyframes c-cal-sendoff-lock {
  30% {
    filter: brightness(1.8) drop-shadow(0 0 2.5rem rgba(var(--rgb-threat), 0.9));
  }
}

.c-cal-sendoff__text {
  margin-top: clamp(1.5rem, 4vw, 2.5rem);
}

.c-cal-sendoff__title {
  font-size: clamp(2.75rem, 7vw, 5rem);
  line-height: 1;
  letter-spacing: -0.01em;
}

.c-cal-sendoff__facts {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-4) var(--space-10);
  margin: var(--space-6) 0 0;
}

.c-cal-sendoff__facts div {
  display: flex;
  flex-direction: column-reverse;
}

.c-cal-sendoff__facts dd {
  margin: 0;
  font: 700 2.5rem / 1 var(--font-display);
}

.c-cal-sendoff__facts dt {
  font: 600 var(--size-label-m) var(--font-label);
  color: var(--color-ink-muted);
}

.c-cal-sendoff__ways {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-8);
}

.c-cal-sendoff__tried {
  justify-content: center;
  margin-top: var(--space-5);
}

@media (max-width: 47.99em) {
  .c-cal-sendoff__ways {
    flex-direction: column;
    align-items: stretch;
    gap: 0.6rem;
    max-width: var(--width-phone-stack);
    margin-inline: auto;
  }
}

@media (prefers-reduced-motion: reduce), print {
  .c-cal-sendoff {
    --sealed: 1;
  }

  .c-cal-sendoff[data-sealed] .c-cal-sendoff__seal {
    animation: none;
  }
}
</style>
