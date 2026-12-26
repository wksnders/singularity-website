<script setup lang="ts">
/* The parent passes the card's one link through the default slot with class `c-pile__link`, which lays it over the whole pile. */
import { computed, ref, type ComponentPublicInstance } from 'vue';
import BrandMark from '@/components/atoms/BrandMark.vue';
import { FINE_HOVER, useMediaQuery } from '@/composables/useMediaQuery';
import { t } from '@/content';
import { FIGURE_HEIGHT_AT_960, bossFigure, bossPainting, bosses } from '@/data/universe';
import { vHoldIdle } from '@/directives/holdIdle';
import { useInvaderEntrance } from '@/site/invaderEntrance/trigger';
import { asset, pictureSources } from '@/site/links';
import { scaledSizes } from '@/site/pageScale';

defineProps<{
  name: string;
  brand: string | null;
  challenge: string;
  lore: string;
  nameId: string;
}>();

/* Keep in step with the 64em @media below. */
const WIDE_QUERY = '(min-width: 64em)';
const ART_WIDTH = 960;
const PAINTING_HEIGHT_AT_960 = 1344;
const POWER_SIZE = 50;
/* Every painting screen asks for the widest one's size (the eye screens, 620u), so all four share one file. */
const SIZES = {
  painting: '(min-width: 64em) 620px, (min-width: 29.25em) 357px, calc(85.71vw - 34px)',
  figure: '(min-width: 64em) 335px, 214px',
};

const wide = useMediaQuery(WIDE_QUERY);
const fineHover = useMediaQuery(FINE_HOVER);

const picture = (path: string) => ({ src: asset(path), sources: pictureSources(path) });
const cardId = (id: string) => bosses.find((boss) => boss.id === id)?.cardId;
const invaderId = cardId('invader');
const deconstructorId = cardId('deconstructor');
const painting = invaderId ? picture(bossPainting(invaderId, ART_WIDTH)) : null;
const figure = deconstructorId ? picture(bossFigure(deconstructorId, ART_WIDTH)) : null;

/* Single files, not ladders: never pass one to pictureSources. */
const face = asset('/incursions/invader-monitor-face-272.webp');
const crack = asset('/incursions/invader-monitor-crack-1520.webp');
const watcher = asset('/incursions/figure-TI-021X-480.webp');
/* Both are the painting's own size, so they sit on it with the painting's placement. */
const eyesLit = asset('/incursions/invader-eyes-lit-960.webp');
const eyesGlow = asset('/incursions/invader-eyes-glow-960.webp');
const files = {
  '--pile-front': `url(${asset('/incursions/invader-monitor-front-600.webp')})`,
  '--pile-top': `url(${asset('/incursions/invader-monitor-top-400.webp')})`,
  '--pile-side': `url(${asset('/incursions/invader-monitor-side-80.webp')})`,
  '--pile-mist-wide': `url(${asset('/incursions/invader-mist-wide-1380.webp')})`,
  '--pile-mist-stacked': `url(${asset('/incursions/invader-mist-stacked-390.webp')})`,
};

const WATCHERS = ['left', 'foot', 'nook'];

type Shows = 'words' | 'prompter' | 'painting' | 'face' | 'figure' | 'box';

interface Monitor {
  /** Written as `data-monitor`: the entrance and its pose tables find a monitor by this id. */
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  turn?: number;
  small?: boolean;
  shows: Shows;
  /** The painting: drawn `pw` across, its top left corner at (`px`, `py`) inside the glass. */
  pw?: number;
  px?: number;
  py?: number;
  bright?: boolean;
  crack?: boolean;
  /** Left %, top % and width % of the framed area; no width is a dot. */
  lights?: [number, number, number?][];
  /** The cut-out again over the box, lined up with the one on its glass: its box, turn origin, paint order and fade (% of its height). */
  burst?: { x: number; y: number; w: number; ox: number; oy: number; z: number; fadeFrom: number; fadeTo: number };
}

/** Each monitor's front face on the stage, in u; z is paint order inside the stack, higher is nearer. */
const WIDE: Monitor[] = [
  { id: 'words', x: 6, y: 110, w: 470, h: 376, z: 6, shows: 'words' },
  { id: 'prompter', x: 126, y: -8, w: 300, h: 112, z: 5, small: true, shows: 'prompter' },
  { id: 'crown', x: 510, y: -58, w: 404, h: 222, z: 3, turn: -1, shows: 'painting', pw: 440, px: -14, py: -30, crack: true },
  { id: 'throne', x: 492, y: 160, w: 424, h: 236, z: 4, shows: 'painting', pw: 440, px: 4, py: -248 },
  { id: 'eye-tall', x: 444, y: -14, w: 96, h: 170, z: 5, small: true, shows: 'painting', pw: 620, px: -154, py: -160, bright: true },
  { id: 'eye-low', x: 498, y: 396, w: 206, h: 90, z: 8, small: true, shows: 'painting', pw: 620, px: -293, py: -193, bright: true },
  { id: 'face-low', x: 708, y: 396, w: 208, h: 90, z: 8, small: true, shows: 'face' },
  { id: 'box-a', x: 924, y: 386, w: 118, h: 100, z: 7, small: true, shows: 'box', lights: [[26, 26, 34], [68, 58], [32, 70, 22]] },
  {
    id: 'deconstructor',
    x: 912,
    y: 262,
    w: 150,
    h: 126,
    z: 9,
    turn: 3,
    small: true,
    shows: 'figure',
    burst: { x: 829.9, y: 192.9, w: 330, ox: 157.1, oy: 132.1, z: 10, fadeFrom: 39.8, fadeTo: 45.8 },
  },
  { id: 'face-high', x: 926, y: 168, w: 120, h: 96, z: 7, turn: -3, small: true, shows: 'face' },
  { id: 'box-b', x: 1046, y: 410, w: 80, h: 76, z: 6, small: true, shows: 'box', lights: [[17, 26, 34]] },
];

const STACKED: Monitor[] = [
  { id: 'words', x: 0, y: 476, w: 342, h: 330, z: 6, shows: 'words' },
  { id: 'prompter', x: 24, y: -8, w: 214, h: 100, z: 6, small: true, shows: 'prompter' },
  { id: 'crown', x: 24, y: 96, w: 294, h: 176, z: 5, turn: -1, shows: 'painting', pw: 300, px: -6, py: -22, crack: true },
  { id: 'throne', x: 12, y: 266, w: 318, h: 206, z: 6, shows: 'painting', pw: 300, px: 6, py: -192 },
  {
    id: 'deconstructor',
    x: 246,
    y: 0,
    w: 88,
    h: 92,
    z: 7,
    turn: 3,
    small: true,
    shows: 'figure',
    burst: { x: 206.7, y: -30.1, w: 175, ox: 83.3, oy: 76.1, z: 8, fadeFrom: 43.7, fadeTo: 49.7 },
  },
];

const monitors = computed(() =>
  (wide.value ? WIDE : STACKED).map((m) => {
    const turn = `${m.turn ?? 0}deg`;
    return {
      ...m,
      classes: [`c-pile__mon--${m.shows}`, { 'c-pile__mon--small': m.small, 'c-pile__mon--pink': m.shows === 'face' }],
      decorative: m.shows !== 'words' && m.shows !== 'prompter',
      light: m.shows !== 'words' && m.shows !== 'box',
      style: { '--x': m.x, '--y': m.y, '--w': m.w, '--h': m.h, '--z': m.z, '--turn': turn },
      picStyle: { '--pw': m.pw, '--px': m.px, '--py': m.py },
      lamps: (m.lights ?? []).map(([left, top, width]) => ({
        dot: width === undefined,
        style: { left: `${left}%`, top: `${top}%`, width: width === undefined ? undefined : `${width}%` },
      })),
      burstStyle: m.burst && {
        '--x': m.burst.x,
        '--y': m.burst.y,
        '--w': m.burst.w,
        '--ox': m.burst.ox,
        '--oy': m.burst.oy,
        '--z': m.burst.z,
        '--turn': turn,
        '--fade-from': `${m.burst.fadeFrom}%`,
        '--fade-to': `${m.burst.fadeTo}%`,
      },
    };
  }),
);

const root = ref<HTMLElement | null>(null);
let paintingEl: HTMLElement | null = null;
const keepPainting = (el: Element | ComponentPublicInstance | null) => {
  paintingEl = el as HTMLElement | null;
};

useInvaderEntrance(root, () => (root.value && paintingEl ? { root: root.value, painting: paintingEl } : null));

/* Each painting screen centres the glow on the pointer in its own box, so the light reads as one across the screens. */
function followEyes(event: PointerEvent): void {
  if (!fineHover.value) return;
  for (const glow of (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('.c-pile__look')) {
    const box = glow.getBoundingClientRect();
    glow.style.setProperty('--look-x', `${(((event.clientX - box.left) / box.width) * 100).toFixed(1)}%`);
    glow.style.setProperty('--look-y', `${(((event.clientY - box.top) / box.height) * 100).toFixed(1)}%`);
  }
}
</script>

<template>
  <div ref="root" class="c-pile" :style="files" @pointermove="followEyes">
    <div class="c-pile__stage">
      <span v-hold-idle class="c-pile__mist" aria-hidden="true"></span>
      <img
        v-for="spot in WATCHERS"
        :key="spot"
        v-hold-idle
        class="c-pile__watcher"
        :class="`c-pile__watcher--${spot}`"
        :src="watcher"
        alt=""
        width="480"
        height="488"
        loading="lazy"
        decoding="async"
      />

      <div class="c-pile__stack">
        <span class="c-pile__shadow" aria-hidden="true"></span>

        <template v-for="m in monitors" :key="m.id">
          <div class="c-pile__mon" :class="m.classes" :style="m.style" :data-monitor="m.id" :aria-hidden="m.decorative || undefined">
            <i class="c-pile__top"></i>
            <i class="c-pile__side"></i>

            <template v-if="m.shows === 'words'">
              <!-- The name comes before the challenge for anything that reads the page, though it is drawn below it. -->
              <div class="c-pile__chin">
                <h2 :id="nameId" class="c-pile__name">{{ name }}</h2>
                <span class="c-pile__power" aria-hidden="true"><BrandMark :icon="brand" :name="name" :size="POWER_SIZE" /></span>
              </div>
              <div class="c-pile__glass">
                <p v-if="challenge" class="c-pile__challenge">{{ challenge }}</p>
                <p v-hold-idle class="c-pile__prompt" aria-hidden="true">
                  <span class="c-pile__prompt-pointer">{{ t('incursions.encounterPrompt.pointer') }}</span>
                  <span class="c-pile__prompt-touch">{{ t('incursions.encounterPrompt.touch') }}</span>
                  <span class="c-pile__prompt-keys">{{ t('incursions.encounterPrompt.keys') }}</span>
                </p>
              </div>
            </template>

            <div v-else-if="m.shows === 'prompter'" class="c-pile__glass">
              <i class="c-pile__marker"></i>
              <p v-if="lore" class="c-pile__lore">{{ lore }}</p>
            </div>

            <div v-else-if="m.shows === 'box'" class="c-pile__lights">
              <i v-for="(lamp, n) in m.lamps" :key="n" class="c-pile__lamp" :class="{ 'c-pile__lamp--dot': lamp.dot }" :style="lamp.style"></i>
            </div>

            <div v-else class="c-pile__glass" :class="`c-pile__glass--${m.shows}`">
              <picture v-if="m.shows === 'painting' && painting">
                <source v-for="source in painting.sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="scaledSizes(SIZES.painting)" />
                <img
                  :ref="m.id === 'throne' ? keepPainting : undefined"
                  class="c-pile__pic"
                  :class="{ 'c-pile__pic--bright': m.bright }"
                  :style="m.picStyle"
                  :src="painting.src"
                  alt=""
                  :width="ART_WIDTH"
                  :height="PAINTING_HEIGHT_AT_960"
                  loading="lazy"
                  decoding="async"
                />
              </picture>
              <template v-if="m.shows === 'painting'">
                <img v-hold-idle class="c-pile__lit" :style="m.picStyle" :src="eyesLit" alt="" :width="ART_WIDTH" :height="PAINTING_HEIGHT_AT_960" loading="lazy" decoding="async" />
                <img class="c-pile__look" :style="m.picStyle" :src="eyesGlow" alt="" :width="ART_WIDTH" :height="PAINTING_HEIGHT_AT_960" loading="lazy" decoding="async" />
              </template>
              <img v-if="m.crack" class="c-pile__crack" :src="crack" alt="" width="1520" height="748" loading="lazy" decoding="async" />
              <img v-if="m.shows === 'face'" class="c-pile__face" :src="face" alt="" width="272" height="214" loading="lazy" decoding="async" />
              <picture v-if="m.shows === 'figure' && figure">
                <source v-for="source in figure.sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="scaledSizes(SIZES.figure)" />
                <img class="c-pile__figure" :src="figure.src" alt="" :width="ART_WIDTH" :height="FIGURE_HEIGHT_AT_960" loading="lazy" decoding="async" />
              </picture>
            </div>

            <i v-if="m.light" class="c-pile__light"></i>
          </div>

          <picture v-if="m.burstStyle && figure">
            <source v-for="source in figure.sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="scaledSizes(SIZES.figure)" />
            <img class="c-pile__burst" :style="m.burstStyle" :src="figure.src" alt="" :width="ART_WIDTH" :height="FIGURE_HEIGHT_AT_960" loading="lazy" decoding="async" />
          </picture>
        </template>

        <span class="c-pile__veil" aria-hidden="true"></span>
      </div>

      <slot />
    </div>
  </div>
</template>

<style>
/* Every length in the pile is in stage units, `--u`, type included, so the challenge keeps its five lines at every size; stacked is the base, wide the 64em @media. */
.c-pile {
  position: relative;
  width: min(100%, 26rem);
  margin-inline: auto;
  container-type: inline-size;
}

.c-pile img {
  max-width: none;
}

/* Stacked, the band's foot padding is fixed in rem and falls short of the foot watcher and the veil, which reach 78u below the pile. */
.c-pile__stage {
  --u: calc(100cqw / 350);

  position: relative;
  width: calc(350 * var(--u));
  height: calc(818 * var(--u));
  margin-bottom: calc(20 * var(--u));
}

.c-pile__mist {
  position: absolute;
  z-index: 0;
  left: calc(-20 * var(--u));
  top: calc(-60 * var(--u));
  width: calc(100% + 40 * var(--u));
  height: calc(100% + 160 * var(--u));
  background: var(--pile-mist-stacked) center / 100% 100% no-repeat;
  opacity: 0.75;
  pointer-events: none;
  transition: opacity 800ms var(--ease-out);
}

.c-pile__watcher {
  position: absolute;
  z-index: 0;
  height: auto;
  filter: brightness(0.62) saturate(0.9);
  pointer-events: none;
  transition: filter var(--dur-4) var(--ease-out);
}

.c-pile__watcher--left,
.c-pile__watcher--nook {
  display: none;
}

.c-pile__watcher--foot {
  right: calc(14 * var(--u));
  bottom: calc(-70 * var(--u));
  width: calc(120 * var(--u));
  rotate: 18deg;
}

/* One stacking context, so the monitors' z values are its own and the pointer rim follows its outline. */
.c-pile__stack {
  position: absolute;
  inset: 0;
  z-index: 1;
}

.c-pile__shadow {
  position: absolute;
  z-index: 1;
  left: -2%;
  right: -4%;
  bottom: calc(-66 * var(--u));
  height: calc(120 * var(--u));
  background: radial-gradient(50% 50% at 50% 50%, rgba(0, 0, 0, 0.75), transparent 70%);
  pointer-events: none;
}

/* Every mask here is a gradient: the CDN sends no CORS header, so a fetched image as a mask is blocked. */
.c-pile__veil {
  position: absolute;
  z-index: 30;
  left: -8%;
  right: -8%;
  bottom: calc(-78 * var(--u));
  height: calc(270 * var(--u));
  background: var(--pile-mist-wide) 50% 100% / 100% 210% no-repeat;
  opacity: 0.55;
  pointer-events: none;
  mask-image: linear-gradient(transparent, #000 55%);
  -webkit-mask-image: linear-gradient(transparent, #000 55%);
}

/* A box seen from the right and above; the two shears are the pair at which the top and the side meet. */
.c-pile__mon {
  --depth: calc(30 * var(--u));

  position: absolute;
  z-index: var(--z);
  left: calc(var(--x) * var(--u));
  top: calc(var(--y) * var(--u));
  width: calc(var(--w) * var(--u));
  height: calc(var(--h) * var(--u));
  padding: calc(11 * var(--u)) calc(12 * var(--u)) calc(24 * var(--u));
  border-radius: calc(3 * var(--u));
  background: var(--pile-front) center / 100% 100%;
  box-shadow:
    inset 0 0 0 calc(1 * var(--u)) rgba(var(--rgb-invader-casing), 0.55),
    inset 0 calc(2 * var(--u)) 0 rgba(255, 255, 255, 0.28),
    0 calc(18 * var(--u)) calc(22 * var(--u)) rgba(0, 0, 0, 0.6);
  transform: rotate(var(--turn));
}

.c-pile__mon--small {
  --depth: calc(20 * var(--u));

  padding: calc(7 * var(--u)) calc(8 * var(--u)) calc(17 * var(--u));
  border-radius: calc(8 * var(--u));
}

.c-pile__mon--pink {
  box-shadow:
    inset 0 0 0 calc(1 * var(--u)) rgba(var(--rgb-invader-casing), 0.55),
    inset 0 calc(2 * var(--u)) 0 rgba(255, 255, 255, 0.28),
    0 calc(18 * var(--u)) calc(22 * var(--u)) rgba(0, 0, 0, 0.6),
    0 0 calc(36 * var(--u)) rgba(var(--rgb-invader-face-glow), 0.45);
}

.c-pile__top {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 100%;
  height: var(--depth);
  background: var(--pile-top) center / 100% 100%;
  box-shadow: inset 0 0 0 calc(1 * var(--u)) rgba(var(--rgb-invader-casing), 0.45);
  transform-origin: 0 100%;
  transform: skewX(-40deg);
}

.c-pile__side {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 100%;
  width: calc(var(--depth) * 0.84);
  background: var(--pile-side) center / 100% 100%;
  box-shadow: inset 0 0 0 calc(1 * var(--u)) rgba(var(--rgb-invader-casing-side), 0.5);
  transform-origin: 0 0;
  transform: skewY(-50deg);
}

.c-pile__glass {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: calc(4 * var(--u));
  background: var(--color-invader-glass);
  box-shadow:
    0 0 0 calc(2 * var(--u)) rgba(var(--rgb-invader-glass-ring), 0.9),
    0 0 0 calc(3 * var(--u)) rgba(255, 255, 255, 0.18);
}

.c-pile__glass::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(140deg, rgba(255, 255, 255, 0.16), transparent 34%),
    radial-gradient(130% 100% at 50% 50%, transparent 62%, rgba(0, 0, 0, 0.5));
}

.c-pile__light {
  position: absolute;
  right: calc(14 * var(--u));
  bottom: calc(8 * var(--u));
  width: calc(7 * var(--u));
  height: calc(7 * var(--u));
  border-radius: calc(1 * var(--u));
  background: var(--color-invader-light);
  box-shadow: 0 0 calc(8 * var(--u)) var(--color-invader-light);
}

.c-pile__mon--small .c-pile__light {
  right: calc(9 * var(--u));
  bottom: calc(5 * var(--u));
  width: calc(5 * var(--u));
  height: calc(5 * var(--u));
}

/* The painting and its two eye layers share one placement and one push-in origin, so the picture stays continuous across screens. */
.c-pile__pic,
.c-pile__lit,
.c-pile__look {
  position: absolute;
  left: calc(var(--px) * var(--u));
  top: calc(var(--py) * var(--u));
  width: calc(var(--pw) * var(--u));
  height: auto;
  transform-origin: 50% 50%;
  transition: transform 900ms var(--ease-out);
}

/* The eyes are images of their own, screened over the painting: a CSS mask from the CDN would be blocked (no CORS header). */
.c-pile__lit,
.c-pile__look {
  mix-blend-mode: screen;
  opacity: 0;
  pointer-events: none;
}

.c-pile__lit {
  transition:
    opacity var(--dur-4) var(--ease-out),
    transform 900ms var(--ease-out);
}

.c-pile__look {
  mask-image: radial-gradient(circle calc(200 * var(--u)) at var(--look-x, 50%) var(--look-y, 30%), #000, transparent);
  -webkit-mask-image: radial-gradient(circle calc(200 * var(--u)) at var(--look-x, 50%) var(--look-y, 30%), #000, transparent);
  transition:
    opacity var(--dur-3) var(--ease-out),
    transform 900ms var(--ease-out);
}

.c-pile__pic--bright {
  filter: brightness(1.05);
}

.c-pile__crack {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.c-pile__face {
  position: absolute;
  left: 0;
  top: calc(50% - 3 * var(--u));
  width: 100%;
  height: auto;
  transform: translateY(-50%);
}

.c-pile__glass--figure {
  background: var(--color-invader-figure-ground);
}

/* 2.5 glass-widths across, with its 46% / 25% point on the glass's 46% / 25% point. */
.c-pile__figure {
  position: absolute;
  left: 46%;
  top: 25%;
  width: 250%;
  height: auto;
  transform: translate(-46%, -25%);
}

.c-pile__burst {
  position: absolute;
  z-index: var(--z);
  left: calc(var(--x) * var(--u));
  top: calc(var(--y) * var(--u));
  width: calc(var(--w) * var(--u));
  height: auto;
  pointer-events: none;
  filter: drop-shadow(0 calc(8 * var(--u)) calc(10 * var(--u)) rgba(0, 0, 0, 0.55));
  transform-origin: calc(var(--ox) * var(--u)) calc(var(--oy) * var(--u));
  transform: rotate(var(--turn));
  mask-image: linear-gradient(#000 var(--fade-from), transparent var(--fade-to));
  -webkit-mask-image: linear-gradient(#000 var(--fade-from), transparent var(--fade-to));
}

.c-pile__lights {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: calc(4 * var(--u));
  box-shadow:
    0 0 0 calc(2 * var(--u)) rgba(var(--rgb-invader-glass-ring), 0.9),
    0 0 0 calc(3 * var(--u)) rgba(255, 255, 255, 0.18);
}

.c-pile__lamp {
  position: absolute;
  height: calc(6 * var(--u));
  border-radius: calc(3 * var(--u));
  background: var(--color-invader-lamp);
  box-shadow:
    0 0 calc(8 * var(--u)) rgb(var(--rgb-invader-lamp-glow)),
    0 0 calc(18 * var(--u)) rgba(var(--rgb-invader-lamp-glow), 0.7);
}

.c-pile__lamp--dot {
  width: calc(7 * var(--u));
  height: calc(7 * var(--u));
  border-radius: 50%;
}

.c-pile__mon--words {
  padding-bottom: calc(66 * var(--u));
}

.c-pile__mon--words .c-pile__glass,
.c-pile__mon--prompter .c-pile__glass {
  display: flex;
  flex-direction: column;
  background:
    radial-gradient(120% 90% at 30% 20%, rgba(var(--rgb-invader-screen-glow), 0.2), transparent 70%)
    var(--color-invader-screen);
}

.c-pile__mon--words .c-pile__glass {
  padding: calc(18 * var(--u)) calc(22 * var(--u)) 0;
}

.c-pile__mon--words .c-pile__glass::before,
.c-pile__mon--prompter .c-pile__glass::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  background: repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.24) 0 calc(1 * var(--u)), transparent calc(1 * var(--u)) calc(3 * var(--u)));
}

/* Five lines in both arrangements: a longer challenge or another locale needs a smaller size here, never a clip. */
.c-pile__challenge {
  font-family: var(--font-body);
  font-size: calc(19.5 * var(--u));
  font-weight: 500;
  line-height: 1.46;
  letter-spacing: 0.012em;
  text-wrap: wrap;
  color: var(--color-invader-type);
  text-shadow: 0 0 calc(10 * var(--u)) rgba(var(--rgb-invader-type-glow), 0.6);
}

.c-pile__prompt {
  margin-top: auto;
  padding-bottom: calc(16 * var(--u));
  font-family: var(--font-body);
  font-size: calc(17.5 * var(--u));
  font-weight: 500;
  line-height: 1.4;
  white-space: nowrap;
  color: var(--color-invader-type);
  text-shadow: 0 0 calc(10 * var(--u)) rgba(var(--rgb-invader-type-glow), 0.6);
}

.c-pile__prompt::before {
  content: '> ';
}

.c-pile__prompt::after {
  content: '';
  display: inline-block;
  width: 0.6em;
  height: 1.05em;
  margin-left: 0.4em;
  vertical-align: -0.16em;
  background: var(--color-invader-type);
  box-shadow: 0 0 calc(10 * var(--u)) rgba(var(--rgb-invader-type-glow), 0.7);
}

.c-pile__prompt-pointer,
.c-pile__prompt-keys {
  display: none;
}

.c-pile__chin {
  position: absolute;
  left: calc(20 * var(--u));
  right: calc(16 * var(--u));
  bottom: calc(10 * var(--u));
  height: calc(46 * var(--u));
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.c-pile__name {
  font-family: var(--font-display);
  font-size: calc(32 * var(--u));
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(var(--rgb-invader-name), 0.92);
  text-shadow:
    0 calc(1.5 * var(--u)) 0 rgba(255, 255, 255, 0.5),
    0 calc(-1 * var(--u)) 0 rgba(var(--rgb-invader-name-shade), 0.35);
}

.c-pile__power {
  flex: none;
  width: calc(42 * var(--u));
  height: calc(42 * var(--u));
  border-radius: 50%;
  box-shadow:
    0 0 0 calc(3 * var(--u)) var(--color-invader-power-ring),
    0 0 0 calc(4.5 * var(--u)) rgba(255, 255, 255, 0.35),
    0 0 calc(18 * var(--u)) rgba(var(--rgb-invader-light), 0.95),
    inset 0 0 0 calc(1 * var(--u)) rgba(0, 0, 0, 0.4);
}

/* BrandMark writes its size inline in px; the button is sized in stage units. */
.c-pile__power .c-mark {
  width: 100% !important;
  height: 100% !important;
  border-radius: 50%;
}

.c-pile__mon--prompter .c-pile__glass {
  padding: 0 calc(12 * var(--u)) 0 calc(24 * var(--u));
}

.c-pile__lore {
  max-height: 4.65em;
  margin-top: calc(12 * var(--u));
  overflow: hidden;
  font-family: var(--font-body);
  font-size: calc(15.5 * var(--u));
  font-weight: 500;
  line-height: 1.55;
  text-wrap: wrap;
  color: var(--color-invader-type);
  text-shadow: 0 0 calc(9 * var(--u)) rgba(var(--rgb-invader-type-glow), 0.55);
  mask-image: linear-gradient(#000 58%, transparent 98%);
  -webkit-mask-image: linear-gradient(#000 58%, transparent 98%);
}

.c-pile__marker {
  position: absolute;
  z-index: 3;
  left: calc(9 * var(--u));
  top: calc(20 * var(--u));
  border: calc(6 * var(--u)) solid transparent;
  border-left: calc(8 * var(--u)) solid var(--color-invader-marker);
  filter: drop-shadow(0 0 calc(5 * var(--u)) rgb(var(--rgb-invader-lamp-glow)));
}

/* The pile's bounding box, not the slot's: the pile stands outside its slot. */
.c-pile__link {
  position: absolute;
  z-index: 40;
  left: calc(-4 * var(--u));
  top: calc(-34 * var(--u));
  width: calc(366 * var(--u));
  height: calc(846 * var(--u));
}

/* Keep in step with WIDE_QUERY. */
@media (min-width: 64em) {
  .c-pile {
    width: auto;
    margin-inline: 0;
  }

  /* The pile reaches 63u past the column, to 1143u; the second term stops it at the page gutter, since the column's left edge is (100vw - 100cqw) / 2. */
  .c-pile__stage {
    --u: min(calc(100cqw / 1080), calc((50vw + 50cqw - var(--gutter)) / 1143));

    width: calc(1080 * var(--u));
    height: calc(470 * var(--u));
    margin-bottom: 0;
  }

  .c-pile__mist {
    left: calc(-150 * var(--u));
    top: calc(-150 * var(--u));
    width: calc(100% + 300 * var(--u));
    height: calc(100% + 300 * var(--u));
    background-image: var(--pile-mist-wide);
  }

  .c-pile__watcher--left {
    display: block;
    left: calc(-84 * var(--u));
    top: 26%;
    width: calc(138 * var(--u));
    rotate: -24deg;
  }

  .c-pile__watcher--foot {
    right: calc(-50 * var(--u));
  }

  .c-pile__watcher--nook {
    display: block;
    right: calc(26 * var(--u));
    top: 14.5%;
    width: calc(112 * var(--u));
    rotate: -58deg;
  }

  .c-pile__mon--words {
    padding-bottom: calc(78 * var(--u));
  }

  .c-pile__challenge {
    font-size: calc(25.5 * var(--u));
  }

  .c-pile__prompt {
    font-size: calc(20 * var(--u));
  }

  .c-pile__chin {
    right: calc(50 * var(--u));
    bottom: calc(11 * var(--u));
    height: calc(56 * var(--u));
  }

  .c-pile__name {
    font-size: calc(40 * var(--u));
  }

  .c-pile__power {
    width: calc(50 * var(--u));
    height: calc(50 * var(--u));
  }

  .c-pile__mon--prompter .c-pile__glass {
    padding: 0 calc(18 * var(--u)) 0 calc(30 * var(--u));
  }

  .c-pile__marker {
    left: calc(12 * var(--u));
    top: calc(23 * var(--u));
  }

  .c-pile__link {
    top: calc(-100 * var(--u));
    width: calc(1150 * var(--u));
    height: calc(596 * var(--u));
  }
}

@media (prefers-reduced-motion: no-preference) {
  .c-pile__mist {
    animation: c-pile-drift 18s ease-in-out infinite alternate;
    animation-play-state: var(--play-idle);
  }

  .c-pile__watcher {
    animation: c-pile-watch 7s ease-in-out infinite;
    animation-play-state: var(--play-idle);
  }

  .c-pile__prompt::after {
    animation: c-pile-blink 1.1s steps(1) infinite;
    animation-play-state: var(--play-idle);
  }

  .c-pile__lit {
    animation: c-pile-breathe 7s ease-in-out infinite;
    animation-play-state: var(--play-idle);
  }
}

@keyframes c-pile-breathe {
  0%,
  60%,
  100% {
    opacity: 0;
  }

  78% {
    opacity: 0.42;
  }
}

@keyframes c-pile-drift {
  from {
    transform: translateX(calc(-10 * var(--u)));
  }

  to {
    transform: translateX(calc(12 * var(--u)));
  }
}

@keyframes c-pile-watch {
  0%,
  60%,
  100% {
    filter: brightness(0.62) saturate(0.9);
  }

  78% {
    filter: brightness(0.95) saturate(1.1);
  }
}

@keyframes c-pile-blink {
  50% {
    opacity: 0;
  }
}

/* FINE_HOVER: keep in step. */
@media (hover: hover) and (pointer: fine) {
  .c-pile__prompt-pointer {
    display: inline;
  }

  .c-pile__prompt-touch {
    display: none;
  }

  .c-pile:hover .c-pile__stack {
    filter: drop-shadow(0 0 calc(1 * var(--u)) rgba(var(--rgb-invader-edge), 0.9)) drop-shadow(0 calc(24 * var(--u)) calc(60 * var(--u)) rgba(0, 0, 0, 0.6));
  }

  .c-pile:hover .c-pile__lit {
    opacity: 0.85;
    animation: none;
  }

  .c-pile:hover .c-pile__look {
    opacity: 1;
  }

  .c-pile:hover .c-pile__watcher {
    filter: brightness(1.35) saturate(1.25);
    animation: none;
  }

  .c-pile:hover .c-pile__mist {
    opacity: 0.95;
  }
}

@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  .c-pile:hover :is(.c-pile__pic, .c-pile__lit, .c-pile__look) {
    transform: scale(1.06);
  }
}

/* Separate rules from the pointer ones: a browser without :has() would drop a whole selector list that contained it. The glow follows a pointer, so the keyboard look leaves it out. */
.c-pile:has(.c-pile__link:focus-visible) .c-pile__stack {
  filter: drop-shadow(0 0 calc(1 * var(--u)) rgba(var(--rgb-invader-edge), 0.9)) drop-shadow(0 calc(24 * var(--u)) calc(60 * var(--u)) rgba(0, 0, 0, 0.6));
}

.c-pile:has(.c-pile__link:focus-visible) .c-pile__lit {
  opacity: 0.85;
  animation: none;
}

.c-pile:has(.c-pile__link:focus-visible) .c-pile__watcher {
  filter: brightness(1.35) saturate(1.25);
  animation: none;
}

.c-pile:has(.c-pile__link:focus-visible) .c-pile__mist {
  opacity: 0.95;
}

.c-pile:has(.c-pile__link:focus-visible) .c-pile__prompt-keys {
  display: inline;
}

.c-pile:has(.c-pile__link:focus-visible) :is(.c-pile__prompt-pointer, .c-pile__prompt-touch) {
  display: none;
}

@media (prefers-reduced-motion: no-preference) {
  .c-pile:has(.c-pile__link:focus-visible) :is(.c-pile__pic, .c-pile__lit, .c-pile__look) {
    transform: scale(1.06);
  }
}
</style>
