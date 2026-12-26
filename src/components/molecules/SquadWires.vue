<script setup lang="ts">
import wires from '@/data/invaderWires.json';
import { vHoldIdle } from '@/directives/holdIdle';

/** The lines between two squads and the pieces of them being overwritten, as SVG parts for a parent `<svg>` in the squads scene's units. */
const TRAIN = '6 42 6 6 6 42 6 18 6 30 6 42 6 30 6 30 6 30 6 42 6 18 6 30 6 30 6 6 6 6 6 42 6 42 6 54';
const TINTS = ['lamp', 'friendly', 'strike'];
const PACKET = 10;

const runs = wires.runs.map(([from, to, y], i) => ({
  d: `M${from} ${y}H${to}`,
  side: i % 2 ? 'right' : 'left',
  /* The first pair carries a steady signal; every other line sends one packet at a time. */
  packetGap: i < 2 ? null : Math.abs(to - from),
}));
</script>

<template>
  <g v-hold-idle class="c-wires">
    <g v-for="run in runs" :key="run.d" :class="`c-wires__run is-${run.side}`">
      <path :d="run.d" class="c-wires__glow" />
      <path :d="run.d" class="c-wires__line" />
      <template v-if="run.packetGap === null">
        <path :d="run.d" class="c-wires__train c-wires__train--glow" :stroke-dasharray="TRAIN" />
        <path :d="run.d" class="c-wires__train" :stroke-dasharray="TRAIN" />
      </template>
      <path v-else :d="run.d" class="c-wires__packet" :stroke-dasharray="`${PACKET} ${run.packetGap}`" :style="{ '--per': `${PACKET + run.packetGap}px` }" />
    </g>
    <path v-for="d in wires.mids" :key="d" :d="d" class="c-wires__mid" />
    <g
      v-for="piece in wires.glitches"
      :key="piece.d"
      class="c-wires__glitch"
      :class="[`is-${TINTS[piece.tint]}`, { 'is-shifting': piece.cut }]"
      :style="{ '--shift': `${piece.shift}px`, animationDuration: `${piece.s}s`, animationDelay: `-${piece.from}s` }"
    >
      <path :d="piece.d" class="c-wires__glow" />
      <path :d="piece.d" class="c-wires__piece" />
    </g>
  </g>
</template>

<style>
.c-wires {
  fill: none;
}

.c-wires__run.is-left {
  stroke: var(--color-invader-wire-left);
}

.c-wires__run.is-right {
  stroke: var(--color-invader-wire-right);
}

.c-wires__glow {
  stroke-width: 5;
  stroke-opacity: 0.14;
}

.c-wires__line {
  stroke-width: 1.5;
  stroke-opacity: 0.78;
}

.c-wires__train {
  stroke: var(--color-ink-bright);
  stroke-width: 1.6;
  stroke-opacity: 0.9;
  animation: c-wires-train var(--dur-inv-train) linear infinite;
  animation-play-state: var(--play-idle);
}

.c-wires__train--glow {
  stroke: inherit;
  stroke-width: 5;
  stroke-opacity: 0.16;
}

.c-wires__packet {
  stroke-width: 2.4;
  stroke-opacity: 0.95;
  animation: c-wires-packet var(--dur-inv-packet) linear infinite;
  animation-play-state: var(--play-idle);
}

.c-wires__run:nth-child(3n) .c-wires__packet {
  animation-delay: -1.4s;
}

.c-wires__run:nth-child(3n + 1) .c-wires__packet {
  animation-delay: -2.3s;
}

.c-wires__mid {
  stroke: var(--color-invader-lamp);
  stroke-width: 1;
  stroke-opacity: 0.3;
}

.c-wires__glitch.is-lamp {
  stroke: var(--color-invader-lamp);
}

.c-wires__glitch.is-friendly {
  stroke: var(--color-invader-friendly);
}

.c-wires__glitch.is-strike {
  stroke: rgb(var(--rgb-invader-bolt));
}

.c-wires__glitch.is-shifting {
  animation: c-wires-glitch infinite steps(1);
  animation-play-state: var(--play-idle);
}

.c-wires__piece {
  stroke-width: 1.8;
}

/* Must be the total of TRAIN's dashes and gaps, or the loop jumps. */
@keyframes c-wires-train {
  to {
    stroke-dashoffset: -648;
  }
}

@keyframes c-wires-packet {
  from {
    stroke-dashoffset: 10px;
  }

  to {
    stroke-dashoffset: calc(10px - var(--per));
  }
}

@keyframes c-wires-glitch {
  0%,
  86%,
  96%,
  100% {
    transform: none;
    opacity: 1;
  }

  78% {
    transform: translateY(var(--shift));
    opacity: 0.8;
  }

  92% {
    opacity: 0.45;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-wires__train,
  .c-wires__packet,
  .c-wires__glitch.is-shifting {
    animation: none;
  }

  .c-wires__packet {
    display: none;
  }
}
</style>
