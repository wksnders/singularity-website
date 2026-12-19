<script setup lang="ts">
// Decorative art passes alt: ""; all other alt text comes from the data record.
import { useWarmArt } from '@/composables/useWarmArt';
import { asset } from '@/site/links';
import { scaledSizes } from '@/site/pageScale';
import type { Art, ArtSource } from '@/data/types';

export type { ArtSource };

const props = withDefaults(
  defineProps<{
    art?: Art | null;

    ratio?: string;
    /** Let the image keep its own uncropped shape; `ratio` still applies while `src` is null, or an empty drop zone collapses. */
    natural?: boolean;

    placeholder?: string;
    radius?: 's' | 'm' | 'l' | 'none';
    /** One eager image per page: the hero. */
    eager?: boolean;
    /** `contain` for anything that must not be cropped — a printed card. */
    fit?: 'cover' | 'contain';
    sources?: ArtSource[];
    sizes?: string;
    focal?: { x: number; y: number };
    /** The file's size in px, which holds a natural frame's shape before its image loads. */
    size?: { width: number; height: number };
  }>(),
  {
    ratio: '3 / 4',
    natural: false,
    placeholder: '[ art pending ]',
    radius: 'none',
    eager: false,
    fit: 'cover',
    sources: () => [],
    sizes: '100vw',
  },
);

const warm = useWarmArt();

const src = (art: Art) => (art.src ? asset(art.src) : null);

const objectPosition = (art: Art) => {
  const point = props.focal ?? art.focal;
  return point ? `${point.x * 100}% ${point.y * 100}%` : '50% 50%';
};

const radiusVar = () => (props.radius === 'none' ? '0' : `var(--radius-${props.radius})`);

const loose = () => props.natural && Boolean(props.art?.src);
</script>

<template>
  <div
    class="c-art"
    :class="{ 'c-art--natural': loose() }"
    :style="{ aspectRatio: loose() ? undefined : ratio, borderRadius: radiusVar() }"
  >
    <picture v-if="art && art.src">
      <source
        v-for="source in sources"
        :key="source.type"
        :type="source.type"
        :srcset="source.srcset"
        :sizes="scaledSizes(sizes)"
      />
      <img
        class="c-art__img"
        :src="src(art)!"
        :alt="art.alt"
        :width="size?.width"
        :height="size?.height"
        :loading="eager || warm ? 'eager' : 'lazy'"
        :fetchpriority="eager ? 'high' : warm ? 'low' : 'auto'"
        decoding="async"
        :style="{ objectPosition: objectPosition(art), objectFit: fit }"
      />
    </picture>
    <div v-else class="c-art__empty">
      <span class="c-art__caption">{{ placeholder }}</span>
    </div>
  </div>
</template>

<style>
.c-art {
  position: relative;
  overflow: hidden;
  width: 100%;
  background: var(--color-surface);
}

.c-art picture {
  display: contents;
}

.c-art__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* No reserved box: the image is in flow and its own height is the frame's. `overflow: hidden` stays on `.c-art`, or the radius stops clipping the corners. */
.c-art--natural .c-art__img {
  height: auto;
}

.c-art__empty {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: var(--space-4);
  text-align: center;
  background: repeating-linear-gradient(
    135deg,
    rgba(var(--rgb-ink), 0.055) 0 0.625rem,
    rgba(var(--rgb-ink), 0.02) 0.625rem 1.25rem
  );
  box-shadow: inset 0 0 0 1px var(--color-line);
}

.c-art__caption {
  font-family: var(--font-label);
  font-weight: 500;
  font-size: var(--size-label-s);
  letter-spacing: 0.04em;
  color: rgba(var(--rgb-ink), 0.55);
}
</style>
