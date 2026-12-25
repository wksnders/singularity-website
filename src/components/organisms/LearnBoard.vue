<script setup lang="ts">

import { computed } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import CardGlyph from '@/components/atoms/CardGlyph.vue';
import CardImage from '@/components/atoms/CardImage.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import StencilNumber from '@/components/atoms/StencilNumber.vue';
import { t } from '@/content';
import { factions } from '@/data/universe';
import { NUMBERS, boardFor } from '@/site/learnBoard';
import type { RamToken, Slot, TagKey } from '@/site/learnBoard';
import { asset, pictureSources } from '@/site/links';
import { damageTokenSources, damageTokens, ramTokenSources } from '@/site/modes';
import { scaledSizes } from '@/site/pageScale';
import { patternUrl } from '@/site/patterns';
import type { Art } from '@/data/types';

const props = defineProps<{
  stepKey: string;
  /** Shorter tiles, so the board and the step's words share a small screen. */
  short?: boolean;
}>();

const board = computed(() => boardFor(props.stepKey));
const numbers = computed(() => NUMBERS[props.stepKey]);

const CARD_BACK: Art = { src: '/box-core/card-back-480.webp', alt: '' };
const BATTERY_SRC = asset('/tokens/battery-chit-240.webp');
/** Image `sizes`: the largest a tile, a RAM token and a damage token are drawn, as --tile-max, .c-lboard__ram and .c-ltile__token set them. */
const TILE_SIZES = '88px';
const RAM_SIZES = '24px';
const DAMAGE_SIZES = '32px';

const tone = (id: string) => factions.find((f) => f.id === id)?.color ?? 'currentColor';
const P1_TONE = tone('celestial-shogunate');
const P2_TONE = tone('monarchy-of-boom');

const cssUrl = (url: string | null) => (url ? `url(${url})` : 'none');

const tag = (slot: Slot, key?: TagKey) => (key ? t(`learnPlay.tags.${key}`, key === 'pay' ? { n: slot.program.cost } : undefined) : '');

interface Half {
  side: 'p1' | 'p2';
  label: string;
  tone: string;
  texture: string;
  slots: Slot[];
  /** Characters face the play area with their stacks behind them, so Player 2's stack row is on top and Player 1's at the bottom. */
  rows: ('char' | 'stack')[];
  /** Where a tucked card's strip shows: a patch toward the play area, a program cycled under its stack away from it. */
  patchSide: 'above' | 'below';
  underSide: 'above' | 'below';
  ram: RamToken[];
  ramLit?: boolean;
  priority?: boolean;
  priorityLit?: boolean;
  battery?: boolean;
  batteryLit?: boolean;
  virtualRam?: boolean;
  zoneLit?: boolean;
  crashed: Art[];
}

const halves = computed<Half[]>(() => {
  const b = board.value;
  return [
    {
      side: 'p2',
      label: t('learnPlay.board.player2'),
      tone: P2_TONE,
      texture: cssUrl(patternUrl('monarchy-of-boom-texture')),
      slots: b.p2,
      rows: ['stack', 'char'],
      patchSide: 'below',
      underSide: 'above',
      ram: b.ram2,
      ramLit: b.lit.ram2,
      battery: b.battery,
      batteryLit: b.batteryLit,
      virtualRam: b.virtualRam,
      zoneLit: b.lit.zone2,
      crashed: b.crashed2,
    },
    {
      side: 'p1',
      label: t('learnPlay.board.player1'),
      tone: P1_TONE,
      texture: cssUrl(patternUrl('celestial-shogunate-texture')),
      slots: b.p1,
      rows: ['char', 'stack'],
      patchSide: 'above',
      underSide: 'below',
      ram: b.ram1,
      ramLit: b.lit.ram1,
      priority: b.priority,
      priorityLit: b.lit.priority,
      zoneLit: b.lit.zone1,
      crashed: b.crashed1,
    },
  ];
});

const showHealth = (slot: Slot) => numbers.value === 'health' && slot.up && (!board.value.zones || Boolean(slot.damage));
const showCost = (slot: Slot) => numbers.value === 'cost' && slot.stackUp;

/** When a board highlights part of itself, markers outside the highlight are hidden rather than faded, because faded text fails contrast. */
const tileClass = (lit?: boolean) => ({ 'is-lit': lit, 'is-faded': board.value.focus && !lit });
const markerHidden = (lit?: boolean) => board.value.focus && !lit;

const charArt = (slot: Slot): Art => (slot.up ? slot.character.sceneArt : { ...CARD_BACK, alt: t('learnPlay.alt.faceDownCharacter') });
const stackArt = (slot: Slot): Art =>
  slot.stackUp ? { ...slot.program.art, alt: slot.program.name } : { ...CARD_BACK, alt: t('learnPlay.alt.faceDownStack') };
</script>

<template>
  <div class="c-lboard-fit">
    <div class="c-lboard" :class="{ 'c-lboard--short': short }">
      <span class="c-lboard__texture" aria-hidden="true" />
      <span class="c-lboard__lit" aria-hidden="true" />

      <div
        v-for="half in halves"
        :key="half.side"
        class="c-lboard__half"
        :class="`c-lboard__half--${half.side}`"
        :style="{ '--tone': half.tone, '--half-texture': half.texture }"
      >
        <div class="c-lboard__head">
          <MonoLabel as="span" size="xs" class="c-lboard__name">{{ half.label }}</MonoLabel>
          <div class="c-lboard__markers">
            <span v-if="board.zones" class="c-lboard__marker" :class="{ 'is-lit': half.zoneLit, 'is-hidden': markerHidden(half.zoneLit) }">
              <MonoLabel as="span" size="xs">{{ t('learnPlay.board.crashZone') }}</MonoLabel>
              <ArtFrame v-for="(art, i) in half.crashed" :key="i" class="c-lboard__crashed" :art="art" ratio="5 / 7" :sources="pictureSources(art.src)" sizes="24px" />
            </span>
            <template v-else>
              <span v-if="half.priority" class="c-lboard__marker" :class="{ 'is-lit': half.priorityLit, 'is-hidden': markerHidden(half.priorityLit) }">
                <CardGlyph name="runtime-priority" /><MonoLabel as="span" size="xs">{{ t('learnPlay.board.firstTurn') }}</MonoLabel>
              </span>
              <span v-if="half.ram.length" class="c-lboard__marker" :class="{ 'is-lit': half.ramLit, 'is-hidden': markerHidden(half.ramLit) }">
                <MonoLabel as="span" size="xs">{{ t('learnPlay.board.maxRam') }}</MonoLabel>
                <img
                  v-for="(tok, i) in half.ram"
                  :key="i"
                  class="c-lboard__ram"
                  :class="{ 'is-glow': tok.glow }"
                  v-bind="ramTokenSources(tok.spent ? 'spent' : 'unspent')"
                  :sizes="scaledSizes(RAM_SIZES)"
                  alt=""
                />
              </span>
              <span v-if="half.battery" class="c-lboard__marker" :class="{ 'is-lit': half.batteryLit, 'is-hidden': markerHidden(half.batteryLit) }">
                <img class="c-lboard__battery" :src="BATTERY_SRC" :alt="t('learnPlay.alt.battery')" />
                <template v-if="half.virtualRam">
                  <CardGlyph name="arrow-right" /><img class="c-lboard__ram" v-bind="ramTokenSources('virtual')" :sizes="scaledSizes(RAM_SIZES)" alt="" />
                </template>
              </span>
            </template>
          </div>
        </div>
        <div class="c-lboard__grid">
          <template v-for="row in half.rows" :key="row">
            <div v-for="(slot, i) in half.slots" :key="`${row}${i}`" class="c-lboard__slot" :class="`c-lboard__slot--${row}`">
              <template v-if="row === 'stack'">
                <div v-if="slot.under" class="c-ltile c-ltile--strip" :class="[`c-ltile--strip-${half.underSide}`, tileClass(slot.stackLit)]">
                  <ArtFrame :art="{ ...slot.under.art, alt: slot.under.name }" ratio="auto" fit="contain" :sources="pictureSources(slot.under.art.src)" :sizes="TILE_SIZES" />
                </div>
                <div v-if="!slot.stackGone" class="c-ltile c-ltile--stack" :class="tileClass(slot.stackLit)">
                  <ArtFrame :art="stackArt(slot)" ratio="auto" :fit="slot.stackUp && !short ? 'contain' : 'cover'" :sources="pictureSources(stackArt(slot).src)" :sizes="TILE_SIZES" />
                  <span v-if="showCost(slot)" class="c-ltile__cost"><b><StencilNumber :value="Number(slot.program.cost)" /></b><span class="l-sr-only">{{ t('learnPlay.alt.cost', { n: slot.program.cost }) }}</span></span>
                </div>
                <div v-else class="c-ltile c-ltile--gone" />
                <span v-if="slot.stackTag" class="c-ltile__tag">{{ tag(slot, slot.stackTag) }}</span>
              </template>
              <template v-else>
                <div v-if="slot.patch" class="c-ltile c-ltile--strip c-ltile--patch" :class="[`c-ltile--strip-${half.patchSide}`, tileClass(slot.lit)]">
                  <ArtFrame :art="{ ...slot.patch.art, alt: slot.patch.name }" ratio="auto" fit="contain" :sources="pictureSources(slot.patch.art.src)" :sizes="TILE_SIZES" />
                </div>
                <div v-if="!slot.gone" class="c-ltile c-ltile--char" :class="[tileClass(slot.lit), { 'is-up': slot.up, 'is-suspended': slot.suspended }]">
                  <ArtFrame :art="charArt(slot)" ratio="auto" :focal="slot.up ? { x: 0.5, y: 0.3 } : undefined" :sources="pictureSources(charArt(slot).src)" :sizes="TILE_SIZES" />
                  <span v-if="showHealth(slot)" class="c-ltile__hp"><StencilNumber :value="slot.character.hp" /><span class="l-sr-only">{{ t('learnPlay.alt.health', { n: slot.character.hp }) }}</span></span>
                  <span v-if="slot.damage" class="c-ltile__dmg">
                    <img v-for="(worth, d) in damageTokens(slot.damage)" :key="d" class="c-ltile__token" v-bind="damageTokenSources(worth)" :sizes="scaledSizes(DAMAGE_SIZES)" alt="" />
                    <span class="l-sr-only">{{ t('learnPlay.alt.damage', { n: slot.damage }) }}</span>
                  </span>
                </div>
                <div v-else class="c-ltile c-ltile--gone" />
                <span v-if="slot.tag" class="c-ltile__tag" :class="{ 'c-ltile__tag--over-patch': slot.patch && half.patchSide === 'above' }">{{ tag(slot, slot.tag) }}</span>
              </template>
            </div>
          </template>
        </div>
      </div>

      <div class="c-lboard__mid">
        <div class="c-lboard__play" :class="{ 'is-lit': board.lit.center }">
          <template v-if="board.center">
            <CardImage :art="board.center.cardArt" :placeholder="board.center.name" sizes="64px" class="c-lboard__playcard" />
            <MonoLabel as="span" size="xs" class="c-lboard__playlabel">{{ t('learnPlay.board.playArea') }}</MonoLabel>
          </template>
        </div>
        <span v-if="board.winner" class="c-lboard__banner">{{ t('learnPlay.board.winner') }}</span>
      </div>
    </div>
  </div>
</template>

<style>
.c-lboard-fit {
  container-type: inline-size;
  display: flex;
  justify-content: center;
  width: 100%;
  min-width: 0;
}

/* Declared on every plate element, so each builds --plate from its own --chamfer; one inherited from the board would keep the board's corners. */
.c-lboard,
.c-lboard__play {
  --plate: polygon(
    var(--chamfer) 0,
    calc(100% - var(--chamfer)) 0,
    100% var(--chamfer),
    100% calc(100% - var(--chamfer)),
    calc(100% - var(--chamfer)) 100%,
    var(--chamfer) 100%,
    0 calc(100% - var(--chamfer)),
    0 var(--chamfer)
  );
}

.c-lboard {
  --chamfer: 1rem;

  /*
   * One tile size drives the board's geometry: rows, gaps and strips are the --ratio-* fractions of it, so the board keeps its proportions at any width.
   * The tile is the largest that fits across the board's wrapper (100cqi), short of a share of the window's height. Text, padding and the play area stay in rem.
   * No step changes the board's height: a strip hangs into the play area or the head beside it, so the words and buttons below stay put.
   */
  --ratio-char: 1.28;
  --ratio-stack: 0.74;
  --ratio-gap: calc(1 / 8);
  --ratio-strip: 0.5;
  --ratio-strip-lit: 0.62;
  --pad-x: var(--space-5);
  --pad-y: var(--space-2);
  --half-pad: var(--space-1);
  --head-h: 2.25rem;
  --head-gap: var(--space-2);
  --mid-h: 4.5rem;
  --tile-max: 5.5rem;
  --across: calc(5 + 4 * var(--ratio-gap));
  --tile-by-width: calc((100cqi - 2 * var(--pad-x)) / var(--across));
  --tile-by-view: max(4rem, 56svh / var(--across));
  --tile: min(var(--tile-max), var(--tile-by-width), var(--tile-by-view));
  --gap: calc(var(--tile) * var(--ratio-gap));
  --strip: calc(var(--tile) * var(--ratio-strip));
  --strip-lit: calc(var(--tile) * var(--ratio-strip-lit));

  position: relative;
  isolation: isolate;
  flex: none;
  width: 100%;
  padding: var(--pad-y) var(--pad-x);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.c-lboard--short {
  --ratio-char: 1;
  --ratio-stack: 0.54;
  --pad-x: var(--space-3);
  --head-gap: var(--space-1);
  --mid-h: 2.75rem;
}

.c-lboard::before,
.c-lboard::after,
.c-lboard__texture,
.c-lboard__lit {
  content: '';
  position: absolute;
  inset: 1px;
  clip-path: var(--plate);
  pointer-events: none;
}

.c-lboard::before {
  inset: 0;
  z-index: -4;
  background: rgba(var(--rgb-accent-text), 0.35);
}

.c-lboard::after {
  z-index: -3;
  background: var(--color-hardware);
}

.c-lboard__texture {
  z-index: -2;
  background: var(--color-ink);
  opacity: 0.07;
  mask-image: var(--learn-common), radial-gradient(closest-side, transparent 40%, #000);
  mask-size: 13.75rem, 100% 100%;
  mask-composite: intersect;
}

.c-lboard__lit {
  z-index: -1;
  background: linear-gradient(to bottom, rgba(var(--rgb-accent-text), 0.12), rgba(var(--rgb-accent-text), 0)) top / 100% 1.875rem no-repeat;
}

.c-lboard__half {
  position: relative;
  isolation: isolate;
  width: 100%;
  padding: var(--half-pad) 0;
}

/* Both halves come from one template; Player 1's is drawn mirrored, with its name and markers under its cards. */
.c-lboard__half--p2 {
  order: 1;
}

.c-lboard__half--p1 {
  order: 3;
  display: flex;
  flex-direction: column-reverse;
}

.c-lboard__half::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--half-texture) center / 16rem;
  opacity: 0.1;
}

.c-lboard__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  height: var(--head-h);
}

.c-lboard__half--p2 .c-lboard__head {
  margin-bottom: var(--head-gap);
}

.c-lboard__half--p1 .c-lboard__head {
  margin-top: var(--head-gap);
}

.c-lboard__name {
  white-space: nowrap;
}

.c-lboard__markers {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.c-lboard__marker {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  height: 2rem;
  padding: 0 var(--space-2);
  border: 1px solid transparent;
  color: var(--color-ink);
  white-space: nowrap;
}

.c-lboard__marker.is-lit {
  border-color: rgba(var(--rgb-accent), 0.7);
  background: rgba(var(--rgb-accent), 0.08);
}

.c-lboard__marker.is-hidden {
  visibility: hidden;
}

.c-lboard__ram {
  display: block;
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
}

.c-lboard__ram.is-glow {
  filter: drop-shadow(0 0 0.3rem rgba(var(--rgb-accent), 0.95)) brightness(1.15);
}

.c-lboard__battery {
  display: block;
  height: 1.25rem;
  width: auto;
}

.c-lboard__grid {
  display: grid;
  grid-template-columns: repeat(5, var(--tile));
  justify-content: center;
  gap: var(--gap);
}

.c-lboard__slot {
  position: relative;
  width: var(--tile);
  height: calc(var(--tile) * var(--ratio-char));
}

.c-lboard__slot--stack {
  height: calc(var(--tile) * var(--ratio-stack));
}

.c-ltile {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 0.3125rem;
  overflow: hidden;
  background: var(--color-plate);
  outline: 2px solid transparent;
  outline-offset: 2px;
  transition:
    transform var(--dur-3) var(--ease-out),
    opacity var(--dur-3),
    filter var(--dur-3),
    box-shadow var(--dur-3);
}

.c-ltile .c-art {
  position: absolute;
  inset: 0;
  height: 100%;
  background: transparent;
}

.c-ltile--char.is-up {
  border-bottom: 3px solid var(--tone);
}

.c-ltile--stack {
  box-shadow:
    3px 3px 0 var(--color-surface-sunk),
    4px 4px 0 rgba(var(--rgb-ink), 0.2),
    7px 7px 0 var(--color-surface-sunk),
    8px 8px 0 rgba(var(--rgb-ink), 0.12);
}

.c-lboard:not(.c-lboard--short) .c-ltile--stack .c-art__img {
  padding: 0.3125rem;
}

.c-ltile--gone {
  background: none;
  border: 1px dashed rgba(var(--rgb-ink), 0.15);
}

.c-ltile.is-lit {
  transform: scale(1.08);
  outline-color: var(--color-accent);
  box-shadow: var(--glow-accent-strong);
}

.c-ltile.is-faded {
  opacity: 0.18;
  filter: grayscale(0.7);
}

.c-ltile.is-suspended {
  transform: rotate(90deg) scale(0.8);
}

.c-ltile--char {
  z-index: 1;
}

.c-ltile--stack {
  z-index: 1;
}

/* A card tucked behind a tile (an attached patch, or a program cycled under its stack) shows only the strip past the tile's edge. */
.c-ltile--strip {
  --tuck: 0.5rem;
  position: absolute;
  z-index: 0;
  left: 0;
  height: calc(var(--strip) + var(--tuck));
}

.c-ltile--strip.is-lit {
  --strip: var(--strip-lit);
}

.c-ltile--strip-above {
  bottom: calc(100% - var(--tuck));
}

.c-ltile--strip-below {
  top: calc(100% - var(--tuck));
}

.c-ltile--strip-above .c-art__img {
  padding: 0.25rem 0.5rem calc(var(--tuck) + 0.125rem);
}

.c-ltile--strip-below .c-art__img {
  padding: calc(var(--tuck) + 0.125rem) 0.5rem 0.25rem;
}

.c-ltile--patch {
  border-top: 3px solid var(--tone);
}

.c-ltile__hp {
  position: absolute;
  right: 0.1875rem;
  bottom: 0.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.375rem;
  height: 1.375rem;
  font-size: 0.6875rem;
  border: 2px solid var(--color-ink);
  border-radius: 50%;
  background: var(--color-bg);
  color: var(--color-ink);
}

.c-ltile__dmg {
  position: absolute;
  inset: 42% 0 auto;
  translate: 0 -50%;
  display: flex;
  justify-content: center;
}

.c-lboard--short .c-ltile__dmg {
  top: 34%;
}

.c-ltile__token {
  flex: none;
  width: 36%;
  height: auto;
  aspect-ratio: 1;
  filter: drop-shadow(0 0.1rem 0.2rem rgba(var(--rgb-shade), 0.85));
}

.c-ltile__token + .c-ltile__token {
  margin-left: -5%;
}

.c-ltile__cost {
  position: absolute;
  left: 0.375rem;
  top: 0.375rem;
  width: 1.125rem;
  height: 1.125rem;
  transform: rotate(45deg);
  border: 2px solid var(--color-ink);
  border-radius: 3px;
  background: var(--color-bg);
  color: var(--color-ink);
  font-size: 0.5625rem;
}

.c-ltile__cost b {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  transform: rotate(-45deg);
}

/* A tag can be wider than its tile in another language, so it sits above the tile and wraps rather than being cut off. */
.c-ltile__tag {
  position: absolute;
  left: 50%;
  bottom: calc(100% + 0.25rem);
  z-index: 4;
  translate: -50% 0;
  width: max-content;
  max-width: max(6.5rem, var(--tile));
  padding: 0.0625rem 0.375rem;
  background: var(--color-accent);
  color: var(--color-on-accent);
  font-family: var(--font-label);
  font-weight: 700;
  font-size: 0.5625rem;
  line-height: 1.4;
  letter-spacing: var(--track-label-tight);
  text-align: center;
  text-transform: uppercase;
  clip-path: polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%);
}

.c-ltile__tag--over-patch {
  bottom: calc(100% + var(--strip) + 0.25rem);
}

.c-ltile--patch.is-lit ~ .c-ltile__tag--over-patch {
  bottom: calc(100% + var(--strip-lit) + 0.25rem);
}

.c-lboard__play::before,
.c-lboard__play::after {
  content: '';
  position: absolute;
  inset: 1px;
  clip-path: var(--plate);
  pointer-events: none;
}

.c-lboard__play::before {
  inset: 0;
  z-index: -2;
  background: rgba(var(--rgb-ink), 0.12);
}

.c-lboard__play::after {
  z-index: -1;
  background: var(--color-bg-alt);
}

.c-lboard__play.is-lit::before {
  background: rgba(var(--rgb-accent), 0.7);
}

.c-lboard__crashed {
  flex: none;
  width: 1.125rem;
  border-radius: 0.125rem;
  filter: grayscale(1);
}

.c-lboard__mid {
  order: 2;
  position: relative;
  display: flex;
  justify-content: center;
  width: 100%;
}

.c-lboard__play {
  --chamfer: 0.5rem;
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  width: min(17.5rem, 100%);
  height: var(--mid-h);
}

.c-lboard__play:not(.is-lit)::before,
.c-lboard__play:not(.is-lit)::after {
  background: transparent;
}

.c-lboard__playcard {
  width: calc((var(--mid-h) - 0.5rem) * (var(--ratio-card)));
  box-shadow: 0 0 1.75rem rgba(var(--rgb-accent), 0.5);
}

.c-lboard__playlabel {
  color: var(--color-ink);
}

.c-lboard__banner {
  position: absolute;
  top: 50%;
  left: 50%;
  translate: -50% -50%;
  padding: var(--space-2) var(--space-6);
  background: var(--color-accent);
  color: var(--color-on-accent);
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 1.875rem;
  white-space: nowrap;
  clip-path: polygon(0.625rem 0, 100% 0, calc(100% - 0.625rem) 100%, 0 100%);
}

@media (prefers-reduced-motion: reduce) {
  .c-ltile {
    transition: none;
  }
}
</style>
