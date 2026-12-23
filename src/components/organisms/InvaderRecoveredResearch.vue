<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import BinaryStrip from '@/components/atoms/BinaryStrip.vue';
import CardGlyph from '@/components/atoms/CardGlyph.vue';
import CardImage from '@/components/atoms/CardImage.vue';
import DamageGlyphCycler from '@/components/atoms/DamageGlyphCycler.vue';
import DnaStrand from '@/components/atoms/DnaStrand.vue';
import LightningBolts from '@/components/atoms/LightningBolts.vue';
import RevealingLine from '@/components/atoms/RevealingLine.vue';
import DamageMarker from '@/components/molecules/DamageMarker.vue';
import PlayerCount from '@/components/molecules/PlayerCount.vue';
import { prefersReducedMotion, viewHeight } from '@/composables/useMediaQuery';
import { useScrollFrame } from '@/composables/useScrollFrame';
import { useSeen } from '@/composables/useSeen';
import { t } from '@/content';
import sparks from '@/data/invaderSparks.json';
import strand from '@/data/strands/research.json';
import { FIGURE_HEIGHT_AT_960, characterById, invaderArt } from '@/data/universe';
import { deconstructorCountFor } from '@/site/invader';
import { researchOutcomeAt, researchProgressAt, researchWritingAt } from '@/site/invaderScroll';
import { pictureSources } from '@/site/links';

const props = defineProps<{ playerCount: number }>();
defineEmits<{ 'update:playerCount': [players: number] }>();

const k = (key: string, vars?: Record<string, string | number>) => t(`incursion.invader.research.${key}`, vars);

const LINES = ['harm', 'disrupt', 'curious'];
const ROUTE = 'M238 442C298 365 902 365 962 476';
/* Left edge, top edge and width in stage units, and the fewest Deconstructors it shows with; the first is the one that breaks the link. */
const FIGURES = [
  { x: 475, y: 385, width: 250, needs: 1, alt: 'alt.deconstructor' },
  { x: 325, y: 483, width: 170, needs: 2, alt: 'alt.standby' },
  { x: 705, y: 483, width: 170, needs: 3, alt: 'alt.standby' },
];
const SHARDS = [
  { points: '0,4 16,0 20,22', at: 'translate(554 354.1) rotate(-20)' },
  { points: '0,0 13,4 6,17', at: 'translate(630 409) rotate(40)' },
  { points: '0,6 18,0 11,15', at: 'translate(644 349) rotate(-8)' },
];

const ally = characterById('moka');
const name = ally?.name ?? '';
const cardSizes = '(max-width: 75em) 15vw, 180px';
const figureSrc = invaderArt.figure;
const face = (src: string, alt: string) => ({ src, alt });

const deconstructors = computed(() => deconstructorCountFor(props.playerCount));
const figures = computed(() => FIGURES.filter((figure) => figure.needs <= deconstructors.value));
const outcome = computed(() => k(deconstructors.value > 0 ? 'outcome.deconstructor' : 'outcome.invader', { name }));

const root = ref<HTMLElement | null>(null);
const target = ref<HTMLElement | null>(null);
const route = ref<SVGPathElement | null>(null);
const pulse = ref<SVGCircleElement | null>(null);
const players = ref<HTMLElement | null>(null);

const heading = ref<HTMLElement | null>(null);
const writing = ref(false);
const headingDone = ref(false);
const state = ref(researchOutcomeAt(0, 0));
const glinting = ref(false);

let length = 0;
let last = '';

const { request } = useScrollFrame(() => [root.value], () => {
  const box = target.value?.getBoundingClientRect();
  if (!box) return;
  const progress = researchProgressAt((box.top + box.bottom) / 2, viewHeight());
  const { travel, ...next } = researchOutcomeAt(progress, deconstructors.value, state.value.allyHit);
  const key = JSON.stringify(next);
  if (key !== last) {
    last = key;
    state.value = { travel: null, ...next };
  }
  const head = heading.value?.getBoundingClientRect();
  writing.value = head ? researchWritingAt(head.top, viewHeight(), writing.value) : false;
  /* The heading stops typing off screen, and the lines must not wait for it there. */
  if (!writing.value) headingDone.value = false;
  else if ((head?.bottom ?? 0) < 0) headingDone.value = true;
  const dot = pulse.value;
  const path = route.value;
  if (!dot || !path) return;
  const moving = travel !== null && !prefersReducedMotion();
  dot.style.opacity = moving ? '1' : '0';
  if (!moving) return;
  length ||= path.getTotalLength();
  const at = path.getPointAtLength(length * travel);
  dot.setAttribute('cx', at.x.toFixed(1));
  dot.setAttribute('cy', at.y.toFixed(1));
});

watch(deconstructors, request);
useSeen(players, () => (glinting.value = true), 1);
</script>

<template>
  <section ref="root" class="c-inv-research" aria-labelledby="research-title">
    <div class="c-inv-research__wrap">
      <div class="c-inv-research__notes">
        <h2 id="research-title" ref="heading" class="c-inv-research__title"><RevealingLine :text="k('heading')" :shown="writing" @done="headingDone = true" /></h2>
        <p v-for="line in LINES" :key="line"><RevealingLine :text="k(`lines.${line}`)" :shown="headingDone" /></p>
        <BinaryStrip class="c-inv-research__binary" message="friend" />
      </div>

      <div class="c-inv-research__stage" :class="{ 'is-broken': state.broken }">
        <svg class="c-inv-research__layer c-inv-research__haze" viewBox="0 340 1200 395" aria-hidden="true"><path :d="ROUTE" /></svg>
        <div class="c-inv-research__half"><DnaStrand :data="strand" /></div>
        <div class="c-inv-research__half c-inv-research__half--right"><DnaStrand :data="strand" /></div>
        <svg class="c-inv-research__layer c-inv-research__break" viewBox="0 340 1200 395" aria-hidden="true">
          <g v-for="(spark, i) in sparks" :key="i" class="c-inv-research__spark">
            <LightningBolts :bolts="spark.bolts" />
            <circle v-if="spark.dot" :cx="spark.dot[0]" :cy="spark.dot[1]" :r="spark.dot[2]" />
          </g>
          <polygon v-for="shard in SHARDS" :key="shard.points" class="c-inv-research__shard" :points="shard.points" :transform="shard.at" />
        </svg>
        <svg class="c-inv-research__layer" viewBox="0 340 1200 395" aria-hidden="true">
          <path ref="route" :d="ROUTE" fill="none" />
          <circle ref="pulse" class="c-inv-research__pulse" r="11" />
        </svg>

        <div class="c-inv-research__card c-inv-research__card--ally" :class="{ 'is-hit': state.allyFlash }">
          <CardImage class="c-inv-research__patch" :art="face(invaderArt.cards.invade, k('alt.invade', { name }))" placeholder="" :sizes="cardSizes" />
          <CardImage v-if="ally" class="c-inv-research__face" :art="{ ...ally.cardArt, alt: k('alt.ally', { name }) }" placeholder="" :sizes="cardSizes" />
        </div>
        <ArtFrame
          v-for="(figure, i) in figures"
          :key="figure.needs"
          class="c-inv-research__figure"
          :class="{ 'is-standby': i > 0, 'is-hot': i === 0 && state.deconstructorHot }"
          :style="{ '--x': figure.x, '--y': figure.y, '--w': figure.width }"
          :art="face(figureSrc, k(figure.alt))"
          ratio="auto"
          fit="contain"
          :size="{ width: 960, height: FIGURE_HEIGHT_AT_960 }"
          :sources="pictureSources(figureSrc)"
          sizes="(max-width: 75em) 21vw, 250px"
        />
        <div ref="target" class="c-inv-research__card c-inv-research__card--invader" :class="{ 'is-hit': state.invaderFlash }">
          <CardImage :art="face(invaderArt.cards.invader, k('alt.invader'))" placeholder="" :sizes="cardSizes" />
        </div>
      </div>

      <p class="l-sr-only" aria-live="polite">{{ outcome }}</p>
      <div class="c-inv-research__hits">
        <DamageMarker :shown="state.allyHit" :label="k('ally')">{{ k('damage') }}<DamageGlyphCycler /></DamageMarker>
        <DamageMarker :shown="state.broken"><CardGlyph name="health" />{{ k('loss') }}</DamageMarker>
        <DamageMarker :shown="state.invaderHit"><CardGlyph name="health" />{{ k('loss') }}</DamageMarker>
      </div>

      <div ref="players" class="c-inv-research__players" :class="{ 'is-glinting': glinting }">
        <span aria-hidden="true">{{ t('incursion.common.players') }}</span>
        <PlayerCount :model-value="playerCount" @update:model-value="$emit('update:playerCount', $event)" />
      </div>
    </div>
  </section>
</template>

<style>
.c-inv-research {
  position: relative;
  z-index: var(--z-raised);
  margin-top: calc(-1 * var(--inv-research-overlap));
}

.c-inv-research__wrap {
  position: relative;
  max-width: 75rem;
  margin: 0 auto;
  container-type: inline-size;
}

.c-inv-research__notes {
  display: grid;
  gap: 0.625rem;
  width: 40%;
  margin-left: 60%;
  padding: 2.5rem 2.5rem 0 1.875rem;
  font: 500 var(--size-h3) / 1.45 var(--font-label);
  color: rgba(var(--rgb-ink), 0.86);
}

.c-inv-research__title {
  font: 700 1.5rem / 1.45 var(--font-label);
  color: var(--color-ink);
}

.c-inv-research__binary {
  --binary-cells: 8;

  margin: -0.375rem -0.75rem -0.625rem;
  font-size: 0.5625rem;
  line-height: 1.5;
}

/* The 1200 by 395 slice of the scene that starts at unit 340. */
.c-inv-research__stage {
  --u: calc(100cqw / 1200);

  position: relative;
  height: calc(395 * var(--u));
}

.c-inv-research__layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.c-inv-research__haze {
  mix-blend-mode: screen;
  fill: none;
  stroke: rgba(var(--rgb-invader-beam), 0.3);
  stroke-width: 52;
  stroke-linecap: round;
  filter: blur(calc(18 * var(--u)));
}

/* The strand is drawn twice, a half each, so the break can pull its ends apart. */
.c-inv-research__half {
  --cut: 600;

  position: absolute;
  inset: calc(-340 * var(--u)) 0 0;
  pointer-events: none;
  clip-path: inset(-25rem calc((1200 - var(--cut)) * var(--u)) -25rem -25rem);
  transition: clip-path var(--dur-inv-break);
}

.c-inv-research__half--right {
  clip-path: inset(-25rem -25rem -25rem calc(var(--cut) * var(--u)));
}

.is-broken .c-inv-research__half {
  --cut: 582;
}

.is-broken .c-inv-research__half--right {
  --cut: 618;
}

.c-inv-research__break {
  opacity: 0;
  transition: opacity var(--dur-2);
}

.is-broken .c-inv-research__break {
  opacity: 1;
}

.is-broken .c-inv-research__spark {
  animation: c-inv-spark var(--dur-inv-spark) ease-out both;
}

.c-inv-research__spark circle {
  fill: var(--color-invader-pulse);
}

.c-inv-research__shard {
  fill: rgba(var(--rgb-invader-steel), 0.1);
  stroke: rgba(var(--rgb-ink), 0.55);
}

.c-inv-research__pulse {
  opacity: 0;
  fill: var(--color-invader-pulse);
  filter: drop-shadow(0 0 10px rgb(var(--rgb-invader-lamp-glow))) drop-shadow(0 0 22px rgba(var(--rgb-invader-lamp-glow), 0.8));
}

.c-inv-research__card {
  position: absolute;
  top: calc(130 * var(--u));
  width: calc(180 * var(--u));
}

.c-inv-research__card--ally {
  left: calc(130 * var(--u));
}

.c-inv-research__card--invader {
  left: calc(890 * var(--u));
}

.c-inv-research__face {
  position: relative;
}

.c-inv-research .c-inv-research__patch {
  position: absolute;
  inset: calc(-36 * var(--u)) 0 auto;
}

.c-inv-research__card::after {
  content: '';
  position: absolute;
  inset: calc(-4 * var(--u));
  border-radius: 0.625rem;
  opacity: 0;
  pointer-events: none;
  box-shadow:
    0 0 0 2px var(--color-invader-lock),
    0 0 1.9rem rgba(var(--rgb-invader-lamp-glow), 0.8),
    inset 0 0 2.5rem rgba(var(--rgb-invader-lamp-glow), 0.35);
  transition: opacity var(--dur-2);
}

.c-inv-research__card.is-hit::after {
  opacity: 1;
}

.c-inv-research .c-inv-research__figure {
  position: absolute;
  left: calc(var(--x) * var(--u));
  top: calc((var(--y) - 340) * var(--u));
  width: calc(var(--w) * var(--u));
  background: none;
  filter: drop-shadow(0 1.25rem 1.6rem rgba(var(--rgb-shade), 0.9));
  transition: filter var(--dur-4);
}

.c-inv-research .c-inv-research__figure.is-standby {
  filter: brightness(0.5) saturate(0.7) drop-shadow(0 1rem 1.25rem rgba(var(--rgb-shade), 0.9));
}

.c-inv-research .c-inv-research__figure:not(.is-standby) {
  z-index: var(--z-raised);
}

.c-inv-research .c-inv-research__figure.is-hot {
  filter: drop-shadow(0 0 1.1rem rgba(var(--rgb-invader-lamp-glow), 0.9)) drop-shadow(0 1.25rem 1.6rem rgba(var(--rgb-shade), 0.9));
}

/* Three equal columns whose middles are the ally's, the Deconstructor's and Invader's. */
.c-inv-research__hits {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin: 0.625rem 2.5%;
}

.c-inv-research__players {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 1rem;
  padding: 0.25rem 2.9rem 0;
  font: 600 var(--size-body-xl) / 1 var(--font-label);
  letter-spacing: 0.04em;
  color: rgba(var(--rgb-ink), 0.82);
}

.c-inv-research__players .c-players {
  gap: 0.75rem;
  padding: 0;
  border-radius: 0;
  background: none;
  box-shadow: none;
}

.c-inv-research__players .c-players__count:focus-visible {
  outline: 0.1875rem solid var(--color-accent);
  outline-offset: 0.1875rem;
}

/* Keys with a lamp each, lit up to the chosen count; the chosen one is pressed in. */
.c-inv-research__players .c-players__count {
  --edge: 5px;

  overflow: hidden;
  width: 4.125rem;
  min-height: 3.75rem;
  padding: 1.7rem 0 0.7rem;
  border: 1.5px solid rgba(var(--rgb-invader-steel), 0.38);
  border-radius: 0.625rem;
  background: linear-gradient(var(--color-invader-key-top), var(--color-invader-key-foot));
  box-shadow:
    inset 0 1px 0 rgba(var(--rgb-ink), 0.16),
    0 var(--edge) 0 var(--color-invader-key-side),
    0 0.5rem 1.1rem rgba(var(--rgb-shade), 0.65);
  font: 700 var(--size-h3) / 1 var(--font-display);
  letter-spacing: 0.04em;
  color: inherit;
  transition:
    translate var(--dur-1),
    box-shadow var(--dur-1),
    border-color var(--dur-1),
    color var(--dur-1);
}

.c-inv-research__players .c-players__count::before {
  content: '';
  position: absolute;
  top: 0.8rem;
  left: 50%;
  width: 2.125rem;
  height: 0.3125rem;
  border-radius: 3px;
  translate: -50% 0;
  background: var(--color-invader-lamp);
  box-shadow:
    0 0 0.5rem rgb(var(--rgb-invader-lamp-glow)),
    0 0 1rem rgba(var(--rgb-invader-lamp-glow), 0.6);
}

.c-inv-research__players .c-players__count[aria-current='true'] ~ .c-players__count::before {
  background: var(--color-invader-lamp-off);
  box-shadow: none;
}

.c-inv-research__players .c-players__count:hover {
  --edge: 7px;

  border-color: var(--color-invader-lock);
  color: var(--color-ink-bright);
  translate: 0 -2px;
}

.c-inv-research__players .c-players__count[aria-current='true'] {
  --edge: 1px;

  border-color: var(--color-invader-lock);
  color: var(--color-ink-bright);
  background: linear-gradient(var(--color-invader-key-on-top), var(--color-invader-key-on-foot));
  translate: 0 4px;
}

/* A glint crosses the keys that could be pressed, when they first come into view. */
.c-inv-research__players .c-players__count::after {
  inset: 0 auto 0 -60%;
  width: 40%;
  height: auto;
  translate: none;
  background: linear-gradient(100deg, transparent, rgba(var(--rgb-ink), 0.28), transparent);
  transform: skewX(-18deg);
  opacity: 0;
  pointer-events: none;
}

.c-inv-research__players.is-glinting .c-players__count:not([aria-current='true'])::after {
  animation: c-inv-glint var(--dur-inv-glint) ease-in-out 2 both;
}

@keyframes c-inv-glint {
  0% {
    left: -60%;
    opacity: 1;
  }

  60% {
    left: 130%;
    opacity: 1;
  }

  100% {
    left: 130%;
    opacity: 0;
  }
}

@keyframes c-inv-spark {
  0% {
    opacity: 0;
  }

  20%,
  75% {
    opacity: 1;
  }

  55% {
    opacity: 0.5;
  }

  100% {
    opacity: 0.85;
  }
}

@media (max-width: 47.99em) {
  .c-inv-research {
    margin-top: 0;
  }

  .c-inv-research__notes {
    width: auto;
    margin-left: 0;
    padding: 0 1.5rem;
    font-size: var(--size-body-l);
  }

  .c-inv-research__title {
    font-size: var(--size-h3);
  }

  .c-inv-research__stage {
    margin-top: 2.25rem;
  }

  .c-inv-research__players {
    justify-content: center;
    padding-inline: 1rem;
    font-size: var(--size-body-s);
  }

  .c-inv-research__players .c-players {
    gap: 0.625rem;
  }

  .c-inv-research__players .c-players__count {
    width: 3.375rem;
    min-height: 3.125rem;
    padding: 1.4rem 0 0.55rem;
    font-size: var(--size-body-l);
  }

  .c-inv-research__players .c-players__count::before {
    top: 0.65rem;
    width: 1.75rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-inv-research__half,
  .c-inv-research__break,
  .c-inv-research__card::after,
  .c-inv-research .c-inv-research__figure,
  .c-inv-research__players .c-players__count {
    transition: none;
  }

  .is-broken .c-inv-research__spark,
  .c-inv-research__players.is-glinting .c-players__count:not([aria-current='true'])::after {
    animation: none;
  }
}

/* Forced colours drop the pressed look, so the chosen key takes the system highlight. */
@media (forced-colors: active) {
  .c-inv-research__players .c-players__count[aria-current='true'] {
    background: Highlight;
    color: HighlightText;
  }
}
</style>
