<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

const ACROSS = 8;
const DEPTH = 0.1;
/* Rows past this depth have faded out entirely (see fade). */
const FAR = 8;
const MAX_DPR = 1.5;
const ROW_ALPHA = 0.42;
const GLOW_WIDTH = 3;
const GLOW_ALPHA = 0.12;

const canvas = ref<HTMLCanvasElement | null>(null);
let ctx: CanvasRenderingContext2D | null = null;
let W = 0;
let H = 0;
let dpr = 1;
let glow = '';
let core = '';
let drawnAt = Number.NaN;
let offset = 0;
let observer: ResizeObserver | undefined;

/* Far fade reaches nothing by depth 9; the near end fades a little too. */
const fade = (z: number) => Math.max(0, 1 - (z - 1) / 8) ** 1.6 * Math.min(1, 0.5 + 0.5 * Math.min(1, (z - 1) / 0.5));

function draw(off: number) {
  if (!ctx || !W || !H) return;
  drawnAt = off;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  /* Vanishes at top centre, behind the section's rite seal; the walk-in converges on the same point. */
  const vx = W / 2;
  const R = Math.min(W * 0.5, 760);
  const X = (x: number, z: number) => vx + (x * R) / z;
  const Y = (z: number) => H / z;

  const halo = ctx.createRadialGradient(vx, 0, 0, vx, 0, Math.min(W * 0.45, 520));
  halo.addColorStop(0, `rgba(${glow}, 0.16)`);
  halo.addColorStop(1, `rgba(${glow}, 0)`);
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H * 0.6);

  ctx.lineCap = 'round';
  const first = Math.floor(off / DEPTH);
  for (let k = Math.ceil(FAR / DEPTH); k >= 0; k--) {
    const z0 = 1 + k * DEPTH - (off % DEPTH);
    const z1 = z0 + DEPTH;
    const a = ROW_ALPHA * fade(z0);
    if (a < 0.01) continue;
    const shift = ((k + first) % 2) * 0.5;
    const w = Math.max(0.6, 1.4 / Math.sqrt(z0));
    const row = new Path2D();
    row.moveTo(X(-1, z0), Y(z0));
    row.lineTo(X(1, z0), Y(z0));
    for (let i = 0; i <= ACROSS; i++) {
      const x = -1 + ((i + shift) * 2) / ACROSS;
      if (x <= -1 || x >= 1) continue;
      row.moveTo(X(x, z0), Y(z0));
      row.lineTo(X(x, z1), Y(z1));
    }
    ctx.strokeStyle = `rgba(${glow}, ${(a * GLOW_ALPHA).toFixed(3)})`;
    ctx.lineWidth = w * GLOW_WIDTH;
    ctx.stroke(row);
    ctx.strokeStyle = `rgba(${core}, ${a.toFixed(3)})`;
    ctx.lineWidth = w;
    ctx.stroke(row);
  }

  for (const side of [-1, 1]) {
    const edge = ctx.createLinearGradient(0, H, 0, 0);
    edge.addColorStop(0, `rgba(${core}, 0.5)`);
    edge.addColorStop(0.7, `rgba(${core}, 0.12)`);
    edge.addColorStop(1, `rgba(${core}, 0)`);
    const line = new Path2D();
    line.moveTo(X(side, 1), H);
    line.lineTo(vx, 0);
    ctx.strokeStyle = `rgba(${glow}, 0.12)`;
    ctx.lineWidth = 6;
    ctx.stroke(line);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.6;
    ctx.stroke(line);
  }
}

function resize() {
  const el = canvas.value;
  if (!el) return;
  dpr = Math.min(MAX_DPR, devicePixelRatio || 1);
  W = el.clientWidth;
  H = el.clientHeight;
  el.width = Math.round(W * dpr);
  el.height = Math.round(H * dpr);
  draw(offset);
}

onMounted(() => {
  const el = canvas.value;
  if (!el) return;
  ctx = el.getContext('2d');
  const style = getComputedStyle(el);
  glow = style.getPropertyValue('--rgb-threat').trim();
  core = style.getPropertyValue('--rgb-threat-text').trim();
  observer = new ResizeObserver(resize);
  observer.observe(el);
  resize();
});

/** Moves the bricks to `next`, in road depths toward the reader; redraws only once the nearest row would move a whole pixel. */
function flow(next: number) {
  offset = next;
  if (Math.abs(next - drawnAt) * H >= 1) draw(next);
}

defineExpose({ flow });

onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <canvas ref="canvas" class="c-paths-road" aria-hidden="true"></canvas>
</template>

<style>
.c-paths-road {
  position: absolute;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
