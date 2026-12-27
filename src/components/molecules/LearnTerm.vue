<script lang="ts">
export interface TermState {
  id: string;
  open: boolean;
  /** Pressed open, so the pointer leaving does not close it. */
  pinned: boolean;
  /** The page is moving to show it. Never for pointing, nor for a window that changes size. */
  reveal: boolean;
  tip: HTMLElement | null;
}
</script>

<script setup lang="ts">
/* WCAG 1.4.13: Esc closes the rollover, and the pointer can move onto it. It is built from spans, with roles for its list, because it sits inside a paragraph. */
import { computed, nextTick, onBeforeUnmount, ref, useId, useSlots } from 'vue';
import CostGem from '@/components/atoms/CostGem.vue';
import type { GemDot } from '@/components/atoms/CostGem.vue';
import LearnRichText from '@/components/molecules/LearnRichText.vue';
import { revealBox } from '@/site/glide';
import { termBlocks } from '@/site/learnPlay';
import type { LearnBlock } from '@/site/learnPlay';
import { claimRollover, releaseRollover } from '@/site/openRollover';
import { pageScale } from '@/site/pageScale';

const props = defineProps<{
  id: string;
  text: string;
  more?: LearnBlock[];
  /** The rollover's text, when the word is not one of the Learn page's terms. */
  own?: LearnBlock[];
}>();
/* What the default slot holds, such as links, sits at the rollover's foot. */
const slots = useSlots();
const emit = defineEmits<{ change: [state: TermState] }>();

/* Narrower than this, pointing with a mouse opens nothing; a press or keyboard focus still does. */
const ROOM_TO_POINT = '(min-width: 40em)';
const EDGE_GAP = 8;
/* The dots round the cost of a Patch: Self, Ally and Any, in the order termBlocks lists them. */
const TARGET_DOTS: GemDot[][] = [['b'], ['l', 'r', 'b'], ['t', 'l', 'r', 'b']];

const blocks = computed(() => [...(props.own ?? termBlocks(props.id)), ...(props.more ?? [])]);
/* A description is read out as one flat run, so a rollover with a list or links in it is a group the reader moves on into, not a tooltip. */
const isList = (block: LearnBlock) => block.kind === 'list' || block.kind === 'targets';
const listed = computed(() => blocks.value.some(isList) || Boolean(slots.default));

const open = ref(false);
const pinned = ref(false);
const root = ref<HTMLElement | null>(null);
const word = ref<HTMLElement | null>(null);
const tip = ref<HTMLElement | null>(null);
const shift = ref(0);
const uid = useId();
const wordId = `${uid}-word`;
/* The rollover sets aria-live="off": the tutorial's words around it are a live region, which would read it out again. */
const tipId = `${uid}-tip`;

const tell = (reveal: boolean) => emit('change', { id: props.id, open: open.value, pinned: pinned.value, reveal, tip: tip.value });

async function place(mayMove: boolean): Promise<void> {
  shift.value = 0;
  await nextTick();
  const box = tip.value?.getBoundingClientRect();
  if (!box) return;
  const gap = EDGE_GAP * pageScale.value;
  const right = document.documentElement.clientWidth - gap;
  if (box.right > right) shift.value = right - box.right;
  if (box.left + shift.value < gap) shift.value = gap - box.left;
  await nextTick();
  if (!open.value) return;
  const reveal = mayMove && (pinned.value || Boolean(root.value?.querySelector(':focus-visible')));
  if (reveal) revealBox(box, () => root.value !== null);
  tell(reveal);
}

function show(mayMove: boolean): void {
  if (open.value) return;
  claimRollover(dismiss);
  open.value = true;
  document.addEventListener('keydown', onKey);
  document.addEventListener('pointerup', onPress);
  document.addEventListener('click', onPress);
  document.addEventListener('focusin', onFocus);
  addEventListener('resize', onResize);
  void place(mayMove);
}

function close(): void {
  if (!open.value) return;
  pinned.value = false;
  open.value = false;
  releaseRollover(dismiss);
  document.removeEventListener('keydown', onKey);
  document.removeEventListener('pointerup', onPress);
  document.removeEventListener('click', onPress);
  document.removeEventListener('focusin', onFocus);
  removeEventListener('resize', onResize);
  void nextTick(() => tell(false));
}

/* Closing removes a focused link and drops focus to the page, so focus goes to the word first: moved afterwards, it would open the rollover again. */
function dismiss(): void {
  if (tip.value?.contains(document.activeElement)) word.value?.focus({ preventScroll: true });
  close();
}

function toggle(): void {
  if (pinned.value) return close();
  pinned.value = true;
  if (open.value) void place(true);
  else show(true);
}

function onEnter(event: PointerEvent): void {
  if (event.pointerType === 'mouse' && window.matchMedia(ROOM_TO_POINT).matches) show(false);
}

function onLeave(): void {
  if (!pinned.value) dismiss();
}

/* On the way up, not down: a finger that goes on to scroll the page never gets here. The click is for what keeps its pointerup to itself, as the grown card in LearnReadPrograms does. */
function onPress(event: MouseEvent): void {
  if (!root.value?.contains(event.target as Node)) close();
}

/* A press inside the rollover moves focus off its word, to a section around it or to nothing, and must leave it open. */
function onFocus(event: FocusEvent): void {
  const at = event.target as Node;
  if (!root.value?.contains(at) && !at.contains(root.value)) close();
}

function onKey(event: KeyboardEvent): void {
  if (event.key === 'Escape') dismiss();
}

function onResize(): void {
  void place(false);
}

onBeforeUnmount(close);
</script>

<template>
  <span v-if="blocks.length" ref="root" class="c-term" @pointerenter="onEnter" @pointerleave="onLeave" @click.stop
    ><button
      :id="wordId"
      ref="word"
      type="button"
      class="c-term__word"
      :class="{ 'is-pinned': pinned }"
      :aria-expanded="open"
      :aria-describedby="open && !listed ? tipId : undefined"
      :aria-controls="open && listed ? tipId : undefined"
      @focus="show(true)"
      @click="toggle"
      >{{ text }}</button
    ><span
      v-if="open"
      :id="tipId"
      ref="tip"
      :role="listed ? 'group' : 'tooltip'"
      :aria-labelledby="listed ? wordId : undefined"
      aria-live="off"
      class="c-term__tip"
      :class="{ 'c-term__tip--wide': id === 'damage', 'c-term__tip--targets': id === 'attach-target' }"
      :style="{ translate: `${shift}px 0` }"
      ><template v-for="(block, b) in blocks" :key="b"
        ><span v-if="isList(block)" role="list" class="c-term__list"
          ><span v-for="(item, i) in block.items" :key="i" role="listitem" class="c-term__item" :class="{ 'c-term__item--target': block.kind === 'targets' }"
            ><CostGem v-if="block.kind === 'targets'" :dots="TARGET_DOTS[i]" /><span v-else>{{ i + 1 }}. </span
            ><LearnRichText :text="item" /></span></span
        ><span v-else class="c-term__p" :class="`c-term__p--${block.kind}`"
          ><span v-for="(line, l) in block.items ?? [block.text ?? '']" :key="l" class="c-term__line"><LearnRichText :text="line" /></span></span></template><slot /></span
  ></span>
  <template v-else>{{ text }}</template>
</template>

<style>
.c-term {
  position: relative;
  display: inline;
  /* A line break between the word and its rollover would set the rollover a line lower. */
  white-space: nowrap;
}

.c-term__word {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: inherit;
  white-space: normal;
  text-decoration: underline dotted rgba(var(--rgb-accent-text), 0.85);
  text-underline-offset: 0.2em;
  cursor: help;
}

.c-term__word:hover,
.c-term__word[aria-expanded='true'] {
  color: var(--color-ink-bright);
  text-decoration-style: solid;
}

.c-term__word.is-pinned {
  border-radius: 0.12em;
  background: rgba(var(--rgb-accent-text), 0.2);
  box-shadow: 0 0 0 0.2em rgba(var(--rgb-accent-text), 0.2);
}

.c-term__tip {
  position: absolute;
  left: calc(-1 * var(--space-2));
  top: calc(100% + var(--space-2));
  z-index: var(--z-raised);
  display: block;
  width: min(17rem, 80vw);
  padding: var(--space-3);
  border: var(--border-rollover);
  background: var(--color-plate);
  color: var(--color-ink-soft);
  font-family: var(--font-body);
  font-size: var(--size-m);
  font-weight: 400;
  line-height: 1.45;
  text-align: left;
  white-space: normal;
}

/* The rollover opens a gap below its word, and the pointer crosses it to get there. */
.c-term__tip::before {
  content: '';
  position: absolute;
  inset: calc(-1 * var(--space-2) - 1px) 0 100%;
}

.c-term__tip--wide {
  color: var(--color-ink-muted);
  width: min(24rem, calc(100vw - 2.5rem));
}

.c-term__tip--targets {
  width: min(21rem, calc(100vw - 2.5rem));
}

.c-term__list,
.c-term__item,
.c-term__p,
.c-term__line {
  display: block;
}

.c-term__list {
  margin-top: 0.4rem;
}

.c-term__list:first-child {
  margin-top: 0;
}

.c-term__item {
  padding-left: var(--space-3);
}

.c-term__item--target {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding-left: 0;
}

.c-term__item--target + .c-term__item--target {
  margin-top: 0.6rem;
}

.c-term__tip .c-gem {
  width: 2.75rem;
  height: 2.75rem;
}

.c-term__p + .c-term__p,
.c-term__list + .c-term__p {
  margin-top: 0.4rem;
}

.c-term__p--example {
  padding-left: var(--space-3);
  border-left: 2px solid var(--color-line-strong);
  color: var(--color-ink-soft);
}

.c-term__line + .c-term__line {
  margin-top: 0.45rem;
}

.c-term__tip .c-term__p--note {
  margin-top: 0.7rem;
  padding-top: 0.6rem;
  border-top: 1px solid var(--color-line-strong);
}
</style>
