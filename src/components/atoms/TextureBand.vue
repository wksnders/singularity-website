<script setup lang="ts">
/* The texture masks in --learn-common, which the page must set. */
withDefaults(defineProps<{ as?: string }>(), { as: 'div' });
</script>

<template>
  <component :is="as" class="c-texture-band">
    <span class="c-texture-band__texture" aria-hidden="true" />
    <slot />
  </component>
</template>

<style>
.c-texture-band {
  /* The texture reaches --tex-top above the band, over the hero's foot, and --tex-under below it; --tex-foot is how much of its foot fades out. */
  --tex-top: 5rem;
  --tex-full: 1rem;
  --tex-under: 0rem;
  --tex-foot: 0rem;
  --tex-fade: linear-gradient(
    to bottom,
    transparent 0,
    rgba(0, 0, 0, 0.55) calc((var(--tex-top) - var(--tex-full)) * 0.57),
    #000 calc(var(--tex-top) - var(--tex-full)),
    #000 calc(100% - var(--tex-foot)),
    transparent
  );

  position: relative;
  isolation: isolate;
  border-bottom: 1px solid var(--color-line);
}

.c-texture-band__texture {
  position: absolute;
  inset: calc(var(--tex-top) * -1) 0 calc(var(--tex-under) * -1);
  z-index: -1;
  pointer-events: none;
  background: var(--color-ink);
  opacity: 0.07;
  mask-image: var(--learn-common), var(--tex-fade);
  mask-size: 24.375rem, 100% 100%;
  mask-repeat: repeat, no-repeat;
  mask-composite: intersect;
}
</style>
