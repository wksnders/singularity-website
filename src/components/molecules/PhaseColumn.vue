<script setup lang="ts">
import { inlineSegments } from '@/site/learnPlay';

/** One phase of the turn: `node` is the height of its number on the strand, in the scene's units, and the slot is its picture. */
defineProps<{
  n: number;
  name: string;
  text: string;
  node: number;
  /** The demo is under way, whichever step it is on. */
  running: boolean;
  now: boolean;
  /** Past and nothing happened in it. */
  quiet: boolean;
}>();
defineEmits<{ jump: [] }>();
</script>

<template>
  <li class="c-phase-col" :class="{ 'is-running': running, 'is-now': now, 'is-quiet': quiet }" :style="{ '--node': node }" @click="$emit('jump')">
    <h3 class="c-phase-col__head">
      <button type="button" class="c-phase-col__jump" :aria-current="now ? 'step' : undefined" @click.stop="$emit('jump')">
        <span class="c-phase-col__name">{{ name }}</span>
        <span class="c-phase-col__node" aria-hidden="true">{{ n }}</span>
      </button>
    </h3>
    <div class="c-phase-col__picture"><slot></slot></div>
    <p class="c-phase-col__text">
      <template v-for="(part, i) in inlineSegments(text)" :key="i"><strong v-if="part.kind === 'bold'">{{ part.text }}</strong><template v-else-if="part.kind === 'text'">{{ part.text }}</template></template>
    </p>
    <slot name="after"></slot>
  </li>
</template>

<style>
/* The parent sets --u; its strand starts at unit 0 and the pictures hang at --drop. --v is one unit of a picture 124 wide. */
.c-phase-col {
  --drop: 198;
  --v: var(--u);

  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  padding: 0 0.25rem;
  cursor: pointer;
}

.c-phase-col__head {
  position: relative;
  flex: none;
  width: 100%;
  height: calc(var(--drop) * var(--u));
}

.c-phase-col__head::after {
  content: '';
  position: absolute;
  left: calc(50% - 1px);
  top: calc(var(--node) * var(--u) + 1.375rem);
  bottom: 0;
  border-left: 2px dotted rgba(var(--rgb-invader-projection), 0.45);
}

.c-phase-col__jump {
  position: absolute;
  inset: calc(var(--node) * var(--u) + 1.1875rem) 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
  transform: translateY(-100%);
}

.c-phase-col__name {
  font: 700 clamp(1.25rem, 2.17cqw, 1.625rem) / 1 var(--font-display);
  color: var(--color-ink);
  transition: color var(--dur-2), text-shadow var(--dur-2);
}

.c-phase-col__node {
  display: grid;
  place-items: center;
  width: 2.375rem;
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--color-invader-figure-ground);
  box-shadow: inset 0 0 0 2px var(--color-invader-node), 0 0 0.75rem rgba(var(--rgb-invader-node), 0.55);
  font: 700 1.25rem / 1 var(--font-display);
  color: var(--color-ink);
  transition: background var(--dur-2), box-shadow var(--dur-2);
}

.c-phase-col__jump:hover .c-phase-col__node {
  box-shadow: inset 0 0 0 2px var(--color-invader-lock), 0 0 1rem rgba(var(--rgb-invader-lamp-glow), 0.6);
}

.c-phase-col.is-now .c-phase-col__node {
  background: var(--color-invader-tag);
  box-shadow: inset 0 0 0 2px var(--color-invader-lock), 0 0 1rem rgb(var(--rgb-invader-lamp-glow)), 0 0 2.125rem rgba(var(--rgb-invader-lamp-glow), 0.6);
}

.c-phase-col.is-now .c-phase-col__name {
  color: var(--color-invader-blush);
  text-shadow: 0 0 0.875rem rgba(var(--rgb-invader-lamp-glow), 0.8);
}

.c-phase-col__picture {
  flex: none;
  min-height: calc(173 * var(--v));
  transition: opacity var(--dur-inv-correct), filter var(--dur-2);
}

.c-phase-col__text {
  margin-top: 1.125rem;
  padding-top: 0.625rem;
  border-top: 2px solid transparent;
  font-size: var(--size-body-s);
  line-height: 1.5;
  text-align: center;
  color: rgba(var(--rgb-ink), 0.86);
  transition: border-color var(--dur-inv-correct), color var(--dur-inv-correct);
}

/* Only the pictures dim, so the words keep their contrast. */
.c-phase-col.is-running:not(.is-now) .c-phase-col__picture {
  opacity: 0.45;
}

.c-phase-col.is-quiet:not(.is-now) .c-phase-col__picture {
  opacity: 0.3;
}

.c-phase-col.is-running:not(.is-now):hover .c-phase-col__picture {
  opacity: 1;
}

.c-phase-col.is-now .c-phase-col__picture {
  filter: brightness(1.12);
}

.c-phase-col.is-now .c-phase-col__text {
  border-top-color: var(--color-invader-lock);
  color: var(--color-ink);
}

@media (max-width: 47.99em) {
  .c-phase-col {
    --v: 0.05rem;

    position: relative;
    display: grid;
    grid-template-columns: 2.5rem 7rem minmax(0, 1fr);
    align-items: start;
    gap: 0.5rem 0.75rem;
    padding: 0 0 1.375rem;
  }

  .c-phase-col::before {
    content: '';
    position: absolute;
    left: 1.125rem;
    top: 2.5rem;
    bottom: 0.125rem;
    border-left: 2px dotted rgba(var(--rgb-invader-projection), 0.45);
  }

  .c-phase-col:last-child::before {
    display: none;
  }

  .c-phase-col__head {
    grid-column: 1 / -1;
    height: auto;
  }

  .c-phase-col__head::after {
    display: none;
  }

  .c-phase-col__jump {
    position: static;
    flex-direction: row-reverse;
    justify-content: flex-end;
    gap: 1.25rem;
    min-height: 2.75rem;
    transform: none;
  }

  .c-phase-col__name {
    font-size: 1.6875rem;
  }

  .c-phase-col__picture {
    grid-column: 2;
  }

  .c-phase-col__text {
    grid-column: 3;
    margin: 0;
    padding: 0;
    border: 0;
    line-height: 1.45;
    text-align: left;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-phase-col :is(.c-phase-col__name, .c-phase-col__node, .c-phase-col__picture, .c-phase-col__text) {
    transition: none;
  }
}

@media (forced-colors: active) {
  .c-phase-col__node {
    border: 1px solid CanvasText;
  }

  .c-phase-col.is-now .c-phase-col__node {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }
}
</style>
