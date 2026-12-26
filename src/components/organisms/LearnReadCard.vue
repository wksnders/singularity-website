<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import LearnReadFace from '@/components/molecules/LearnReadFace.vue';
import LearnRichText from '@/components/molecules/LearnRichText.vue';
import { into, pointOn, useCallouts } from '@/composables/useCallouts';
import { useKeptPart } from '@/composables/useKeptPart';
import { t } from '@/content';
import { learnText } from '@/site/learnPlay';
import { FACE, readCharacter } from '@/site/learnReader';
import type { PartId } from '@/site/learnReader';

/* The card's drawn width: change with the styles here and in LearnReader. */
const SIZES = '(max-width: 18em) min(352px, 100vw - 64px), (min-width: 72em) 204px, (min-width: 40em) 236px, min(236px, 100vw - 180px)';

const card = readCharacter();
const uid = useId();
const intro = computed(() => learnText('cards', 'cards'));
const words = computed(() => card.parts.map((part) => ({ slot: part.slot, text: learnText('cards', part.slot) })));

const figure = ref<HTMLElement | null>(null);
const names = ref<HTMLElement | null>(null);
const face = ref<HTMLElement | null>(null);
const say = ref<HTMLElement | null>(null);

function place(): void {
  const frame = figure.value?.getBoundingClientRect();
  const from = face.value?.getBoundingClientRect();
  const col = names.value?.getBoundingClientRect();
  if (!frame || !col || !from?.height) return;
  column({
    points: card.parts.map((part) => ({ id: part.id, at: pointOn(from, part.at[0] / FACE.width, part.at[1] / FACE.height) })),
    frame,
    from,
    contain: true,
    edge: () => col.right,
  });
}

const { nameEls, lineEls, dotEls, column } = useCallouts<PartId>(figure, place);
const { shown, pick, enter, leave, nameOf, hold } = useKeptPart(
  card.parts.map((part) => part.id),
  null,
  nameEls,
  say,
);
</script>

<template>
  <div class="c-read">
    <div ref="figure" class="c-read__fig">
      <div ref="names" class="c-read__names" role="group" :aria-label="card.row.name">
        <button
          v-for="part in card.parts"
          :key="part.id"
          :ref="into(nameEls, part.id)"
          v-bind="nameOf(part.id)"
          :aria-describedby="`${uid}-${part.slot}`"
        >
          {{ t(`learn.read.parts.${part.id}`) }}
        </button>
      </div>
      <div ref="face"><LearnReadFace :card="card" :shown="shown" :sizes="SIZES" @pick="pick" @enter="enter" @leave="leave" /></div>
      <svg class="c-read__lines" aria-hidden="true">
        <g v-for="part in card.parts" :key="part.id" :class="{ 'is-on': shown === part.slot }">
          <path :ref="into(lineEls, part.id)" />
          <circle :ref="into(dotEls, part.id)" r="3.5" />
        </g>
      </svg>
    </div>

    <div ref="say" class="c-read__say">
      <p class="c-read__words" :class="{ 'is-on': !shown }">{{ intro }}</p>
      <p v-for="item in words" :id="`${uid}-${item.slot}`" :key="item.slot" class="c-read__words" :class="{ 'is-on': shown === item.slot }">
        <LearnRichText :text="item.text" @term="hold" />
      </p>
    </div>
  </div>
</template>

<style>
/* The frame both readers share. LearnReadPrograms adds the pair to it, and LearnReader sets both in the page. */
.c-read {
  --names: 5.75rem;
  --run: 1.5rem;

  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  gap: 0.875rem;
  min-width: 0;
  max-width: 22rem;
}

.c-read__fig {
  position: relative;
  display: grid;
  grid-template-columns: var(--names) minmax(0, 1fr);
  column-gap: var(--run);
}

.c-read__names {
  position: relative;
}

.c-read__name {
  position: absolute;
  top: var(--ly, 0);
  right: 0;
  translate: 0 -50%;
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0 0.7rem;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-pill);
  background: rgba(var(--rgb-bg), 0.9);
  color: var(--color-ink);
  font: inherit;
  font-size: var(--size-body-s);
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background var(--dur-2) var(--ease-out),
    border-color var(--dur-2) var(--ease-out),
    color var(--dur-2) var(--ease-out);
}

.c-read__name:hover {
  border-color: var(--color-ink);
}

.c-read__name.is-on {
  border-color: var(--color-accent);
  background: var(--color-accent);
  box-shadow: 0 0 1.25rem rgba(var(--rgb-accent), 0.45);
  color: var(--color-on-accent);
}

/* The glow above would take the place of the site's focus ring. */
.c-read__name.is-on:focus-visible {
  box-shadow:
    0 0 0 0.125rem var(--color-bg),
    0 0 0 0.25rem var(--color-accent),
    0 0 1.25rem rgba(var(--rgb-accent), 0.45);
}

.c-read__lines {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
  transition: opacity var(--dur-1) var(--ease-out);
}

.c-read__lines path {
  fill: none;
  stroke: rgba(var(--rgb-ink), 0.5);
  stroke-width: 1;
  filter: drop-shadow(0 0 1.5px rgba(var(--rgb-bg), 0.9));
}

.c-read__lines circle {
  fill: var(--color-ink);
  stroke: var(--color-bg);
  stroke-width: 1.5;
}

.c-read__lines .is-on path {
  stroke: var(--color-ink-bright);
  stroke-width: 1.5;
  filter: drop-shadow(0 0 1.5px rgba(var(--rgb-bg), 0.9)) drop-shadow(0 0 4px rgba(var(--rgb-accent), 0.9));
}

.c-read__lines .is-on circle {
  r: 5.5px;
  filter: drop-shadow(0 0 5px rgba(var(--rgb-accent), 1));
}

/* Every sentence shares one cell, so the box is as tall as the longest and nothing below it moves. */
.c-read__say {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  padding: 0.875rem var(--space-4);
  border: 1px solid color-mix(in srgb, var(--faction-text) 28%, var(--color-line));
  border-radius: var(--radius-s);
  background: var(--color-surface-raised);
  box-shadow: 0 0.5rem 1.25rem rgba(var(--rgb-shade), 0.45);
}

.c-read__say::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background: var(--color-ink);
  opacity: 0.07;
  mask: var(--faction-texture) 0 0 / 16.25rem auto;
  pointer-events: none;
}

.c-read__words {
  grid-area: 1 / 1;
  visibility: hidden;
  max-width: 44rem;
  line-height: 1.5;
  color: var(--color-ink-muted);
  text-wrap: pretty;
}

.c-read__words.is-on {
  visibility: visible;
}

.c-read__words strong {
  font-weight: 600;
  color: var(--color-ink);
}

/* Large browser text on a phone: there is no room for the names beside the card, nor for a row that does not wrap. */
@media (max-width: 18em) {
  .c-read__fig {
    grid-template-columns: minmax(0, 1fr);
    row-gap: var(--space-3);
  }

  .c-read__names {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .c-read__name {
    position: static;
    translate: none;
  }

  .c-read__lines {
    display: none;
  }

  .c-read__words {
    overflow-wrap: anywhere;
  }
}

@media (forced-colors: active) {
  .c-read__name.is-on {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-read__name,
  .c-read__lines {
    transition: none;
  }
}
</style>
