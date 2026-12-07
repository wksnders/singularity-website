<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import CardDetail from '@/components/organisms/CardDetail.vue';
import { useCardParam } from '@/composables/useCardParam';
import { t } from '@/content';
import { bosses, pathsOfTerminus } from '@/data/universe';
import { cardBySlug } from '@/site/cards';
import { shrinkToFit } from '@/site/fitText';
import { asset, pictureSources } from '@/site/links';

/** With `coming`, the visible `from` closes and `to` and `tail` open around `keep` once the page has scrolled; the h1 keeps `title` for screen readers. */
const props = defineProps<{ title: string; mark: string | null; coming?: { from: string; keep: string; to: string; tail: string } }>();

const SIZES = {
  painting: '(max-aspect-ratio: 1/1) min(44vw, 23vh), min(23vw, 40vh)',
  card: '(max-aspect-ratio: 1/1) min(39vw, 20vh), min(20vw, 35vh)',
};

const ARRIVAL_STEPS = [0.45, 0.78, 1];

const FRAMES = {
  wide: { width: 1280, height: 720, ringX: 640, ringY: 300, ringRadius: 195, circleDiameter: 168, cardWidth: 250 },
  tall: { width: 390, height: 760, ringX: 195, ringY: 300, ringRadius: 118, circleDiameter: 96, cardWidth: 150 },
};

const PAINTING_SIZE = { width: 960, height: 1176 };
const CARD_SIZE = { width: 960, height: 1341 };
const CARD_SCAN_WIDTH = 600;
const START_WITHOUT_PAINTINGS_MS = 1500;

const PLACES = [
  { id: 'moo-mua', from: { x: -1, y: 0 }, wide: { x: 223, y: 265, tilt: -2.5 }, tall: { x: 113, y: 215, tilt: -2 }, onCardScan: { left: 8, top: -36, width: 665 } },
  { id: 'xr-81', from: { x: 0, y: -1 }, wide: { x: 501, y: 245, tilt: -1 }, tall: { x: 277, y: 215, tilt: 1.5 }, onCardScan: { left: -33, top: -44, width: 633 } },
  { id: 'devolver', from: { x: 0, y: 1 }, wide: { x: 779, y: 245, tilt: 1 }, tall: { x: 113, y: 441, tilt: -1 }, onCardScan: { left: -16, top: -32, width: 633 } },
  { id: 'ender-blossom', from: { x: 1, y: 0 }, wide: { x: 1057, y: 265, tilt: 2.5 }, tall: { x: 277, y: 441, tilt: 2 }, onCardScan: { left: -28, top: -21, width: 659 } },
];

const kebab = (key: string) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

const heroStyle = {
  ...Object.fromEntries(
    Object.entries(FRAMES).flatMap(([name, frame]) => Object.entries(frame).map(([key, value]) => [`--${name}-${kebab(key)}`, value])),
  ),
  ...Object.fromEntries(ARRIVAL_STEPS.map((step, i) => [`--arrival-step-${i + 1}`, step])),
  '--painting-aspect': PAINTING_SIZE.height / PAINTING_SIZE.width,
  '--card-aspect': CARD_SIZE.height / CARD_SIZE.width,
};

const picture = (path: string) => ({ src: asset(path), sources: pictureSources(path) });

const heralds = PLACES.flatMap((place) => {
  const boss = bosses.find((b) => b.id === place.id);
  const src = boss?.art.src;
  const cardSrc = boss?.cardArt.src;
  const face = pathsOfTerminus.paths.find((p) => p.bossId === place.id)?.face;
  if (!boss || !src || !cardSrc || !face) return [];
  return [{
    id: boss.id,
    painting: picture(src),
    card: picture(cardSrc),
    enlargeLabel: `${t('character.enlarge')}: ${boss.name}`,
    style: {
      '--from-x': place.from.x,
      '--from-y': place.from.y,
      '--beam-angle': (Math.atan2(-place.from.y, -place.from.x) * 180) / Math.PI,
      '--wide-rest-x': place.wide.x,
      '--wide-rest-y': place.wide.y,
      '--wide-rest-tilt': place.wide.tilt,
      '--tall-rest-x': place.tall.x,
      '--tall-rest-y': place.tall.y,
      '--tall-rest-tilt': place.tall.tilt,
      '--face-x': face.x,
      '--face-y': face.y,
      '--on-card-left': place.onCardScan.left / CARD_SCAN_WIDTH,
      '--on-card-top': place.onCardScan.top / CARD_SCAN_WIDTH,
      '--on-card-width': place.onCardScan.width / CARD_SCAN_WIDTH,
    },
  }];
});

function latticeBands(frame: (typeof FRAMES)['wide'], cols: number, rows: number, seed: number) {
  const { width: W, height: H, ringX: cx, ringY: cy } = frame;
  const clear = frame.ringRadius + frame.circleDiameter * 0.42;
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const x0 = -0.8 * W, y0 = -0.35 * H, w = 2.6 * W, h = 1.7 * H;
  const nodes: { x: number; y: number; reach: number; keep: boolean }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = x0 + (c * w) / (cols - 1) + (rnd() - 0.5) * (w / cols) * 0.7;
      const y = y0 + (r * h) / (rows - 1) + (rnd() - 0.5) * (h / rows) * 0.7;
      const reach = Math.max(Math.abs(x - cx) / (x < cx ? cx : W - cx), Math.abs(y - cy) / (y < cy ? cy : H - cy));
      nodes.push({ x, y, reach, keep: Math.hypot(x - cx, y - cy) > clear });
    }
  }
  const frontReach = (arrival: number) => 1.05 - 0.72 * arrival;
  const darkAt = (reach: number) => ARRIVAL_STEPS.find((step) => reach > frontReach(step)) ?? 1;
  const bands = new Map<number, string>();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = nodes[r * cols + c];
      const next = [c < cols - 1 ? nodes[r * cols + c + 1] : null, r < rows - 1 && (r + c) % 2 === 0 ? nodes[(r + 1) * cols + c] : null];
      for (const b of next) {
        if (!b || !a.keep || !b.keep) continue;
        const step = darkAt((a.reach + b.reach) / 2);
        bands.set(step, `${bands.get(step) ?? ''}M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
      }
    }
  }
  return [...bands].map(([darkAtArrival, d]) => ({ darkAtArrival, d }));
}

const lattices = [
  { name: 'wide', frame: FRAMES.wide, bands: latticeBands(FRAMES.wide, 36, 15, 7) },
  { name: 'tall', frame: FRAMES.tall, bands: latticeBands(FRAMES.tall, 16, 21, 11) },
];

const cardParam = useCardParam({ isKnown: (slug) => Boolean(cardBySlug(slug)) });
const zoomedRow = computed(() => (cardParam.slug.value ? cardBySlug(cardParam.slug.value) : null));

const ready = ref(false);
const loaded = new Set<EventTarget>();
let fallback: ReturnType<typeof setTimeout> | undefined;

const onPainting = (event: Event) => {
  if (event.target) loaded.add(event.target);
  if (loaded.size >= heralds.length) ready.value = true;
};

const COMING_AFTER_PX = 40;
const isComing = ref(false);
const morph = ref<HTMLElement | null>(null);
let frame = 0;

/* Each word that opens or closes is sized to its own text (+2px so the last glyph is never clipped), so it can shrink to nothing and grow back. Both states are one line, so where the longer of the two would not fit the title's width, the whole title shrinks to fit it. */
function measureWords() {
  const el = morph.value;
  const room = el?.parentElement?.clientWidth;
  if (!el || !room) return;
  const width = (selector: string) => [...el.querySelectorAll<HTMLElement>(selector)].reduce((sum, child) => sum + child.scrollWidth, 0);
  shrinkToFit(el, () => ({ needed: Math.max(width('.c-pot-hero__word--out, .c-pot-hero__keep'), width('.c-pot-hero__word--in, .c-pot-hero__keep')), room }));
  el.querySelectorAll<HTMLElement>('.c-pot-hero__word').forEach((word) => word.style.setProperty('--word-width', `${word.scrollWidth + 2}px`));
}

const follow = () => {
  frame = 0;
  isComing.value = scrollY > COMING_AFTER_PX;
};
const onScroll = () => {
  if (!frame) frame = requestAnimationFrame(follow);
};

onMounted(() => {
  fallback = setTimeout(() => (ready.value = true), START_WITHOUT_PAINTINGS_MS);
  if (!props.coming) return;
  measureWords();
  document.fonts?.ready.then(measureWords);
  addEventListener('resize', measureWords);
  addEventListener('scroll', onScroll, { passive: true });
  follow();
});

onBeforeUnmount(() => {
  clearTimeout(fallback);
  removeEventListener('resize', measureWords);
  removeEventListener('scroll', onScroll);
  cancelAnimationFrame(frame);
});
</script>

<template>
  <section class="c-pot-hero" :class="{ 'is-ready': ready }" :style="heroStyle">
    <div class="c-pot-hero__stage" aria-hidden="true">
      <svg
        v-for="l in lattices"
        :key="l.name"
        class="c-pot-hero__lattice"
        :class="`c-pot-hero__lattice--${l.name}`"
        :viewBox="`0 0 ${l.frame.width} ${l.frame.height}`"
        focusable="false"
      >
        <path v-for="band in l.bands" :key="band.darkAtArrival" :d="band.d" :style="{ '--dark-at-arrival': band.darkAtArrival }" />
      </svg>
      <span class="c-pot-hero__halo"></span>
      <span class="c-pot-hero__ring">
        <span class="c-pot-hero__ticks"></span>
        <span class="c-pot-hero__fill"></span>
      </span>
      <img v-if="mark" class="c-pot-hero__core" :src="asset(mark)" alt="" width="384" height="384" decoding="async" />
      <span v-for="herald in heralds" :key="herald.id" class="c-pot-hero__beam" :style="herald.style"></span>
    </div>

    <div class="c-pot-hero__top">
      <slot />
    </div>

    <h1 class="c-pot-hero__title" :class="{ 'is-coming': isComing }">
      <template v-if="coming">
        <span class="l-sr-only">{{ title }}</span>
        <span ref="morph" class="c-pot-hero__morph" aria-hidden="true">
          <span class="c-pot-hero__word c-pot-hero__word--out">{{ `${coming.from} ` }}</span>
          <span class="c-pot-hero__word c-pot-hero__word--in">{{ `${coming.to} ` }}</span>
          <span class="c-pot-hero__keep">{{ coming.keep }}</span>
          <span class="c-pot-hero__word c-pot-hero__word--in c-pot-hero__word--tail">{{ ` ${coming.tail}` }}</span>
        </span>
      </template>
      <template v-else>{{ title }}</template>
    </h1>

    <ul class="c-pot-hero__heralds">
      <li v-for="herald in heralds" :key="herald.id" class="c-pot-hero__herald" :style="herald.style">
        <button type="button" class="c-pot-hero__open" :aria-label="herald.enlargeLabel" @click="cardParam.openCard(herald.id)">
          <picture class="c-pot-hero__painting">
            <source v-for="source in herald.painting.sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="SIZES.painting" />
            <img :src="herald.painting.src" alt="" :width="PAINTING_SIZE.width" :height="PAINTING_SIZE.height" fetchpriority="high" decoding="async" @load="onPainting" @error="onPainting" />
          </picture>
          <picture class="c-pot-hero__card">
            <source v-for="source in herald.card.sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="SIZES.card" />
            <img :src="herald.card.src" alt="" :width="CARD_SIZE.width" :height="CARD_SIZE.height" decoding="async" />
          </picture>
        </button>
      </li>
    </ul>

    <CardDetail
      :open="cardParam.open.value"
      :row="zoomedRow"
      :printing="cardParam.printing.value"
      @close="cardParam.close()"
      @printing="cardParam.setPrinting($event)"
    />
  </section>
</template>

<style>
@property --pot-arrival {
  syntax: '<number>';
  inherits: true;
  initial-value: 1;
}

@property --pot-unfold {
  syntax: '<number>';
  inherits: true;
  initial-value: 1;
}

.c-pot-hero {
  --frame-width: var(--wide-width);
  --frame-height: var(--wide-height);
  --ring-x: var(--wide-ring-x);
  --ring-y: var(--wide-ring-y);
  --ring-radius: var(--wide-ring-radius);
  --circle-diameter: var(--wide-circle-diameter);
  --card-width: var(--wide-card-width);
  --u: min(100cqw / var(--frame-width), (100cqh - var(--nav-height)) / var(--frame-height));
  --frame-left: calc(50cqw - var(--frame-width) * var(--u) / 2);
  --frame-top: calc(var(--nav-height) + (100cqh - var(--nav-height) - var(--frame-height) * var(--u)) / 2);
  --ring-left: calc(var(--frame-left) + var(--ring-x) * var(--u));
  --ring-top: calc(var(--frame-top) + var(--ring-y) * var(--u));
  --text-left: calc(max(0px, (100cqw - var(--width-content)) / 2) + var(--gutter));
  --distance: calc(1 - var(--pot-arrival));
  --folded: calc(1 - var(--pot-unfold));
  --timeline-duration: 2550ms;

  position: relative;
  isolation: isolate;
  height: clamp(30rem, 100svh, 62rem);
  overflow: hidden;
  container-type: size;
  background: var(--color-bg);
  animation: c-pot-timeline var(--timeline-duration) both paused;
}

.c-pot-hero.is-ready,
.c-pot-hero.is-ready .c-pot-hero__card img {
  animation-play-state: running;
}

.c-pot-hero__stage {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(to top, var(--color-bg) 0%, rgba(var(--rgb-bg), 0) 18%),
    radial-gradient(
      circle at var(--ring-left) var(--ring-top),
      var(--color-threat-deep) 0%,
      var(--color-bg) calc(var(--frame-width) * var(--u) * 0.45)
    );
}

.c-pot-hero__lattice {
  position: absolute;
  left: var(--frame-left);
  top: var(--frame-top);
  width: calc(var(--frame-width) * var(--u));
  height: calc(var(--frame-height) * var(--u));
  overflow: visible;
}

.c-pot-hero__lattice--tall {
  display: none;
}

.c-pot-hero__lattice path {
  fill: none;
  stroke: rgb(var(--rgb-threat));
  stroke-width: 1;
  stroke-opacity: clamp(0.06, 0.06 + (var(--dark-at-arrival) - var(--pot-arrival)) * 8, 0.32);
  vector-effect: non-scaling-stroke;
}

.c-pot-hero__halo,
.c-pot-hero__ring,
.c-pot-hero__core {
  position: absolute;
  left: calc(var(--ring-left) - var(--size) / 2);
  top: calc(var(--ring-top) - var(--size) / 2);
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
}

.c-pot-hero__halo {
  --size: calc(var(--ring-radius) * 4.3 * var(--u));

  background: radial-gradient(
    circle,
    rgba(var(--rgb-threat), 0.35),
    rgba(var(--rgb-threat), 0.12) 32%,
    rgba(var(--rgb-threat), 0) 62%
  );
  opacity: calc(0.3 * var(--pot-arrival) * (1 + var(--folded)));
}

.c-pot-hero__ring {
  --size: calc(var(--ring-radius) * 2 * var(--u));

  box-shadow: inset 0 0 0 1px rgba(var(--rgb-threat-text), 0.35);
  opacity: calc(0.85 * var(--folded));
  scale: calc(1 + 0.25 * var(--pot-unfold));
}

.c-pot-hero__ticks,
.c-pot-hero__fill {
  position: absolute;
  border-radius: 50%;
}

.c-pot-hero__ticks {
  inset: 0;
  background: repeating-conic-gradient(rgba(var(--rgb-threat-text), 0.55) 0deg 0.8deg, transparent 0.8deg 6deg);
  -webkit-mask: radial-gradient(circle, transparent 63%, #000 64%, #000 70%, transparent 71%);
  mask: radial-gradient(circle, transparent 63%, #000 64%, #000 70%, transparent 71%);
  rotate: calc(30deg * var(--pot-arrival));
}

.c-pot-hero__fill {
  inset: 8.7%;
  background: repeating-conic-gradient(
    from -135deg,
    transparent 0deg calc(45deg - 45deg * var(--pot-arrival)),
    rgb(var(--rgb-threat)) 0deg calc(45deg + 45deg * var(--pot-arrival)),
    transparent 0deg 90deg
  );
  -webkit-mask: radial-gradient(circle, transparent 58%, #000 59%, #000 70%, transparent 71%);
  mask: radial-gradient(circle, transparent 58%, #000 59%, #000 70%, transparent 71%);
}

.c-pot-hero__core {
  --size: calc(var(--ring-radius) * 0.615 * var(--u));

  opacity: calc((0.25 + 0.6 * var(--pot-arrival)) * var(--folded));
  scale: calc(1 + 0.2 * var(--pot-arrival));
}

.c-pot-hero__beam {
  --inner-edge: calc(var(--ring-radius) - var(--circle-diameter) / 2);

  position: absolute;
  left: calc(var(--ring-left) + var(--from-x) * var(--inner-edge) * var(--u));
  top: calc(var(--ring-top) + var(--from-y) * var(--inner-edge) * var(--u) - 1.5px);
  width: calc(var(--inner-edge) * 0.55 * var(--u));
  height: 3px;
  border-radius: 2px;
  transform-origin: 0 50%;
  rotate: calc(var(--beam-angle) * 1deg);
  background: linear-gradient(90deg, rgb(var(--rgb-threat-text)), rgb(var(--rgb-threat)));
  opacity: 0.8;
  scale: calc(clamp(0, 1 - var(--distance) * 20, 1) * var(--folded)) 1;
}

.c-pot-hero__heralds {
  position: absolute;
  inset: 0;
  z-index: var(--z-raised);
  margin: 0;
  padding: 0;
  list-style: none;
}

.c-pot-hero__herald {
  --rest-x: var(--wide-rest-x);
  --rest-y: var(--wide-rest-y);
  --rest-tilt: var(--wide-rest-tilt);
  --card-corner: 0.045;
  --drawn-circle: calc(var(--circle-diameter) * var(--u));
  --drawn-card-width: calc(var(--card-width) * var(--u));
  --drawn-card-height: calc(var(--drawn-card-width) * var(--card-aspect));
  --width: calc(var(--drawn-circle) + (var(--drawn-card-width) - var(--drawn-circle)) * var(--pot-unfold));
  --height: calc(var(--drawn-circle) + (var(--drawn-card-height) - var(--drawn-circle)) * var(--pot-unfold));
  --circle-x: calc(var(--ring-left) + var(--from-x) * (var(--ring-radius) * var(--u) + 50cqw * var(--distance)));
  --circle-y: calc(var(--ring-top) + var(--from-y) * (var(--ring-radius) * var(--u) + 50cqh * var(--distance)));
  --card-x: calc(var(--frame-left) + var(--rest-x) * var(--u));
  --card-y: calc(var(--frame-top) + var(--rest-y) * var(--u));

  position: absolute;
  left: calc(var(--circle-x) + (var(--card-x) - var(--circle-x)) * var(--pot-unfold) - var(--width) / 2);
  top: calc(var(--circle-y) + (var(--card-y) - var(--circle-y)) * var(--pot-unfold) - var(--height) / 2);
  width: var(--width);
  height: var(--height);
  overflow: hidden;
  border-radius: calc(50% * var(--folded) + var(--drawn-card-width) * var(--card-corner) * var(--pot-unfold));
  background: var(--color-threat-deep);
  box-shadow:
    0 0 0 2px rgba(var(--rgb-threat-text), calc(0.55 * var(--folded))),
    0 1.5rem 3.75rem rgba(0, 0, 0, 0.75);
  opacity: clamp(0, var(--pot-arrival) * 10, 1);
  rotate: calc(var(--rest-tilt) * var(--pot-unfold) * 1deg);
}

.c-pot-hero__open {
  position: absolute;
  inset: 0;
  padding: 0;
  border: 0;
  background: none;
  border-radius: inherit;
  cursor: zoom-in;
}

.c-pot-hero__open:focus-visible {
  outline-offset: -0.25rem;
}

.c-pot-hero__painting img {
  --face-zoom: 1.726;
  --zoom-width: calc(var(--drawn-circle) * var(--face-zoom));
  --zoom-height: calc(var(--zoom-width) * var(--painting-aspect));
  --crop-x: clamp(calc(var(--drawn-circle) - var(--zoom-width)), calc(var(--drawn-circle) / 2 - var(--face-x) * var(--zoom-width)), 0px);
  --crop-y: clamp(calc(var(--drawn-circle) - var(--zoom-height)), calc(var(--drawn-circle) / 2 - var(--face-y) * var(--zoom-height)), 0px);

  position: absolute;
  left: calc(var(--crop-x) + (var(--on-card-left) * var(--drawn-card-width) - var(--crop-x)) * var(--pot-unfold));
  top: calc(var(--crop-y) + (var(--on-card-top) * var(--drawn-card-width) - var(--crop-y)) * var(--pot-unfold));
  width: calc(var(--zoom-width) + (var(--on-card-width) * var(--drawn-card-width) - var(--zoom-width)) * var(--pot-unfold));
  max-width: none;
  height: auto;
}

.c-pot-hero__card img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  animation: c-pot-card 400ms var(--timeline-duration) both paused;
}

.c-pot-hero__top {
  position: absolute;
  z-index: calc(var(--z-raised) + 1);
  top: calc(var(--nav-height) + var(--space-4));
  left: var(--text-left);
  right: var(--text-left);
}

.c-pot-hero__title {
  position: absolute;
  z-index: calc(var(--z-raised) + 1);
  left: var(--text-left);
  right: var(--text-left);
  bottom: calc(100cqh - var(--frame-top) - var(--frame-height) * var(--u) + 56 * var(--u));
  font-size: max(2.25rem, 84 * var(--u));
  line-height: 0.95;
  color: var(--color-ink-bright);
  text-shadow: var(--shadow-on-art);
}

/* The morph runs on one line only: the words open and close by width, which would reflow wrapped text. */
.c-pot-hero__morph {
  white-space: nowrap;
}

.c-pot-hero__keep {
  display: inline-block;
  vertical-align: bottom;
}

/* The padding gives descenders room inside the clip; the negative margin keeps the line box where it was. */
.c-pot-hero__word {
  display: inline-block;
  overflow: hidden;
  padding-bottom: 0.15em;
  margin-bottom: -0.15em;
  vertical-align: bottom;
  white-space: pre;
  transition:
    max-width calc(var(--dur-4) + var(--dur-2)) var(--ease-out),
    opacity var(--dur-4);
}

.c-pot-hero__word--out {
  max-width: var(--word-width);
}

.c-pot-hero__word--in {
  max-width: 0;
  opacity: 0;
}

.is-coming .c-pot-hero__word--out {
  max-width: 0;
  opacity: 0;
}

.is-coming .c-pot-hero__word--in {
  max-width: var(--word-width);
  opacity: 1;
  transition-delay: var(--dur-2), var(--dur-3);
}

.is-coming .c-pot-hero__word--tail {
  transition-delay: var(--dur-4), calc(var(--dur-4) + var(--dur-1));
}

@media (max-aspect-ratio: 1/1) {
  .c-pot-hero {
    --frame-width: var(--tall-width);
    --frame-height: var(--tall-height);
    --ring-x: var(--tall-ring-x);
    --ring-y: var(--tall-ring-y);
    --ring-radius: var(--tall-ring-radius);
    --circle-diameter: var(--tall-circle-diameter);
    --card-width: var(--tall-card-width);

    height: min(100svh, calc(195vw + var(--nav-height)));
  }

  .c-pot-hero__lattice--wide {
    display: none;
  }

  .c-pot-hero__lattice--tall {
    display: block;
  }

  .c-pot-hero__herald {
    --rest-x: var(--tall-rest-x);
    --rest-y: var(--tall-rest-y);
    --rest-tilt: var(--tall-rest-tilt);
  }

  .c-pot-hero__title {
    bottom: calc(100cqh - var(--frame-top) - var(--frame-height) * var(--u) + 48 * var(--u));
    font-size: max(2rem, 46 * var(--u));
    line-height: 1;
  }
}

@keyframes c-pot-timeline {
  0%,
  5.9% {
    --pot-arrival: 0;
    --pot-unfold: 0;
    animation-timing-function: cubic-bezier(0.9, 0, 0.1, 1);
  }

  18.4%,
  21.6% {
    --pot-arrival: var(--arrival-step-1);
    animation-timing-function: cubic-bezier(0.9, 0, 0.1, 1);
  }

  34.1%,
  37.3% {
    --pot-arrival: var(--arrival-step-2);
    animation-timing-function: cubic-bezier(0.9, 0, 0.1, 1);
  }

  49.8% {
    --pot-arrival: var(--arrival-step-3);
  }

  66.7% {
    --pot-unfold: 0;
    animation-timing-function: var(--ease-out);
  }
}

@keyframes c-pot-card {
  from {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-pot-hero,
  .c-pot-hero__card img {
    animation: none;
  }

  .c-pot-hero__word {
    transition: none;
  }
}
</style>
