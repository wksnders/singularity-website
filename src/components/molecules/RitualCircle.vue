<script setup lang="ts">
/** carved: cut into the slate (a dark groove with a faint lit lip) instead of drawn in threat light. A caller that draws it small sets `--ritual-*`, for fewer and heavier marks. */
defineProps<{ carved?: boolean }>();
</script>

<template>
  <svg class="c-ritual-circle" :class="{ 'c-ritual-circle--carved': carved }" viewBox="-300 -300 600 600" aria-hidden="true" focusable="false">
    <circle r="290" />
    <circle r="250" class="c-ritual-circle__thin" />
    <circle r="168" />
    <circle r="130" class="c-ritual-circle__thin" />
    <circle r="275" class="c-ritual-circle__ticks" />
    <path d="M0 -290L0 -250M290 0L250 0M0 290L0 250M-290 0L-250 0" />
    <path class="c-ritual-circle__thin" d="M0 -250L250 0L0 250L-250 0Z" />
    <g class="c-ritual-circle__points">
      <rect x="-7" y="-297" width="14" height="14" transform="rotate(45 0 -290)" />
      <rect x="283" y="-7" width="14" height="14" transform="rotate(45 290 0)" />
      <rect x="-7" y="283" width="14" height="14" transform="rotate(45 0 290)" />
      <rect x="-297" y="-7" width="14" height="14" transform="rotate(45 -290 0)" />
    </g>
  </svg>
</template>

<style>
.c-ritual-circle {
  fill: none;
  stroke: rgba(var(--rgb-threat), 0.28);
  stroke-width: 1.2;
  pointer-events: none;
}

.c-ritual-circle__thin {
  stroke-opacity: 0.5;
  stroke-dasharray: 2 6;
}

.c-ritual-circle__ticks {
  stroke-width: var(--ritual-ticks-width, 14);
  stroke-dasharray: var(--ritual-ticks-dash, 1.2 9.8);
  stroke-opacity: var(--ritual-ticks-opacity, 0.7);
}

.c-ritual-circle__points {
  fill: var(--ritual-points-tint, rgba(var(--rgb-threat), 0.5));
  stroke: var(--ritual-points-tint, none);
  stroke-width: var(--ritual-points-width, 0);
}
.c-ritual-circle--carved {
  stroke: rgba(var(--rgb-shade), 0.85);
  stroke-width: 3;
  filter: drop-shadow(0 1.5px 0 rgba(var(--rgb-ink), 0.13));
}

.c-ritual-circle--carved .c-ritual-circle__thin {
  stroke-dasharray: 3 7;
}

.c-ritual-circle--carved .c-ritual-circle__ticks {
  stroke-dasharray: 1.6 9.4;
}

.c-ritual-circle--carved .c-ritual-circle__points {
  fill: rgba(var(--rgb-shade), 0.8);
}
</style>
