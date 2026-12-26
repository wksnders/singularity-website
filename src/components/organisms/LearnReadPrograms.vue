<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue';
import CostGem from '@/components/atoms/CostGem.vue';
import LearnReadFace from '@/components/molecules/LearnReadFace.vue';
import LearnRichText from '@/components/molecules/LearnRichText.vue';
import type { TermState } from '@/components/molecules/LearnTerm.vue';
import { into, pointOn, useCallouts } from '@/composables/useCallouts';
import { useKeptPart } from '@/composables/useKeptPart';
import { useMediaQuery, viewHeight } from '@/composables/useMediaQuery';
import { t } from '@/content';
import { revealBox } from '@/site/glide';
import { learnText } from '@/site/learnPlay';
import { FACE, TYPE_LINE_Y, readCommand, readPatch, slotOf } from '@/site/learnReader';
import type { PartId, PartSlot, ReadCard } from '@/site/learnReader';
import { pageScale } from '@/site/pageScale';
import { tokenPx } from '@/site/tokens';

/* The cards' drawn width: change with the styles here and in LearnReader. */
const SIZES = '(min-width: 72em) 204px, (min-width: 40em) 236px, calc(50vw - 38px)';
/* How the command grows, in design px: its widest, the narrowest it may be beside the rollover, and its gaps from the rollover, the window's sides, and the header and foot. */
const GROW = { max: 400, min: 300, gap: 16, edge: 16, slack: 12 };

const command = readCommand();
const patch = readPatch();
type CardKey = 'command' | 'patch';
/* The command's names stand for both cards; the patch is named only for what the command does not have. */
const columns: { key: CardKey; card: ReadCard; names: PartId[] }[] = [
  { key: 'command', card: command, names: ['cost', 'brand', 'command', 'effect'] },
  { key: 'patch', card: patch, names: ['patch'] },
];
const NAMES = columns.flatMap(({ names }) => names);
const SLOTS: PartSlot[] = ['cost', 'effect', 'brand', 'type'];

/* Matches the breakpoint in the styles: below it the names sit under the cards, with no lines. */
const lined = useMediaQuery('(min-width: 40em)');
const flat = computed<{ label: string; names: PartId[]; shared?: boolean }[]>(() => [
  { label: command.row.name, names: ['command'] },
  { label: patch.row.name, names: ['patch'] },
  { label: t('learn.read.both', { a: command.row.name, b: patch.row.name }), names: ['cost', 'effect', 'brand'], shared: true },
]);

const uid = useId();
const words = computed(() => SLOTS.map((slot) => ({ slot, text: learnText('cards', slot) })));
const guide = computed(() => learnText('cards', 'dots'));
const describedBy = (id: PartId) => `${uid}-${slotOf(id)}${id === 'cost' ? ` ${uid}-dots` : ''}`;

const figure = ref<HTMLElement | null>(null);
const say = ref<HTMLElement | null>(null);
const nameCols: Partial<Record<CardKey, HTMLElement>> = {};
const faces: Partial<Record<CardKey, HTMLElement>> = {};

function place(): void {
  const frame = figure.value?.getBoundingClientRect();
  if (!frame || !lined.value) return;
  columns.forEach(({ key, card, names }) => {
    const from = faces[key]?.getBoundingClientRect();
    const col = nameCols[key]?.getBoundingClientRect();
    if (!col || !from?.height) return;
    column({
      points: card.parts
        .filter((part) => names.includes(part.id))
        .map((part) => ({ id: part.id, at: pointOn(from, part.at[0] / FACE.width, part.at[1] / FACE.height) })),
      frame,
      from,
      contain: true,
      edge: () => col.right,
    });
  });
}

const { nameEls, lineEls, dotEls, column } = useCallouts<PartId>(figure, place);
const { shown, pick, enter, leave, nameOf, hold } = useKeptPart(NAMES, 'type', nameEls, say);

/* The two layouts draw their own buttons, so a focused name hands its focus to the one that takes its place. */
watch(lined, async () => {
  const focused = NAMES.find((id) => nameEls[id] === document.activeElement);
  await nextTick();
  place();
  if (focused) nameEls[focused]?.focus({ preventScroll: true });
});

/* While the damage rollover is open, the command its example is about grows, by a transform so nothing else on the page moves. It goes beside the rollover if a card GROW.min wide fits there, else it grows where it stands, up from its bottom left corner. */
const ASPECT = FACE.height / FACE.width;

const term = ref<TermState | null>(null);
const grown = ref<{ out: boolean; style: Record<string, string> } | null>(null);
const growing = computed(() => grown.value !== null && shown.value === 'effect');

function grow(): void {
  const tip = term.value?.tip?.getBoundingClientRect();
  const card = faces.command?.getBoundingClientRect();
  const frame = figure.value?.getBoundingClientRect();
  if (!term.value?.open || !tip || !card?.width || !frame) {
    grown.value = null;
    return;
  }
  const px = (n: number) => n * pageScale.value;
  const slack = px(GROW.slack);
  const ceiling = tokenPx('--nav-height') + slack;
  const floor = viewHeight() - slack;
  const roomLeft = tip.left - px(GROW.gap + GROW.edge);
  const roomRight = document.documentElement.clientWidth - tip.right - px(GROW.gap + GROW.edge);
  const beside = Math.min(px(GROW.max), Math.max(roomLeft, roomRight), (floor - ceiling) / ASPECT);
  const out = beside >= px(GROW.min);
  const width = out ? beside : Math.max(card.width, Math.min(px(GROW.max), frame.right - card.left));
  const height = width * ASPECT;

  let dx = 0;
  let top = card.bottom - height;
  if (out) {
    dx = (roomLeft >= roomRight ? tip.left - px(GROW.gap) - width : tip.right + px(GROW.gap)) - card.left;
    /* When the page is not moving to the rollover, the card is kept inside the window instead. */
    top = term.value.reveal ? tip.top : Math.max(ceiling, Math.min(tip.top, floor - height));
  }
  grown.value = { out, style: { '--grow': `${width / card.width}`, '--dx': `${dx}px`, '--dy': `${top - card.top}px` } };

  if (!term.value.reveal) return;
  /* Grown where it stands, the card must be on screen from its type line down. */
  const need = out ? { top, bottom: top + height } : { top: card.bottom - (1 - TYPE_LINE_Y / FACE.height) * height, bottom: card.bottom };
  const both = { top: Math.min(tip.top, need.top), bottom: Math.max(tip.bottom, need.bottom) };
  revealBox(both.bottom - both.top <= floor - ceiling ? both : tip, () => figure.value !== null);
}

/* The big card covers parts and names that would take the click if it were gone by then, so the rollover waits for the click to close. */
function holdPress(event: PointerEvent, key: CardKey): void {
  if (key === 'command' && growing.value) event.stopPropagation();
}

function onTerm(state: TermState): void {
  hold(state);
  if (state.id !== 'damage') return;
  term.value = state;
  grow();
}
</script>

<template>
  <div class="c-read c-read--pair" :class="{ 'is-growing': growing }">
    <div ref="figure" class="c-read__fig">
      <template v-for="{ key, card, names } in columns" :key="key">
        <div v-if="lined" :ref="into(nameCols, key)" class="c-read__names" role="group" :aria-label="card.row.name">
          <button v-for="id in names" :key="id" :ref="into(nameEls, id)" v-bind="nameOf(id)" :aria-describedby="describedBy(id)">
            {{ t(`learn.read.parts.${id}`) }}
          </button>
        </div>
        <div
          :ref="into(faces, key)"
          class="c-read__face"
          :class="key === 'command' && growing && { 'is-grown': true, 'is-out': grown?.out }"
          :style="key === 'command' && growing ? grown?.style : undefined"
          @pointerup="holdPress($event, key)"
        >
          <LearnReadFace :card="card" :shown="shown" dims :sizes="key === 'command' && growing ? `${GROW.max}px` : SIZES" @pick="pick" @enter="enter" @leave="leave" />
        </div>
      </template>

      <template v-if="!lined">
        <div v-for="group in flat" :key="group.label" class="c-read__flat" :class="{ 'c-read__flat--shared': group.shared }" role="group" :aria-label="group.label">
          <button v-for="id in group.names" :key="id" :ref="into(nameEls, id)" v-bind="nameOf(id)" class="c-read__name--flat" :aria-describedby="describedBy(id)">
            {{ t(`learn.read.parts.${id}`) }}
          </button>
        </div>
      </template>

      <svg v-if="lined" class="c-read__lines" aria-hidden="true">
        <g v-for="id in NAMES" :key="id" :class="{ 'is-on': shown === slotOf(id) }">
          <path :ref="into(lineEls, id)" />
          <circle :ref="into(dotEls, id)" r="3.5" />
        </g>
      </svg>
    </div>

    <div ref="say" class="c-read__say">
      <div v-for="item in words" :key="item.slot" class="c-read__words" :class="{ 'is-on': shown === item.slot }">
        <p :id="`${uid}-${item.slot}`"><LearnRichText :text="item.text" @term="onTerm" /></p>
        <div v-if="item.slot === 'cost'" :id="`${uid}-dots`" class="c-read__guide">
          <CostGem :dots="patch.dots.map(({ dot }) => dot)" />
          <p><LearnRichText :text="guide" @term="hold" /></p>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
.c-read--pair {
  max-width: none;
}

.c-read--pair .c-read__fig {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.625rem 0.75rem;
}

.c-read__name--flat {
  position: static;
  translate: none;
}

.c-read__flat {
  display: flex;
  justify-content: center;
  gap: var(--space-2);
}

.c-read__flat--shared {
  grid-column: 1 / -1;
}

.c-read__guide {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-top: var(--space-3);
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-line);
}

.c-read__face {
  position: relative;
  min-width: 0;
}

.c-read__face .c-read-face__in {
  transform-origin: 0 0;
  transition: transform var(--dur-3) var(--ease-out);
}

.c-read__face.is-grown {
  z-index: var(--z-above);
}

.c-read__face.is-grown .c-read-face__in {
  transform: translate(var(--dx), var(--dy)) scale(var(--grow));
}

.c-read__face.is-grown .c-read-face__hit {
  pointer-events: none;
}

.c-read__face.is-out {
  outline: 1px dashed var(--color-line-strong);
  outline-offset: -1px;
  border-radius: 4.6% / 3.3%;
}

.c-read--pair.is-growing .c-read__lines {
  opacity: 0;
}

@media (min-width: 40em) {
  .c-read--pair .c-read__fig {
    grid-template-columns: var(--names) var(--run) minmax(0, 1fr) var(--reader-gap) var(--names) var(--run) minmax(0, 1fr);
    gap: 0;
  }

  .c-read--pair .c-read__fig > * {
    grid-row: 1;
  }

  .c-read--pair .c-read__names {
    grid-column: 1;
  }

  .c-read--pair .c-read__face {
    grid-column: 3;
  }

  .c-read--pair .c-read__face ~ .c-read__names {
    grid-column: 5;
  }

  .c-read--pair .c-read__face ~ .c-read__face {
    grid-column: 7;
  }
}

@media (max-width: 18em) {
  .c-read__flat {
    grid-column: 1 / -1;
    flex-wrap: wrap;
  }

  .c-read__guide {
    flex-wrap: wrap;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-read__face .c-read-face__in {
    transition: none;
  }
}
</style>
