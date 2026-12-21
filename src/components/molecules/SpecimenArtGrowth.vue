<script setup lang="ts">
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import { invaderArt } from '@/data/universe';
import type { InvaderProgramArt } from '@/data/universe';
import { pictureSources } from '@/site/links';

/** A round of program art that grows from its middle as the scene's `--line`, the height in units the page has been read to, passes it. */
defineProps<{ art: InvaderProgramArt; x: number; y: number; size: number }>();
</script>

<template>
  <ArtFrame
    class="c-growth"
    :style="{ '--x': x, '--y': y, '--size': size }"
    :art="{ src: invaderArt.programs[art].src, alt: '', artist: null }"
    ratio="auto"
    :sources="pictureSources(invaderArt.programs[art].src)"
    sizes="(max-width: 47.99em) 50vw, 300px"
    aria-hidden="true"
  />
</template>

<style>
.c-growth.c-art {
  position: absolute;
  left: calc(var(--x) * var(--u));
  top: calc(var(--y) * var(--u));
  width: calc(var(--size) * var(--u));
  height: calc(var(--size) * var(--u));
  background: none;
  pointer-events: none;
  clip-path: circle(clamp(0%, calc((var(--line, 99999) - var(--y)) * 0.3%), 75%));
  -webkit-mask: radial-gradient(closest-side, #000 25%, transparent 85%);
  mask: radial-gradient(closest-side, #000 25%, transparent 85%);
}
</style>
