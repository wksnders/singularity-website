<script setup lang="ts">
import { computed, ref } from 'vue';
import dish from '@/assets/invader/dish.svg';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import DnaStrand from '@/components/atoms/DnaStrand.vue';
import blobs from '@/data/invaderDish.json';
import { CONTAINMENT_QUOTES } from '@/data/invaderPage';
import wideStrand from '@/data/strands/containment.json';
import phoneStrand from '@/data/strands/containment-phone.json';
import { invaderArt } from '@/data/universe';
import type { InvaderProgramArt } from '@/data/universe';
import { vHoldIdle } from '@/directives/holdIdle';
import { holdAt } from '@/site/invaderScroll';
import { asset, pictureSources } from '@/site/links';

const props = defineProps<{ phone?: boolean }>();

/* In stage units; `lead` runs from `from` to a bend and an end at the current quote's height. */
const STAGES = {
  wide: {
    width: 720,
    height: 880,
    strand: wideStrand,
    blobs: blobs.desktop,
    dish: { x: 50, y: 330, size: 620, start: 20, turn: -90 },
    shadow: { cx: 360, cy: 695, rx: 301, ry: 147 },
    wall: 'M50 640v24a310 155 0 0 0 620 0v-24',
    shine: ['M90 555A310 155 0 0 1 323 487', 'M515 764A310 155 0 0 0 640 705'],
    target: { cx: 548, cy: 674, rx: 100, ry: 50, ticks: 'M426 674h24M646 674h24M548 613v12M548 723v12' },
    beam: 'M548 670C391 551 450 327 320 195',
    panel: { x: 70, y: 40, width: 500, height: 310 },
    slices: [93, 169, 214, 132],
    lead: { from: [652, 674], bendX: 680, endX: 726 },
    sizes: '(min-width: 75em) 500px, 42vw',
  },
  phone: {
    width: 390,
    height: 1190,
    strand: phoneStrand,
    blobs: blobs.phone,
    dish: { x: -410, y: 384, size: 600, start: 0, turn: -60 },
    shadow: { cx: -110, cy: 768, rx: 291, ry: 285 },
    wall: 'M-410 684v24a300 300 0 0 0 600 0v-24',
    shine: [],
    target: { cx: 110, cy: 684, rx: 46, ry: 46, ticks: 'M42 684h24M154 684h24M110 616v24M110 728v24' },
    beam: 'M110 681C177 554 137 404 195 274',
    panel: { x: 20, y: 176, width: 350, height: 196 },
    slices: [55, 100, 127, 78],
    lead: { from: [158, 684], bendX: 198, endX: 198 },
    sizes: '90vw',
  },
};
const SLICE_HEIGHTS = [12, 18, 5, 7];

const stage = computed(() => STAGES[props.phone ? 'phone' : 'wide']);
const viewBox = computed(() => `0 0 ${stage.value.width} ${stage.value.height}`);
const program = (key: InvaderProgramArt) => ({ src: invaderArt.programs[key].src, alt: '' });
const thumb = (key: string) => asset(invaderArt.programs[key as InvaderProgramArt].src.replace('-960.', '-480.'));

const root = ref<HTMLElement | null>(null);
const spin = ref<HTMLElement | null>(null);
const beam = ref<HTMLElement | null>(null);
const lead = ref<SVGGElement | null>(null);
const leadLine = ref<SVGPathElement | null>(null);
const leadEnd = ref<SVGCircleElement | null>(null);
const layers = ref<HTMLElement[]>([]);

/** `at` is the quote the page is on, from 0, turning over between two; `quoteY` is that quote's middle in window px. */
function show(at: number, quoteY: number) {
  const el = root.value;
  if (!el) return;
  const steady = holdAt(Math.round(at), at);
  if (spin.value) spin.value.style.rotate = `${(stage.value.dish.start + stage.value.dish.turn * at).toFixed(2)}deg`;
  if (beam.value) beam.value.style.opacity = (0.08 + 0.92 * steady).toFixed(3);
  layers.value.forEach((layer, i) => (layer.style.opacity = Math.max(0, 1 - Math.abs(at - i)).toFixed(3)));
  if (!lead.value || !leadLine.value || !leadEnd.value) return;
  const box = el.getBoundingClientRect();
  const { from, bendX, endX } = stage.value.lead;
  const y = (((quoteY - box.top) / box.width) * stage.value.width).toFixed(1);
  lead.value.style.opacity = steady.toFixed(3);
  leadLine.value.setAttribute('d', `M${from[0]} ${from[1]}L${bendX} ${y}H${endX}`);
  leadEnd.value.setAttribute('transform', `translate(${endX} ${y})`);
}

defineExpose({ show });
</script>

<template>
  <div ref="root" class="c-holo" :class="{ 'c-holo--phone': phone }" aria-hidden="true">
    <span class="c-holo__pool"></span>
    <svg class="c-holo__layer" :viewBox="viewBox">
      <defs>
        <linearGradient id="inv-dish-wall">
          <stop offset="0" class="c-holo__wall-a" />
          <stop offset=".08" class="c-holo__wall-b" />
          <stop offset=".25" class="c-holo__wall-a" />
          <stop offset="1" class="c-holo__wall-b" />
        </linearGradient>
      </defs>
      <ellipse class="c-holo__shadow" v-bind="stage.shadow" />
      <path class="c-holo__wall" :d="stage.wall" />
    </svg>

    <div class="c-holo__dish" :style="{ '--x': stage.dish.x, '--y': stage.dish.y, '--size': stage.dish.size }">
      <div ref="spin" class="c-holo__spin">
        <img class="c-holo__agar" :src="dish" alt="" width="800" height="800" />
        <svg class="c-holo__blobs" viewBox="0 0 800 800">
          <defs>
            <clipPath v-for="blob in stage.blobs" :id="`inv-blob-${blob.art}`" :key="blob.art"><path :d="blob.shape" /></clipPath>
          </defs>
          <g v-for="blob in stage.blobs" :key="blob.art">
            <image :href="thumb(blob.art)" :x="blob.box[0]" :y="blob.box[1]" :width="blob.box[2]" :height="blob.box[3]" preserveAspectRatio="xMidYMid slice" :clip-path="`url(#inv-blob-${blob.art})`" />
            <path class="c-holo__blob" :d="blob.shape" />
            <path class="c-holo__halo" :d="blob.halo" />
          </g>
        </svg>
      </div>
    </div>

    <svg class="c-holo__layer" :viewBox="viewBox">
      <path v-for="(d, i) in stage.shine" :key="d" class="c-holo__shine" :class="{ 'c-holo__shine--faint': i > 0 }" :d="d" />
      <g class="c-holo__target">
        <ellipse :cx="stage.target.cx" :cy="stage.target.cy" :rx="stage.target.rx" :ry="stage.target.ry" />
        <ellipse class="c-holo__target-far" :cx="stage.target.cx" :cy="stage.target.cy" :rx="stage.target.rx * 1.1" :ry="stage.target.ry * 1.1" />
        <path :d="stage.target.ticks" />
      </g>
    </svg>

    <div ref="beam" class="c-holo__beam">
      <svg class="c-holo__layer" :viewBox="viewBox">
        <path class="c-holo__ray" :d="stage.beam" />
        <path class="c-holo__ray c-holo__ray--core" :d="stage.beam" />
      </svg>
      <DnaStrand :key="stage.width" :data="stage.strand" />
    </div>

    <div v-hold-idle class="c-holo__panel" :style="{ '--x': stage.panel.x, '--y': stage.panel.y, '--w': stage.panel.width, '--h': stage.panel.height }">
      <div v-for="quote in CONTAINMENT_QUOTES" :key="quote.key" ref="layers" class="c-holo__program">
        <ArtFrame class="c-holo__art" :art="program(quote.art)" ratio="auto" :size="invaderArt.programSize" :sources="pictureSources(program(quote.art).src)" :sizes="stage.sizes" />
        <span v-for="(y, i) in stage.slices" :key="i" class="c-holo__slice" :class="`c-holo__slice--${i + 1}`" :style="{ '--top': y, '--tall': SLICE_HEIGHTS[i], backgroundImage: `url(${thumb(quote.art)})` }"></span>
      </div>
      <span class="c-holo__scan"></span>
      <span class="c-holo__corners"></span>
    </div>

    <svg class="c-holo__layer" :viewBox="viewBox">
      <g ref="lead" class="c-holo__lead">
        <path ref="leadLine" />
        <circle ref="leadEnd" r="3.5" />
      </g>
    </svg>
  </div>
</template>

<style>
/* A 720 by 880 stage, or 390 by 1190 on phones; the section sets --u, the length of one stage unit. */
.c-holo {
  position: relative;
  width: calc(720 * var(--u));
  height: calc(880 * var(--u));
  pointer-events: none;
}

.c-holo--phone {
  width: calc(390 * var(--u));
  height: calc(1190 * var(--u));
}

.c-holo__layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.c-holo__pool {
  position: absolute;
  left: calc(-50 * var(--u));
  top: calc(380 * var(--u));
  width: calc(820 * var(--u));
  height: calc(520 * var(--u));
  background: radial-gradient(closest-side, rgba(var(--rgb-lamp), 0.12), rgba(var(--rgb-invader-holo), 0.05) 55%, transparent);
}

.c-holo--phone .c-holo__pool {
  left: calc(-440 * var(--u));
  top: calc(304 * var(--u));
  width: calc(760 * var(--u));
  height: calc(760 * var(--u));
}

.c-holo__wall-a {
  stop-color: var(--color-invader-dish);
}

.c-holo__wall-b {
  stop-color: var(--color-invader-dish-lit);
}

.c-holo__shadow {
  fill: rgba(var(--rgb-shade), 0.72);
  filter: blur(20px);
}

.c-holo__wall {
  fill: url(#inv-dish-wall);
  stroke: rgba(var(--rgb-invader-steel), 0.4);
  stroke-width: 1.8;
}

.c-holo__dish {
  position: absolute;
  left: calc(var(--x) * var(--u));
  top: calc(var(--y) * var(--u));
  width: calc(var(--size) * var(--u));
  aspect-ratio: 1;
  transform: rotateX(60deg);
}

.c-holo--phone .c-holo__dish {
  transform: none;
}

.c-holo__spin,
.c-holo__agar,
.c-holo__blobs {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.c-holo__blob,
.c-holo__halo {
  fill: none;
  stroke: rgba(var(--rgb-invader-holo), 0.75);
  stroke-width: 1.6;
  filter: drop-shadow(0 0 5px rgba(var(--rgb-strand-violet-glow), 0.9));
}

.c-holo__halo {
  stroke-width: 1.2;
  stroke-dasharray: 1.5 5;
  stroke-opacity: 0.6;
  filter: none;
}

.c-holo__shine {
  fill: none;
  stroke: rgba(var(--rgb-ink), 0.5);
  stroke-width: 3;
  stroke-linecap: round;
}

.c-holo__shine--faint {
  stroke-width: 2;
  stroke-opacity: 0.44;
}

.c-holo__target {
  fill: none;
  stroke: var(--color-invader-lock);
  stroke-width: 2;
  filter: drop-shadow(0 0 6px rgba(var(--rgb-invader-lamp-glow), 0.7));
}

.c-holo__target-far {
  stroke-opacity: 0.5;
  stroke-width: 1;
  stroke-dasharray: 2 6;
}

.c-holo__beam {
  position: absolute;
  inset: 0;
  mix-blend-mode: screen;
}

.c-holo__ray {
  fill: none;
  stroke: rgba(var(--rgb-invader-beam), 0.45);
  stroke-width: 100;
  stroke-linecap: round;
  filter: blur(24px);
}

.c-holo__ray--core {
  stroke-opacity: 0.8;
  stroke-width: 20;
  filter: blur(8px);
}

.c-holo__panel {
  position: absolute;
  left: calc(var(--x) * var(--u));
  top: calc(var(--y) * var(--u));
  width: calc(var(--w) * var(--u));
  height: calc(var(--h) * var(--u));
  background:
    linear-gradient(rgba(var(--rgb-invader-screen), 0.55) 0 0),
    linear-gradient(rgba(var(--rgb-invader-node), 0.16), rgba(var(--rgb-invader-node), 0.05) 70%, rgba(var(--rgb-invader-node), 0.12));
  box-shadow:
    inset 0 0 0 1px rgba(var(--rgb-invader-edge), 0.42),
    inset 0 0 2.5rem rgba(var(--rgb-invader-screen-glow), 0.2),
    0 0 1.9rem rgba(var(--rgb-invader-screen-glow), 0.55),
    0 0 4rem rgba(var(--rgb-invader-node), 0.4);
  animation: c-holo-flick var(--dur-inv-flick) steps(1) infinite;
  animation-play-state: var(--play-idle);
}

.c-holo__program {
  position: absolute;
  inset: 0;
  opacity: 0;
}

.c-holo__program:first-child {
  opacity: 1;
}

.c-holo .c-holo__art {
  position: absolute;
  inset: calc(14 * var(--u));
  width: auto;
  height: auto;
  background: none;
  opacity: 0.9;
  mix-blend-mode: screen;
  filter: saturate(0.85) contrast(1.05);
}

/* Strips of the same picture knocked sideways; two of them only jump now and then. */
.c-holo__slice {
  position: absolute;
  left: 0;
  top: calc(var(--top) * var(--u));
  width: 100%;
  height: calc(var(--tall) * var(--u));
  background-size: 100% calc((var(--h) - 28) * var(--u));
  background-position: 0 calc((14 - var(--top)) * var(--u));
  mix-blend-mode: screen;
  translate: calc(10 * var(--u)) 0;
}

.c-holo__slice--2,
.c-holo__slice--4 {
  opacity: 0;
  animation: c-holo-jump var(--dur-inv-glitch) steps(1) infinite;
  animation-play-state: var(--play-idle);
}

.c-holo__slice--3 {
  translate: calc(-7 * var(--u)) 0;
  mix-blend-mode: normal;
  opacity: 0.8;
  filter: hue-rotate(95deg) saturate(1.25);
}

.c-holo__slice--4 {
  translate: calc(7 * var(--u)) 0;
  mix-blend-mode: normal;
  filter: hue-rotate(300deg) saturate(1.25);
}

.c-holo__scan {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, transparent 23%, rgba(var(--rgb-bg), 0.55) 23% calc(23% + 1px), transparent calc(23% + 1px) 61%, rgba(var(--rgb-bg), 0.55) 61% calc(61% + 1px), transparent calc(61% + 1px) 84%, rgba(var(--rgb-bg), 0.55) 84% calc(84% + 1px), transparent calc(84% + 1px)),
    repeating-linear-gradient(0deg, rgba(var(--rgb-invader-holo), 0.07) 0 1px, transparent 1px 4px);
}

.c-holo__corners {
  --tick: linear-gradient(rgba(var(--rgb-invader-holo), 0.95) 0 0);

  position: absolute;
  inset: -2px;
  background:
    var(--tick) 0 0 / 14px 2px,
    var(--tick) 0 0 / 2px 14px,
    var(--tick) 100% 0 / 14px 2px,
    var(--tick) 100% 0 / 2px 14px,
    var(--tick) 0 100% / 14px 2px,
    var(--tick) 0 100% / 2px 14px,
    var(--tick) 100% 100% / 14px 2px,
    var(--tick) 100% 100% / 2px 14px;
  background-repeat: no-repeat;
}

.c-holo__lead {
  fill: none;
  stroke: rgba(var(--rgb-invader-holo), 0.75);
  stroke-width: 1.3;
}

.c-holo__lead circle {
  fill: var(--color-invader-holo);
  stroke: none;
}

@keyframes c-holo-flick {
  95% {
    opacity: 0.55;
  }

  96% {
    opacity: 1;
  }

  97% {
    opacity: 0.7;
  }

  98% {
    opacity: 1;
  }
}

@keyframes c-holo-jump {
  87%,
  91% {
    opacity: 1;
    transform: translateX(0.875rem);
  }

  89% {
    opacity: 1;
    transform: translateX(-0.5625rem);
  }

  93% {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-holo__panel,
  .c-holo__slice {
    animation: none;
  }
}
</style>
