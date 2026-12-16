<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import HandSeat from '@/components/molecules/HandSeat.vue';
import { useCalebrenaRow } from '@/composables/useCalebrenaRow';
import { useMediaQuery, viewHeight } from '@/composables/useMediaQuery';
import { useScrollFrame } from '@/composables/useScrollFrame';
import { RACK_SEAT_SIZES, SEATED_HANDS } from '@/site/calebrenaRow';

const { crashed, hero, rack } = useCalebrenaRow();

/* Fractions of the flight: where the first block starts turning, each next seat's delay, and one turn's length. */
const TURN_FROM = 0.06;
const TURN_STAGGER = 0.03;
const TURN_SPAN = 0.3;

const hands = SEATED_HANDS;

const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
const layer = ref<HTMLElement | null>(null);
const flying: HTMLElement[] = [];
const flyRef = (i: number) => (c: unknown) => {
  flying[i] = (c as ComponentPublicInstance | null)?.$el as HTMLElement;
};
/* Read from the page's CSS on each change of width: in block units the block's width, a seat's hand box with its gap and the gap under a Hand at each end, then the share of the hero's Hands that show at rest. */
let geometry = { block: 0, hand: 0, heroGap: 0, rackGap: 0, handsAtRest: 1 };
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
    };
  }
  if (!geometry.block) return land();

  const from = start.seats.map((b) => b.getBoundingClientRect());
  const to = end.seats.map((s) => s.getBoundingClientRect());
  const top = (box: DOMRect) => box.top - (geometry.hand * box.width) / geometry.block;
  const distance = to[0].top - top(from[0]);
  const rackBox = end.root.getBoundingClientRect();
  const focused = end.root.contains(document.activeElement) && rackBox.bottom > 0 && rackBox.top < viewHeight();
  const p = distance <= 0 || focused ? 1 : clamp01(window.scrollY / distance);

  start.setAway(p > 0);
  end.setAway(p < 1);
  layer.value?.toggleAttribute('data-on', p > 0 && p < 1);
  if (p <= 0 || p >= 1) return;

  const e = ease(p);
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
