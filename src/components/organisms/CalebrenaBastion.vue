<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import TextLink from '@/components/atoms/TextLink.vue';
import CalebrenaBand from '@/components/molecules/CalebrenaBand.vue';
import HandSeat from '@/components/molecules/HandSeat.vue';
import MissingCardNote from '@/components/molecules/MissingCardNote.vue';
import PlayerCount from '@/components/molecules/PlayerCount.vue';
import CardDetail from '@/components/organisms/CardDetail.vue';
import { useCardParam } from '@/composables/useCardParam';
import { useCalebrenaRow } from '@/composables/useCalebrenaRow';
import { t } from '@/content';
import { BOSS_PAINTING_HEIGHT_AT_960, bossCardFace, bosses, calebrena, calebrenaTableArt } from '@/data/universe';
import { tokenMs } from '@/site/calebrena';
import { RACK_SEAT_SIZES, SEATED_HANDS, ringSeat } from '@/site/calebrenaRow';
import { cardBySlug } from '@/site/cards';
import { plainClick } from '@/site/glide';
import { asset, pictureSources } from '@/site/links';
import { slotted } from '@/site/paths';

const players = defineModel<number>('players', { required: true });
const emit = defineEmits<{ 'to-breaker': [] }>();

/* Her tokens' distance from the altar's centre, in % of its width. */
const TOKEN_RADIUS = 44;
/* On phones her tokens sit on her card's picture in rows of up to CARD_ROW, CARD_ACROSS and CARD_DOWN apart, in % of the square altar. */
const CARD_ROW = 4;
const CARD_ACROSS = 7.6;
const CARD_DOWN = 8.6;

const hands = SEATED_HANDS;
/* Each seat's place in her ring of Hands, which only phones lay out, and its order in the ring's leaving. */
const seatSpots = hands.map((_, i) => {
  const at = ringSeat(i);
  return { '--seat-x': `${at.x}%`, '--seat-y': `${at.y}%`, '--seat-i': i };
});
/* Her two faces by printed card ID, World Builder first, with the card-detail slug each opens. */
const sides = (['TI-007X-EN', 'TI-008X-EN'] as const).map((id) => bossCardFace(id, 480));
const SIDE_SLUGS = ['calebrena-world-builder', 'calebrena-world-breaker'] as const;
const cardSources = sides.map((src) => pictureSources(src));
const breakerArt = bosses.find((b) => b.id === 'calebrena-world-breaker')?.art.src ?? null;
const breakerSources = pictureSources(breakerArt);
const tokenSrc = asset(calebrenaTableArt.bastionToken);
const tokenSources = pictureSources(calebrenaTableArt.bastionToken);

const total = computed(() => players.value * calebrena.bastionPerPlayer);
const health = computed(() => players.value * calebrena.healthPerPlayer);
const left = ref(total.value);
const hits = ref(new Set<number>());
const { crashed, turned: breaker, rack: rackEnd } = useCalebrenaRow();
const flashing = ref(false);
const changed = ref(false);
const live = ref('');
/* The last crash's line, which the phone caption shows because a ring seat hides the Hand's name. */
const crashLine = ref('');
/* Her card opens in the site's card detail, by `?card=`, on whichever side she shows. */
const cardParam = useCardParam({ isKnown: (slug) => Boolean(cardBySlug(slug)) });
const zoomedRow = computed(() => (cardParam.slug.value ? cardBySlug(cardParam.slug.value) : null));

/* A modified click opens the rules in a new tab, so this tab's rules stay as they are. */
function toBreaker(event: MouseEvent) {
  if (plainClick(event)) emit('to-breaker');
}
/* Her World Breaker art mounts once this is true, after the first Hand is hit. */
const primed = ref(false);

const healthLine = computed(() => slotted(t('incursion.calebrena.bastion.health', { perPlayer: calebrena.healthPerPlayer }), 'label'));
const bastionLine = computed(() => slotted(t('incursion.calebrena.bastion.bastion', { perPlayer: calebrena.bastionPerPlayer }), 'label'));
const stats = computed(() =>
  t(left.value === 1 ? 'incursion.calebrena.bastion.statsOne' : 'incursion.calebrena.bastion.statsMany', { left: left.value, hp: health.value, perPlayer: calebrena.healthPerPlayer }),
);

/* Each token carries both places, round the altar and on her card, and the stylesheet picks one for the screen. */
const tokens = computed(() => {
  const rows = Math.ceil(total.value / CARD_ROW);
  return Array.from({ length: total.value }, (_, i) => {
    const a = -Math.PI / 2 + ((i + 0.5) * 2 * Math.PI) / total.value;
    const row = Math.floor(i / CARD_ROW);
    const inRow = Math.min(CARD_ROW, total.value - row * CARD_ROW);
    return {
      style: {
        '--round-x': `${50 + TOKEN_RADIUS * Math.cos(a)}%`,
        '--round-y': `${50 + TOKEN_RADIUS * Math.sin(a)}%`,
        '--card-x': `${50 + ((i % CARD_ROW) - (inRow - 1) / 2) * CARD_ACROSS}%`,
        '--card-dy': `${(row - (rows - 1) / 2) * CARD_DOWN}%`,
      },
      gone: i >= left.value,
    };
  });
});

const root = ref<{ $el: HTMLElement } | null>(null);
const rack = ref<HTMLElement | null>(null);
const seats: HTMLElement[] = [];
const seatRef = (i: number) => (c: unknown) => {
  seats[i] = (c as ComponentPublicInstance | null)?.$el as HTMLElement;
};
const again = ref<HTMLElement | null>(null);
const away = ref(false);
const timers = new Set<ReturnType<typeof setTimeout>>();

const el = () => root.value?.$el ?? document.documentElement;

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
  left.value = total.value;
  hits.value = new Set();
  crashed.value = new Set();
  breaker.value = false;
  flashing.value = false;
  crashLine.value = '';
}

/* The ring hides its seats as she turns, which would drop the focus of a reader inside it to the page. */
function keepFocus() {
  const el = rack.value;
  if (!el || !el.contains(document.activeElement) || getComputedStyle(el).getPropertyValue('--cal-rack-ring').trim() !== '1') return;
  void nextTick(() => again.value?.focus({ preventScroll: true }));
}

function turn() {
  flashing.value = true;
  later('--dur-cal-settle', () => {
    breaker.value = true;
    live.value = t('incursion.calebrena.bastion.liveTurn');
    keepFocus();
  });
  later('--dur-cal-reveal', () => (flashing.value = false));
}

function crash(i: number) {
  const hand = hands[i];
  if (breaker.value || left.value <= 0 || crashed.value.has(hand.key) || hits.value.has(i)) return;
  primed.value = true;
  hits.value = new Set(hits.value).add(i);
  later('--dur-cal-hit', () => {
    const rest = new Set(hits.value);
    rest.delete(i);
    hits.value = rest;
    crashed.value = new Set(crashed.value).add(hand.key);
    left.value -= 1;
    changed.value = true;
    live.value = t('incursion.calebrena.bastion.liveCrash', { name: hand.name, left: left.value });
    crashLine.value = live.value;
    if (left.value === 0) {
      later('--dur-cal-settle', turn);
      return;
    }
    const next = hands.findIndex((h, j) => j > i && !crashed.value.has(h.key));
    const wrap = hands.findIndex((h) => !crashed.value.has(h.key));
    seats[next >= 0 ? next : wrap]?.focus({ preventScroll: true });
  });
}

async function restart() {
  reset();
  await nextTick();
  seats[0]?.focus({ preventScroll: true });
}

watch(players, (n) => {
  reset();
  changed.value = true;
  live.value = t(n === 1 ? 'incursion.calebrena.bastion.resetOne' : 'incursion.calebrena.bastion.resetMany', { players: n });
});

onMounted(() => {
  if (rack.value) rackEnd.value = { root: rack.value, seats, setAway: (on) => (away.value = on) };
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
    :ray-strength="breaker ? 0.12 : undefined"
    :edge-seed="0"
    class="c-cal-bastion"
    :class="{ 'is-breaker': breaker, 'is-flashing': flashing }"
  >
    <template #behind>
      <picture v-if="breakerArt && primed" class="c-cal-bastion__painting" aria-hidden="true">
        <source v-for="source in breakerSources" :key="source.type" :type="source.type" :srcset="source.srcset" sizes="100vw" />
        <img :src="asset(breakerArt)" alt="" width="960" :height="BOSS_PAINTING_HEIGHT_AT_960" loading="lazy" decoding="async" />
      </picture>
    </template>

    <div class="c-cal-bastion__body">
      <ul ref="rack" class="c-cal-bastion__rack" :style="{ '--seat-last': hands.length - 1 }" :data-away="away || undefined" :aria-label="t('incursion.calebrena.bastion.rackLabel')" aria-describedby="bastion-caption">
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
            :aria-label="t(crashed.has(hand.key) ? 'incursion.calebrena.bastion.crashed' : 'incursion.calebrena.bastion.crash', { name: hand.name, health: hand.health })"
            :aria-disabled="breaker || crashed.has(hand.key) ? 'true' : undefined"
            @click="crash(i)"
          />
        </li>
      </ul>
      <p id="bastion-caption" class="c-cal-bastion__caption" :class="{ 'has-crash': crashLine }">
        <span class="c-cal-bastion__invite">{{ t('incursion.calebrena.bastion.caption') }}</span>
        <span v-if="crashLine" class="c-cal-bastion__crashed">{{ crashLine }}</span>
      </p>

      <MissingCardNote class="c-cal-bastion__missing" :slug="cardParam.missing.value" @dismiss="cardParam.dismissMissing()" />

      <div class="c-cal-bastion__group">
        <div class="c-cal-bastion__altar">
          <div class="c-cal-bastion__tokens" aria-hidden="true">
            <picture v-for="(tok, i) in tokens" :key="`${total}-${i}`" class="c-cal-bastion__token" :class="{ 'is-gone': tok.gone }" :style="tok.style">
              <source v-for="source in tokenSources" :key="source.type" :type="source.type" :srcset="source.srcset" sizes="3rem" />
              <img :src="tokenSrc" alt="" width="240" height="255" loading="lazy" decoding="async" />
            </picture>
          </div>
          <div class="c-cal-bastion__card">
            <button type="button" class="c-cal-bastion__open" aria-haspopup="dialog" :aria-label="t('incursion.calebrena.bastion.cardOpen')" @click="cardParam.openCard(SIDE_SLUGS[breaker ? 1 : 0])">
              <span class="c-cal-bastion__flip">
                <picture v-for="(src, i) in sides.slice(0, primed ? 2 : 1)" :key="src" class="c-cal-bastion__side" :class="`c-cal-bastion__side--${i ? 'back' : 'front'}`">
                  <source v-for="source in cardSources[i]" :key="source.type" :type="source.type" :srcset="source.srcset" sizes="(max-width: 47.99em) 12rem, 11.5rem" />
                  <img :src="asset(src)" alt="" width="480" height="670" loading="lazy" decoding="async" />
                </picture>
              </span>
              <span class="c-cal-bastion__zoom" aria-hidden="true">⤢</span>
            </button>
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
              <picture>
                <source v-for="source in tokenSources" :key="source.type" :type="source.type" :srcset="source.srcset" sizes="3.5rem" />
                <img :src="tokenSrc" alt="" width="240" height="255" loading="lazy" decoding="async" />
              </picture>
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

.c-cal-bastion__painting img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 30%;
  opacity: 0;
  filter: saturate(0.8);
  mask: radial-gradient(70% 70% at 50% 60%, var(--color-bg) 30%, transparent 85%);
  transition: opacity var(--dur-cal-reveal);
}

.c-cal-bastion.is-breaker .c-cal-bastion__painting img {
  opacity: 0.24;
}

.c-cal-bastion__rack {
  display: grid;
  grid-template-columns: repeat(9, minmax(0, 1fr));
  gap: clamp(0.4rem, 1vw, 0.9rem);
  margin: 0 0 clamp(1.5rem, 3vw, 2.5rem);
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

.c-cal-bastion__seat:not([aria-disabled='true']):hover .c-hand-seat__back,
.c-cal-bastion__seat:focus-visible .c-hand-seat__back {
  box-shadow:
    inset 0 1px 0 rgba(var(--rgb-ink), 0.16),
    0 0 0 2px var(--color-ink),
    0 0 1.4rem rgba(var(--rgb-threat), 0.5);
}

.c-cal-bastion__caption {
  margin: calc(-1 * clamp(0.5rem, 1.5vw, 1.25rem)) 0 clamp(1.5rem, 3vw, 2.5rem);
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
  left: var(--round-x);
  top: var(--round-y);
  width: 12%;
  translate: -50% -50%;
  transition:
    transform var(--dur-cal-settle) var(--ease-out),
    opacity var(--dur-cal-settle);
}

.c-cal-bastion__token img {
  display: block;
  width: 100%;
  height: auto;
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
  width: 54%;
  translate: -50% -50%;
  perspective: 1400px;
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

.c-cal-bastion__side img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 4.5% / 3.2%;
  box-shadow:
    0 1rem 2.4rem rgba(var(--rgb-shade), 0.7),
    0 0 3rem rgba(var(--rgb-threat), 0.35);
}

.c-cal-bastion__side--back {
  position: absolute;
  inset: 0;
  transform: rotateY(180deg);
}

.c-cal-bastion__side--back img {
  height: 100%;
}

.c-cal-bastion__open:hover .c-cal-bastion__side img,
.c-cal-bastion__open:focus-visible .c-cal-bastion__side img {
  box-shadow:
    0 0 0 2px var(--color-ink),
    0 1rem 2.4rem rgba(var(--rgb-shade), 0.7),
    0 0 3rem rgba(var(--rgb-threat), 0.55);
}

.c-cal-bastion__zoom {
  position: absolute;
  z-index: var(--z-raised);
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
  transition: opacity var(--dur-2);
}

.c-cal-bastion__open:hover .c-cal-bastion__zoom,
.c-cal-bastion__open:focus-visible .c-cal-bastion__zoom {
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
  display: block;
  width: 100%;
  height: auto;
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

/* On phones the group's parts join the body's one column, with the rack laid over the altar in its first cell. */
@media (max-width: 47.99em) {
  .c-cal-bastion__body {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    row-gap: var(--space-7);
  }

  .c-cal-bastion__group {
    display: contents;
  }

  /* Their wide areas name no cell here, and an unknown area adds tracks to the grid. */
  .c-cal-bastion__text,
  .c-cal-bastion__side-col {
    grid-area: auto;
  }

  .c-cal-bastion__rack,
  .c-cal-bastion__altar {
    grid-area: 1 / 1;
    width: 100%;
    max-width: var(--width-cal-ring);
    aspect-ratio: 1;
    margin: 0 auto;
  }

  /* CalebrenaFlight and keepFocus() read --cal-rack-ring as 1 for the ring. */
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
    width: var(--cal-ring-seat);
    translate: -50% -50%;
  }

  .c-cal-bastion__seat {
    max-width: none;
    pointer-events: auto;
    transition:
      opacity var(--dur-cal-ring-leave) var(--ease-out),
      scale var(--dur-cal-ring-leave) var(--ease-out),
      visibility 0s;
  }

  /* The seats under the flying copies take no clicks until the flight lands. */
  .c-cal-bastion__rack[data-away] .c-cal-bastion__seat {
    pointer-events: none;
  }

  /* As she turns, the ring leaves one Hand after another, then drops out of the accessibility tree. */
  .c-cal-bastion.is-breaker .c-cal-bastion__seat {
    --after: calc(var(--seat-i) * var(--dur-cal-ring-step));

    opacity: 0;
    scale: var(--cal-ring-leave-scale);
    visibility: hidden;
    pointer-events: none;
    transition:
      opacity var(--dur-cal-ring-leave) var(--ease-out) var(--after),
      scale var(--dur-cal-ring-leave) var(--ease-out) var(--after),
      visibility 0s linear calc(var(--dur-cal-ring-leave) + var(--after));
  }

  /* Hidden once the last seat has gone, so the emptied list leaves the accessibility tree too. */
  .c-cal-bastion.is-breaker .c-cal-bastion__rack {
    visibility: hidden;
    transition: visibility 0s linear calc(var(--dur-cal-ring-leave) + var(--seat-last) * var(--dur-cal-ring-step));
  }

  .c-cal-bastion__card {
    width: var(--cal-ring-card);
    transition: width var(--dur-cal-slow) var(--ease-in-out);
  }

  .c-cal-bastion.is-breaker .c-cal-bastion__card {
    width: var(--cal-ring-card-breaker);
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
    left: var(--card-x);
    top: calc(var(--cal-ring-picture-y) + var(--card-dy));
    width: var(--cal-ring-token);
  }

  /* Two lines tall, so a crash's longer line leaves the text below in place. */
  .c-cal-bastion__caption {
    display: grid;
    place-items: center;
    min-height: 2lh;
    /* Takes back the body's --space-7 row gap, leaving --space-2 under the ring. */
    margin: calc(var(--space-2) - var(--space-7)) 0 0;
  }

  .c-cal-bastion__caption.has-crash .c-cal-bastion__invite {
    display: none;
  }

  .c-cal-bastion__crashed {
    display: inline;
  }

  /* Her health row spans the column, so the player count beside it can fill the rest. */
  .c-cal-bastion__vital--health {
    justify-self: stretch;
  }

  .c-cal-bastion__vital-text {
    flex: 1;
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
  .c-cal-bastion.is-breaker .c-cal-bastion__rack,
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

/* Printed, both ends of the row show, wherever the flight has it. */
@media print {
  .c-cal-bastion__rack[data-away] {
    opacity: 1;
  }
}
</style>
