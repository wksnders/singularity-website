<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import HandSeat from '@/components/molecules/HandSeat.vue';
import { useCalebrenaRow } from '@/composables/useCalebrenaRow';
import { useMediaQuery, viewHeight } from '@/composables/useMediaQuery';
import { useScrollFrame } from '@/composables/useScrollFrame';
import { RACK_SEAT_SIZES, SEATED_HANDS } from '@/site/calebrenaRow';

const { crashed, turned, hero, rack } = useCalebrenaRow();

/* Fractions of the flight: where the first block starts turning, each next seat's delay, and one turn's length. */
const TURN_FROM = 0.06;
const TURN_STAGGER = 0.03;
const TURN_SPAN = 0.3;
/* Into a phone's ring, in fractions of the flight: when each Hand grows, when each letter fades, and each next seat's delay. */
const GROW_FROM = 0.55;
const GROW_TO = 0.95;
const FADE_FROM = 0.62;
const FADE_TO = 0.9;
const RING_STAGGER = 0.015;
/* A Hand's scale as it starts to grow, and a letter's landing width as a share of its ring seat's. */
const GROW_START = 0.6;
const LETTER_LANDS = 0.6;

const hands = SEATED_HANDS;

const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
const layer = ref<HTMLElement | null>(null);
const curling = ref(false);
const flying: HTMLElement[] = [];
const flyRef = (i: number) => (c: unknown) => {
  flying[i] = (c as ComponentPublicInstance | null)?.$el as HTMLElement;
};
/* Read from the page's CSS on each change of width: in block units the block's width, a seat's hand box with its gap and the gap under a Hand at each end, then the share of the hero's Hands that show at rest, and whether the rack is a phone's ring. */
let geometry = { block: 0, hand: 0, heroGap: 0, rackGap: 0, handsAtRest: 1, ring: false };
let lastWidth = 0;

const num = (style: CSSStyleDeclaration, name: string) => Number(style.getPropertyValue(name)) || 0;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

function land() {
  hero.value?.setAway(false);
  rack.value?.setAway(false);
  layer.value?.toggleAttribute('data-on', false);
}

function frame() {
  const start = hero.value;
  const end = rack.value;
  if (reduced.value || !start || !end || start.seats.length < hands.length || end.seats.length < hands.length) return land();

  if (window.innerWidth !== lastWidth) {
    lastWidth = window.innerWidth;
    const heroStyle = getComputedStyle(start.root);
    const seatStyle = getComputedStyle(end.seats[0]);
    const rackGap = num(seatStyle, '--seat-gap');
    geometry = {
      block: num(seatStyle, '--cal-block-width'),
      hand: num(seatStyle, '--seat-box') + rackGap,
      heroGap: num(heroStyle, '--hand-gap'),
      rackGap,
      handsAtRest: num(heroStyle, '--hands-at-rest'),
      ring: num(getComputedStyle(end.root), '--cal-rack-ring') === 1,
    };
  }
  if (!geometry.block) return land();

  const from = start.seats.map((b) => b.getBoundingClientRect());
  /* A ring seat shrinks as the ring leaves, so its li, which keeps its size, gives its place. */
  const to = end.seats.map((s) => (geometry.ring ? (s.parentElement ?? s) : s).getBoundingClientRect());
  const top = (box: DOMRect) => box.top - (geometry.hand * box.width) / geometry.block;
  const rackBox = end.root.getBoundingClientRect();
  /* Seat 0 sits near the ring's bottom, so the flight ends when the ring's top reaches the hero row instead. */
  const distance = (geometry.ring ? rackBox.top : to[0].top) - top(from[0]);
  const focused = end.root.contains(document.activeElement) && rackBox.bottom > 0 && rackBox.top < viewHeight();
  const p = distance <= 0 || focused ? 1 : clamp01(window.scrollY / distance);

  start.setAway(p > 0);
  end.setAway(p < 1);
  layer.value?.toggleAttribute('data-on', p > 0 && p < 1);
  curling.value = geometry.ring;
  if (p <= 0 || p >= 1) return;

  const e = ease(p);
  if (geometry.ring) return curl(p, e, from, to);
  flying.forEach((seat, i) => {
    const a = from[i];
    const b = to[i];
    seat.style.setProperty('--x', `${lerp(a.left, b.left, e)}px`);
    seat.style.setProperty('--y', `${lerp(top(a), b.top, p)}px`);
    seat.style.setProperty('--w', `${b.width}px`);
    seat.style.setProperty('--scale', (lerp(a.width, b.width, e) / b.width).toFixed(4));
    seat.style.setProperty('--art-lift', ((geometry.heroGap - geometry.rackGap) * (1 - e)).toFixed(2));
    seat.style.setProperty('--hand-show', lerp(geometry.handsAtRest, 1, e).toFixed(3));
    seat.style.setProperty('--flip', `${clamp01((p - TURN_FROM - i * TURN_STAGGER) / TURN_SPAN) * 180}deg`);
  });
}

/* Her name curls into the ring: each letter keeps its face, its centre travels to its seat's, and its Hand lands at the ring seat's exact size and place. */
function curl(p: number, e: number, from: DOMRect[], to: DOMRect[]) {
  /* A hero that shows its Hands at rest (a phone on its side) starts each Hand above its letter at the hero's size. */
  const rest = geometry.handsAtRest;
  flying.forEach((seat, i) => {
    const a = from[i];
    const b = to[i];
    const lag = i * RING_STAGGER;
    const grow = clamp01((p - GROW_FROM - lag) / (GROW_TO - GROW_FROM - lag));
    const fade = clamp01((p - FADE_FROM - lag) / (FADE_TO - FADE_FROM - lag));
    /* Across follows the eased progress and down the linear one, which bends each letter's path into a curl. */
    const x = lerp(a.left + a.width / 2, b.left + b.width / 2, e);
    const y = lerp(a.top + a.height / 2, b.top + b.height / 2, p);
    const heroHand = (geometry.hand * a.width) / geometry.block;
    /* Once she has turned no ring waits, so each Hand fades with its letter. */
    const show = turned.value ? rest * (1 - fade) : rest + (1 - rest) * grow;
    seat.style.setProperty('--x', `${x - b.width / 2}px`);
    seat.style.setProperty('--y', `${y - b.height / 2}px`);
    seat.style.setProperty('--w', `${b.width}px`);
    seat.style.setProperty('--scale', '1');
    seat.style.setProperty('--flip', '0deg');
    seat.style.setProperty('--letter', (lerp(a.width, b.width * LETTER_LANDS, e) / b.width).toFixed(4));
    seat.style.setProperty('--letter-show', (1 - fade).toFixed(3));
    seat.style.setProperty('--hand-show', show.toFixed(3));
    seat.style.setProperty('--hand-scale', lerp(lerp(GROW_START, 1, grow), lerp(a.width / b.width, 1, e), rest).toFixed(4));
    seat.style.setProperty('--hand-dy', `${rest * lerp(-(a.height + heroHand) / 2, 0, e)}px`);
    seat.style.setProperty('--art-lift', (rest * (geometry.heroGap - geometry.rackGap) * (1 - e)).toFixed(2));
  });
}

const { request } = useScrollFrame(() => [hero.value?.root, rack.value?.root], frame);

onMounted(() => addEventListener('focusin', request));
onBeforeUnmount(() => {
  removeEventListener('focusin', request);
  land();
});
</script>

<template>
  <div ref="layer" class="c-cal-flight" aria-hidden="true">
    <HandSeat
      v-for="(hand, i) in hands"
      :key="hand.key"
      :ref="flyRef(i)"
      class="c-cal-flight__seat"
      :hand="hand"
      :art="hand.art"
      :letter="hand.letter"
      :sizes="RACK_SEAT_SIZES"
      :crashed="crashed.has(hand.key)"
      :curl="curling"
    />
  </div>
</template>

<style>
/* Seats move and grow by transform: a change to their width or height would count as layout shift. */
.c-cal-flight {
  position: fixed;
  inset: 0;
  z-index: var(--z-stage);
  visibility: hidden;
  pointer-events: none;
}

.c-cal-flight[data-on] {
  visibility: visible;
}

.c-cal-flight .c-cal-flight__seat {
  position: absolute;
  left: 0;
  top: 0;
  width: var(--w);
  transform-origin: 0 0;
  translate: var(--x) var(--y);
  scale: var(--scale);
}

.c-cal-flight__seat .c-hand-seat__hand {
  opacity: var(--hand-show, 1);
}

/* Printed, the row shows at both ends instead, so the fixed layer stays out of the printout. */
@media print {
  .c-cal-flight {
    display: none;
  }
}
</style>
