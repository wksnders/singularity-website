<script setup lang="ts">
/* Copies HomeHero's .c-lid__board, __grid and __detail, without the grid's bottom fade; keep the two in step. */
import { computed } from 'vue';
import { factionById } from '@/data/universe';
import { lidStrips } from '@/data/lidArt';
import { SPLIT } from '@/site/lidSplitScene';
import { patternUrl } from '@/site/patterns';

const NEUTRAL_OPACITY = 0.16;

const props = defineProps<{ factionId?: string; neutral?: boolean }>();

const detail = computed(() => {
  const id = props.neutral ? 'common' : props.factionId;
  const pattern = id ? patternUrl(`${id}-texture`) : null;
  if (!id || !pattern) return null;
  return {
    opacity: props.neutral
      ? NEUTRAL_OPACITY
      : (lidStrips.find((strip) => strip.factionId === id)?.detailOpacity ?? SPLIT.detailOpacity),
    background: props.neutral ? 'var(--color-ink)' : factionById(id)?.colorText,
    maskImage: `url(${pattern})`,
    WebkitMaskImage: `url(${pattern})`,
  };
});
</script>

<template>
  <span class="c-faction-board" aria-hidden="true">
    <span class="c-faction-board__grid" />
    <span v-if="detail" class="c-faction-board__detail" :style="detail" />
  </span>
</template>

<style>
.c-faction-board {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(60% 55% at 50% 42%, rgba(var(--rgb-accent), 0.09), transparent 70%),
    var(--color-bg);
}

.c-faction-board__grid,
.c-faction-board__detail {
  position: absolute;
  inset: 0;
}

.c-faction-board__grid {
  background:
    repeating-linear-gradient(90deg, rgba(var(--rgb-ink), 0.05) 0 1px, transparent 1px 2rem),
    repeating-linear-gradient(0deg, rgba(var(--rgb-ink), 0.05) 0 1px, transparent 1px 2rem);
}

.c-faction-board__detail {
  -webkit-mask-size: 16.25rem auto;
  mask-size: 16.25rem auto;
  -webkit-mask-repeat: repeat;
  mask-repeat: repeat;
}
</style>
