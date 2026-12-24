<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import TextLink from '@/components/atoms/TextLink.vue';
import CalebrenaBand from '@/components/molecules/CalebrenaBand.vue';
import CalebrenaToken from '@/components/molecules/CalebrenaToken.vue';
import HandSeat from '@/components/molecules/HandSeat.vue';
import MissingCardNote from '@/components/molecules/MissingCardNote.vue';
import PlayerCount from '@/components/molecules/PlayerCount.vue';
import CardDetail from '@/components/organisms/CardDetail.vue';
import { useCardParam } from '@/composables/useCardParam';
import { useCalebrenaRow } from '@/composables/useCalebrenaRow';
import { UNDER_48EM, useMediaQuery, viewHeight } from '@/composables/useMediaQuery';
import { t } from '@/content';
import { BOSS_PAINTING_HEIGHT_AT_960, bossCardFace, bosses, calebrena } from '@/data/universe';
import { RAY_STRENGTH, elOf, tokenMs, tokenRows } from '@/site/calebrena';
import { RACK_SEAT_SIZES, RING_SEAT, SEATED_HANDS, isRing, ringSeat } from '@/site/calebrenaRow';
import { cardBySlug } from '@/site/cards';
import { glideToElement, plainClick } from '@/site/glide';
import { pictureSources } from '@/site/links';
import { slotted } from '@/site/paths';

const players = defineModel<number>('players', { required: true });
const emit = defineEmits<{ 'to-breaker': [] }>();

const hands = SEATED_HANDS;
/* --seat-i is a seat's turn in the ring's leaving. */
const seatSpots = hands.map((_, i) => {
  const at = ringSeat(i);
  return { '--seat-x': `${at.x}%`, '--seat-y': `${at.y}%`, '--seat-w': `${RING_SEAT}%`, '--seat-i': i };
});
/* World Builder first: `sides` and SIDE_SLUGS share their order. */
const sides = (['TI-007X-EN', 'TI-008X-EN'] as const).map((id) => bossCardFace(id, 480));
const SIDE_SLUGS = ['calebrena-world-builder', 'calebrena-world-breaker'] as const;
/* Her card faces' shape at 480 wide, which the ⤢'s frame copies to sit on the card's corner. */
const CARD_FACE = { width: 480, height: 670 };
const cardSources = sides.map((src) => pictureSources(src));
const CARD_SIZES = `${UNDER_48EM} 12rem, 11.5rem`;
const breakerArt = bosses.find((b) => b.id === 'calebrena-world-breaker')?.art.src ?? null;
const breakerSources = pictureSources(breakerArt);

const total = computed(() => players.value * calebrena.bastionPerPlayer);
const health = computed(() => players.value * calebrena.healthPerPlayer);
const hits = ref(new Set<number>());
const { crashed, turned: breaker, rack: rackEnd } = useCalebrenaRow();
const left = computed(() => total.value - crashed.value.size);
const flashing = ref(false);
/* Set once her ring has left, at once where she turned in a row, so a later switch to a phone's ring finds it gone. */
const ringGone = ref(false);
const changed = ref(false);
const live = ref('');
/* Shown in the phone caption, as a ring seat hides the Hand's name. */
const crashLine = ref('');

const cardParam = useCardParam({ isKnown: (slug) => Boolean(cardBySlug(slug)) });
const zoomedRow = computed(() => (cardParam.slug.value ? cardBySlug(cardParam.slug.value) : null));
const openSide = () => cardParam.openCard(SIDE_SLUGS[breaker.value ? 1 : 0]);
const openButton = ref<HTMLElement | null>(null);
/* A tap on the ⤢ focuses her card's button first, as a tap on the card does, so closing the card returns focus there. */
function zoomIn() {
  openButton.value?.focus({ preventScroll: true });
  openSide();
}

/* A modified click opens the rules in a new tab, so this tab's rules stay as they are. */
function toBreaker(event: MouseEvent) {
  if (plainClick(event)) emit('to-breaker');
}
/* Her World Breaker art mounts at the first hit. */
const primed = ref(false);

const healthLine = computed(() => slotted(t('incursion.calebrena.bastion.health', { perPlayer: calebrena.healthPerPlayer }), 'label'));
const bastionLine = computed(() => slotted(t('incursion.calebrena.bastion.bastion', { perPlayer: calebrena.bastionPerPlayer }), 'label'));
const stats = computed(() =>
  t(left.value === 1 ? 'incursion.calebrena.bastion.statsOne' : 'incursion.calebrena.bastion.statsMany', { left: left.value, hp: health.value, perPlayer: calebrena.healthPerPlayer }),
);

/* Keeps 1 / |cos| and 1 / |sin| finite for a token straight across from her middle. */
const MIN_SHARE = 1e-6;
/* Each token carries both places, round the altar as a direction from its middle and on her card as steps from the middle of its row and from the middle row, and the stylesheet picks one for the screen. */
const tokens = computed(() => {
  const rows = tokenRows(total.value);
  return rows.flatMap((row, r) =>
    row.map((i, j) => {
      const a = -Math.PI / 2 + ((i + 0.5) * 2 * Math.PI) / total.value;
      return {
        i,
        style: {
          '--round-x': Math.cos(a),
          '--round-y': Math.sin(a),
          '--round-1-x': 1 / Math.max(Math.abs(Math.cos(a)), MIN_SHARE),
          '--round-1-y': 1 / Math.max(Math.abs(Math.sin(a)), MIN_SHARE),
          '--card-x': j - (row.length - 1) / 2,
          '--card-y': r - (rows.length - 1) / 2,
        },
        gone: i >= left.value,
      };
    }),
  );
});

const root = ref<ComponentPublicInstance | null>(null);
const rack = ref<HTMLElement | null>(null);
const seats: HTMLElement[] = [];
const seatRef = (i: number) => (c: Element | ComponentPublicInstance | null) => {
  const seat = elOf(c);
  if (seat) seats[i] = seat;
};
const again = ref<HTMLElement | null>(null);
const away = ref(false);
const timers = new Set<ReturnType<typeof setTimeout>>();

const el = () => elOf(root.value) ?? document.documentElement;

function later(token: string, fn: () => void) {
  const id = setTimeout(() => {
    timers.delete(id);
    fn();
  }, tokenMs(el(), token));
  timers.add(id);
}

function reset() {
  timers.forEach(clearTimeout);
  timers.clear();
  hits.value = new Set();
  crashed.value = new Set();
  breaker.value = false;
  flashing.value = false;
  ringGone.value = false;
  crashLine.value = '';
}

/* Focus moves without the browser's jump, and a keyboard reader's focus that lands off screen (a short phone) glides into view. */
function focusInView(target: HTMLElement | undefined | null) {
  if (!target) return;
  target.focus({ preventScroll: true });
  if (!target.matches(':focus-visible')) return;
  const box = target.getBoundingClientRect();
  if (box.top < (parseFloat(getComputedStyle(target).scrollMarginTop) || 0)) void glideToElement(target, false, { focus: false });
  else if (box.bottom > viewHeight()) void glideToElement(target, false, { focus: false, align: 'end' });
}

/* The ring hides its seats as she turns, which would drop the focus of a reader inside it to the page. */
function keepFocus() {
  const el = rack.value;
  if (!el || !el.contains(document.activeElement) || !isRing(el)) return;
  void nextTick(() => focusInView(again.value));
}

function turn() {
  flashing.value = true;
  later('--dur-cal-settle', () => {
    breaker.value = true;
    live.value = t('incursion.calebrena.bastion.liveTurn');
    keepFocus();
    const box = rack.value;
    const leaving = box && isRing(box) ? tokenMs(box, '--dur-cal-ring-leave') + (hands.length - 1) * tokenMs(box, '--dur-cal-ring-step') : 0;
    const id = setTimeout(() => {
      timers.delete(id);
      ringGone.value = true;
    }, leaving);
    timers.add(id);
  });
  later('--dur-cal-reveal', () => (flashing.value = false));
}

function crash(i: number) {
  const hand = hands[i];
  /* A Hand mid-hit has already claimed a token, so a quick second tap finds none left for it. */
  if (breaker.value || left.value - hits.value.size <= 0 || crashed.value.has(hand.key) || hits.value.has(i)) return;
  primed.value = true;
  hits.value = new Set(hits.value).add(i);
  later('--dur-cal-hit', () => {
    const rest = new Set(hits.value);
    rest.delete(i);
    hits.value = rest;
    crashed.value = new Set(crashed.value).add(hand.key);
    changed.value = true;
    live.value = t('incursion.calebrena.bastion.liveCrash', { name: hand.name, left: left.value });
    crashLine.value = live.value;
    if (left.value === 0) {
      later('--dur-cal-settle', turn);
      return;
    }
    const next = hands.findIndex((h, j) => j > i && !crashed.value.has(h.key));
    const wrap = hands.findIndex((h) => !crashed.value.has(h.key));
    focusInView(seats[next >= 0 ? next : wrap]);
  });
}

async function restart() {
  reset();
  live.value = t('incursion.calebrena.bastion.liveAgain', { left: left.value });
  await nextTick();
  focusInView(seats[0]);
}

/* On a ring each li gives its seat's landing box, as the seat in it shrinks while the ring leaves, and the flight ends at the ring's top, as seat 0 sits near its bottom. */
function landing() {
  const el = rack.value;
  const ring = el ? isRing(el) : false;
  const boxes = seats.map((s) => (ring ? (s.parentElement ?? s) : s).getBoundingClientRect());
  return { seats: boxes, top: el && ring ? el.getBoundingClientRect().top : (boxes[0]?.top ?? 0) };
}

/* A turned bastion that becomes a phone's ring has no seats to show, so focus inside them moves on. */
const phone = useMediaQuery(UNDER_48EM);
watch(phone, (on) => {
  if (on && breaker.value) keepFocus();
});

watch(players, (n) => {
  reset();
  changed.value = true;
  live.value = t(n === 1 ? 'incursion.calebrena.bastion.resetOne' : 'incursion.calebrena.bastion.resetMany', { players: n });
});

onMounted(() => {
  if (rack.value) rackEnd.value = { root: rack.value, seats, setAway: (on) => (away.value = on), landing };
});

onBeforeUnmount(() => {
  timers.forEach(clearTimeout);
  crashed.value = new Set();
  breaker.value = false;
  if (rackEnd.value?.root === rack.value) rackEnd.value = null;
});
</script>

<template>
  <CalebrenaBand
    id="bastion"
    ref="root"
    labelledby="bastion-title"
    ground="lattice"
    rays
    :ray-strength="breaker ? RAY_STRENGTH.breaker : undefined"
    :edge-seed="0"
    class="c-cal-bastion"
    :class="{ 'is-breaker': breaker, 'is-flashing': flashing }"
  >
    <template #behind>
      <ArtFrame
        v-if="breakerArt && primed"
        class="c-cal-bastion__painting"
        :art="{ src: breakerArt, alt: '' }"
        ratio="auto"
        :focal="{ x: 0.5, y: 0.3 }"
        :size="{ width: 960, height: BOSS_PAINTING_HEIGHT_AT_960 }"
        :sources="breakerSources"
        sizes="100vw"
        aria-hidden="true"
      />
    </template>

    <div class="c-cal-bastion__body">
      <p class="c-cal-bastion__arsenal">{{ t('incursion.calebrena.bastion.arsenal') }}</p>
      <ul ref="rack" class="c-cal-bastion__rack" :style="{ '--seats': hands.length }" :data-away="away || undefined" :data-gone="ringGone || undefined" :aria-label="t('incursion.calebrena.bastion.rackLabel')" aria-describedby="bastion-invite">
        <li v-for="(hand, i) in hands" :key="hand.key" :style="seatSpots[i]">
          <HandSeat
            :ref="seatRef(i)"
            as="button"
            type="button"
            class="c-cal-bastion__seat"
            :hand="hand"
            :art="hand.art"
            :letter="hand.letter"
            :sizes="RACK_SEAT_SIZES"
            plate
            ring
            :crashed="crashed.has(hand.key)"
            :hit="hits.has(i)"
            :armed="!breaker && !crashed.has(hand.key)"
            :aria-label="t(crashed.has(hand.key) ? 'incursion.calebrena.bastion.crashed' : 'incursion.calebrena.bastion.crash', { name: hand.name, health: hand.health })"
            :aria-disabled="breaker || crashed.has(hand.key) ? 'true' : undefined"
            @click="crash(i)"
          />
        </li>
      </ul>
      <p class="c-cal-bastion__caption" :class="{ 'has-crash': crashLine }">
        <span id="bastion-invite" class="c-cal-bastion__invite">{{ t('incursion.calebrena.bastion.caption') }}</span>
        <!-- aria-hidden: the live region has already spoken this line, and the rack stays described by the invitation. -->
        <span v-if="crashLine" class="c-cal-bastion__crashed" aria-hidden="true">{{ crashLine }}</span>
      </p>

      <MissingCardNote class="c-cal-bastion__missing" :slug="cardParam.missing.value" @dismiss="cardParam.dismissMissing()" />

      <div class="c-cal-bastion__group">
        <div class="c-cal-bastion__altar">
          <div class="c-cal-bastion__tokens" aria-hidden="true">
            <CalebrenaToken v-for="tok in tokens" :key="`${total}-${tok.i}`" class="c-cal-bastion__token" :class="{ 'is-gone': tok.gone }" :style="tok.style" sizes="3rem" />
          </div>
          <div class="c-cal-bastion__card">
            <button ref="openButton" type="button" class="c-cal-bastion__open" aria-haspopup="dialog" :aria-label="t('incursion.calebrena.bastion.cardOpen')" @click="openSide">
              <span class="c-cal-bastion__flip">
                <span v-for="(src, i) in sides.slice(0, primed ? 2 : 1)" :key="src" class="c-cal-bastion__side" :class="`c-cal-bastion__side--${i ? 'back' : 'front'}`">
                  <ArtFrame :art="{ src, alt: '' }" natural :size="CARD_FACE" :sources="cardSources[i]" :sizes="CARD_SIZES" />
                </span>
              </span>
            </button>
          </div>
          <!-- Over the ring's seats, which reach her card's corner on phones, so a tap on the ⤢ opens her card; a keyboard reader has the card's own button. -->
          <div class="c-cal-bastion__card c-cal-bastion__card--zoom" aria-hidden="true" :style="{ aspectRatio: `${CARD_FACE.width} / ${CARD_FACE.height}` }">
            <span class="c-cal-bastion__zoom" @click="zoomIn">⤢</span>
          </div>
          <div class="c-cal-bastion__flash" aria-hidden="true"></div>
        </div>

        <div class="c-cal-bastion__text">
          <h2 id="bastion-title" class="c-cal-bastion__title">
            <span class="c-cal-bastion__line" :aria-hidden="breaker ? 'true' : undefined">{{ t('incursion.calebrena.bastion.heading') }}</span>
            <span class="c-cal-bastion__line" :aria-hidden="breaker ? undefined : 'true'">{{ t('incursion.calebrena.bastion.headingBreaker') }}</span>
          </h2>
          <div v-if="breaker" class="c-cal-bastion__turned">
            <p class="c-cal-bastion__lore">{{ t('incursion.calebrena.bastion.lore') }}</p>
            <TextLink :to="{ hash: '#rules' }" @click="toBreaker">{{ t('incursion.calebrena.bastion.toBreaker') }}</TextLink>
            <button ref="again" type="button" class="c-cal-bastion__again" @click="restart">{{ t('incursion.calebrena.bastion.again') }}</button>
          </div>
          <p class="l-sr-only" aria-live="polite">{{ live }}</p>
        </div>

        <div v-show="!breaker" class="c-cal-bastion__side-col">
          <p class="l-sr-only">{{ stats }}</p>
          <div class="c-cal-bastion__vital c-cal-bastion__vital--health">
            <span :key="health" class="c-cal-bastion__hp" :class="{ 'is-pop': changed }" aria-hidden="true">{{ health }}</span>
            <div class="c-cal-bastion__vital-text">
              <p class="c-cal-bastion__words">{{ healthLine[0] }}<b>{{ t('incursion.calebrena.bastion.healthLabel') }}</b>{{ healthLine[1] }}</p>
              <PlayerCount v-model="players" stretch class="c-cal-bastion__players" />
            </div>
          </div>
          <div class="c-cal-bastion__vital">
            <span class="c-cal-bastion__count" aria-hidden="true">
              <CalebrenaToken sizes="3.5rem" />
              <b :key="left" :class="{ 'is-pop': changed }">{{ left }}</b>
            </span>
            <p class="c-cal-bastion__words">{{ bastionLine[0] }}<b>{{ t('incursion.calebrena.bastion.bastionLabel') }}</b>{{ bastionLine[1] }}</p>
          </div>
          <TextLink :to="{ hash: '#story' }">{{ t('incursion.calebrena.bastion.story') }}</TextLink>
        </div>
      </div>
    </div>
  </CalebrenaBand>

  <CardDetail
    :open="cardParam.open.value"
    :row="zoomedRow"
    :printing="cardParam.printing.value"
    @close="cardParam.close()"
    @printing="cardParam.setPrinting($event)"
  />
</template>

<style>
.c-cal-bastion {
  padding-block: clamp(3rem, 6vw, 4.5rem) clamp(3.5rem, 7vw, 5.5rem);
}

.c-cal-band.c-cal-bastion::before {
  background:
    radial-gradient(60% 55% at 50% 100%, rgba(var(--rgb-threat), 0.16), transparent 70%),
    linear-gradient(var(--color-bg), transparent 22%, transparent 78%, var(--color-bg));
}

/* Scoped under the band so it wins over ArtFrame's own frame whatever order their CSS loads in. */
.c-cal-bastion .c-cal-bastion__painting {
  position: absolute;
  inset: 0;
  background: none;
}

.c-cal-bastion__painting img {
  opacity: 0;
  filter: saturate(0.8);
  mask: radial-gradient(70% 70% at 50% 60%, var(--color-bg) 30%, transparent 85%);
  transition: opacity var(--dur-cal-reveal);
}

.c-cal-bastion.is-breaker .c-cal-bastion__painting img {
  opacity: 0.24;
}

.c-cal-bastion__body {
  position: relative;
}

/* Wider screens hang the line in the band's top padding, so the rack stays where the flight lands it. */
.c-cal-bastion__arsenal {
  position: absolute;
  left: 0;
  right: 0;
  bottom: calc(100% + clamp(0.5rem, 1.5vw, 1.25rem));
  margin: 0;
  font: 600 var(--size-cal-arsenal) / 1.25 var(--font-label);
  text-align: center;
  color: var(--color-ink-muted);
}

.c-cal-bastion__rack {
  display: grid;
  grid-template-columns: repeat(var(--seats), minmax(0, 1fr));
  gap: clamp(0.4rem, 1vw, 0.9rem);
  margin: 0 0 calc(clamp(1.5rem, 3vw, 2.5rem) - clamp(0.5rem, 1.5vw, 1.25rem));
  padding: 0;
  list-style: none;
}

/* Opacity, not visibility: a hidden seat would lose its focus while the flight carries the row. */
.c-cal-bastion__rack[data-away] {
  opacity: 0;
  pointer-events: none;
}

.c-cal-bastion__seat {
  width: 100%;
  max-width: 7rem;
  margin: 0 auto;
  cursor: pointer;
}

.c-cal-bastion__seat[aria-disabled='true'] {
  cursor: default;
}

.c-cal-bastion__caption {
  margin: 0 0 clamp(1.5rem, 3vw, 2.5rem);
  font: 600 var(--size-body) var(--font-label);
  text-align: center;
  color: var(--color-ink-muted);
  transition: opacity var(--dur-4);
}

.c-cal-bastion__missing {
  justify-content: center;
  margin: 0 auto clamp(1.5rem, 3vw, 2.5rem);
}

.c-cal-bastion.is-breaker .c-cal-bastion__caption {
  opacity: 0;
}

.c-cal-bastion__crashed {
  display: none;
}

.c-cal-bastion__group {
  display: grid;
  grid-template-columns: minmax(15rem, 21rem) minmax(0, 27rem);
  grid-template-areas:
    'altar text'
    'altar side';
  justify-content: center;
  align-items: end;
  column-gap: clamp(2.5rem, 5vw, 4.5rem);
  row-gap: var(--space-6);
}

.c-cal-bastion__altar {
  position: relative;
  grid-area: altar;
  align-self: center;
  width: 100%;
  aspect-ratio: 1;
  margin: 0 auto;
}

.c-cal-bastion__tokens {
  position: absolute;
  inset: 0;
}

.c-cal-bastion__token {
  position: absolute;
  /* A token whose place on the ring falls on her card moves out along its line until its box clears the card by --cal-altar-token-gap; --round-1-x and --round-1-y are 1 / |cos| and 1 / |sin| of its angle. */
  --clear: calc(var(--cal-altar-token) / 2 + var(--cal-altar-token-gap));
  --reach: max(
    var(--cal-altar-token-radius),
    min((var(--cal-altar-card) / 2 + var(--clear)) * var(--round-1-x), (var(--cal-altar-card) * var(--cal-card-tall) / 2 + var(--clear)) * var(--round-1-y))
  );

  left: calc(50% + var(--reach) * var(--round-x));
  top: calc(50% + var(--reach) * var(--round-y));
  width: var(--cal-altar-token);
  translate: -50% -50%;
  transition:
    transform var(--dur-cal-settle) var(--ease-out),
    opacity var(--dur-cal-settle);
}

.c-cal-bastion__token img {
  filter: drop-shadow(0 0.4rem 0.6rem rgba(var(--rgb-shade), 0.6));
}

.c-cal-bastion__token.is-gone {
  opacity: 0;
  transform: scale(1.8);
}

.c-cal-bastion__card {
  position: absolute;
  left: 50%;
  top: 50%;
  width: var(--cal-altar-card);
  translate: -50% -50%;
  perspective: 1400px;
}

.c-cal-bastion__card--zoom {
  z-index: var(--z-top);
  pointer-events: none;
}

.c-cal-bastion__open {
  position: relative;
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  background: none;
  cursor: zoom-in;
}

.c-cal-bastion__flip {
  position: relative;
  display: block;
  transform-style: preserve-3d;
  transition: transform var(--dur-cal-reveal) var(--ease-in-out);
}

.c-cal-bastion.is-breaker .c-cal-bastion__flip {
  transform: rotateY(180deg);
}

.c-cal-bastion__side {
  display: block;
  backface-visibility: hidden;
}

/* Scoped under the face so it wins over ArtFrame's own frame whatever order their CSS loads in: the card's shadow reaches past its box. */
.c-cal-bastion__side .c-art {
  overflow: visible;
  background: none;
}

.c-cal-bastion__side img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: var(--radius-cal-card);
  box-shadow:
    0 1rem 2.4rem rgba(var(--rgb-shade), 0.7),
    0 0 3rem rgba(var(--rgb-threat), 0.35);
}

.c-cal-bastion__side--back {
  position: absolute;
  inset: 0;
  transform: rotateY(180deg);
}

/* Her back face fills the front face's box, which sets the card's height. */
.c-cal-bastion__side--back .c-art,
.c-cal-bastion__side--back .c-art img {
  height: 100%;
}

.c-cal-bastion__altar {
  --card-lit:
    0 0 0 2px var(--color-ink),
    0 1rem 2.4rem rgba(var(--rgb-shade), 0.7),
    0 0 3rem rgba(var(--rgb-threat), 0.55);
}

.c-cal-bastion__open:hover .c-cal-bastion__side img,
.c-cal-bastion__open:focus-visible .c-cal-bastion__side img {
  box-shadow: var(--card-lit);
}

/* Apart from the rule above, as a browser without :has() drops a whole selector list that holds it. */
.c-cal-bastion__altar:has(.c-cal-bastion__zoom:hover) .c-cal-bastion__side img {
  box-shadow: var(--card-lit);
}

.c-cal-bastion__zoom {
  position: absolute;
  right: 0.4rem;
  top: 0.4rem;
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  background: rgba(var(--rgb-bg), 0.8);
  box-shadow: inset 0 0 0 1px var(--color-line-strong);
  color: var(--color-ink);
  font-size: 1rem;
  opacity: 0.85;
  pointer-events: auto;
  cursor: zoom-in;
  transition: opacity var(--dur-2);
}

.c-cal-bastion__zoom:hover {
  opacity: 1;
}

.c-cal-bastion__altar:has(.c-cal-bastion__open:hover, .c-cal-bastion__open:focus-visible) .c-cal-bastion__zoom {
  opacity: 1;
}

.c-cal-bastion__flash {
  position: absolute;
  inset: -20%;
  z-index: var(--z-top);
  pointer-events: none;
  background: var(--pattern-lattice) center / 46px 80px;
  opacity: 0;
  mask: radial-gradient(circle, var(--color-bg) 0 20%, transparent 21%) center / 0 0 no-repeat;
}

.c-cal-bastion.is-flashing .c-cal-bastion__flash {
  animation: c-cal-bastion-fold var(--dur-cal-reveal) var(--ease-in-out);
}

@keyframes c-cal-bastion-fold {
  0% {
    opacity: 0;
    mask-size: 0 0;
  }

  30% {
    opacity: 1;
    filter: drop-shadow(0 0 6px rgba(var(--rgb-threat), 1));
  }

  100% {
    opacity: 0;
    mask-size: 500% 500%;
  }
}

.c-cal-bastion__text {
  grid-area: text;
}

/* The line not showing is lifted out of the layout, which keeps the World Breaker state no taller than the World Builder one. */
.c-cal-bastion__title {
  position: relative;
  display: grid;
  font-size: clamp(2.25rem, 3.6vw, 3.5rem);
  line-height: 1;
  letter-spacing: -0.01em;
  text-wrap: balance;
}

.c-cal-bastion__line {
  grid-area: 1 / 1;
  transition:
    opacity var(--dur-cal-slow) var(--ease-out),
    filter var(--dur-cal-slow) var(--ease-out);
}

.c-cal-bastion__line + .c-cal-bastion__line {
  position: absolute;
  inset: auto 0 0;
  opacity: 0;
  filter: blur(10px);
}

.c-cal-bastion.is-breaker .c-cal-bastion__line:first-child {
  position: absolute;
  inset: 0 0 auto;
  opacity: 0;
  filter: blur(10px);
}

.c-cal-bastion.is-breaker .c-cal-bastion__line + .c-cal-bastion__line {
  position: static;
  opacity: 1;
  filter: none;
}

.c-cal-bastion__turned {
  display: grid;
  justify-items: start;
  gap: 0.6rem;
  margin-top: var(--space-4);
  animation: c-cal-bastion-in var(--dur-4) var(--ease-out);
}

@keyframes c-cal-bastion-in {
  from {
    opacity: 0;
    transform: translateY(0.6rem);
  }
}

.c-cal-bastion__lore {
  max-width: 34rem;
  font-size: var(--size-body-l);
  line-height: 1.55;
  color: var(--color-ink-muted);
  text-wrap: pretty;
}

/* focusInView() glides a focused control that sits above the window to just under the nav. */
.c-cal-bastion__seat,
.c-cal-bastion__again {
  scroll-margin-top: var(--scroll-offset);
}

.c-cal-bastion__again {
  min-height: 2.75rem;
  padding: 0;
  border: 0;
  background: none;
  font: 500 var(--size-body-s) var(--font-body);
  color: var(--color-ink-muted);
  text-decoration: underline;
  text-decoration-color: var(--color-line-strong);
  text-underline-offset: 0.25em;
  cursor: pointer;
}

.c-cal-bastion__again:hover {
  color: var(--color-ink);
  text-decoration-color: var(--color-ink);
}

.c-cal-bastion__side-col {
  grid-area: side;
  align-self: start;
  display: grid;
  justify-items: start;
  gap: 1.4rem;
}

.c-cal-bastion__vital {
  display: flex;
  align-items: center;
  gap: 1.1rem;
}

.c-cal-bastion__hp {
  display: grid;
  flex: none;
  place-items: center;
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 50%;
  box-shadow: inset 0 0 0 2px var(--color-ink);
  font: 700 1.5rem var(--font-display);
  font-variant-numeric: tabular-nums;
}

.c-cal-bastion__count {
  position: relative;
  flex: none;
  width: 3.5rem;
}

.c-cal-bastion__count img {
  filter: drop-shadow(0 0.3rem 0.5rem rgba(var(--rgb-shade), 0.6));
}

.c-cal-bastion__count b {
  position: absolute;
  right: -0.35rem;
  bottom: -0.3rem;
  display: grid;
  place-items: center;
  min-width: 1.6rem;
  height: 1.6rem;
  padding: 0 0.3rem;
  border-radius: var(--radius-pill);
  background: var(--color-ink);
  color: var(--color-bg);
  font: 700 var(--size-body) / 1 var(--font-display);
  font-variant-numeric: tabular-nums;
}

.c-cal-bastion__hp.is-pop,
.c-cal-bastion__count b.is-pop {
  animation: c-cal-bastion-pop var(--dur-cal-settle) var(--ease-out);
}

@keyframes c-cal-bastion-pop {
  40% {
    scale: 1.2;
    box-shadow:
      inset 0 0 0 2px var(--color-ink-bright),
      0 0 1.2rem rgba(var(--rgb-threat), 0.9);
  }
}

.c-cal-bastion__words {
  font-size: var(--size-body);
  line-height: 1.45;
  color: var(--color-ink-muted);
}

.c-cal-bastion__words b {
  font-weight: 600;
  color: var(--color-ink);
}

.c-cal-bastion__players {
  margin-top: 0.45rem;
}

@media (max-width: 47.99em) {
  .c-cal-bastion__body {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }

  .c-cal-bastion__missing,
  .c-cal-bastion__text,
  .c-cal-bastion__side-col {
    margin-top: var(--space-7);
  }

  .c-cal-bastion__group {
    display: contents;
  }

  /* Their wide areas name no cell here, and an unknown area adds tracks to the grid. */
  .c-cal-bastion__text,
  .c-cal-bastion__side-col {
    grid-area: auto;
  }

  /* Here it can run to two lines, more than the band's top padding holds, so it takes the first row and the ring the second. */
  .c-cal-bastion__arsenal {
    position: static;
    grid-area: 1 / 1;
    margin-bottom: var(--space-4);
  }

  .c-cal-bastion__rack,
  .c-cal-bastion__altar {
    grid-area: 2 / 1;
    width: 100%;
    max-width: var(--width-cal-ring);
    aspect-ratio: 1;
    margin: 0 auto;
  }

  /* isRing() in site/calebrenaRow.ts reads --cal-rack-ring: 1 as the ring. */
  .c-cal-bastion__rack {
    --cal-rack-ring: 1;

    position: relative;
    z-index: var(--z-above);
    display: block;
    /* Clicks between the seats fall through to her card. */
    pointer-events: none;
  }

  .c-cal-bastion__rack li {
    position: absolute;
    left: var(--seat-x);
    top: var(--seat-y);
    width: var(--seat-w);
    translate: -50% -50%;
  }

  .c-cal-bastion__seat {
    max-width: none;
    transition:
      opacity var(--dur-cal-ring-leave) var(--ease-out),
      scale var(--dur-cal-ring-leave) var(--ease-out),
      visibility 0s;
  }

  /* The seats take clicks while the row is home and she has not turned, which leaves the seats under the flying copies and a leaving ring to her card. */
  .c-cal-bastion:not(.is-breaker) .c-cal-bastion__rack:not([data-away]) .c-cal-bastion__seat {
    pointer-events: auto;
  }

  /* As she turns, the ring leaves one Hand after another, then drops out of the accessibility tree. */
  .c-cal-bastion.is-breaker .c-cal-bastion__seat {
    --after: calc(var(--seat-i) * var(--dur-cal-ring-step));

    opacity: 0;
    scale: var(--cal-ring-leave-scale);
    visibility: hidden;
    transition:
      opacity var(--dur-cal-ring-leave) var(--ease-out) var(--after),
      scale var(--dur-cal-ring-leave) var(--ease-out) var(--after),
      visibility 0s linear calc(var(--dur-cal-ring-leave) + var(--after));
  }

  /* Hidden once the last seat has gone, so the emptied list leaves the accessibility tree too. */
  .c-cal-bastion__rack[data-gone] {
    visibility: hidden;
  }

  /* A window that becomes a phone's after she has turned would replay the seats' leave. */
  .c-cal-bastion__rack[data-gone] .c-cal-bastion__seat {
    transition: none;
  }

  .c-cal-bastion__card {
    width: var(--cal-ring-card);
    transition: width var(--dur-cal-slow) var(--ease-in-out);
  }

  .c-cal-bastion.is-breaker .c-cal-bastion__card {
    width: var(--cal-ring-card-breaker);
  }

  /* Her ring leaves as she turns, and its line with it. */
  .c-cal-bastion__arsenal {
    transition: opacity var(--dur-4);
  }

  .c-cal-bastion.is-breaker .c-cal-bastion__arsenal {
    opacity: 0;
  }

  /* Her tokens lie on her card's picture here, so clicks pass through them to it. */
  .c-cal-bastion__tokens {
    z-index: var(--z-raised);
    pointer-events: none;
  }

  /* Smaller on the ring's smaller card, so her tokens below it keep clear. */
  .c-cal-bastion__zoom {
    right: 0.3rem;
    top: 0.3rem;
    width: 1.5rem;
    height: 1.5rem;
    font-size: 0.8rem;
  }

  .c-cal-bastion__token {
    left: calc(50% + var(--cal-ring-token-across) * var(--card-x));
    top: calc(var(--cal-ring-picture-y) + var(--cal-ring-token-down) * var(--card-y));
    width: var(--cal-ring-token);
  }

  .c-cal-bastion__caption {
    display: grid;
    place-items: center;
    min-height: 2lh;
    margin: var(--space-2) 0 0;
  }

  /* Both lines share one cell, so the taller sets the caption's height and a crash leaves the text below in place. */
  .c-cal-bastion__invite,
  .c-cal-bastion__crashed {
    grid-area: 1 / 1;
  }

  .c-cal-bastion__caption.has-crash .c-cal-bastion__invite {
    visibility: hidden;
  }

  .c-cal-bastion__crashed {
    display: block;
  }

  /* Her health row spans the column, so the player count beside her health number can fill the rest. */
  .c-cal-bastion__vital--health {
    flex-wrap: wrap;
    justify-self: stretch;
  }

  /* With less than 11rem beside her health number (large text), the words and the player count take a row of their own. */
  .c-cal-bastion__vital-text {
    flex: 1 1 11rem;
    min-width: 0;
  }

  .c-cal-bastion__players {
    margin-top: 0.6rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-cal-bastion__flip,
  .c-cal-bastion__line,
  .c-cal-bastion__token,
  .c-cal-bastion__seat,
  .c-cal-bastion.is-breaker .c-cal-bastion__seat,
  .c-cal-bastion__card {
    transition: none;
  }

  .c-cal-bastion.is-flashing .c-cal-bastion__flash,
  .c-cal-bastion__turned,
  .c-cal-bastion__hp.is-pop,
  .c-cal-bastion__count b.is-pop {
    animation: none;
  }
}

/* Forced colours drop box-shadows and fills, so her health number keeps its ring as an outline and the token count's badge takes the system highlight. */
@media (forced-colors: active) {
  .c-cal-bastion__hp {
    outline: 2px solid CanvasText;
    outline-offset: -2px;
  }

  .c-cal-bastion__count b {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }
}

/* Printed, both ends of the row show, wherever the flight has it. */
@media print {
  .c-cal-bastion__rack[data-away] {
    opacity: 1;
  }
}
</style>
