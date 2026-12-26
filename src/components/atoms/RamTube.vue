<script setup lang="ts">
import { vHoldIdle } from '@/directives/holdIdle';

/** Decorative: `level` is how full the glass is, 0 to 1, not a count of RAM. */
defineProps<{ level: number }>();

const TICKS = 9;
/* Left edge in %, size in the tube's units, seconds for one rise, and how far into it the spore starts. */
const SPORES = Array.from({ length: 24 }, (_, i) => ({
  left: 8 + ((i * 37) % 80),
  size: 2.4 + ((i * 7) % 5) * 0.55,
  rise: 6 + ((i * 5) % 7),
  from: (i * 1.7) % 9,
  pink: i % 3 === 0,
}));
</script>

<template>
  <div class="c-ram-tube" aria-hidden="true">
    <div class="c-ram-tube__glass">
      <div v-hold-idle class="c-ram-tube__liquid" :style="{ height: `${level * 100}%` }">
        <i
          v-for="(spore, i) in SPORES"
          :key="i"
          class="c-ram-tube__spore"
          :class="{ 'is-pink': spore.pink }"
          :style="{ left: `${spore.left}%`, '--size': spore.size, animationDuration: `${spore.rise}s`, animationDelay: `-${spore.from}s` }"
        ></i>
      </div>
      <i v-for="i in TICKS" :key="i" class="c-ram-tube__tick" :class="{ 'is-half': i === 5 }" :style="{ top: `${i * 10}%` }"></i>
    </div>
    <div class="c-ram-tube__cap"></div>
  </div>
</template>

<style>
/* The parent sets --v, the length of one unit of the 60 by 154 tube. */
.c-ram-tube {
  position: relative;
  width: calc(60 * var(--v));
  height: calc(154 * var(--v));
  margin-top: calc(4 * var(--v));
}

.c-ram-tube__glass {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: calc(6 * var(--v)) calc(6 * var(--v)) calc(26 * var(--v)) calc(26 * var(--v));
  background: linear-gradient(90deg, rgba(var(--rgb-ink), 0.1), rgba(var(--rgb-ink), 0.02) 40%, rgba(var(--rgb-ink), 0.08));
  box-shadow: inset 0 0 0 1.5px rgba(var(--rgb-ink), 0.35), 0 0 1.5rem rgba(var(--rgb-invader-node), 0.25);
}

.c-ram-tube__liquid {
  position: absolute;
  inset: auto 0 0;
  overflow: hidden;
  background: linear-gradient(rgba(var(--rgb-invader-lock), 0.35), rgba(var(--rgb-invader-node), 0.4) 18%, rgba(var(--rgb-invader-screen-glow), 0.35));
  transition: height var(--dur-inv-fill) ease-out;
}

.c-ram-tube__spore {
  position: absolute;
  bottom: calc(-6 * var(--v));
  width: calc(var(--size) * var(--v));
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--color-invader-spore);
  box-shadow: 0 0 0.375rem rgba(var(--rgb-invader-projection), 0.8);
  animation: c-ram-tube-rise linear infinite;
  animation-play-state: var(--play-idle);
}

.c-ram-tube__spore.is-pink {
  background: var(--color-invader-lock);
}

.c-ram-tube__tick {
  position: absolute;
  right: 0;
  width: 10%;
  height: 1px;
  background: rgba(var(--rgb-ink), 0.35);
}

.c-ram-tube__tick.is-half {
  width: 20%;
}

.c-ram-tube__cap {
  position: absolute;
  inset: calc(-4 * var(--v)) calc(-6 * var(--v)) auto;
  height: calc(8 * var(--v));
  border-radius: 0.1875rem;
  background: var(--color-invader-key-top);
  box-shadow: inset 0 0 0 1px rgba(var(--rgb-ink), 0.25);
}

@keyframes c-ram-tube-rise {
  to {
    transform: translateY(calc(-160 * var(--v)));
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-ram-tube__liquid {
    transition: none;
  }

  .c-ram-tube__spore {
    animation-play-state: paused;
  }
}
</style>
