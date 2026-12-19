<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import { calebrenaHeroArt, type HandKey } from '@/data/universe';
import { useCalebrenaRow } from '@/composables/useCalebrenaRow';
import { HAND_PLACEMENT } from '@/site/calebrenaRow';
import { asset, pictureSources } from '@/site/links';

const props = defineProps<{ title: string }>();

const TALL_QUERY = '(max-aspect-ratio: 1/1) and (max-width: 47.4375em)';

const SIZES = {
  painting: `${TALL_QUERY} 139vw, 100vw`,
  hand: `${TALL_QUERY} 18vw, min(9vw, 14vh)`,
};

const ART_WIDTH = 960;
const FIRST_ROW_SEATS = 4;
const START_WITHOUT_ART_MS = 1500;

const HANDS: Record<HandKey, { move: string; aboveLetters?: true; echo?: true; gagLetter?: string }> = {
  'TI-077X': { move: 'claw' },
  'TI-075X': { move: 'vortices', aboveLetters: true },
  'TI-070X': { move: 'commandments' },
  'TI-076X': { move: 'misdirection', gagLetter: 'W' },
  'TI-069X': { move: 'infernus' },
  'TI-074X': { move: 'absolution' },
  'TI-073X': { move: 'revelation', echo: true },
  'TI-072X': { move: 'stasis' },
  'TI-071X': { move: 'execution' },
};

const picture = (path: string) => ({ src: asset(path), sources: pictureSources(path) });

const painting = calebrenaHeroArt.painting?.src
  ? {
      art: { src: calebrenaHeroArt.painting.src, alt: calebrenaHeroArt.painting.alt },
      sources: pictureSources(calebrenaHeroArt.painting.src),
      size: { width: ART_WIDTH, height: calebrenaHeroArt.painting.height },
    }
  : null;

const heroStyle = { '--first-row-seats': FIRST_ROW_SEATS };

const seats = computed(() => {
  const letters = [...props.title];
  return calebrenaHeroArt.hands.flatMap(({ painting: key, src, height }, i) => {
    const hand = HANDS[key];
    const place = HAND_PLACEMENT[key];
    const letter = letters[i];
    if (!letter) return [];
    const row = i < FIRST_ROW_SEATS ? 'first' : 'second';
    const copies = hand.echo ? ['', 'echo'] : [''];
    return [{
      key,
      index: i,
      row,
      move: hand.move,
      aboveLetters: Boolean(hand.aboveLetters),
      art: { ...picture(src), height },
      copies,
      faces: hand.gagLetter ? [{ letter: hand.gagLetter, kind: 'gag' }, { letter, kind: 'fix' }] : copies.map((kind) => ({ letter, kind })),
      style: {
        '--col': row === 'first' ? i : i - FIRST_ROW_SEATS,
        '--art-width': place.width,
        '--art-right': place.rightOfCentre,
        '--art-below': place.belowBox,
      },
    }];
  });
});

const handLayers = computed(() => [
  { name: 'under', seats: seats.value.filter((seat) => !seat.aboveLetters) },
  { name: 'over', seats: seats.value.filter((seat) => seat.aboveLetters) },
]);

const rows = computed(() => [
  { name: 'first', seats: seats.value.slice(0, FIRST_ROW_SEATS) },
  { name: 'second', seats: seats.value.slice(FIRST_ROW_SEATS) },
]);

const root = ref<HTMLElement | null>(null);
const ready = ref(false);
const anchors: HTMLElement[] = [];
const { crashed, hero } = useCalebrenaRow();
const away = ref(false);
let fallback: ReturnType<typeof setTimeout> | undefined;

function start() {
  clearTimeout(fallback);
  ready.value = true;
}

onMounted(() => {
  if (root.value) hero.value = { root: root.value, seats: anchors, setAway: (on) => (away.value = on) };
  fallback = setTimeout(start, START_WITHOUT_ART_MS);
  const images = [...(root.value?.querySelectorAll('img') ?? [])];
  void Promise.all(images.map((img) => img.decode().catch(() => undefined))).then(start);
});

onBeforeUnmount(() => {
  clearTimeout(fallback);
  if (hero.value?.root === root.value) hero.value = null;
});
</script>

<template>
  <section ref="root" class="c-cal-hero" :class="{ 'is-ready': ready }" :style="heroStyle" :data-away="away || undefined">
    <div class="c-cal-hero__frame">
      <ArtFrame v-if="painting" class="c-cal-hero__painting" :art="painting.art" natural eager :size="painting.size" :sources="painting.sources" :sizes="SIZES.painting" />
      <span class="c-cal-hero__scrim" aria-hidden="true"></span>
      <span class="c-cal-hero__shade" aria-hidden="true"></span>

      <div v-for="layer in handLayers" :key="layer.name" class="c-cal-hero__hands" :class="`c-cal-hero__hands--${layer.name}`" aria-hidden="true">
        <span
          v-for="seat in layer.seats"
          :key="seat.key"
          class="c-cal-hero__hand"
          :class="[`c-cal-hero__hand--${seat.move}`, `c-cal-hero__hand--${seat.row}-row`, { 'is-crashed': crashed.has(seat.key) }]"
          :style="seat.style"
        >
          <!-- Raw pictures: ArtFrame would load these lazily, which can hold back the intro that waits for them to decode. -->
          <picture v-for="copy in seat.copies" :key="copy" class="c-cal-hero__art" :class="copy && `c-cal-hero__art--${copy}`">
            <source v-for="source in seat.art.sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="SIZES.hand" />
            <img :src="seat.art.src" alt="" :width="ART_WIDTH" :height="seat.art.height" decoding="async" />
          </picture>
        </span>
      </div>

      <div v-for="row in rows" :key="row.name" class="c-cal-hero__row" :class="`c-cal-hero__row--${row.name}`" aria-hidden="true">
        <div class="c-cal-hero__letters">
          <span v-for="seat in row.seats" :key="seat.key" class="c-cal-hero__seat" :class="`c-cal-hero__seat--${seat.move}`">
            <span v-for="face in seat.faces" :key="face.kind" class="c-cal-hero__block" :class="face.kind && `c-cal-hero__block--${face.kind}`">{{ face.letter }}</span>
          </span>
        </div>
      </div>

      <!-- Still, hidden copies of the letter rows: the flight starts from these seats, so the visible letters' build and gags do not move its start. -->
      <div v-for="row in rows" :key="`${row.name}-anchor`" class="c-cal-hero__row c-cal-hero__row--anchor" :class="`c-cal-hero__row--${row.name}`" aria-hidden="true">
        <div class="c-cal-hero__letters">
          <span v-for="seat in row.seats" :key="seat.key" :ref="(el) => (anchors[seat.index] = el as HTMLElement)" class="c-cal-hero__seat"></span>
        </div>
      </div>
    </div>

    <div class="c-cal-hero__top">
      <slot />
    </div>

    <h1 class="l-sr-only">{{ title }}</h1>
  </section>
</template>

<style>
.c-cal-hero {
  --frame-width: 1280;
  --frame-height: 820;
  --painting-left: 0;
  --painting-top: -270;
  --painting-width: 1280;
  --painting-max-growth: 1.35;
  --painting-grows-from-y: 300;
  --painting-max-side-fade: 0.09;
  --first-row-left: 88;
  --first-row-top: 640;
  --second-row-left: calc(var(--first-row-left) + var(--first-row-seats) * var(--seat-pitch));
  --second-row-top: var(--first-row-top);
  --seat-pitch: 124;
  --block-width: var(--cal-block-width);
  --block-height: var(--cal-block-height);
  --block-radius: 8;
  --letter-size: 88;
  --hand-box-height: 120;
  --hand-gap: 24;
  --hands-at-rest: 1;
  --u: min(100cqw / var(--frame-width), 100cqh / var(--frame-height));
  --frame-top: calc(50cqh - var(--frame-height) * var(--u) / 2);
  --text-left: calc(max(0px, (100cqw - var(--width-content)) / 2) + var(--gutter));
  --hand-shadow: drop-shadow(0 calc(6 * var(--u)) calc(14 * var(--u)) rgba(var(--rgb-bg), 0.75));
  --block-edge: rgba(var(--rgb-ink), 0.22);
  --block-shadow: inset 0 1px 0 rgba(var(--rgb-accent), 0.25), 0 calc(18 * var(--u)) calc(40 * var(--u)) rgba(var(--rgb-bg), 0.5);
  --build-duration: 3050ms;
  --build-play: paused;
  --layer-letters: var(--z-raised);
  --layer-over-letters: calc(var(--z-raised) + 1);
  --layer-crumbs: calc(var(--z-raised) + 2);

  position: relative;
  isolation: isolate;
  width: 100%;
  aspect-ratio: var(--frame-width) / var(--frame-height);
  max-height: min(100svh, 62rem);
  overflow: hidden;
  container-type: size;
  background: var(--color-bg);
}

.c-cal-hero.is-ready {
  --build-play: running;
}

.c-cal-hero__frame {
  position: absolute;
  left: calc(50cqw - var(--frame-width) * var(--u) / 2);
  top: var(--frame-top);
  width: calc(var(--frame-width) * var(--u));
  height: calc(var(--frame-height) * var(--u));
}

/* Scoped under the frame so it wins over ArtFrame's own frame whatever order their CSS loads in: the painting is placed from the hero's frame. */
.c-cal-hero__frame .c-cal-hero__painting {
  position: static;
  overflow: visible;
  background: none;
}

.c-cal-hero__painting img {
  --placed-width: calc(var(--painting-width) * var(--u));
  --drawn-width: max(var(--placed-width), min(100cqw, var(--painting-max-growth) * var(--placed-width)));
  --side-fade: clamp(0px, 100cqw - var(--placed-width), var(--painting-max-side-fade) * var(--drawn-width));

  position: absolute;
  left: calc(var(--painting-left) * var(--u) + (var(--placed-width) - var(--drawn-width)) / 2);
  top: calc(var(--painting-grows-from-y) * var(--u) - (var(--painting-grows-from-y) - var(--painting-top)) / var(--painting-width) * var(--drawn-width));
  width: var(--drawn-width);
  -webkit-mask-image: linear-gradient(to right, transparent, var(--color-bg) var(--side-fade), var(--color-bg) calc(100% - var(--side-fade)), transparent);
  mask-image: linear-gradient(to right, transparent, var(--color-bg) var(--side-fade), var(--color-bg) calc(100% - var(--side-fade)), transparent);
  max-width: none;
  height: auto;
}

.c-cal-hero__scrim,
.c-cal-hero__shade {
  position: absolute;
  top: calc(0px - var(--frame-top));
  left: calc(var(--frame-width) * var(--u) / 2 - 50cqw);
  width: 100cqw;
  height: 100cqh;
}

.c-cal-hero__scrim {
  background: linear-gradient(
    rgba(var(--rgb-bg), 0.5) var(--frame-top),
    rgba(var(--rgb-bg), 0) calc(var(--frame-top) + 150 * var(--u)),
    rgba(var(--rgb-bg), 0.08) calc(var(--frame-top) + 376 * var(--u)),
    rgba(var(--rgb-bg), 0.62) calc(var(--frame-top) + 496 * var(--u)),
    rgba(var(--rgb-bg), 0.86) calc(var(--frame-top) + 616 * var(--u)),
    rgba(var(--rgb-bg), 0.96) calc(var(--frame-top) + var(--frame-height) * var(--u))
  );
}

.c-cal-hero__shade {
  display: none;
  opacity: 0;
}

.c-cal-hero__hands {
  position: absolute;
  inset: 0;
  opacity: var(--hands-at-rest);
}

.c-cal-hero__hands--over {
  z-index: var(--layer-over-letters);
}

.c-cal-hero__hand,
.c-cal-hero__row {
  --row-left: var(--first-row-left);
  --row-top: var(--first-row-top);
}

.c-cal-hero__hand {
  position: absolute;
  left: calc((var(--row-left) + var(--col) * var(--seat-pitch)) * var(--u));
  top: calc((var(--row-top) - var(--hand-box-height) - var(--hand-gap)) * var(--u));
  width: calc(var(--block-width) * var(--u));
  height: calc((var(--hand-box-height) + var(--hand-gap)) * var(--u));
}

.c-cal-hero__hand--second-row,
.c-cal-hero__row--second {
  --row-left: var(--second-row-left);
  --row-top: var(--second-row-top);
}

.c-cal-hero__art img {
  position: absolute;
  left: calc(((var(--block-width) - var(--art-width)) / 2 + var(--art-right)) * var(--u));
  bottom: calc((var(--hand-gap) - var(--art-below)) * var(--u));
  width: calc(var(--art-width) * var(--u));
  max-width: none;
  height: auto;
  filter: var(--hand-shadow);
}

.c-cal-hero__art--echo img {
  opacity: 0;
}

.c-cal-hero__hand--execution img {
  transform-origin: 15% 85%;
}

.c-cal-hero__row {
  --row-shift: 0;
  --row-scale: 1;
  --row-drop: 0;

  position: absolute;
  z-index: var(--layer-letters);
  left: calc(var(--row-left) * var(--u));
  top: calc(var(--row-top) * var(--u));
  translate: 0 calc(var(--row-drop) * var(--u));
}

.c-cal-hero__letters {
  display: flex;
  gap: calc((var(--seat-pitch) - var(--block-width)) * var(--u));
  transform-origin: 0 50%;
  translate: calc(var(--row-shift) * var(--u)) 0;
  scale: var(--row-scale);
  font-family: var(--font-display);
  font-size: calc(var(--letter-size) * var(--u));
  font-weight: 700;
  line-height: 1;
  text-transform: uppercase;
  color: var(--color-ink);
}

.c-cal-hero__seat {
  position: relative;
  flex: none;
  width: calc(var(--block-width) * var(--u));
  height: calc(var(--block-height) * var(--u));
}

/* A turn and a quarter, matched in heap-4; the fix face's -90deg cancels the quarter. */
.c-cal-hero__seat--misdirection {
  rotate: 450deg;
}

.c-cal-hero__seat--absolution {
  transform-origin: 50% 0;
}

.c-cal-hero__block {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  box-sizing: border-box;
  border: 1px solid var(--block-edge);
  border-radius: calc(var(--block-radius) * var(--u));
  background: var(--color-surface);
  box-shadow: var(--block-shadow), 0 0 0 rgba(var(--rgb-accent), 0);
}

.c-cal-hero__block--gag {
  scale: 1 0;
}

.c-cal-hero__block--fix {
  rotate: -90deg;
}

.c-cal-hero__block--echo {
  opacity: 0;
}

.c-cal-hero__top {
  position: absolute;
  z-index: var(--layer-crumbs);
  top: calc(var(--nav-height) + var(--space-4));
  left: var(--text-left);
  right: var(--text-left);
}

/* Same query as TALL_QUERY in the script. */
@media (max-aspect-ratio: 1/1) and (max-width: 47.4375em) {
  .c-cal-hero {
    --frame-width: 658;
    --frame-height: 1282;
    --painting-left: -145;
    --painting-top: -78;
    --painting-width: 911;
    --first-row-left: 87;
    --first-row-top: 835;
    --second-row-left: 25;
    --second-row-top: 1116;
    --hands-at-rest: 0;
  }

  .c-cal-hero__row {
    --row-scale: 0.547;
  }

  .c-cal-hero__row--first {
    --row-shift: -60;
    --row-drop: 140.5;
  }

  .c-cal-hero__row--second {
    --row-shift: 273.4;
    --row-drop: -140.5;
  }

  .c-cal-hero__scrim {
    background: linear-gradient(
      rgba(var(--rgb-bg), 0.6) var(--frame-top),
      rgba(var(--rgb-bg), 0) calc(var(--frame-top) + 202.5 * var(--u)),
      rgba(var(--rgb-bg), 0.08) calc(var(--frame-top) + 725.5 * var(--u)),
      rgba(var(--rgb-bg), 0.55) calc(var(--frame-top) + 944.8 * var(--u)),
      rgba(var(--rgb-bg), 0.9) calc(var(--frame-top) + 1096.7 * var(--u)),
      rgba(var(--rgb-bg), 0.96) calc(var(--frame-top) + var(--frame-height) * var(--u))
    );
  }

  .c-cal-hero__shade {
    display: block;
    background: linear-gradient(
      rgba(var(--rgb-bg), 0) calc(var(--frame-top) + 506.2 * var(--u)),
      rgba(var(--rgb-bg), 0.03) calc(var(--frame-top) + 539.9 * var(--u)),
      rgba(var(--rgb-bg), 0.59) calc(var(--frame-top) + 691.8 * var(--u)),
      rgba(var(--rgb-bg), 0.65) calc(var(--frame-top) + 725.5 * var(--u)),
      rgba(var(--rgb-bg), 0.82) calc(var(--frame-top) + 843.6 * var(--u)),
      rgba(var(--rgb-bg), 0.77) calc(var(--frame-top) + 944.8 * var(--u)),
      rgba(var(--rgb-bg), 0.68) calc(var(--frame-top) + 1020.8 * var(--u)),
      rgba(var(--rgb-bg), 0.26) calc(var(--frame-top) + 1096.7 * var(--u)),
      rgba(var(--rgb-bg), 0) calc(var(--frame-top) + var(--frame-height) * var(--u))
    );
  }
}

@media (prefers-reduced-motion: no-preference) {
  .c-cal-hero__hands,
  .c-cal-hero__shade,
  .c-cal-hero__row,
  .c-cal-hero__letters,
  .c-cal-hero__hand,
  .c-cal-hero__art img,
  .c-cal-hero__seat,
  .c-cal-hero__block {
    animation-duration: var(--build-duration);
    animation-fill-mode: both;
    animation-play-state: var(--build-play);
  }

  .c-cal-hero__hands {
    animation-name: c-cal-hero-hands;
  }

  .c-cal-hero__shade {
    animation-name: c-cal-hero-shade;
  }

  .c-cal-hero__row {
    animation-name: c-cal-hero-row;
  }

  .c-cal-hero__letters {
    animation-name: c-cal-hero-letters;
  }

  .c-cal-hero__block {
    animation-name: c-cal-hero-lock;
  }

  .c-cal-hero__hand--claw {
    animation-name: c-cal-hero-claw;
  }

  .c-cal-hero__seat--claw {
    animation-name: c-cal-hero-heap-1;
  }

  .c-cal-hero__hand--vortices {
    animation-name: c-cal-hero-vortices;
  }

  .c-cal-hero__hand--vortices img {
    animation-name: c-cal-hero-vortices-spin;
  }

  .c-cal-hero__seat--vortices {
    animation-name: c-cal-hero-heap-2;
  }

  .c-cal-hero__hand--commandments {
    animation-name: c-cal-hero-commandments;
  }

  .c-cal-hero__seat--commandments {
    animation-name: c-cal-hero-heap-3;
  }

  .c-cal-hero__hand--misdirection {
    animation-name: c-cal-hero-misdirection;
  }

  .c-cal-hero__seat--misdirection {
    animation-name: c-cal-hero-heap-4;
  }

  .c-cal-hero__block--gag {
    animation-name: c-cal-hero-gag-face, c-cal-hero-lock;
  }

  .c-cal-hero__block--fix {
    animation-name: c-cal-hero-fix-face, c-cal-hero-lock;
  }

  .c-cal-hero__hand--infernus,
  .c-cal-hero__seat--infernus {
    animation-name: c-cal-hero-infernus;
  }

  .c-cal-hero__hand--infernus img {
    animation-name: c-cal-hero-infernus-flare;
  }

  .c-cal-hero__hand--absolution {
    animation-name: c-cal-hero-absolution;
  }

  .c-cal-hero__seat--absolution {
    animation-name: c-cal-hero-absolution-block;
  }

  .c-cal-hero__hand--revelation img {
    animation-name: c-cal-hero-revelation;
  }

  .c-cal-hero__seat--revelation .c-cal-hero__block {
    animation-name: c-cal-hero-revelation, c-cal-hero-lock;
  }

  .c-cal-hero__hand--revelation .c-cal-hero__art--echo img,
  .c-cal-hero__seat--revelation .c-cal-hero__block--echo {
    animation-name: c-cal-hero-revelation-echo;
  }

  .c-cal-hero__hand--stasis,
  .c-cal-hero__seat--stasis {
    animation-name: c-cal-hero-stasis;
  }

  .c-cal-hero__hand--execution img {
    animation-name: c-cal-hero-execution;
  }

  .c-cal-hero__seat--execution {
    animation-name: c-cal-hero-execution-block;
  }
}

@keyframes c-cal-hero-claw {
  0%, 1.64% {
    translate: calc(76 * var(--u)) calc(-230 * var(--u));
    animation-timing-function: ease-in-out;
  }

  18.03% {
    translate: calc(-92 * var(--u)) 0;
    animation-timing-function: ease-in;
  }

  22.3% {
    translate: calc(-38 * var(--u)) 0;
    animation-timing-function: ease-out;
  }

  32.79%, 33.44% {
    translate: calc(200 * var(--u)) 0;
    animation-timing-function: ease-in-out;
  }

  43.28% {
    translate: 0;
    animation-timing-function: ease-in-out;
  }

  100% {
    translate: 0;
  }
}

@keyframes c-cal-hero-heap-1 {
  0%, 0.98% {
    translate: calc(52 * var(--u)) calc(-228 * var(--u));
    rotate: -12deg;
    animation-timing-function: ease-in;
  }

  10.49% {
    translate: 0;
    rotate: -8deg;
    animation-timing-function: ease-out;
  }

  12.46% {
    translate: 0 calc(-10 * var(--u));
    rotate: -8deg;
    animation-timing-function: ease-in;
  }

  14.43%, 19.02% {
    translate: 0;
    rotate: -8deg;
    animation-timing-function: ease-in-out;
  }

  20.98% {
    translate: 0;
    rotate: 0deg;
    animation-timing-function: ease-in-out;
  }

  100% {
    translate: 0;
    rotate: 0deg;
  }
}

@keyframes c-cal-hero-heap-2 {
  0%, 3.28% {
    translate: calc(-22 * var(--u)) calc(-228 * var(--u));
    rotate: 13deg;
    animation-timing-function: ease-in;
  }

  15.08% {
    translate: calc(8 * var(--u)) calc(-124 * var(--u));
    rotate: 7deg;
    animation-timing-function: ease-out;
  }

  16.72% {
    translate: calc(8 * var(--u)) calc(-130 * var(--u));
    rotate: 7deg;
    animation-timing-function: ease-in;
  }

  18.03% {
    translate: calc(8 * var(--u)) calc(-124 * var(--u));
    rotate: 4deg;
    animation-timing-function: ease-in;
  }

  22.3% {
    translate: calc(62 * var(--u)) calc(-124 * var(--u));
    rotate: 0deg;
    animation-timing-function: ease-in;
  }

  27.54% {
    translate: calc(124 * var(--u)) 0;
    rotate: 14deg;
    animation-timing-function: ease-out;
  }

  29.18% {
    translate: calc(124 * var(--u)) calc(-8 * var(--u));
    rotate: 0deg;
    animation-timing-function: ease-in;
  }

  30.82%, 55.08% {
    translate: calc(124 * var(--u)) 0;
    rotate: 0deg;
    animation-timing-function: ease-out;
  }

  63.61% {
    translate: 0 calc(-150 * var(--u));
    rotate: -200deg;
    animation-timing-function: ease-in;
  }

  69.51% {
    translate: 0 calc(4 * var(--u));
    rotate: -360deg;
    animation-timing-function: ease-in-out;
  }

  71.48% {
    translate: 0;
    rotate: -360deg;
    animation-timing-function: ease-in-out;
  }

  100% {
    translate: 0;
    rotate: -360deg;
  }
}

@keyframes c-cal-hero-heap-3 {
  0%, 1.64% {
    translate: calc(-178 * var(--u)) calc(-232 * var(--u));
    rotate: -4deg;
    animation-timing-function: ease-in;
  }

  11.8% {
    translate: calc(-124 * var(--u)) 0;
    rotate: 10deg;
    animation-timing-function: ease-out;
  }

  13.77% {
    translate: calc(-124 * var(--u)) calc(-10 * var(--u));
    rotate: 10deg;
    animation-timing-function: ease-in;
  }

  15.74%, 22.3% {
    translate: calc(-124 * var(--u)) 0;
    rotate: 10deg;
    animation-timing-function: ease-in-out;
  }

  24.92%, 49.18% {
    translate: calc(-124 * var(--u)) 0;
    rotate: 0deg;
    animation-timing-function: ease-in-out;
  }

  51.8%, 56.39% {
    translate: calc(-124 * var(--u)) calc(-30 * var(--u));
    rotate: 0deg;
    animation-timing-function: ease-in-out;
  }

  64.92% {
    translate: 0 calc(-30 * var(--u));
    rotate: 0deg;
    animation-timing-function: ease-in-out;
  }

  67.54% {
    translate: 0;
    rotate: 0deg;
    animation-timing-function: ease-in-out;
  }

  100% {
    translate: 0;
    rotate: 0deg;
  }
}

@keyframes c-cal-hero-heap-4 {
  0%, 2.62% {
    translate: calc(-288 * var(--u)) calc(-232 * var(--u));
    rotate: 5deg;
    animation-timing-function: ease-in;
  }

  13.77% {
    translate: calc(-352 * var(--u)) calc(-124 * var(--u));
    rotate: -6deg;
    animation-timing-function: ease-out;
  }

  15.41% {
    translate: calc(-352 * var(--u)) calc(-130 * var(--u));
    rotate: -6deg;
    animation-timing-function: ease-in;
  }

  17.05%, 18.03% {
    translate: calc(-352 * var(--u)) calc(-124 * var(--u));
    rotate: -3deg;
    animation-timing-function: ease-in;
  }

  22.3% {
    translate: calc(-298 * var(--u)) calc(-124 * var(--u));
    rotate: 0deg;
    animation-timing-function: ease-out;
  }

  32.79% {
    translate: calc(-60 * var(--u)) calc(-124 * var(--u));
    rotate: 0deg;
    animation-timing-function: ease-in;
  }

  37.38% {
    translate: 0;
    rotate: 16deg;
    animation-timing-function: ease-out;
  }

  39.02% {
    translate: 0 calc(-8 * var(--u));
    rotate: 0deg;
    animation-timing-function: ease-in;
  }

  40.66%, 49.18% {
    translate: 0;
    rotate: 0deg;
    animation-timing-function: ease-in-out;
  }

  62.3% {
    translate: 0;
    rotate: 450deg;
    animation-timing-function: ease-in-out;
  }

  100% {
    translate: 0;
    rotate: 450deg;
  }
}

@keyframes c-cal-hero-gag-face {
  0%, 64.26% {
    scale: 1;
    animation-timing-function: ease-in;
  }

  67.21% {
    scale: 1 0;
    animation-timing-function: ease-in;
  }

  100% {
    scale: 1 0;
  }
}

@keyframes c-cal-hero-fix-face {
  0%, 67.21% {
    scale: 0 1;
    animation-timing-function: ease-out;
  }

  70.16% {
    scale: 1;
    animation-timing-function: ease-out;
  }

  100% {
    scale: 1;
  }
}

@keyframes c-cal-hero-commandments {
  0%, 38.69% {
    opacity: 0;
    translate: calc(-124 * var(--u)) calc(-90 * var(--u));
    animation-timing-function: ease-in-out;
  }

  45.25% {
    opacity: 1;
    translate: calc(-124 * var(--u)) 0;
    animation-timing-function: ease-in-out;
  }

  47.21% {
    translate: calc(-124 * var(--u)) calc(-12 * var(--u));
    animation-timing-function: ease-in-out;
  }

  49.18% {
    opacity: 1;
    translate: calc(-124 * var(--u)) 0;
    animation-timing-function: ease-in-out;
  }

  51.8%, 56.39% {
    translate: calc(-124 * var(--u)) calc(-30 * var(--u));
    animation-timing-function: ease-in-out;
  }

  64.92% {
    translate: 0 calc(-30 * var(--u));
    animation-timing-function: ease-in-out;
  }

  67.54% {
    opacity: 1;
    translate: 0;
    animation-timing-function: ease-in-out;
  }

  100% {
    opacity: 1;
    translate: 0;
  }
}

@keyframes c-cal-hero-vortices {
  0%, 39.34% {
    opacity: 0;
    translate: calc(390 * var(--u)) calc(313 * var(--u));
    animation-timing-function: ease-in;
  }

  41.97% {
    opacity: 1;
    animation-timing-function: ease-in-out;
  }

  55.08% {
    opacity: 1;
    translate: calc(150 * var(--u)) calc(38 * var(--u));
    animation-timing-function: ease-out;
  }

  63.61% {
    translate: 0 calc(-150 * var(--u));
    animation-timing-function: ease-in;
  }

  69.51% {
    translate: 0 calc(4 * var(--u));
    animation-timing-function: ease-in-out;
  }

  71.48% {
    opacity: 1;
    translate: 0;
  }
}

@keyframes c-cal-hero-vortices-spin {
  0%, 39.34% {
    rotate: -360deg;
    animation-timing-function: ease-out;
  }

  63.61% {
    rotate: 0deg;
    animation-timing-function: ease-out;
  }

  100% {
    rotate: 0deg;
  }
}

@keyframes c-cal-hero-misdirection {
  0%, 39.34% {
    opacity: 0;
    translate: calc(90 * var(--u)) 0;
    animation-timing-function: ease-in-out;
  }

  47.54% {
    opacity: 1;
    translate: calc(-14 * var(--u)) 0;
    animation-timing-function: ease-in-out;
  }

  50.16% {
    opacity: 1;
    translate: calc(6 * var(--u)) 0;
    animation-timing-function: ease-in-out;
  }

  51.8%, 62.3% {
    opacity: 1;
    translate: 0;
    animation-timing-function: ease-in-out;
  }

  65.57% {
    translate: calc(-16 * var(--u)) 0;
    animation-timing-function: ease-in-out;
  }

  69.51% {
    translate: calc(10 * var(--u)) 0;
    animation-timing-function: ease-in-out;
  }

  72.13% {
    opacity: 1;
    translate: 0;
    animation-timing-function: ease-in-out;
  }

  100% {
    opacity: 1;
    translate: 0;
  }
}

@keyframes c-cal-hero-infernus {
  0%, 3.28% {
    opacity: 0;
    translate: 0 calc(-110 * var(--u));
    animation-timing-function: ease-in;
  }

  15.74% {
    opacity: 1;
    translate: 0 calc(8 * var(--u));
    animation-timing-function: ease-in;
  }

  18.03% {
    opacity: 1;
    translate: 0;
    animation-timing-function: ease-in;
  }

  100% {
    opacity: 1;
    translate: 0;
  }
}

@keyframes c-cal-hero-infernus-flare {
  0%, 14.1% {
    filter: var(--hand-shadow) brightness(1);
    animation-timing-function: ease-out;
  }

  16.07% {
    filter: var(--hand-shadow) brightness(1.9);
    animation-timing-function: ease-out;
  }

  21.31% {
    filter: var(--hand-shadow) brightness(1);
    animation-timing-function: ease-out;
  }

  100% {
    filter: var(--hand-shadow) brightness(1);
  }
}

@keyframes c-cal-hero-stasis {
  0%, 11.48% {
    opacity: 0;
    scale: 0.86;
    animation-timing-function: ease-out;
  }

  22.3% {
    opacity: 1;
    scale: 1;
    animation-timing-function: ease-out;
  }

  100% {
    opacity: 1;
    scale: 1;
  }
}

@keyframes c-cal-hero-absolution {
  0%, 16.39% {
    opacity: 0;
    translate: 0 calc(40 * var(--u));
    animation-timing-function: ease-out;
  }

  26.89% {
    opacity: 1;
    translate: 0;
    animation-timing-function: ease-out;
  }

  100% {
    opacity: 1;
    translate: 0;
  }
}

@keyframes c-cal-hero-absolution-block {
  0%, 26.89% {
    opacity: 0;
    translate: 0 calc(-88 * var(--u));
    scale: 0.05;
    animation-timing-function: var(--ease-out);
  }

  28.85% {
    opacity: 1;
    translate: 0 calc(-88 * var(--u));
    scale: 0.05;
    animation-timing-function: var(--ease-out);
  }

  38.69% {
    opacity: 1;
    translate: 0;
    scale: 1.06;
    animation-timing-function: var(--ease-out);
  }

  40.98% {
    opacity: 1;
    translate: 0;
    scale: 1;
    animation-timing-function: var(--ease-out);
  }

  100% {
    opacity: 1;
    translate: 0;
    scale: 1;
  }
}

@keyframes c-cal-hero-revelation {
  0%, 22.95% {
    opacity: 0;
    translate: 0 calc(-46 * var(--u));
    animation-timing-function: ease-in-out;
  }

  26.89% {
    opacity: 0.5;
    translate: 0 calc(-46 * var(--u));
    animation-timing-function: ease-in-out;
  }

  38.69% {
    opacity: 0.5;
    translate: 0;
    animation-timing-function: ease-in-out;
  }

  43.28% {
    opacity: 1;
    translate: 0;
    animation-timing-function: ease-in-out;
  }

  100% {
    opacity: 1;
    translate: 0;
  }
}

@keyframes c-cal-hero-revelation-echo {
  0%, 22.95% {
    opacity: 0;
    translate: 0 calc(46 * var(--u));
    animation-timing-function: ease-in-out;
  }

  26.89% {
    opacity: 0.5;
    translate: 0 calc(46 * var(--u));
    animation-timing-function: ease-in-out;
  }

  38.69% {
    opacity: 0.5;
    translate: 0;
    animation-timing-function: ease-in-out;
  }

  43.28% {
    opacity: 0;
    translate: 0;
    animation-timing-function: ease-in-out;
  }

  100% {
    opacity: 0;
    translate: 0;
  }
}

@keyframes c-cal-hero-execution {
  0%, 65.57% {
    opacity: 0;
    rotate: -80deg;
    animation-timing-function: ease-in;
  }

  68.2% {
    opacity: 1;
    animation-timing-function: ease-out;
  }

  74.75% {
    opacity: 1;
    rotate: 10deg;
    animation-timing-function: ease-out;
  }

  79.34% {
    opacity: 1;
    rotate: 0deg;
    animation-timing-function: ease-out;
  }

  100% {
    opacity: 1;
    rotate: 0deg;
  }
}

@keyframes c-cal-hero-execution-block {
  0%, 69.51% {
    opacity: 0;
    translate: 0 calc(-70 * var(--u));
    animation-timing-function: ease-in;
  }

  76.72% {
    opacity: 1;
    translate: 0 calc(5 * var(--u));
    animation-timing-function: ease-out;
  }

  79.34% {
    opacity: 1;
    translate: 0;
    animation-timing-function: ease-out;
  }

  100% {
    opacity: 1;
    translate: 0;
  }
}

@keyframes c-cal-hero-lock {
  0%, 80.33% {
    border-color: var(--block-edge);
    box-shadow: var(--block-shadow), 0 0 0 rgba(var(--rgb-accent), 0);
    animation-timing-function: ease-in-out;
  }

  86.89% {
    border-color: rgba(var(--rgb-accent), 0.95);
    box-shadow: var(--block-shadow), 0 0 calc(44 * var(--u)) rgba(var(--rgb-accent), 0.6);
    animation-timing-function: ease-in-out;
  }

  100% {
    border-color: var(--block-edge);
    box-shadow: var(--block-shadow), 0 0 0 rgba(var(--rgb-accent), 0);
  }
}

@keyframes c-cal-hero-letters {
  0% {
    opacity: 0;
    translate: 0;
    scale: 1;
    animation-timing-function: linear;
  }

  2.62% {
    opacity: 1;
    animation-timing-function: linear;
  }

  10.16% {
    translate: 0;
    animation-timing-function: ease-out;
  }

  11.48% {
    translate: 0 calc(4 * var(--u));
    animation-timing-function: ease-out;
  }

  13.11% {
    translate: 0 calc(-2 * var(--u));
    animation-timing-function: ease-out;
  }

  14.75%, 27.21% {
    translate: 0;
    animation-timing-function: ease-out;
  }

  28.52% {
    translate: 0 calc(2 * var(--u));
    animation-timing-function: ease-out;
  }

  30.16%, 37.05% {
    translate: 0;
    animation-timing-function: ease-out;
  }

  38.36% {
    translate: 0 calc(2 * var(--u));
    animation-timing-function: ease-out;
  }

  40% {
    translate: 0;
    animation-timing-function: ease-out;
  }

  83.61% {
    translate: 0;
    scale: 1;
    animation-timing-function: var(--ease-in-out);
  }

  94.1% {
    translate: calc(var(--row-shift) * var(--u)) 0;
    scale: var(--row-scale);
  }
}

@keyframes c-cal-hero-row {
  0%, 88.52% {
    translate: 0;
    animation-timing-function: ease-in-out;
  }

  98.36% {
    translate: 0 calc(var(--row-drop) * var(--u));
  }
}

@keyframes c-cal-hero-hands {
  0% {
    opacity: 0;
    animation-timing-function: linear;
  }

  2.62%, 80.33% {
    opacity: 1;
    animation-timing-function: linear;
  }

  88.52% {
    opacity: var(--hands-at-rest);
  }
}

@keyframes c-cal-hero-shade {
  0%, 80.33% {
    opacity: 1;
    animation-timing-function: ease-in-out;
  }

  98.36% {
    opacity: 0;
  }
}

.c-cal-hero__row.c-cal-hero__row--anchor,
.c-cal-hero__row--anchor .c-cal-hero__letters {
  visibility: hidden;
  animation: none;
}

.c-cal-hero[data-away] .c-cal-hero__hands,
.c-cal-hero[data-away] .c-cal-hero__row {
  visibility: hidden;
}

.c-cal-hero__hand.is-crashed {
  filter: var(--cal-crashed-filter);
  transform: var(--cal-crashed-fall);
  transition:
    filter var(--dur-4),
    transform var(--dur-4) var(--ease-out);
}

/* Printed, both ends of the row show, wherever the flight has it. */
@media print {
  .c-cal-hero[data-away] .c-cal-hero__hands,
  .c-cal-hero[data-away] .c-cal-hero__row:not(.c-cal-hero__row--anchor) {
    visibility: visible;
  }
}
</style>
