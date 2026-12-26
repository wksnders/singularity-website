<script setup lang="ts">
/* The texture masks in --learn-common, which the page must set. */
withDefaults(defineProps<{ as?: string; tabbed?: boolean; sheen?: boolean; textured?: boolean }>(), {
  as: 'div',
  tabbed: true,
  sheen: false,
  textured: true,
});
</script>

<template>
  <component :is="as" class="c-plate" :class="{ 'c-plate--untabbed': !tabbed, 'c-plate--sheen': sheen }">
    <span v-if="textured" class="c-plate__texture" aria-hidden="true" />
    <slot />
  </component>
</template>

<style>
.c-plate {
  --chamfer: 0.875rem;
  --tab-width: min(9.375rem, 100% - 2 * var(--tab-left));
  --tab-depth: 1rem;
  --tab-left: 1.125rem;
  --plate: polygon(
    var(--chamfer) 0,
    var(--tab-left) 0,
    calc(var(--tab-left) + var(--tab-depth)) var(--tab-depth),
    calc(var(--tab-left) + var(--tab-width) - var(--tab-depth)) var(--tab-depth),
    calc(var(--tab-left) + var(--tab-width)) 0,
    calc(100% - var(--chamfer)) 0,
    100% var(--chamfer),
    100% calc(100% - var(--chamfer)),
    calc(100% - var(--chamfer)) 100%,
    var(--chamfer) 100%,
    0 calc(100% - var(--chamfer)),
    0 var(--chamfer)
  );

  position: relative;
  isolation: isolate;
}

.c-plate--untabbed {
  --tab-depth: 0rem;
}

/* z-index -1 is left free for a consumer's own layer over the texture. */
.c-plate::before,
.c-plate::after,
.c-plate__texture {
  content: '';
  position: absolute;
  inset: 1px;
  clip-path: var(--plate);
  pointer-events: none;
}

.c-plate::before {
  inset: 0;
  z-index: -4;
  background: var(--plate-edge, rgba(var(--rgb-accent-text), 0.38));
}

.c-plate::after {
  z-index: -3;
  background: var(--plate-fill, var(--color-hardware));
}

.c-plate--sheen::after {
  background:
    linear-gradient(to bottom, rgba(var(--rgb-accent-text), 0.1), rgba(var(--rgb-accent-text), 0)) top / 100% 1.875rem no-repeat,
    var(--plate-fill, var(--color-hardware));
}

.c-plate__texture {
  z-index: -2;
  background: var(--color-ink);
  opacity: 0.07;
  mask-image: var(--learn-common), radial-gradient(closest-side, transparent 40%, #000);
  mask-size: 13.75rem, 100% 100%;
  mask-composite: intersect;
}

.c-plate__tab {
  position: absolute;
  top: -0.6875rem;
  left: var(--tab-left);
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--tab-width);
  height: 1.375rem;
  margin: 0;
}
</style>
