<script setup lang="ts">
import { patternUrl } from '@/site/patterns';

const style = { '--altar-texture': `url(${patternUrl('incursions-texture')})` };
</script>

<template>
  <div class="c-paths-altar" :style="style">
    <span v-for="n in 4" :key="n" class="c-paths-altar__point" aria-hidden="true"></span>
    <slot />
  </div>
</template>

<style>
/* A Paths stone with cut corners, the Incursion pattern faint on it, a threat edge and a lit point at each corner. The stone is drawn by the two pseudo-elements, so the box itself is not clipped and the corner points can sit on the cuts. Set --altar-cut to change the corners. */
.c-paths-altar {
  --cut: var(--altar-cut, 1.5rem);
  --altar-shape: polygon(var(--cut) 0, calc(100% - var(--cut)) 0, 100% var(--cut), 100% calc(100% - var(--cut)), calc(100% - var(--cut)) 100%, var(--cut) 100%, 0 calc(100% - var(--cut)), 0 var(--cut));

  position: relative;
  isolation: isolate;
}

.c-paths-altar::before,
.c-paths-altar::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  clip-path: var(--altar-shape);
  pointer-events: none;
}

.c-paths-altar::before {
  background: linear-gradient(180deg, var(--color-altar-top), var(--color-altar-foot));
  box-shadow:
    inset 0 0 0 1px rgba(var(--rgb-threat), 0.55),
    inset 0 0 3rem rgba(var(--rgb-threat), 0.17);
}

.c-paths-altar::after {
  background: var(--color-threat);
  opacity: 0.13;
  mask: var(--altar-texture) 0 0 / 300px auto repeat;
  -webkit-mask: var(--altar-texture) 0 0 / 300px auto repeat;
}

.c-paths-altar__point {
  position: absolute;
  z-index: var(--z-above);
  width: 10px;
  height: 10px;
  rotate: 45deg;
  translate: -50% -50%;
  background: var(--color-threat);
  box-shadow: 0 0 0.9rem rgba(var(--rgb-threat), 0.9);
}

.c-paths-altar__point:nth-child(1),
.c-paths-altar__point:nth-child(3) {
  left: calc(var(--cut) / 2);
}

.c-paths-altar__point:nth-child(2),
.c-paths-altar__point:nth-child(4) {
  left: calc(100% - var(--cut) / 2);
}

.c-paths-altar__point:nth-child(1),
.c-paths-altar__point:nth-child(2) {
  top: calc(var(--cut) / 2);
}

.c-paths-altar__point:nth-child(3),
.c-paths-altar__point:nth-child(4) {
  top: calc(100% - var(--cut) / 2);
}

/* A tab carved into the stone: notched, inset-shaded; is-done marks its foot, is-lit lights it. Set --tab-notch to change the notch. */
.c-paths-altar__tab {
  --notch: var(--tab-notch, 14px);

  background: linear-gradient(180deg, var(--color-altar-carved-top), var(--color-altar-carved-foot));
  box-shadow:
    inset 0 2px 4px rgba(var(--rgb-shade), 0.8),
    inset 0 -1px 0 rgba(var(--rgb-threat), 0.3);
  clip-path: polygon(var(--notch) 0, calc(100% - var(--notch)) 0, 100% 100%, 0 100%);
  transition:
    background var(--dur-2),
    color var(--dur-2),
    box-shadow var(--dur-2);
}

.c-paths-altar__tab.is-done {
  box-shadow:
    inset 0 2px 4px rgba(var(--rgb-shade), 0.8),
    inset 0 -1px 0 rgba(var(--rgb-threat), 0.65);
}

.c-paths-altar__tab.is-lit {
  background: linear-gradient(180deg, var(--color-altar-lit-top), var(--color-altar-lit-foot));
  box-shadow:
    inset 0 2px 4px rgba(var(--rgb-shade), 0.6),
    inset 0 -2px 0 var(--color-threat),
    0 0 1.5rem rgba(var(--rgb-threat), 0.3);
}
</style>
