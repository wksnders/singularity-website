<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { pageHeld } from '@/composables/useChrome';
import { useIntersection } from '@/composables/useIntersection';
import { useMediaQuery } from '@/composables/useMediaQuery';
import { dotAt, readStrand, rungAt } from '@/site/strandGeometry';
import type { StrandData } from '@/site/strandGeometry';
import { token } from '@/site/tokens';

/** `data` is read once, so key the component to swap it; the scene sets `--u`, the length of one of its units. */
const props = withDefaults(defineProps<{
  data: StrandData;
  /** Nearer dots are drawn over further ones. Only for dots of about one size, as their size at each moment tells how near they are. */
  deep?: boolean;
  /** Holds the strand still where it is; left out, an open menu decides, so keep the `undefined` default: Vue makes a missing boolean `false`. */
  held?: boolean;
}>(), { held: undefined });

const holding = computed(() => props.held ?? pageHeld.value);

/* Token names by the index a strand's data stores. */
const PALETTES = ['violet', 'pink'];
const RUNG_TINTS = ['orchid', 'pink', 'lilac', 'mauve'];
const SPRITE = 64;
const GLOW_REACH = 5;
const GLOW_OPACITY = 0.9;
const RUNG_POINT = 1.2;
const FULL_TURN = Math.PI * 2;
/** Seconds into the motion that a still strand is drawn at. */
const STILL_AT = 20;
const MOST_DPR = 2;

const canvas = ref<HTMLCanvasElement | null>(null);
const still = useMediaQuery('(prefers-reduced-motion: reduce)');
const [left, top, width, height] = props.data.box;
const { dots, rungs } = readStrand(props.data);
const placed = dots.map((dot) => ({ dot, place: dotAt(dot, 0) }));

let context: CanvasRenderingContext2D | null = null;
let cores: HTMLCanvasElement[] = [];
let glows: HTMLCanvasElement[] = [];
let tints: string[] = [];
let raf = 0;
let onScreen = false;
/* The motion's own clock: when it was last held, and how long it has been held in all. A strand held from the start waits at STILL_AT. */
let heldAt = STILL_AT * 1000;
let heldFor = 0;

function sprite(centre: [number, number], stops: [number, string][]): HTMLCanvasElement {
  const tile = document.createElement('canvas');
  tile.width = tile.height = SPRITE;
  const c = tile.getContext('2d');
  if (!c) return tile;
  const half = SPRITE / 2;
  const fill = c.createRadialGradient(...centre, 0, half, half, half);
  for (const [at, colour] of stops) fill.addColorStop(at, colour);
  c.fillStyle = fill;
  c.arc(half, half, half, 0, FULL_TURN);
  c.fill();
  return tile;
}

function readColours() {
  cores = PALETTES.map((name) =>
    sprite([26, 22], [[0, token(`--color-strand-${name}-light`)], [0.45, token(`--color-strand-${name}`)], [0.97, token(`--color-strand-${name}-shade`)], [1, 'transparent']]),
  );
  glows = PALETTES.map((name) => {
    const glow = token(`--rgb-strand-${name}-glow`);
    return sprite([SPRITE / 2, SPRITE / 2], [[0, `rgba(${glow}, 0.55)`], [0.45, `rgba(${glow}, 0.25)`], [1, `rgba(${glow}, 0)`]]);
  });
  tints = RUNG_TINTS.map((name) => token(`--rgb-strand-rung-${name}`));
}

function draw(t: number) {
  const el = canvas.value;
  if (!context || !el || !el.width) return;
  const scale = el.width / width;
  context.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
  context.clearRect(left, top, width, height);
  for (const rung of rungs) {
    context.globalAlpha = rung.opacity;
    context.fillStyle = `rgba(${tints[rung.tint]}, ${rung.alpha})`;
    context.beginPath();
    for (const [x, y] of rungAt(rung, t)) {
      context.moveTo(x + RUNG_POINT, y);
      context.arc(x, y, RUNG_POINT, 0, FULL_TURN);
    }
    context.fill();
  }
  for (const each of placed) each.place = dotAt(each.dot, t);
  /* In place: the last frame's order is nearly right already, which keeps the sort quick. */
  if (props.deep) placed.sort((a, b) => a.place.r - b.place.r);
  for (const { dot, place } of placed) {
    const { x, y, r, alpha } = place;
    if (dot.glow) {
      const reach = r + GLOW_REACH;
      context.globalAlpha = alpha * GLOW_OPACITY;
      context.drawImage(glows[dot.palette], x - reach, y - reach, 2 * reach, 2 * reach);
    }
    context.globalAlpha = alpha;
    context.drawImage(cores[dot.palette], x - r, y - r, 2 * r, 2 * r);
  }
}

function frame(now: number) {
  raf = 0;
  draw(still.value ? STILL_AT : ((holding.value ? heldAt : now) - heldFor) / 1000);
  if (onScreen && !still.value && !holding.value) request();
}

function request() {
  if (!raf) raf = requestAnimationFrame(frame);
}

let resize: ResizeObserver | undefined;

onMounted(() => {
  const el = canvas.value;
  if (!el) return;
  context = el.getContext('2d');
  readColours();
  resize = new ResizeObserver(([entry]) => {
    const dpr = Math.min(MOST_DPR, devicePixelRatio);
    el.width = Math.ceil(entry.contentRect.width * dpr);
    el.height = Math.ceil(entry.contentRect.height * dpr);
    /* Sizing a canvas clears it, so it is drawn again before the page is painted. */
    cancelAnimationFrame(raf);
    frame(performance.now());
  });
  resize.observe(el);
});

useIntersection(canvas, (entry) => {
  onScreen = entry.isIntersecting;
  if (onScreen) request();
}, { rootMargin: '300px 0px' });

watch(still, request);
watch(holding, (held) => {
  if (held) heldAt = performance.now();
  else heldFor += performance.now() - heldAt;
  if (onScreen) request();
});

onBeforeUnmount(() => {
  resize?.disconnect();
  onScreen = false;
  cancelAnimationFrame(raf);
});
</script>

<template>
  <canvas ref="canvas" class="c-strand" aria-hidden="true" :style="{ '--x': left, '--y': top, '--w': width, '--h': height }"></canvas>
</template>

<style>
.c-strand {
  position: absolute;
  left: calc(var(--x) * var(--u));
  top: calc(var(--y) * var(--u));
  width: calc(var(--w) * var(--u));
  height: calc(var(--h) * var(--u));
  pointer-events: none;
}
</style>
