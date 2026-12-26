<script setup lang="ts">
/* The outlines take a pointer only: the names beside the card do the same for the keyboard. */
import { computed, ref, watch } from 'vue';
import CardFace from '@/components/molecules/CardFace.vue';
import { linesOf } from '@/site/cards';
import { FACE, FACE_OUTLINE } from '@/site/learnReader';
import type { PartSlot, ReadCard } from '@/site/learnReader';

const props = defineProps<{
  card: ReadCard;
  shown: PartSlot | null;
  /** Darkens the rest of the card, and draws the outlines in screen px (--fine). */
  dims?: boolean;
  sizes: string;
}>();

defineEmits<{ pick: [slot: PartSlot]; enter: [event: PointerEvent, slot: PartSlot]; leave: [slot: PartSlot] }>();

const DOT_RING = 15;

const outlines = computed(() => props.card.parts.filter((part) => part.slot === props.shown).map((part) => part.outline));
const rings = computed(() => (props.shown === props.card.brandSlot ? props.card.rings : []));
/* The type line is printed on white, where an outline does not show, so it is tinted instead. */
const tinted = computed(() => props.shown === 'type');
/* Leaves out an outline already drawn as a ring, as a program's brand is. */
const boxed = computed(() => outlines.value.filter((outline) => !rings.value.some((ring) => ring.outline === outline)));

const dimmed = computed(() => Boolean(props.dims) && !tinted.value);
/* Kept while the dimming fades out, so the hole does not close before it has gone. */
const hole = ref('');
watch(
  () => (dimmed.value ? (rings.value.length ? rings.value.map((ring) => ring.outline) : outlines.value).join('') : null),
  (path) => {
    if (path !== null) hole.value = path;
  },
  { immediate: true },
);
</script>

<template>
  <div class="c-read-face" :class="{ 'c-read-face--fine': dims }">
    <div class="c-read-face__in">
      <CardFace :art="card.row.cardArt" :placeholder="card.row.name" :lines="linesOf(card.row)" :sizes="sizes" />
      <svg class="c-read-face__marks" :viewBox="`0 0 ${FACE.width} ${FACE.height}`" aria-hidden="true">
        <path
          v-for="part in card.parts"
          :key="part.id"
          class="c-read-face__hit"
          :d="part.outline"
          @click="$emit('pick', part.slot)"
          @pointerenter="$emit('enter', $event, part.slot)"
          @pointerleave="$emit('leave', part.slot)"
        />
        <path v-if="dims" class="c-read-face__dim" :class="{ 'is-on': dimmed }" :d="FACE_OUTLINE + hole" />
        <path v-for="outline in boxed" :key="outline" class="c-read-face__hot" :class="{ 'c-read-face__hot--tint': tinted }" :d="outline" />
        <path v-for="ring in rings" :key="ring.outline" class="c-read-face__ring" :style="{ '--ring': ring.color }" :d="ring.outline" />
        <template v-if="shown === 'cost'">
          <circle v-for="dot in card.dots" :key="dot.dot" class="c-read-face__dot" :cx="dot.at[0]" :cy="dot.at[1]" :r="DOT_RING" />
        </template>
      </svg>
    </div>
  </div>
</template>

<style>
.c-read-face {
  position: relative;
  min-width: 0;
}

.c-read-face__in {
  position: relative;
  border-radius: 4.6% / 3.3%;
  box-shadow: 0 1rem 2.5rem rgba(var(--rgb-shade), 0.55);
}

.c-read-face__marks {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.c-read-face__hit {
  fill: transparent;
  pointer-events: all;
  cursor: pointer;
}

.c-read-face__dim {
  fill: rgba(var(--rgb-bg), 0.62);
  fill-rule: evenodd;
  opacity: 0;
  transition: opacity var(--dur-2) var(--ease-out);
}

.c-read-face__dim.is-on {
  opacity: 1;
}

/* Stroke widths are in the face's own units (FACE), so they shrink with the card; --fine sets the outline and the ring in screen px. */
.c-read-face__hot,
.c-read-face__ring,
.c-read-face__dot {
  fill: none;
  stroke: var(--color-ink-bright);
  filter: drop-shadow(0 0 0.5rem rgba(var(--rgb-accent), 0.95));
}

.c-read-face__hot {
  stroke-width: 6;
}

.c-read-face__ring {
  stroke: var(--ring);
  stroke-width: 9;
  filter: drop-shadow(0 0 0.75rem var(--ring));
}

.c-read-face__dot {
  stroke-width: 5;
}

.c-read-face--fine .c-read-face__hot {
  vector-effect: non-scaling-stroke;
  stroke-width: 2px;
}

.c-read-face--fine .c-read-face__ring {
  vector-effect: non-scaling-stroke;
  stroke-width: 3px;
}

.c-read-face__hot--tint {
  fill: rgba(var(--rgb-accent), 0.26);
  filter: drop-shadow(0 0 0.3rem rgba(var(--rgb-bg), 0.95)) drop-shadow(0 0 0.875rem rgba(var(--rgb-accent), 0.9));
}

@media (prefers-reduced-motion: reduce) {
  .c-read-face__dim {
    transition: none;
  }
}
</style>
