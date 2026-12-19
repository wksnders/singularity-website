<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { t } from '@/content';
import { inlineSegments } from '@/site/learnPlay';

const props = defineProps<{
  id: string;
  title: string;
  text: string;
  /** `left` and `right` hang under a label in that column, `centre` under the switch, `sheet` from the foot of the window. */
  place: 'left' | 'right' | 'centre' | 'sheet';
  /** A text button after the text, for the state part's "Show it …" link. */
  flip?: string;
}>();
const emit = defineEmits<{ close: []; flip: [] }>();

/* In px: from the pop-up's edges, and from the term. */
const TIP_MARGIN = 8;
const TIP_GAP = 9;

const k = (key: string) => `incursion.calebrena.readAHand.${key}`;
const root = ref<HTMLElement | null>(null);
const titleEl = ref<HTMLElement | null>(null);
/* Each term button by its place in the text, and each rollover by its term's id. */
const termEls: Record<number, HTMLElement> = {};
const tipEls: Record<string, HTMLElement> = {};
const keep = <K extends string | number>(map: Record<K, HTMLElement>, key: K) => (el: unknown) => {
  if (el instanceof HTMLElement) map[key] = el;
  else delete map[key];
};
/* In px, the room the sheet keeps under its text for a rollover from its last lines, set before a tap so the text does not move under the finger. */
const room = ref(0);
const tip = ref<{ key: string; left: number; top: number; arrow: number; above: boolean } | null>(null);

/* A term is marked in the text as {id|words}, and its rollover is incursion.calebrena.readAHand.terms.<id>. */
const segments = computed(() => inlineSegments(props.text));
const terms = computed(() => [...new Set(segments.value.flatMap((seg) => (seg.kind === 'term' ? [seg.id] : [])))]);
const tipId = (key: string) => `${props.id}-tip-${key}`;

/* The rollover sits under its term, outside it, so a screen reader reads it as the term's description rather than inline. */
async function showTip(key: string, el: HTMLElement) {
  tip.value = { key, left: 0, top: 0, arrow: 0, above: false };
  await nextTick();
  const box = root.value;
  const tipEl = tipEls[key];
  const heading = titleEl.value;
  if (!box || !tipEl || !heading || tip.value?.key !== key) return;
  const term = el.getBoundingClientRect();
  const frame = box.getBoundingClientRect();
  const centre = term.left + term.width / 2 - frame.left;
  const left = Math.min(Math.max(centre - tipEl.offsetWidth / 2, TIP_MARGIN), box.clientWidth - tipEl.offsetWidth - TIP_MARGIN);
  const below = term.bottom - frame.top + box.scrollTop + TIP_GAP;
  const aboveTop = term.top - frame.top + box.scrollTop - TIP_GAP - tipEl.offsetHeight;
  /* The sheet clips its own content, so a rollover that would pass its foot opens above the term if that clears the title. */
  const clipped = props.place === 'sheet' && below + tipEl.offsetHeight + TIP_MARGIN > box.scrollTop + box.clientHeight;
  const above = clipped && Math.round(aboveTop) >= Math.round(heading.offsetTop + heading.offsetHeight);
  tip.value = { key, left, top: above ? aboveTop : below, arrow: centre - left, above };
  if (!clipped || above) return;
  await nextTick();
  const past = tipEl.getBoundingClientRect().bottom + TIP_MARGIN - frame.bottom;
  if (past > 0) box.scrollTop += past;
}

const hideTip = () => (tip.value = null);

async function fit() {
  if (props.place !== 'sheet') return;
  room.value = 0;
  await nextTick();
  const box = root.value;
  if (!box) return;
  const top = box.getBoundingClientRect().top - box.scrollTop;
  let need = 0;
  segments.value.forEach((seg, i) => {
    const term = termEls[i];
    const tipEl = seg.kind === 'term' ? tipEls[seg.id] : undefined;
    if (term && tipEl) need = Math.max(need, term.getBoundingClientRect().bottom - top + TIP_GAP + tipEl.offsetHeight + TIP_MARGIN - box.scrollHeight);
  });
  room.value = Math.ceil(need);
}
const within = (els: Record<string | number, HTMLElement>, el: EventTarget | null) => el instanceof Node && Object.values(els).some((part) => part.contains(el));
const isTerm = (el: EventTarget | null) => within(termEls, el);
const isTip = (el: EventTarget | null) => within(tipEls, el);
/* The rollover stays while the pointer is on its term or on it, or while the term has focus, so a tap, which focuses the term, leaves it showing. */
function leaveTip(event: MouseEvent) {
  if (isTerm(event.relatedTarget) || isTip(event.relatedTarget) || isTerm(document.activeElement)) return;
  hideTip();
}

/* Esc hides a showing rollover, and arrives at the figure marked handled, so the pop-up stays open. */
function onEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !tip.value) return;
  event.preventDefault();
  hideTip();
}

watch(
  () => props.text,
  () => {
    hideTip();
    void fit();
  },
);
onMounted(() => {
  void fit();
  addEventListener('resize', fit);
});
watch(tip, (now, before) => {
  if (now && !before) addEventListener('keydown', onEscape, true);
  if (!now) removeEventListener('keydown', onEscape, true);
});
onBeforeUnmount(() => {
  removeEventListener('keydown', onEscape, true);
  removeEventListener('resize', fit);
});
</script>

<template>
  <div :id="id" ref="root" class="c-cal-hand-pop" :class="`c-cal-hand-pop--${place}`" role="region" tabindex="-1" :aria-labelledby="`${id}-title`" :style="room > 0 ? { '--tip-room': `${room}px` } : undefined">
    <button type="button" class="c-cal-hand-pop__close" :aria-label="t(k('close'))" @click="emit('close')"><span aria-hidden="true">&times;</span></button>
    <h3 :id="`${id}-title`" ref="titleEl" class="c-cal-hand-pop__title">{{ title }}</h3>
    <p class="c-cal-hand-pop__text">
      <template v-for="(seg, i) in segments" :key="i">
        <button
          v-if="seg.kind === 'term'"
          :ref="keep(termEls, i)"
          type="button"
          class="c-cal-hand-pop__term"
          :aria-describedby="tipId(seg.id)"
          @mouseenter="showTip(seg.id, $event.currentTarget as HTMLElement)"
          @mouseleave="leaveTip"
          @focus="showTip(seg.id, $event.currentTarget as HTMLElement)"
          @click="tip?.key === seg.id || showTip(seg.id, $event.currentTarget as HTMLElement)"
          @blur="hideTip"
          >{{ seg.text }}</button
        ><strong v-else-if="seg.kind === 'bold'">{{ seg.text }}</strong
        ><template v-else-if="seg.kind !== 'brand'">{{ seg.text }}</template>
      </template>
    </p>
    <span
      v-for="key in terms"
      :id="tipId(key)"
      :key="key"
      :ref="keep(tipEls, key)"
      role="tooltip"
      class="c-cal-hand-pop__tip"
      :class="{ 'is-on': tip?.key === key, 'is-above': tip?.key === key && tip.above }"
      :style="tip?.key === key ? { '--tip-x': `${tip.left}px`, '--tip-y': `${tip.top}px`, '--arrow-x': `${tip.arrow}px` } : undefined"
      @mouseleave="leaveTip"
    >
      {{ t(k(`terms.${key}`)) }}
    </span>
    <button v-if="flip" type="button" class="c-cal-hand-pop__flip" @click="emit('flip')">{{ flip }}</button>
  </div>
</template>

<style>
.c-cal-hand-pop {
  position: absolute;
  z-index: var(--layer-pop, var(--z-top));
  padding: 1.2rem 1.35rem 1.3rem;
  border-radius: 0.8rem;
  background: var(--color-cal-popover);
  box-shadow: var(--shadow-cal-popover);
  text-align: left;
}

/* Under a label, --py, --px and --nx come from placePop in CalebrenaReadHand. */
.c-cal-hand-pop--left,
.c-cal-hand-pop--right {
  top: var(--py, 0);
  width: 21rem;
  translate: var(--px, 0) 0;
  box-shadow: var(--shadow-cal-popover), var(--glow-cal-popover);
  animation: c-cal-hand-pop-in var(--dur-2) var(--ease-out);
}

.c-cal-hand-pop--left {
  right: 0;
}

.c-cal-hand-pop--right {
  left: 0;
}

.c-cal-hand-pop--left::before,
.c-cal-hand-pop--right::before {
  content: '';
  position: absolute;
  top: -6px;
  width: 12px;
  height: 12px;
  rotate: 45deg;
  background: var(--color-cal-popover);
  box-shadow: -1px -1px 0 rgba(var(--rgb-ink), 0.22);
}

.c-cal-hand-pop--left::before {
  right: var(--nx, 1.5rem);
}

.c-cal-hand-pop--right::before {
  left: var(--nx, 1.5rem);
}

.c-cal-hand-pop--centre {
  left: 50%;
  top: calc(100% + 0.7rem);
  width: min(24rem, calc(100vw - 2rem));
  translate: -50% 0;
}

.c-cal-hand-pop--sheet {
  position: fixed;
  z-index: var(--z-stage);
  left: 0;
  right: 0;
  bottom: 0;
  max-height: 55svh;
  overflow-y: auto;
  padding: 1.4rem 1.25rem calc(1.4rem + env(safe-area-inset-bottom) + var(--tip-room, 0px));
  border-radius: 1.1rem 1.1rem 0 0;
  box-shadow: var(--shadow-cal-popover), var(--glow-cal-popover);
  animation: c-cal-hand-pop-sheet var(--dur-cal-sheet) var(--ease-out);
}

.c-cal-hand-pop--sheet::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 0.55rem;
  width: 2.5rem;
  height: 4px;
  translate: -50% 0;
  border-radius: 2px;
  background: rgba(var(--rgb-ink), 0.25);
}

.c-cal-hand-pop__title {
  padding-right: 2.25rem;
  font: 700 1.6rem / 1.05 var(--font-display);
}

.c-cal-hand-pop__text {
  margin-top: 0.55rem;
  font-size: var(--size-body-l);
  line-height: 1.55;
  color: var(--color-ink-muted);
  text-wrap: pretty;
}

.c-cal-hand-pop__close {
  position: absolute;
  top: 0.4rem;
  right: 0.4rem;
  width: 2.75rem;
  height: 2.75rem;
  border: 0;
  border-radius: 50%;
  background: none;
  font-size: 1.4rem;
  line-height: 1;
  color: var(--color-ink-faint);
  cursor: pointer;
}

.c-cal-hand-pop__close:hover {
  background: rgba(var(--rgb-ink), 0.06);
  color: var(--color-ink);
}

/* The underline takes the threat colour and the term keeps ink, as the site does not set text in the threat colour. */
.c-cal-hand-pop__term {
  position: relative;
  padding: 0;
  border: 0;
  border-radius: 2px;
  background: none;
  font: inherit;
  color: var(--color-ink);
  text-decoration: underline dotted rgba(var(--rgb-threat), 0.85);
  text-decoration-thickness: 2px;
  text-underline-offset: 0.22em;
  cursor: help;
}

.c-cal-hand-pop__term::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 2.75rem;
  translate: 0 -50%;
}

.c-cal-hand-pop__tip {
  position: absolute;
  z-index: var(--z-above);
  left: var(--tip-x, 0);
  top: var(--tip-y, 0);
  width: max-content;
  max-width: 14rem;
  padding: 0.5rem 0.75rem;
  border-radius: var(--radius-s);
  background: var(--color-cal-tooltip);
  box-shadow: var(--shadow-cal-tooltip);
  font-size: var(--size-label-m);
  line-height: 1.4;
  text-align: center;
  color: var(--color-ink);
  visibility: hidden;
  opacity: 0;
  translate: 0 -0.3rem;
  pointer-events: none;
  transition:
    opacity var(--dur-1),
    translate var(--dur-1),
    visibility 0s var(--dur-1);
}

/* Bridges the gap to its term, so the pointer can move onto the rollover without it closing. */
.c-cal-hand-pop__tip::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 100%;
  height: 0.6rem;
}

/* A tap shows the rollover by focus, and in the sheet a tap that lands on it would steal that focus. */
.c-cal-hand-pop--sheet .c-cal-hand-pop__tip.is-on {
  pointer-events: none;
}

.c-cal-hand-pop__tip.is-above::before {
  top: 100%;
  bottom: auto;
}

.c-cal-hand-pop__tip.is-above::after {
  top: 100%;
  bottom: auto;
  translate: -50% -5px;
  rotate: 225deg;
}

.c-cal-hand-pop__tip::after {
  content: '';
  position: absolute;
  left: var(--arrow-x, 50%);
  bottom: 100%;
  width: 10px;
  height: 10px;
  translate: -50% 5px;
  rotate: 45deg;
  background: var(--color-cal-tooltip);
  box-shadow: -1px -1px 0 rgba(var(--rgb-ink), 0.25);
}

.c-cal-hand-pop__tip.is-on {
  visibility: visible;
  opacity: 1;
  translate: 0;
  pointer-events: auto;
  transition-delay: 0s;
}

.c-cal-hand-pop__flip {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  margin-top: 0.35rem;
  padding: 0;
  border: 0;
  background: none;
  font: 500 var(--size-body-s) var(--font-body);
  color: var(--color-ink-muted);
  text-decoration: underline;
  text-decoration-color: var(--color-line-strong);
  text-underline-offset: 0.25em;
  cursor: pointer;
}

.c-cal-hand-pop__flip:hover {
  color: var(--color-ink);
  text-decoration-color: var(--color-ink);
}

/* Forced colours drop box-shadows, which draw the pop-up's and the rollover's edges. */
@media (forced-colors: active) {
  .c-cal-hand-pop,
  .c-cal-hand-pop__tip {
    outline: 1px solid CanvasText;
  }
}

@keyframes c-cal-hand-pop-in {
  from {
    opacity: 0;
    transform: translateY(-0.35rem);
  }
}

@keyframes c-cal-hand-pop-sheet {
  from {
    transform: translateY(100%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-cal-hand-pop {
    animation: none;
  }
}
</style>
