<script setup lang="ts">
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import { t } from '@/content';
import type { Character } from '@/data/types';
import { pictureSources } from '@/site/links';

defineProps<{ character: Character; sizes: string }>();
</script>

<template>
  <button type="button" class="c-tchar" aria-haspopup="dialog">
    <ArtFrame :art="{ ...character.sceneArt, alt: '' }" ratio="var(--ratio-card)" placeholder="" :sources="pictureSources(character.sceneArt.src)" :sizes="sizes" />
    <span class="c-tchar__name">{{ character.name }}</span>
    <span class="c-tchar__hp"><span aria-hidden="true">{{ character.hp }}</span><span class="l-sr-only">{{ t('learnPlay.alt.health', { n: character.hp }) }}</span></span>
  </button>
</template>

<style>
/* Every length is a share of the card's width, so it can be laid out at any size and shrunk back. */
.c-tchar {
  container-type: inline-size;
  position: relative;
  display: block;
  width: 100%;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: 4.4% / 3.15%;
  background: var(--color-bg);
  color: var(--color-ink);
  text-align: left;
  cursor: zoom-in;
}

/* The site's focus style squares the corners. */
.c-tchar:focus-visible {
  border-radius: 4.4% / 3.15%;
}

.c-tchar::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 4.4cqi;
  box-shadow: inset 0 0 0 0.6cqi rgba(var(--rgb-ink), 0.2);
}

.c-tchar__name {
  position: absolute;
  inset: auto 0 0;
  padding: 2.4em 2.9em 0.75em 0.7em;
  background: linear-gradient(transparent, rgba(var(--rgb-shade), 0.88) 60%);
  font-size: 8.7cqi;
  font-weight: 600;
  line-height: 1.12;
}

.c-tchar__hp {
  position: absolute;
  right: 4cqi;
  bottom: 4cqi;
  display: grid;
  place-items: center;
  width: 21cqi;
  height: 21cqi;
  border: 1.1cqi solid var(--color-ink);
  border-radius: 50%;
  background: var(--color-bg);
  font-family: var(--font-display);
  font-size: 14.5cqi;
  font-weight: 700;
  line-height: 1;
}

@media (hover: hover) {
  .c-tchar:hover::after {
    box-shadow: inset 0 0 0 1.6cqi var(--color-accent);
  }
}

/* Too narrow for the health beside the name. */
@media (max-width: 47.99em) {
  .c-tchar__name {
    padding-right: 0.5em;
    font-size: 13.5cqi;
  }

  .c-tchar__hp {
    top: 4cqi;
    bottom: auto;
    width: 27cqi;
    height: 27cqi;
    font-size: 19cqi;
  }
}
</style>
