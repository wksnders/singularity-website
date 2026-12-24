<script setup lang="ts">
/* Each card is one link: an empty overlay named by its label and the encounter, so its box need not be the card's (Invader's is its whole pile). */
import { computed, ref, useId } from 'vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import BrandMark from '@/components/atoms/BrandMark.vue';
import InvaderPile from '@/components/organisms/InvaderPile.vue';
import { FINE_HOVER, useMediaQuery } from '@/composables/useMediaQuery';
import { t } from '@/content';
import { bossGroups, bossPainting, bosses, calebrenaHeroArt, type HandKey } from '@/data/universe';
import { asset, pictureSources, to } from '@/site/links';
import { scaledSizes } from '@/site/pageScale';
import { patternUrl } from '@/site/patterns';

interface Encounter {
  id: string;
  name: string;
  brand: string | null;
  challenge: string;
  lore: string;
}

const props = defineProps<{ encounters: Encounter[] }>();

/* Keep in step with the 64em @media below. */
const WIDE_QUERY = '(min-width: 64em)';
const MARK_SIZE = { name: 54, pathsWide: 56, pathsStacked: 46, badge: 84 };
/* What each painting is drawn at once `cover` has scaled it, which is wider than its box. */
const SIZES = {
  legend: '(min-width: 64em) 330px, max(190px, 32vw)',
  builder: '(min-width: 64em) 272px, 43vw',
  hand: '(min-width: 64em) 190px, 31vw',
};
const ART_WIDTH = 960;
const PATHS_PAINTING_HEIGHT_AT_960 = 1176;
const NAME_JOINER = ' of ';

const picture = (path: string) => ({ src: asset(path), sources: pictureSources(path) });
const cssUrl = (url: string | null) => `url(${url})`;

const wide = useMediaQuery(WIDE_QUERY);
const fineHover = useMediaQuery(FINE_HOVER);
const idPrefix = useId();

/* Single files, not ladders: never pass one to pictureSources. */
const ground = {
  '--enc-feature': cssUrl(patternUrl('incursions-feature')),
  '--enc-texture': cssUrl(patternUrl('incursions-texture')),
  '--enc-spine': cssUrl(asset('/incursions/spine-280.webp')),
  '--enc-spine-across': cssUrl(asset('/incursions/spine-h-1394.webp')),
};

/* Paths of Terminus draws its mark where "of" stands; the word stays in the heading, hidden, for anything that reads it aloud. */
function nameAroundMark(name: string) {
  const at = name.indexOf(NAME_JOINER);
  return at < 0 ? null : { before: name.slice(0, at), after: name.slice(at + NAME_JOINER.length) };
}

const cards = computed(() =>
  props.encounters.map((encounter) => ({
    ...encounter,
    nameId: `${idPrefix}-${encounter.id}-name`,
    wayId: `${idPrefix}-${encounter.id}-way`,
    around: encounter.id === 'paths-of-terminus' ? nameAroundMark(encounter.name) : null,
  })),
);

const legends = (bossGroups.find((group) => group.encounterId === 'paths-of-terminus')?.bossIds ?? [])
  .flatMap((id) => bosses.filter((boss) => boss.id === id))
  .map((boss) => ({ id: boss.id, name: boss.name, epithet: boss.epithet, ...picture(bossPainting(boss.cardId, ART_WIDTH)) }));
const legendSides = [
  { side: 'before', legends: legends.slice(0, 2) },
  { side: 'after', legends: legends.slice(2) },
];

const hoveredLegend = ref<string | null>(null);
const hoveredSide = ref<string | null>(null);

/* The link overlay takes the pointer, so the legend under it is found by hit test; clip-path is honoured, so slants pick correctly. */
function followLegends(event: PointerEvent): void {
  if (!fineHover.value) return;
  const under = document
    .elementsFromPoint(event.clientX, event.clientY)
    .find((node): node is HTMLElement => node instanceof HTMLElement && Boolean(node.dataset.legend));
  hoveredLegend.value = under?.dataset.legend ?? null;
  hoveredSide.value = under?.dataset.side ?? null;
}

function leaveLegends(): void {
  hoveredLegend.value = null;
  hoveredSide.value = null;
}

/* Wide, only the hovered legend's own side dims; stacked, all four are one strip. */
const legendState = (id: string, side: string) => ({
  'is-hovered': hoveredLegend.value === id,
  'is-dimmed': hoveredLegend.value !== null && hoveredLegend.value !== id && (!wide.value || hoveredSide.value === side),
});

const builder = calebrenaHeroArt.painting?.src
  ? { ...picture(calebrenaHeroArt.painting.src), height: calebrenaHeroArt.painting.height }
  : null;

/** Stage px: its width, its height in each arrangement, and where the Hands move away from on hover. */
const STAGE = { width: 628, height: { wide: 440, stacked: 520 }, pullFromX: 314, pullFromShareOfHeight: 0.57 };
/* Back Hands paint under the window and front ones over it, each layer in table order, and a Hand marked overSpine paints over the spine as well. */
const LAYER = { back: 1, window: 20, front: 21, spine: 40, overSpine: 41 };

interface HandPlace {
  key: HandKey;
  x: number;
  y: number;
  width: number;
  turn: number;
  front: boolean;
  /** Mirrored left to right; the turn applies after the mirror. */
  flip?: boolean;
  overSpine?: boolean;
  /** Below 26em in place of `y`, to tuck a Hand's cut wrist behind the brand badge; from there to 48em `.is-tucked` places it from the badge, which keeps its size as the stage scales. */
  phoneY?: number;
}

// TODO: these places are provisional and will be reworked.
/** Each Hand's centre, drawn width and turn on the stage, in paint order. */
const HANDS_WIDE: HandPlace[] = [
  { key: 'TI-073X', x: 319.3, y: 23.9, width: 187.3, turn: 3, front: false },
  { key: 'TI-072X', x: 178.8, y: 73.6, width: 129.2, turn: -18, front: false },
  { key: 'TI-070X', x: 457, y: 53.3, width: 146.3, turn: 14, front: true },
  { key: 'TI-069X', x: 91.1, y: 158.2, width: 182, turn: -44, front: false },
  { key: 'TI-071X', x: 93.8, y: 306.8, width: 179, turn: -30, front: true, flip: true },
  { key: 'TI-074X', x: 544.5, y: 149.5, width: 163.9, turn: 5, front: true, flip: true },
  { key: 'TI-076X', x: 566.9, y: 313.1, width: 187.9, turn: 16, front: true },
  { key: 'TI-075X', x: 155.9, y: 431.2, width: 161.7, turn: -16, front: true },
  { key: 'TI-077X', x: 493.3, y: 439.7, width: 142.4, turn: 22, front: true },
];

/** The lower left corner stays empty for the brand mark. */
const HANDS_STACKED: HandPlace[] = [
  { key: 'TI-077X', x: 74.6, y: 76.1, width: 126, turn: -12, front: false },
  { key: 'TI-072X', x: 189, y: 53.6, width: 125.1, turn: -14, front: false },
  { key: 'TI-073X', x: 319.3, y: 61.9, width: 189.5, turn: 2, front: false },
  { key: 'TI-070X', x: 488.7, y: 69.3, width: 151, turn: 14, front: true },
  { key: 'TI-069X', x: 77.1, y: 220.1, width: 186.1, turn: -44, front: false },
  { key: 'TI-075X', x: 91.7, y: 364.8, width: 171.5, turn: -14, front: true, phoneY: 392 },
  { key: 'TI-074X', x: 562.5, y: 221.5, width: 161.7, turn: 5, front: true, flip: true },
  { key: 'TI-076X', x: 574.9, y: 379.1, width: 183.6, turn: 16, front: true },
  { key: 'TI-071X', x: 550.1, y: 509.5, width: 183, turn: -30, front: true, flip: true, overSpine: true },
];

function placeVars(arrangement: 'wide' | 'stacked', table: HandPlace[], key: HandKey) {
  const index = table.findIndex((place) => place.key === key);
  const place = table[index];
  if (!place) return null;
  const dx = place.x - STAGE.pullFromX;
  const dy = place.y - STAGE.height[arrangement] * STAGE.pullFromShareOfHeight;
  const distance = Math.hypot(dx, dy) || 1;
  return {
    [`--${arrangement}-x`]: place.x,
    [`--${arrangement}-y`]: place.y,
    ...(place.phoneY === undefined ? {} : { [`--${arrangement}-phone-y`]: place.phoneY }),
    [`--${arrangement}-width`]: place.width,
    [`--${arrangement}-turn`]: `${place.turn}deg`,
    [`--${arrangement}-flip`]: place.flip ? -1 : 1,
    [`--${arrangement}-pull-x`]: (dx / distance).toFixed(3),
    [`--${arrangement}-pull-y`]: (dy / distance).toFixed(3),
    [`--${arrangement}-z`]: place.overSpine ? LAYER.overSpine : (place.front ? LAYER.front : LAYER.back) + index,
  };
}

const hands = calebrenaHeroArt.hands.flatMap(({ painting: key, src, height }) => {
  const placedWide = placeVars('wide', HANDS_WIDE, key);
  const placedStacked = placeVars('stacked', HANDS_STACKED, key);
  return placedWide && placedStacked ? [{ key, height, tucked: '--stacked-phone-y' in placedStacked, ...picture(src), style: { ...placedWide, ...placedStacked } }] : [];
});

const stageVars = {
  '--stage-w': STAGE.width,
  '--stage-h-wide': STAGE.height.wide,
  '--stage-h-stacked': STAGE.height.stacked,
  '--window-z': LAYER.window,
  '--spine-z': LAYER.spine,
};

const POINTER: Record<string, { move: (event: PointerEvent) => void; leave?: () => void }> = {
  'paths-of-terminus': { move: followLegends, leave: leaveLegends },
};
</script>

<template>
  <div class="c-enc" :style="ground">
    <div class="l-wrap c-enc__list">
      <article
        v-for="encounter in cards"
        :id="encounter.id"
        :key="encounter.id"
        tabindex="-1"
        class="c-enc__slot"
        :class="`c-enc__slot--${encounter.id}`"
        @pointermove="POINTER[encounter.id]?.move($event)"
        @pointerleave="POINTER[encounter.id]?.leave?.()"
      >
        <InvaderPile
          v-if="encounter.id === 'invader'"
          :name="encounter.name"
          :brand="encounter.brand"
          :challenge="encounter.challenge"
          :lore="encounter.lore"
          :name-id="encounter.nameId"
        >
          <BaseLink class="c-pile__link" :to="to('incursion', { aiId: encounter.id })" :aria-labelledby="`${encounter.wayId} ${encounter.nameId}`" />
          <span :id="encounter.wayId" class="l-sr-only">{{ t('incursions.encounterMore') }}</span>
        </InvaderPile>

        <template v-else>
          <div class="c-enc__card">
            <div class="c-enc__words">
              <h2 v-if="encounter.around" :id="encounter.nameId" class="c-enc__name c-enc__name--around">
                {{ encounter.around.before }}<BrandMark
                  class="c-enc__mark"
                  :icon="encounter.brand"
                  :name="encounter.name"
                  :size="wide ? MARK_SIZE.pathsWide : MARK_SIZE.pathsStacked"
                /><span class="l-sr-only">{{ NAME_JOINER }}</span>{{ encounter.around.after }}
              </h2>
              <template v-else>
                <BrandMark class="c-enc__badge" :icon="encounter.brand" :name="encounter.name" :size="MARK_SIZE.badge" />
                <h2 :id="encounter.nameId" class="c-enc__name">
                  <BrandMark class="c-enc__mark" :icon="encounter.brand" :name="encounter.name" :size="MARK_SIZE.name" />{{ encounter.name }}
                </h2>
              </template>
              <p v-if="encounter.challenge" class="c-enc__challenge">{{ encounter.challenge }}</p>
              <p v-if="encounter.lore" class="c-enc__lore">{{ encounter.lore }}</p>
              <p class="c-enc__way">
                <span :id="encounter.wayId">{{ t('incursions.encounterMore') }}</span>
                <span class="c-enc__go" aria-hidden="true"><span class="c-enc__arrow">→</span></span>
              </p>
            </div>

            <template v-if="encounter.id === 'paths-of-terminus'">
              <div class="c-enc__legends">
                <div class="c-enc__strip">
                  <div v-for="group in legendSides" :key="group.side" class="c-enc__side" :class="`c-enc__side--${group.side}`">
                    <div class="c-enc__row">
                      <div
                        v-for="legend in group.legends"
                        :key="legend.id"
                        class="c-enc__legend"
                        :class="legendState(legend.id, group.side)"
                        :data-legend="legend.id"
                        :data-side="group.side"
                      >
                        <picture>
                          <source v-for="source in legend.sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="scaledSizes(SIZES.legend)" />
                          <img :src="legend.src" alt="" :width="ART_WIDTH" :height="PATHS_PAINTING_HEIGHT_AT_960" loading="lazy" decoding="async" />
                        </picture>
                        <span class="c-enc__who">
                          <span class="c-enc__who-name">{{ legend.name }}</span>
                          <span class="c-enc__who-epithet">{{ legend.epithet }}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <span class="c-enc__spine c-enc__spine--before" aria-hidden="true"></span>
              <span class="c-enc__spine c-enc__spine--after" aria-hidden="true"></span>
            </template>

            <div v-else-if="encounter.id === 'calebrena'" class="c-enc__art" :style="stageVars">
              <span class="c-enc__spine" aria-hidden="true"></span>
              <div class="c-enc__stage">
                <picture v-if="builder" class="c-enc__window">
                  <source v-for="source in builder.sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="scaledSizes(SIZES.builder)" />
                  <img :src="builder.src" alt="" :width="ART_WIDTH" :height="builder.height" loading="lazy" decoding="async" />
                </picture>
                <picture v-for="hand in hands" :key="hand.key" class="c-enc__hand" :class="{ 'is-tucked': hand.tucked }" :style="hand.style">
                  <source v-for="source in hand.sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="scaledSizes(SIZES.hand)" />
                  <img :src="hand.src" alt="" :width="ART_WIDTH" :height="hand.height" loading="lazy" decoding="async" />
                </picture>
              </div>
            </div>
          </div>

          <BaseLink class="c-enc__link" :to="to('incursion', { aiId: encounter.id })" :aria-labelledby="`${encounter.wayId} ${encounter.nameId}`" />
        </template>
      </article>
    </div>
  </div>
</template>

<style>
/* Lengths are rem so the band grows with the page scale; the stacked arrangement is the base, the wide one is the 64em @media. */
.c-enc {
  position: relative;
  padding-block: 2.75rem 4.5rem;
  border-top: 1px solid var(--color-line);
  /* Art hangs past the cards on purpose: clipped sideways only, or phones scroll sideways. */
  overflow-x: clip;
}

.c-enc::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: var(--color-threat-text);
  opacity: 0.05;
  mask: var(--enc-feature) center top / 56.25rem;
  -webkit-mask: var(--enc-feature) center top / 56.25rem;
}

.c-enc__list {
  position: relative;
  display: grid;
  gap: var(--space-16);
}

.c-enc__slot {
  position: relative;
  isolation: isolate;
}

.c-enc__card {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  border-radius: var(--radius-l);
  background: var(--color-surface);
  box-shadow: var(--elevation-1);
  transition: box-shadow var(--dur-2) var(--ease-out);
}

.c-enc__card::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background: var(--color-threat-text);
  opacity: 0.1;
  mask: var(--enc-texture) 0 0 / 18.75rem;
  -webkit-mask: var(--enc-texture) 0 0 / 18.75rem;
}

.c-enc__link {
  position: absolute;
  inset: 0;
  z-index: 2;
  border-radius: var(--radius-l);
}

.c-enc__link:focus-visible {
  border-radius: var(--radius-l);
}

.c-enc__words {
  position: relative;
  z-index: 3;
  grid-row: 2;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 0 1.125rem;
}

.c-enc__name {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  font-size: var(--size-h2-stacked);
  line-height: 1;
}

.c-enc__mark {
  display: none;
  border-radius: 50%;
}

.c-enc__badge {
  position: relative;
  z-index: 1;
  align-self: flex-start;
  margin: -2.875rem 0 0.75rem;
  border-radius: 50%;
  box-shadow:
    0 0 0 0.25rem var(--color-surface),
    0 0 0 0.375rem var(--color-threat);
}

.c-enc__challenge {
  margin-top: 0.875rem;
  font-size: var(--size-body-l);
  font-style: italic;
  line-height: 1.5;
  color: var(--color-threat-text);
}

.c-enc__lore {
  margin: 0.75rem 0 1.375rem;
  max-height: 4.8em;
  overflow: hidden;
  font-size: var(--size-body);
  line-height: 1.6;
  color: var(--color-ink-soft);
  mask-image: linear-gradient(to bottom, #000 calc(100% - 3.4em), transparent);
  -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 3.4em), transparent);
}

.c-enc__way {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  margin-top: auto;
  padding: 1rem 0 1.125rem;
  border-top: 1px solid var(--color-line);
  font-size: var(--size-body);
  font-weight: 500;
  line-height: 1.2;
}

.c-enc__go {
  flex: none;
  display: grid;
  place-items: center;
  width: 2.875rem;
  height: 2.875rem;
  border: 1px solid rgba(var(--rgb-ink), 0.3);
  border-radius: 50%;
  font-size: var(--size-body-2xl);
  transition:
    background-color var(--dur-2) var(--ease-out),
    color var(--dur-2) var(--ease-out),
    border-color var(--dur-2) var(--ease-out),
    box-shadow var(--dur-2) var(--ease-out);
}

.c-enc__arrow {
  display: inline-block;
  transition: transform var(--dur-2) var(--ease-out);
}

.c-enc__spine {
  position: absolute;
  z-index: 2;
  top: 14.375rem;
  left: 0;
  right: 0;
  height: 0.625rem;
  transform: translateY(-50%);
  background: var(--enc-spine-across) left center / auto 100% repeat-x;
  filter: drop-shadow(0 0 0.75rem rgba(var(--rgb-threat), 0.55));
  pointer-events: none;
}

.c-enc__slot--paths-of-terminus .c-enc__words {
  padding-top: 1.625rem;
  text-align: center;
}

.c-enc__name--around {
  justify-content: center;
  gap: 0.5625rem;
}

.c-enc__slot--paths-of-terminus .c-enc__way {
  text-align: left;
}

.c-enc__name--around .c-enc__mark {
  display: inline-block;
  margin: -0.375rem 0;
}

/* Stacked, the legends are one strip of four: the two sides and their rows step aside. */
.c-enc__legends {
  position: relative;
  z-index: 1;
  grid-row: 1;
  height: 14.375rem;
  overflow: hidden;
  border-radius: var(--radius-l) var(--radius-l) 0 0;
}

.c-enc__strip {
  position: absolute;
  inset: 0 -0.5rem;
  display: flex;
  gap: 0.375rem;
}

.c-enc__side,
.c-enc__row {
  display: contents;
}

/* Percentage margins are of the flex row, so the overlap scales with it. */
.c-enc__legend {
  position: relative;
  flex: 1 1 0;
  min-width: 0;
  margin: 0 -3.6%;
  clip-path: polygon(9% 0, 100% 0, 91% 100%, 0 100%);
  transition:
    flex-grow var(--dur-2) var(--ease-out),
    filter var(--dur-2) var(--ease-out);
}

.c-enc__legend img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 22%;
}

.c-enc__legend::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgba(var(--rgb-surface), 0.94), rgba(var(--rgb-surface), 0) 36%);
}

.c-enc__legend.is-hovered {
  flex-grow: 1.45;
}

.c-enc__legend.is-dimmed {
  filter: brightness(0.8);
}

.c-enc__who {
  display: none;
}

.c-enc__slot--paths-of-terminus .c-enc__spine--after {
  display: none;
}

.c-enc__art {
  --stage-h: var(--stage-h-stacked);

  position: relative;
  z-index: 1;
  grid-row: 1;
  container-type: inline-size;
}

/* Starts under the badge's centre, as the badge's column paints over the art, so the two meet with no gap. */
.c-enc__art .c-enc__spine {
  z-index: var(--spine-z);
  top: auto;
  bottom: 0;
  left: 3.75rem;
  transform: translateY(50%);
}

/* Everything on the stage is in stage px times --u, so the picture scales as one piece. */
.c-enc__stage {
  --u: calc(100cqw / var(--stage-w));
  --hand-pull: 0.75rem;

  position: relative;
  aspect-ratio: var(--stage-w) / var(--stage-h);
}

.c-enc__stage::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 54%;
  width: 92%;
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: radial-gradient(
    circle,
    rgba(var(--rgb-calebrena-glow), 0.3) 0,
    rgba(var(--rgb-threat), 0.12) 42%,
    rgba(var(--rgb-threat), 0) 68%
  );
}

.c-enc__window {
  position: absolute;
  z-index: var(--window-z);
  left: 50%;
  bottom: 0;
  width: calc(260 * var(--u));
  height: calc(380 * var(--u));
  overflow: hidden;
  transform: translateX(-50%);
  border-radius: calc(132 * var(--u)) calc(132 * var(--u)) 0 0;
  box-shadow:
    0 0 0 1px rgba(var(--rgb-calebrena-rim), 0.4),
    0 0 0 0.4375rem rgba(var(--rgb-surface), 0.9),
    0 0 0 0.5rem rgba(var(--rgb-calebrena-rim), 0.22),
    0 0 3.75rem rgba(var(--rgb-calebrena-glow), 0.35);
}

.c-enc__window img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 12%;
}

.c-enc__hand {
  --x: var(--stacked-x);
  --y: var(--stacked-y);
  --width: var(--stacked-width);
  --turn: var(--stacked-turn);
  --flip: var(--stacked-flip);
  --pull-x: var(--stacked-pull-x);
  --pull-y: var(--stacked-pull-y);

  position: absolute;
  z-index: var(--stacked-z);
  left: calc(var(--x) * var(--u));
  top: calc(var(--y) * var(--u));
  width: calc(var(--width) * var(--u));
  transform: translate(-50%, -50%) rotate(var(--turn)) scale(var(--flip), 1);
  filter: drop-shadow(0 0.625rem 1.125rem rgba(0, 0, 0, 0.5));
  pointer-events: none;
  transition: transform var(--dur-2) var(--ease-out);
}

.c-enc__hand img {
  width: 100%;
  height: auto;
}

@media (max-width: 47.99em) {
  .c-enc__hand {
    --y: var(--stacked-phone-y, var(--stacked-y));
  }

  /* Opaque behind its halftone, so a Hand tucked behind it does not show through. */
  .c-enc__slot--calebrena .c-enc__badge {
    background: var(--color-surface);
    /* Forced colours would turn the fill white under her white mark. */
    forced-color-adjust: none;
  }
}

/* Keeps the cut wrist's middle on the badge, and the wrist narrower than it. */
@media (min-width: 26em) and (max-width: 47.99em) {
  .c-enc__hand.is-tucked {
    left: calc(3.75rem - 8 * var(--u));
    top: calc(532 * var(--u) - 4.875rem);
    width: min(calc(var(--width) * var(--u)), 8.5rem);
  }
}

/* The pile stands above its slot, so the anchor clears the pile's top as well as the nav. */
.c-enc__slot--invader {
  scroll-margin-top: calc(var(--scroll-offset) + 2.25rem);
}

/* An anchor arrival focuses the slot, which is smaller than the pile, so its ring moves to the pile's link box. Keep in step with :focus-visible in base.css. */
.c-enc__slot--invader:focus-visible {
  outline: none;
  box-shadow: none;
}

.c-enc__slot--invader:focus-visible .c-pile__link {
  outline: 0.125rem solid var(--color-bg);
  outline-offset: 0;
  box-shadow:
    0 0 0 0.125rem var(--color-bg),
    0 0 0 0.25rem var(--color-accent);
  border-radius: 0.375rem;
}

/* Keep in step with WIDE_QUERY. */

@media (min-width: 64em) {
  .c-enc {
    padding-block: 5.25rem 7.5rem;
  }

  .c-enc__list {
    gap: 7rem;
  }

  .c-enc__words {
    grid-row: 1;
    padding: 2.5rem 2.375rem 0 2.75rem;
  }

  .c-enc__name {
    font-size: var(--size-h2);
  }

  .c-enc__mark {
    display: inline-block;
  }

  .c-enc__badge {
    display: none;
  }

  .c-enc__challenge {
    margin-top: 1.125rem;
    font-size: var(--size-body-xl);
  }

  .c-enc__way {
    padding: 1.125rem 0 1.25rem;
    font-size: var(--size-body-l);
  }

  .c-enc__spine {
    top: 0;
    bottom: 0;
    right: auto;
    width: 0.875rem;
    height: auto;
    transform: translateX(-50%);
    background: var(--enc-spine) center top / 100% auto repeat-y;
  }

  .c-enc__slot--paths-of-terminus .c-enc__card {
    grid-template-columns: 18.25rem minmax(0, 1fr) 18.25rem;
    min-height: 25rem;
  }

  .c-enc__slot--paths-of-terminus .c-enc__words {
    grid-column: 2;
    padding: 2.5rem 2.625rem 0;
  }

  .c-enc__name--around {
    gap: 0.75rem;
  }

  .c-enc__name--around .c-enc__mark {
    margin: -0.5rem 0;
  }

  .c-enc__legends,
  .c-enc__strip {
    display: contents;
  }

  .c-enc__side {
    position: relative;
    z-index: 1;
    display: block;
    grid-row: 1;
    overflow: hidden;
  }

  .c-enc__side--before {
    grid-column: 1;
    border-radius: var(--radius-l) 0 0 var(--radius-l);
  }

  .c-enc__side--after {
    grid-column: 3;
    border-radius: 0 var(--radius-l) var(--radius-l) 0;
  }

  .c-enc__row {
    position: absolute;
    inset: 0;
    display: flex;
    gap: 0.375rem;
  }

  .c-enc__side--before .c-enc__row {
    left: -1.375rem;
  }

  .c-enc__side--after .c-enc__row {
    right: -1.375rem;
  }

  .c-enc__side--after .c-enc__legend {
    clip-path: polygon(0 0, 91% 0, 100% 100%, 9% 100%);
  }

  .c-enc__who {
    display: block;
    position: absolute;
    z-index: 1;
    left: 17%;
    bottom: 1.25rem;
  }

  .c-enc__side--before .c-enc__legend:first-child .c-enc__who {
    left: calc(17% + 1rem);
  }

  .c-enc__side--after .c-enc__who {
    left: 19%;
  }

  .c-enc__side--after .c-enc__legend:last-child .c-enc__who {
    left: 11%;
  }

  .c-enc__who-name,
  .c-enc__who-epithet {
    display: block;
  }

  .c-enc__who-name {
    font-family: var(--font-display);
    font-size: var(--size-body-2xl);
    font-weight: 700;
    line-height: 1.1;
  }

  .c-enc__who-epithet {
    font-size: var(--size-s);
    font-weight: 500;
    line-height: 1.3;
    color: var(--color-threat-text);
  }

  .c-enc__slot--paths-of-terminus .c-enc__spine--before {
    left: 18.25rem;
    transform: translateX(-50%) skewX(-2.2deg);
  }

  .c-enc__slot--paths-of-terminus .c-enc__spine--after {
    display: block;
    left: auto;
    right: 18.25rem;
    transform: translateX(50%) skewX(2.2deg);
  }

  .c-enc__slot--calebrena .c-enc__card {
    grid-template-columns: 28.25rem minmax(0, 1fr);
    min-height: 29.375rem;
  }

  .c-enc__slot--calebrena .c-enc__words {
    grid-column: 1;
  }

  .c-enc__art {
    --stage-h: var(--stage-h-wide);

    grid-column: 2;
    grid-row: 1;
    display: grid;
    align-items: center;
    min-height: 25rem;
  }

  .c-enc__art .c-enc__spine {
    top: 0;
    bottom: 0;
    left: 0;
    transform: translateX(-50%);
  }

  .c-enc__hand {
    --x: var(--wide-x);
    --y: var(--wide-y);
    --width: var(--wide-width);
    --turn: var(--wide-turn);
    --flip: var(--wide-flip);
    --pull-x: var(--wide-pull-x);
    --pull-y: var(--wide-pull-y);

    z-index: var(--wide-z);
  }

  .c-enc__slot--invader {
    scroll-margin-top: calc(var(--scroll-offset) + 5.5rem);
  }
}

/* FINE_HOVER: keep in step. */
@media (hover: hover) and (pointer: fine) {
  .c-enc__slot:hover .c-enc__card {
    box-shadow:
      0 0 0 1px rgba(var(--rgb-threat-text), 0.6),
      var(--elevation-2);
  }

  .c-enc__slot:hover .c-enc__go {
    border-color: var(--color-accent);
    background: var(--color-accent);
    color: var(--color-on-accent);
    box-shadow: var(--glow-accent-strong);
  }

  .c-enc__slot:hover .c-enc__arrow {
    transform: translateX(0.1875rem);
  }

  .c-enc__slot:hover .c-enc__hand {
    transform: translate(calc(-50% + var(--pull-x) * var(--hand-pull)), calc(-50% + var(--pull-y) * var(--hand-pull))) rotate(var(--turn)) scale(var(--flip), 1);
  }
}
</style>
