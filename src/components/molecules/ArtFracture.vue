<script lang="ts">
import rulesLines from '@/assets/invader/fracture-rules.svg';
import rulesFlicker from '@/assets/invader/fracture-rules-flicker.svg';
import rulesLinesPhone from '@/assets/invader/fracture-rules-phone.svg';
import rulesFlickerPhone from '@/assets/invader/fracture-rules-phone-flicker.svg';
import sendoffLines from '@/assets/invader/fracture-sendoff.svg';
import sendoffFlicker from '@/assets/invader/fracture-sendoff-flicker.svg';
import sendoffLinesPhone from '@/assets/invader/fracture-sendoff-phone.svg';
import sendoffFlickerPhone from '@/assets/invader/fracture-sendoff-phone-flicker.svg';
import squadsLines from '@/assets/invader/fracture-squads.svg';
import storyLines from '@/assets/invader/fracture-story.svg';
import storyFlicker from '@/assets/invader/fracture-story-flicker.svg';
import storyLinesPhone from '@/assets/invader/fracture-story-phone.svg';
import storyFlickerPhone from '@/assets/invader/fracture-story-phone-flicker.svg';
import type { InvaderProgramArt } from '@/data/universe';

interface Fracture {
  art: InvaderProgramArt;
  width: number;
  height: number;
  /** Each drawing, and the one cut shorter for a phone. */
  layers: { wide: string; phone?: string; flickers?: boolean }[];
}

/* The files are drawn 260 units wider than the box on every side, as the stylesheet's masks are. */
const FRACTURES = {
  squads: { art: 'coagulated', width: 500, height: 700, layers: [{ wide: squadsLines }] },
  rules: {
    art: 'coagulated',
    width: 500,
    height: 700,
    layers: [
      { wide: rulesLines, phone: rulesLinesPhone },
      { wide: rulesFlicker, phone: rulesFlickerPhone, flickers: true },
    ],
  },
  story: {
    art: 'rampant',
    width: 560,
    height: 620,
    layers: [
      { wide: storyLines, phone: storyLinesPhone },
      { wide: storyFlicker, phone: storyFlickerPhone, flickers: true },
    ],
  },
  sendoff: {
    art: 'malignance',
    width: 540,
    height: 480,
    layers: [
      { wide: sendoffLines, phone: sendoffLinesPhone },
      { wide: sendoffFlicker, phone: sendoffFlickerPhone, flickers: true },
    ],
  },
} satisfies Record<string, Fracture>;

export type FractureName = keyof typeof FRACTURES;
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import { UNDER_48EM, prefersReducedMotion, viewHeight } from '@/composables/useMediaQuery';
import { useScrollFrame } from '@/composables/useScrollFrame';
import { invaderArt } from '@/data/universe';
import { vHoldIdle } from '@/directives/holdIdle';
import { pictureSources } from '@/site/links';

/** One program art broken into cells. The parent places it with `--x` and `--y`, in units of its own `--u`. */
const props = defineProps<{ name: FractureName; drifts?: boolean }>();

const TILES = [-1, 0, 1].flatMap((row) => [-1, 0, 1].map((column) => ({ row, column })));
/** Units the art moves against the scroll, over one window's height. */
const DRIFT = -34;

const root = ref<HTMLElement | null>(null);
const fracture = computed<Fracture>(() => FRACTURES[props.name]);
const src = computed(() => invaderArt.programs[fracture.value.art].src);

useScrollFrame(() => [props.drifts ? root.value : null], () => {
  const el = root.value;
  if (!el || !props.drifts || prefersReducedMotion()) return;
  const box = el.getBoundingClientRect();
  const height = viewHeight();
  el.style.setProperty('--drift', (((box.top + box.height / 2 - height / 2) / height) * DRIFT).toFixed(1));
});
</script>

<template>
  <div
    ref="root"
    class="c-fracture"
    :class="[`c-fracture--${name}`, { 'c-fracture--drifts': drifts }]"
    :style="{ '--w': fracture.width, '--h': fracture.height }"
    aria-hidden="true"
  >
    <div class="c-fracture__cells">
      <div class="c-fracture__art">
        <ArtFrame
          v-for="tile in TILES"
          :key="`${tile.row} ${tile.column}`"
          class="c-fracture__tile"
          :style="{ '--row': tile.row, '--column': tile.column, scale: `${tile.column ? -1 : 1} ${tile.row ? -1 : 1}` }"
          :art="{ src, alt: '', artist: null }"
          ratio="auto"
          :sources="pictureSources(src)"
          sizes="(max-width: 47.99em) 300vw, 100vw"
        />
      </div>
    </div>
    <picture v-for="layer in fracture.layers" :key="layer.wide">
      <source v-if="layer.phone" :media="UNDER_48EM" :srcset="layer.phone" />
      <img v-hold-idle class="c-fracture__lines" :class="{ 'is-flickering': layer.flickers }" :src="layer.wide" alt="" loading="lazy" decoding="async" />
    </picture>
  </div>
</template>

<style>
.c-fracture {
  --pad: calc(-260 * var(--u));

  position: absolute;
  left: calc(var(--x) * var(--u));
  top: calc(var(--y) * var(--u));
  width: calc(var(--w) * var(--u));
  height: calc(var(--h) * var(--u));
  pointer-events: none;
}

.c-fracture__cells {
  position: absolute;
  inset: var(--pad);
  -webkit-mask: var(--cells) 0 0 / 100% 100%;
  mask: var(--cells) 0 0 / 100% 100%;
}

.c-fracture__art {
  position: absolute;
  inset: calc(-1 * var(--pad));
}

.c-fracture--drifts .c-fracture__art {
  transform: translateY(calc(var(--drift, 0) * var(--u))) scale(1.14);
}

.c-fracture .c-fracture__tile {
  position: absolute;
  left: calc(var(--column) * (100% - 1px));
  top: calc(var(--row) * (100% - 1px));
  width: 100%;
  height: 100%;
}

.c-fracture .c-art {
  background: none;
}

.c-fracture__lines {
  position: absolute;
  left: var(--pad);
  top: var(--pad);
  width: calc(100% - 2 * var(--pad));
  max-width: none;
  height: calc(100% - 2 * var(--pad));
}

.c-fracture__lines.is-flickering {
  animation: c-fracture-flicker var(--dur-inv-flicker) steps(1) infinite;
  animation-play-state: var(--play-idle);
}

.c-fracture--squads {
  --cells: url('@/assets/masks/invader-squads.svg');
}

.c-fracture--rules {
  --cells: url('@/assets/masks/invader-rules.svg');
}

.c-fracture--story {
  --cells: url('@/assets/masks/invader-story.svg');
}

.c-fracture--sendoff {
  --cells: url('@/assets/masks/invader-sendoff.svg');
}

@keyframes c-fracture-flicker {
  0%,
  90%,
  100% {
    opacity: 1;
  }

  91% {
    opacity: 0.2;
  }

  94% {
    opacity: 0.8;
  }

  96% {
    opacity: 0;
  }
}

@media (max-width: 47.99em) {
  .c-fracture--rules {
    --cells: url('@/assets/masks/invader-rules-phone.svg');
  }

  .c-fracture--story {
    --cells: url('@/assets/masks/invader-story-phone.svg');
  }

  .c-fracture--sendoff {
    --cells: url('@/assets/masks/invader-sendoff-phone.svg');
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-fracture__lines.is-flickering {
    animation: none;
  }
}
</style>
