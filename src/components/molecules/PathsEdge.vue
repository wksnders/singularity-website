<script setup lang="ts">
import { asset } from '@/site/links';

const style = { '--paths-spine': `url(${asset('/incursions/spine-h-1394.webp')})` };
</script>

<template>
  <div class="c-paths-edge" :style="style" aria-hidden="true"></div>
</template>

<style>
/* 1394px is the spine image's own width: narrower than that the strip is cropped from the centre, never shrunk. */
.c-paths-edge {
  position: relative;
  z-index: var(--z-raised);
  height: 16px;
  background: var(--paths-spine) center / max(100%, 1394px) auto;
  box-shadow:
    inset 0 1px 0 rgba(var(--rgb-ink), 0.35),
    inset 0 -1px 0 rgba(var(--rgb-ink), 0.35),
    0 0 1.75rem rgba(var(--rgb-threat), 0.4);
}
</style>
