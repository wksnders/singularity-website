<script setup lang="ts">
import EdgeCube from '@/components/molecules/EdgeCube.vue';
import GodRays from '@/components/molecules/GodRays.vue';
import WireEdge from '@/components/molecules/WireEdge.vue';

withDefaults(
  defineProps<{
    id: string;
    labelledby: string;
    ground?: 'plain' | 'alt' | 'lattice';
    cube?: boolean;
    rays?: boolean;
    rayStrength?: number;
    edgeSeed?: number;
    /** Raises the content over the wire edge and edge cubes, for a pop-up that hangs past the band's foot. */
    lifted?: boolean;
  }>(),
  { ground: 'plain' },
);
</script>

<template>
  <section :id="id" class="c-cal-band" :class="[`c-cal-band--${ground}`, { 'c-cal-band--cube': cube, 'c-cal-band--lifted': lifted }]" tabindex="-1" :aria-labelledby="labelledby">
    <slot name="behind" />
    <GodRays v-if="rays" :strength="rayStrength" />
    <EdgeCube v-if="cube" />
    <div class="l-wrap c-cal-band__wrap">
      <slot />
    </div>
    <WireEdge v-if="edgeSeed !== undefined" :seed="edgeSeed" :style="ground === 'alt' ? { '--edge-ground': 'var(--color-bg-alt)' } : undefined" />
  </section>
</template>

<style>
/* Clipped sideways: clipping vertically would cut the edge cube above the top edge and the wire edge below the foot. */
.c-cal-band {
  position: relative;
  padding-block: var(--band-y);
  overflow-x: clip;
  background: var(--color-bg);
}

.c-cal-band--alt {
  background: var(--color-bg-alt);
}

.c-cal-band--lattice {
  background: var(--color-bg) var(--pattern-lattice);
  background-position: center top;
}

.c-cal-band--lattice::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(60% 55% at 50% 0, rgba(var(--rgb-threat), 0.1), transparent 70%),
    linear-gradient(var(--color-bg), transparent 20%, transparent 80%, var(--color-bg));
}

.c-cal-band__wrap {
  position: relative;
  z-index: var(--z-above);
}

@media (max-width: 47.99em) {
  .c-cal-band--cube {
    padding-top: calc(var(--band-y) + var(--band-y-cal-cube-phone));
  }
}

/* One over the wire edge and edge cubes, which sit at --z-top. */
.c-cal-band--lifted > .c-cal-band__wrap {
  z-index: calc(var(--z-top) + 1);
}
</style>
