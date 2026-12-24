<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, type ComponentPublicInstance } from 'vue';
import BrandMark from '@/components/atoms/BrandMark.vue';
import { BOSS_PAINTING_HEIGHT_AT_960, FIGURE_HEIGHT_AT_960, bossFigure, bossPainting, bosses } from '@/data/universe';
import { useScrollFrame } from '@/composables/useScrollFrame';
import { prefersReducedMotion } from '@/composables/useMediaQuery';
import { heroShadeAt } from '@/site/invaderScroll';
import { heroBoxes, heroOnStage } from '@/site/invaderEntrance/state';
import { asset, pictureSources } from '@/site/links';

defineProps<{ title: string; mark: string | null; lede: string; facts: string[] }>();

const ART_WIDTH = 960;
const SIZES = {
  painting: '(min-width: 45em) 70vw, 100vw',
  figure: '(max-width: 44.99em) 1px, min(53vh, 28rem)',
};

/* Invader's entrance lands its three on these in this order (site/invaderEntrance/state.ts). */
const FIGURES = ['back-left', 'back-right', 'front'];

const picture = (path: string) => ({ src: asset(path), sources: pictureSources(path) });
const cardId = (id: string) => bosses.find((boss) => boss.id === id)?.cardId;
const invaderId = cardId('invader');
const deconstructorId = cardId('deconstructor');
const painting = invaderId ? picture(bossPainting(invaderId, ART_WIDTH)) : null;
const figure = deconstructorId ? picture(bossFigure(deconstructorId, ART_WIDTH)) : null;

const root = ref<HTMLElement | null>(null);
const scene = ref<HTMLElement | null>(null);
const crowd = ref<HTMLElement | null>(null);
const figureImgs: (HTMLImageElement | null)[] = [];
const keepFigure = (i: number) => (el: Element | ComponentPublicInstance | null) => {
  figureImgs[i] = el as HTMLImageElement | null;
};

const shade = ref<HTMLElement | null>(null);
let slid = 0;

/* Must stay its parent's first child: its distance from the parent's top is how far the page has slid over it. */
useScrollFrame(() => [root.value], () => {
  const el = root.value;
  if (!el?.parentElement || !shade.value) return;
  const box = el.getBoundingClientRect();
  slid = Math.max(0, box.top - el.parentElement.getBoundingClientRect().top);
  el.style.setProperty('--hero-height', `${box.height}px`);
  el.style.opacity = slid >= box.height ? '0' : '';
  shade.value.style.opacity = prefersReducedMotion() ? '0' : heroShadeAt(slid, box.height).toFixed(3);
});

/** The keyboard can reach a link the page has slid over; a press must not scroll out from under itself. */
function uncover(event: FocusEvent) {
  if (slid > 0 && event.target instanceof Element && event.target.matches(':focus-visible')) root.value?.parentElement?.scrollIntoView();
}

onMounted(() => {
  const el = root.value;
  if (!el || !scene.value) return;
  heroBoxes.value = { root: el, scene: scene.value, figures: figureImgs.filter((img): img is HTMLImageElement => img !== null), crowd: crowd.value };
});

onBeforeUnmount(() => {
  if (heroBoxes.value?.root === root.value) heroBoxes.value = null;
});
</script>

<template>
  <section ref="root" class="c-inv-hero" :class="{ 'c-inv-hero--staged': heroOnStage }" @focusin="uncover">
    <picture v-if="painting" ref="scene" class="c-inv-hero__scene">
      <source v-for="source in painting.sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="SIZES.painting" />
      <img :src="painting.src" alt="" :width="ART_WIDTH" :height="BOSS_PAINTING_HEIGHT_AT_960" fetchpriority="high" decoding="async" />
    </picture>

    <div v-if="figure" class="c-inv-hero__horde" aria-hidden="true">
      <div ref="crowd" class="c-inv-hero__crowd">
        <picture v-for="(place, i) in FIGURES" :key="place" class="c-inv-hero__figure" :class="`c-inv-hero__figure--${place}`">
          <source v-for="source in figure.sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="SIZES.figure" />
          <img :ref="keepFigure(i)" :src="figure.src" alt="" :width="ART_WIDTH" :height="FIGURE_HEIGHT_AT_960" decoding="async" />
        </picture>
      </div>
    </div>

    <div class="c-inv-hero__copy l-wrap">
      <slot />
      <h1 class="c-inv-hero__title">
        <BrandMark :icon="mark" :name="title" :size="44" />
        {{ title }}
      </h1>
      <p class="c-inv-hero__lede">{{ lede }}</p>
      <p class="c-inv-hero__facts">
        <span v-for="fact in facts" :key="fact">{{ fact }}</span>
      </p>
    </div>

    <div ref="shade" class="c-inv-hero__shade" aria-hidden="true"></div>
  </section>
</template>

<style>
.c-inv-hero {
  --edge: max(var(--gutter), (100% - var(--width-content)) / 2 + var(--gutter));
  --copy-width: 31rem;
  --copy-clearance: 2rem;
  --copy-right: calc(var(--edge) + var(--copy-width));
  /* The mask's solid-edge base, as a fraction of its width: change it with the mask. */
  --scene-frontier: 0.36;
  /* The mask's leftmost solid point, as a fraction of its width: change it with the mask. */
  --scene-solid-from: 0.28;
  --scene-left: clamp(30%, (var(--copy-right) + var(--copy-clearance) - var(--scene-solid-from) * 100%) / (1 - var(--scene-solid-from)), 70%);
  --scene-edge: calc(var(--scene-left) + var(--scene-frontier) * (100% - var(--scene-left)));
  --scene-x: 50%;
  --scene-y: 25%;
  --layer-scene: var(--z-raised);
  --layer-horde: calc(var(--z-raised) + 1);
  --layer-scrim: calc(var(--z-raised) + 2);
  --layer-copy: calc(var(--z-raised) + 3);
  --layer-shade: calc(var(--z-raised) + 4);

  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: grid;
  grid-template-rows: minmax(calc(var(--nav-height) + 6rem), 1fr) auto;
  min-height: min(100svh, 52rem);
}

.c-inv-hero::before,
.c-inv-hero::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.c-inv-hero::before {
  z-index: var(--layer-scrim);
  bottom: auto;
  height: 8rem;
  background: linear-gradient(to bottom, rgba(var(--rgb-bg), 0.85), rgba(var(--rgb-bg), 0.5) 55%, transparent);
}

.c-inv-hero::after {
  z-index: var(--layer-horde);
  background: linear-gradient(to top, var(--color-bg), transparent 14%);
}

/* Bundled, not on the CDN: CSS masks need a CORS header, which the CDN does not send. */
.c-inv-hero__scene {
  position: absolute;
  inset: 0 0 0 var(--scene-left);
  z-index: var(--layer-scene);
  -webkit-mask: url('@/assets/masks/pixel-edge-left.svg') 0 0 / 100% 100%;
  mask: url('@/assets/masks/pixel-edge-left.svg') 0 0 / 100% 100%;
}

/* `visibility`, not `display`: the entrance measures them while hidden. */
.c-inv-hero--staged :is(.c-inv-hero__scene, .c-inv-hero__horde) {
  visibility: hidden;
}

.c-inv-hero__scene img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: var(--scene-x) var(--scene-y);
}

/* --edge again in its own width's units, so --start below is the same length in the crowd and in the figures it holds. */
.c-inv-hero__horde {
  --edge: max(var(--gutter), (100cqw - var(--width-content)) / 2 + var(--gutter));

  grid-row: 1;
  grid-column: 1;
  position: relative;
  z-index: var(--layer-horde);
  container-type: inline-size;
}

.c-inv-hero__crowd {
  --start: max(-8rem, var(--edge) - 20rem);

  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--start);
  width: calc(var(--scene-edge) - 2rem - var(--start));
  -webkit-mask: linear-gradient(to bottom, #000 86%, transparent);
  mask: linear-gradient(to bottom, #000 86%, transparent);
}

.c-inv-hero__figure img {
  position: absolute;
  width: auto;
  max-width: none;
}

.c-inv-hero__figure--back-left img,
.c-inv-hero__figure--back-right img {
  filter: drop-shadow(0 0.8rem 1.2rem rgba(var(--rgb-bg), 0.6));
  -webkit-mask: linear-gradient(to bottom, #000 42%, rgba(0, 0, 0, 0.55) 56%, transparent 78%);
  mask: linear-gradient(to bottom, #000 42%, rgba(0, 0, 0, 0.55) 56%, transparent 78%);
}

/* --start goes below 0 on narrower screens, where 5rem alone would put this one past the window's left edge. */
.c-inv-hero__figure--back-left img {
  left: max(5rem, -1 * var(--start));
  top: 2%;
  height: 80%;
  transform: scaleX(-1);
}

.c-inv-hero__figure--back-right img {
  left: 72%;
  top: 0;
  height: 82%;
  transform: translateX(-50%);
}

.c-inv-hero__figure--front img {
  left: 50%;
  top: 20%;
  height: 103%;
  transform: translateX(-50%);
  filter: drop-shadow(0 0 1.6rem rgba(var(--rgb-threat), 0.35)) drop-shadow(-0.6rem 1rem 1.4rem rgba(var(--rgb-bg), 0.75));
}

.c-inv-hero__copy {
  grid-row: 2;
  grid-column: 1;
  position: relative;
  z-index: var(--layer-copy);
  padding-bottom: 5rem;
}

.c-inv-hero__copy > * {
  max-width: var(--copy-width);
}

.c-inv-hero__title {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  margin-top: var(--space-4);
  font-size: clamp(2.1rem, 6.72vw, 4.2rem);
}

.c-inv-hero__lede {
  margin-top: var(--space-4);
  font-size: var(--size-body-l);
  color: var(--color-ink-muted);
}

.c-inv-hero__facts {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-5);
  margin-top: var(--space-5);
  font-family: var(--font-label);
  font-weight: 500;
  font-size: var(--size-s);
  color: var(--color-ink-soft);
}

.c-inv-hero__shade {
  position: absolute;
  inset: 0;
  z-index: var(--layer-shade);
  background: var(--color-bg);
  opacity: 0;
  pointer-events: none;
}

/* Taller than the window, it sticks once its foot is in view. */
@media (min-height: 35em) {
  .c-inv-hero {
    position: sticky;
    top: min(0px, 100svh - var(--hero-height, 100svh));
  }
}

@media (max-width: 44.99em) {
  .c-inv-hero {
    display: block;
    min-height: 0;
  }

  .c-inv-hero::before,
  .c-inv-hero::after,
  .c-inv-hero__horde {
    display: none;
  }

  .c-inv-hero__scene {
    position: relative;
    inset: auto;
    display: block;
    height: 28rem;
    -webkit-mask: url('@/assets/masks/pixel-edge-down.svg') 0 0 / 100% 100%;
    mask: url('@/assets/masks/pixel-edge-down.svg') 0 0 / 100% 100%;
  }

  .c-inv-hero__copy {
    margin-top: -2rem;
    padding-bottom: 3rem;
  }
}
</style>
