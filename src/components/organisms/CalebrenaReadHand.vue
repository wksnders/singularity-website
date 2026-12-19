<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import CalebrenaBand from '@/components/molecules/CalebrenaBand.vue';
import CalebrenaHandPop from '@/components/molecules/CalebrenaHandPop.vue';
import IncursionHead from '@/components/molecules/IncursionHead.vue';
import { UNDER_48EM, useMediaQuery } from '@/composables/useMediaQuery';
import { getCollection, t } from '@/content';
import { cardFace } from '@/data/programs';
import { bossCardFace } from '@/data/universe';
import { elOf, tokenMs } from '@/site/calebrena';
import { pictureSources } from '@/site/links';

type PartId = 'cost' | 'target' | 'gripping' | 'health' | 'owner' | 'state';
type Mode = 'own' | 'grip';
type Side = 'left' | 'right';
interface HandPart {
  id: PartId;
  /** Absent on the state part, whose label changes with the switch. */
  title?: string;
  body: string;
  /** Shown while gripping in place of `body`. */
  bodyGripping?: string;
}

/* Measured on the Hand of Execution's and Yama Uba's faces, the frame heights and her offset are % of the card width and the rise is % of the Hand's height. */
const FRAME = { own: '139.74%', grip: '179.61%' };
const CHARACTER_TOP = '39.87%';
const RISE = '-10.02%';
/* Each part's point, in fractions of the Hand card's width and height, and whether Yama Uba leaves it uncovered while gripping. */
const PLACES: Record<PartId, { side: Side; x: number; y: number; whileGripping: boolean }> = {
  cost: { side: 'left', x: 0.1, y: 0.085, whileGripping: true },
  target: { side: 'right', x: 0.7, y: 0.14, whileGripping: true },
  gripping: { side: 'left', x: 0.035, y: 0.215, whileGripping: true },
  health: { side: 'left', x: 0.13, y: 0.82, whileGripping: false },
  owner: { side: 'right', x: 0.87, y: 0.93, whileGripping: false },
  state: { side: 'right', x: 0.6, y: 0.55, whileGripping: true },
};
/* While gripping, the state part points at Yama Uba, as fractions of her card. */
const STATE_ON_CHARACTER = { x: 0.55, y: 0.02 };
/* In px: POP_BELOW is measured from the label's centre, and NOTCH_HALF is half of CalebrenaHandPop's 12px notch. */
const LABEL_STEP = 52;
const POP_BELOW = 32;
const WINDOW_MARGIN = 16;
const NOTCH_HALF = 6;
const NOTCH_MIN = 14;
const HAND_FACE = { width: 480, height: 671 };
const CHARACTER_FACE = { width: 840, height: 1173 };
const CARD_SIZES = `${UNDER_48EM} min(78vw, 20rem), 27rem`;

const k = (key: string) => `incursion.calebrena.readAHand.${key}`;
/* A record whose id has no place in PLACES is left out rather than breaking the figure. */
const parts = computed(() => getCollection<HandPart>('calebrena-read-hand').filter((part) => part.id in PLACES));
const handSrc = bossCardFace('TI-071X-EN', HAND_FACE.width);
const handSources = pictureSources(handSrc);
const characterSrc = cardFace('SC-010C-EN');
const characterSources = pictureSources(characterSrc);

const phone = useMediaQuery(UNDER_48EM);
const reduce = useMediaQuery('(prefers-reduced-motion: reduce)');
const mode = ref<Mode>('own');
/* The switch's choice, which the cards take once a move under way has ended: cut short, a move would jump. */
const chosen = ref<Mode>('own');
let moving: ReturnType<typeof setTimeout> | undefined;
/* Set by the first switch, so the page loads still. */
const armed = ref(false);
/* Reduced motion turned on mid-move drops the move at once, as every leg of it hangs on is-armed. */
const moves = computed(() => armed.value && !reduce.value);

const landed = ref(true);
const open = ref<PartId | null>(null);
const infoOpen = ref(false);
const live = ref('');

const figure = ref<HTMLElement | null>(null);
const stage = ref<HTMLElement | null>(null);
const handCard = ref<HTMLElement | null>(null);
const characterCard = ref<HTMLElement | null>(null);
const spot = ref<HTMLElement | null>(null);
const info = ref<HTMLElement | null>(null);
const infoButton = ref<HTMLButtonElement | null>(null);
const labelEls: Partial<Record<PartId, HTMLElement>> = {};
const modeEls: Partial<Record<Mode, HTMLElement>> = {};
const lineEls: Partial<Record<PartId, SVGPathElement>> = {};
const dotEls: Partial<Record<PartId, SVGCircleElement>> = {};
const into = <K extends string, T>(map: Partial<Record<K, T>>, id: K) => (el: unknown) => {
  if (el) map[id] = el as T;
};

/* Crossing the breakpoint mounts the new pop-up before the old one's ref clears, so the last one set is kept and a detached one counts as none. */
let pop: HTMLElement | null = null;
const setPop = (c: Element | ComponentPublicInstance | null) => {
  const el = elOf(c);
  if (el) pop = el;
};
const popEl = () => (pop?.isConnected ? pop : null);
const stateTitle = () => t(k(mode.value === 'grip' ? 'stateGrip' : 'stateOwn'));
const title = (part: HandPart) => part.title ?? stateTitle();
const dimmed = (id: PartId) => mode.value === 'grip' && !PLACES[id].whileGripping;
/* Top to bottom, so focus follows the column as it reads. */
const side = (s: Side) => parts.value.filter((part) => PLACES[part.id].side === s).sort((a, b) => PLACES[a.id].y - PLACES[b.id].y);
const openPart = computed(() => parts.value.find((part) => part.id === open.value) ?? null);
const openText = computed(() => {
  const part = openPart.value;
  return part ? (mode.value === 'grip' && part.bodyGripping) || part.body : '';
});
const flipLabel = computed(() => (open.value === 'state' ? t(k(mode.value === 'grip' ? 'toOwn' : 'toGrip')) : undefined));
const figureStyle = { '--frame-own': FRAME.own, '--frame-grip': FRAME.grip, '--character-top': CHARACTER_TOP, '--rise': RISE };
const modeClass = computed(() => ({ 'is-armed': moves.value, 'is-grip': mode.value === 'grip' }));
const lifted = computed(() => (open.value !== null && !phone.value) || infoOpen.value);

function point(id: PartId, hand: DOMRect, character: DOMRect | undefined): [number, number] {
  if (id === 'state' && mode.value === 'grip' && character) return [character.left + character.width * STATE_ON_CHARACTER.x, character.top + character.height * STATE_ON_CHARACTER.y];
  return [hand.left + hand.width * PLACES[id].x, hand.top + hand.height * PLACES[id].y];
}

/* Writes to elements rather than state, as it runs every frame of the gripping move. */
function place() {
  const fig = figure.value?.getBoundingClientRect();
  const hand = handCard.value?.getBoundingClientRect();
  if (!fig || !hand) return;
  const character = mode.value === 'grip' ? characterCard.value?.getBoundingClientRect() : undefined;
  /* While gripping, the state part points at Yama Uba, so its line and spot wait until she has landed. */
  const waiting = Boolean(character) && moves.value && !landed.value;

  if (phone.value) {
    const box = stage.value?.getBoundingClientRect();
    if (open.value && spot.value && box) {
      const [x, y] = point(open.value, hand, character);
      spot.value.style.setProperty('--x', `${x - box.left}px`);
      spot.value.style.setProperty('--y', `${y - box.top}px`);
      spot.value.style.visibility = open.value === 'state' && waiting ? 'hidden' : '';
    }
    return;
  }
  const stateLine = lineEls.state?.parentElement;
  if (stateLine) stateLine.style.visibility = waiting ? 'hidden' : '';

  for (const s of ['left', 'right'] as const) {
    const points = side(s)
      .map((part) => ({ id: part.id, at: point(part.id, hand, character) }))
      .sort((a, b) => a.at[1] - b.at[1]);
    let last = -Infinity;
    for (const { id, at } of points) {
      const label = labelEls[id];
      if (!label) continue;
      const [x, y] = at;
      const ly = Math.max(y - fig.top, last + LABEL_STEP);
      last = ly;
      label.style.setProperty('--ly', `${ly}px`);
      const box = label.getBoundingClientRect();
      const bx = (s === 'left' ? box.right : box.left) - fig.left;
      const px = x - fig.left;
      const py = y - fig.top;
      lineEls[id]?.setAttribute('d', `M${bx} ${ly}H${(bx + px) / 2}L${px} ${py}`);
      dotEls[id]?.setAttribute('cx', `${px}`);
      dotEls[id]?.setAttribute('cy', `${py}`);
      const el = id === open.value ? popEl() : null;
      if (el) placePop(el, ly, box, s);
    }
  }
}

function placePop(el: HTMLElement, ly: number, label: DOMRect, s: Side) {
  el.style.setProperty('--py', `${ly + POP_BELOW}px`);
  el.style.setProperty('--px', '0px');
  const box = el.getBoundingClientRect();
  const room = document.documentElement.clientWidth - WINDOW_MARGIN;
  const shift = box.right > room ? room - box.right : box.left < WINDOW_MARGIN ? WINDOW_MARGIN - box.left : 0;
  el.style.setProperty('--px', `${shift}px`);
  el.style.setProperty('--nx', `${Math.max(NOTCH_MIN, label.width / 2 - NOTCH_HALF + (s === 'left' ? shift : -shift))}px`);
}

let frame = 0;
const schedule = () => {
  if (!frame)
    frame = requestAnimationFrame(() => {
      frame = 0;
      place();
    });
};

let follow = 0;
/* The cards move by CSS animation, so the lines and labels are re-placed each frame for --dur-cal-grip. */
function followMove() {
  cancelAnimationFrame(follow);
  const until = performance.now() + tokenMs(figure.value ?? document.documentElement, '--dur-cal-grip');
  const step = () => {
    place();
    if (performance.now() < until) follow = requestAnimationFrame(step);
  };
  follow = requestAnimationFrame(step);
}

function choose(next: Mode) {
  chosen.value = next;
  if (!moving) apply();
}

function apply() {
  if (chosen.value === mode.value) return;
  const focused = (Object.keys(labelEls) as PartId[]).find((id) => labelEls[id] === document.activeElement);
  mode.value = chosen.value;
  /* A label the new mode dims goes disabled, which would drop the focus it holds to the page. */
  if (focused && dimmed(focused)) modeEls[mode.value]?.focus({ preventScroll: true });
  armed.value = true;
  landed.value = mode.value !== 'grip';
  if (open.value && dimmed(open.value)) open.value = null;
  live.value = stateTitle();
  followMove();
  const run = tokenMs(figure.value ?? document.documentElement, '--dur-cal-grip');
  if (run)
    moving = setTimeout(() => {
      moving = undefined;
      apply();
    }, run);
}

async function toggle(id: PartId) {
  if (dimmed(id)) return;
  open.value = open.value === id ? null : id;
  if (!open.value || !phone.value) return;
  await nextTick();
  /* The sheet renders at the end of the page, so without this a keyboard or screen reader user reaches it last. */
  popEl()?.focus({ preventScroll: true });
}

function onLanded(event: AnimationEvent) {
  if (event.animationName !== 'c-cal-read-appear') return;
  landed.value = true;
  schedule();
}

function closePop(refocus: boolean) {
  const was = open.value;
  open.value = null;
  if (refocus && was) labelEls[was]?.focus({ preventScroll: true });
}

function closeInfo(refocus: boolean) {
  infoOpen.value = false;
  if (refocus) infoButton.value?.focus({ preventScroll: true });
}

function toggleInfo() {
  if (!infoOpen.value) open.value = null;
  infoOpen.value = !infoOpen.value;
}

/* Focus is in the figure or a pop-up, or nowhere, so Esc returning it to a label or ⓘ does not pull it from elsewhere on the page. */
const focusHere = () => {
  const el = document.activeElement;
  return !el || el === document.body || Boolean(figure.value?.contains(el) || popEl()?.contains(el));
};

function onKeydown(event: KeyboardEvent) {
  /* A showing rollover takes Esc first and marks it handled. */
  if (event.key !== 'Escape' || event.defaultPrevented) return;
  if (infoOpen.value) closeInfo(focusHere());
  else if (open.value) closePop(focusHere());
}

/* The sheet sits at the end of the page, so Tab past its last control or Shift+Tab before its first closes it and returns to its label. */
function onSheetKey(event: KeyboardEvent) {
  const sheet = popEl();
  if (event.key !== 'Tab' || !sheet) return;
  const stops = Array.from(sheet.querySelectorAll<HTMLElement>('button, a[href], [tabindex]:not([tabindex="-1"])'));
  const active = document.activeElement;
  const leaving = event.shiftKey ? active === sheet || active === stops[0] : active === (stops.at(-1) ?? sheet);
  if (!leaving) return;
  event.preventDefault();
  closePop(true);
}

/* On phones the sheet covers the foot of the window, so it closes once focus moves on past it and its labels. */
function onFocusIn(event: FocusEvent) {
  const target = event.target as Element | null;
  if (!open.value || !phone.value || !target?.isConnected) return;
  if (!target.closest('.c-cal-read__row, .c-cal-hand-pop')) open.value = null;
}

function onDocumentClick(event: MouseEvent) {
  const target = event.target as Element | null;
  if (!target?.isConnected) return;
  if (infoOpen.value && !info.value?.contains(target)) closeInfo(false);
  if (open.value && !target.closest('.c-cal-read__label, .c-cal-hand-pop, .c-cal-read__switch-row')) {
    closePop(!document.activeElement || document.activeElement === document.body);
  }
}

watch(open, () => void nextTick(place));

/* Crossing the breakpoint swaps the labels and the pop-up for their other layout, so focus on a label or in the pop-up moves to that part's new label rather than to the page. */
watch(
  phone,
  async () => {
    const el = document.activeElement;
    const label = (Object.keys(labelEls) as PartId[]).find((id) => labelEls[id] === el);
    const id = popEl()?.contains(el) ? open.value : (label ?? null);
    await nextTick();
    place();
    if (id) labelEls[id]?.focus({ preventScroll: true });
  },
  { flush: 'pre' },
);

let resize: ResizeObserver | undefined;

onMounted(() => {
  place();
  resize = new ResizeObserver(schedule);
  if (figure.value) resize.observe(figure.value);
  /* The pop-up keeps inside the window, which can narrow while the figure keeps its width. */
  addEventListener('resize', schedule);
  document.addEventListener('keydown', onKeydown);
  document.addEventListener('click', onDocumentClick);
  document.addEventListener('focusin', onFocusIn);
  void document.fonts?.ready.then(place);
});

onBeforeUnmount(() => {
  resize?.disconnect();
  cancelAnimationFrame(frame);
  cancelAnimationFrame(follow);
  clearTimeout(moving);
  removeEventListener('resize', schedule);
  document.removeEventListener('keydown', onKeydown);
  document.removeEventListener('click', onDocumentClick);
  document.removeEventListener('focusin', onFocusIn);
});
</script>

<template>
  <CalebrenaBand id="read-a-hand" labelledby="read-a-hand-title" ground="alt" cube rays :edge-seed="1" :lifted="lifted">
    <template #behind>
      <span class="c-cal-read__hex" aria-hidden="true"></span>
    </template>

    <IncursionHead heading-id="read-a-hand-title" :heading="t(k('heading'))" class="c-cal-read__head">
      <template #line>
        <p class="c-cal-read__lead">{{ t(k('lead')) }}</p>
      </template>
    </IncursionHead>

    <div ref="figure" class="c-cal-read" :class="{ 'is-open': open }" :style="figureStyle">
      <svg v-if="!phone" class="c-cal-read__lines" aria-hidden="true">
        <g v-for="part in parts" v-show="!dimmed(part.id)" :key="part.id" :class="{ 'is-on': open === part.id }">
          <path :ref="into(lineEls, part.id)" />
          <circle :ref="into(dotEls, part.id)" r="3.5" />
        </g>
      </svg>

      <div class="c-cal-read__mid">
        <div class="c-cal-read__mode" :class="modeClass">
          <div class="c-cal-read__switch-row">
            <div class="c-cal-read__switch" role="group" :aria-label="t(k('modesLabel'))">
              <button :ref="into(modeEls, 'own')" type="button" class="c-cal-read__mode-button" :aria-current="chosen === 'own' ? 'true' : undefined" @click="choose('own')">{{ t(k('modeOwn')) }}</button>
              <button :ref="into(modeEls, 'grip')" type="button" class="c-cal-read__mode-button" :aria-current="chosen === 'grip' ? 'true' : undefined" @click="choose('grip')">{{ t(k('modeGrip')) }}</button>
            </div>
            <div ref="info" class="c-cal-read__info">
              <button ref="infoButton" type="button" class="c-cal-read__info-button" :aria-expanded="infoOpen" aria-controls="cal-read-info" :aria-label="t(k('infoLabel'))" @click="toggleInfo">
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <circle cx="10" cy="10" r="8.25" />
                  <path d="M10 8.6v5.6" />
                  <circle class="c-cal-read__info-dot" cx="10" cy="5.9" r="1.1" />
                </svg>
              </button>
              <CalebrenaHandPop v-if="infoOpen" id="cal-read-info" place="centre" :title="t(k('infoTitle'))" :text="t(k('infoBody'))" @close="closeInfo(true)" />
            </div>
          </div>
          <p class="c-cal-read__note">{{ t(k('note')) }}</p>
        </div>

        <div ref="stage" class="c-cal-read__stage" :class="modeClass">
          <div ref="handCard" class="c-cal-read__card c-cal-read__card--hand">
            <ArtFrame :art="{ src: handSrc, alt: t(k('handAlt')) }" natural :size="HAND_FACE" :sources="handSources" :sizes="CARD_SIZES" />
          </div>
          <div ref="characterCard" class="c-cal-read__card c-cal-read__card--character" aria-hidden="true" @animationend.self="onLanded">
            <ArtFrame v-if="characterSrc" :art="{ src: characterSrc, alt: '' }" natural :size="CHARACTER_FACE" :sources="characterSources" :sizes="CARD_SIZES" />
          </div>
          <span v-if="phone && open" ref="spot" class="c-cal-read__spot" aria-hidden="true"></span>
        </div>

        <div v-if="phone" class="c-cal-read__row">
          <button
            v-for="part in parts"
            :key="part.id"
            :ref="into(labelEls, part.id)"
            type="button"
            class="c-cal-read__label"
            :aria-expanded="open === part.id"
            :aria-controls="open === part.id ? 'cal-read-pop' : undefined"
            :disabled="dimmed(part.id)"
            @click="toggle(part.id)"
          >
            {{ title(part) }}
          </button>
        </div>
      </div>

      <template v-if="!phone">
        <div v-for="s in (['left', 'right'] as const)" :key="s" class="c-cal-read__col" :class="`c-cal-read__col--${s}`">
          <template v-for="part in side(s)" :key="part.id">
            <button
              :ref="into(labelEls, part.id)"
              type="button"
              class="c-cal-read__label"
              :aria-expanded="open === part.id"
              :aria-controls="open === part.id ? 'cal-read-pop' : undefined"
              :disabled="dimmed(part.id)"
              @click="toggle(part.id)"
            >
              {{ title(part) }}
            </button>
            <CalebrenaHandPop
              v-if="openPart?.id === part.id"
              id="cal-read-pop"
              :ref="setPop"
              :place="s"
              :title="title(openPart)"
              :text="openText"
              :flip="flipLabel"
              @close="closePop(true)"
              @flip="choose(chosen === 'grip' ? 'own' : 'grip')"
            />
          </template>
        </div>
      </template>
    </div>

    <p class="l-sr-only" aria-live="polite">{{ live }}</p>
  </CalebrenaBand>

  <!-- Inside the band, the sheet would sit under the next section's stacking context. -->
  <Teleport to="body">
    <CalebrenaHandPop
      v-if="phone && openPart"
      id="cal-read-pop"
      :ref="setPop"
      place="sheet"
      :title="title(openPart)"
      :text="openText"
      :flip="flipLabel"
      @close="closePop(true)"
      @flip="choose(chosen === 'grip' ? 'own' : 'grip')"
      @keydown="onSheetKey"
    />
  </Teleport>
</template>

<style>
/* A mask reads alpha, so --color-bg here stands for any opaque colour. */
.c-cal-read__hex {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: var(--pattern-hex) center top;
  mask: linear-gradient(transparent, var(--color-bg) 14%, var(--color-bg) 86%, transparent);
}

.c-inc-head.c-cal-read__head {
  gap: 0.75rem;
  margin-bottom: clamp(1.5rem, 4vw, 2.5rem);
}

.c-cal-read__lead {
  max-width: 32rem;
  font-size: clamp(1.15rem, 2vw, 1.35rem);
  line-height: 1.4;
  color: var(--color-ink);
  text-wrap: balance;
}

/* The lines lie over Yama Uba, as the state part's dot is on her card. */
.c-cal-read {
  --layer-hand: var(--z-raised);
  --layer-character: var(--z-above);
  --layer-lines: var(--z-top);
  --layer-spot: calc(var(--z-top) + 1);
  --layer-pop: calc(var(--z-top) + 2);
  --layer-switch: calc(var(--z-top) + 3);
  --leg-note-out: calc(var(--dur-cal-grip) * var(--cal-grip-note-out));
  --leg-rise: calc(var(--dur-cal-grip) * (var(--cal-grip-rise-to) - var(--cal-grip-rise-from)));
  --at-rise: calc(var(--dur-cal-grip) * var(--cal-grip-rise-from));
  --leg-appear: calc(var(--dur-cal-grip) * (var(--cal-grip-appear-to) - var(--cal-grip-appear-from)));
  --at-appear: calc(var(--dur-cal-grip) * var(--cal-grip-appear-from));
  --leg-vanish: calc(var(--dur-cal-grip) * (var(--cal-grip-vanish-to) - var(--cal-grip-vanish-from)));
  --at-vanish: calc(var(--dur-cal-grip) * var(--cal-grip-vanish-from));
  --leg-tuck: calc(var(--dur-cal-grip) * (var(--cal-grip-tuck-to) - var(--cal-grip-tuck-from)));
  --at-tuck: calc(var(--dur-cal-grip) * var(--cal-grip-tuck-from));
  --leg-note-in: calc(var(--dur-cal-grip) * (1 - var(--cal-grip-note-in)));
  --at-note-in: calc(var(--dur-cal-grip) * var(--cal-grip-note-in));

  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(16rem, 27rem) minmax(0, 1fr);
  gap: clamp(2.5rem, 6vw, 5rem);
  max-width: 70rem;
  margin: 0 auto;
  /* Off, so a scroll anchor in the figure does not scroll the page as the frame grows and shrinks. */
  overflow-anchor: none;
}

.c-cal-read__mid {
  display: flex;
  flex-direction: column;
  grid-area: 1 / 2;
}

.c-cal-read__col {
  position: relative;
  grid-row: 1;
}

.c-cal-read__col--left {
  grid-column: 1;
}

.c-cal-read__col--right {
  grid-column: 3;
}

.c-cal-read__lines {
  position: absolute;
  z-index: var(--layer-lines);
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.c-cal-read__lines path {
  fill: none;
  stroke: rgba(var(--rgb-ink), 0.32);
  stroke-width: 1;
  transition: stroke var(--dur-2);
}

.c-cal-read__lines circle {
  fill: var(--color-ink);
  filter: drop-shadow(0 0 4px rgba(var(--rgb-threat), 1));
}

.c-cal-read__lines .is-on path {
  stroke: var(--color-ink);
  filter: drop-shadow(0 0 4px rgba(var(--rgb-threat), 0.9));
}

.c-cal-read__lines .is-on circle {
  r: 6;
}

.c-cal-read__label {
  position: absolute;
  top: var(--ly, 0);
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0 0.95rem;
  border: 0;
  border-radius: var(--radius-pill);
  translate: 0 -50%;
  background: rgba(var(--rgb-surface), 0.9);
  box-shadow: inset 0 0 0 1px var(--color-line-strong);
  max-width: 100%;
  font: 600 var(--size-body-s) var(--font-label);
  color: var(--color-ink);
  cursor: pointer;
  transition:
    box-shadow var(--dur-2),
    background var(--dur-2),
    opacity var(--dur-3);
}

.c-cal-read__col--left .c-cal-read__label {
  right: 0;
}

.c-cal-read__col--right .c-cal-read__label {
  left: 0;
}

.c-cal-read__label:hover {
  box-shadow: inset 0 0 0 1px var(--color-ink);
}

.c-cal-read__label[aria-expanded='true'] {
  background: var(--color-ink);
  box-shadow: 0 0 1.4rem rgba(var(--rgb-threat), 0.6);
  color: var(--color-bg);
}

.c-cal-read__label:disabled {
  opacity: 0.3;
  cursor: default;
}

/* The pill fades and its text stays at muted ink, as faded label text falls below AA contrast. */
.c-cal-read.is-open .c-cal-read__col .c-cal-read__label:not([aria-expanded='true'], :disabled) {
  background: rgba(var(--rgb-surface), 0.35);
  box-shadow: inset 0 0 0 1px var(--color-line);
  color: var(--color-ink-muted);
}

/* The site's focus ring, restated here as each state above draws its own box-shadow over it. */
.c-cal-read__label:focus-visible,
.c-cal-read.is-open .c-cal-read__col .c-cal-read__label:focus-visible {
  box-shadow:
    0 0 0 0.125rem var(--color-bg),
    0 0 0 0.25rem var(--color-accent);
}

.c-cal-read__mode {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 2rem;
}

/* Over the stage, so the Hand rising into the note's space passes under the switch. */
.c-cal-read__switch-row {
  position: relative;
  z-index: var(--layer-switch);
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

.c-cal-read__switch {
  display: inline-flex;
  flex-wrap: wrap;
  justify-content: center;
  padding: 0.25rem;
  border-radius: 1.5rem;
  background: var(--color-surface);
  box-shadow: inset 0 0 0 1px var(--color-line);
}

.c-cal-read__mode-button {
  min-height: 2.75rem;
  padding: 0.55rem 1rem;
  border: 0;
  border-radius: var(--radius-pill);
  background: none;
  font: 600 var(--size-label-m) var(--font-body);
  color: var(--color-ink-muted);
  cursor: pointer;
  transition:
    background var(--dur-2),
    color var(--dur-2);
}

.c-cal-read__mode-button[aria-current='true'] {
  background: var(--color-ink);
  color: var(--color-bg);
}

.c-cal-read__info-button {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: none;
  color: var(--color-ink-muted);
  cursor: pointer;
}

.c-cal-read__info-button svg {
  width: 1.45rem;
  height: 1.45rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  transition: filter var(--dur-2);
}

.c-cal-read__info-button .c-cal-read__info-dot {
  fill: currentColor;
  stroke: none;
}

.c-cal-read__info-button:hover,
.c-cal-read__info-button[aria-expanded='true'] {
  color: var(--color-ink);
}

.c-cal-read__info-button:hover svg,
.c-cal-read__info-button[aria-expanded='true'] svg {
  filter: drop-shadow(0 0 0.35rem rgba(var(--rgb-threat), 0.85));
}

/* Taking the note out of the flow while it fades would move the card. */
.c-cal-read__note {
  max-width: 26rem;
  font-size: var(--size-body-s);
  line-height: 1.5;
  text-align: center;
  color: var(--color-ink-muted);
  text-wrap: balance;
}

/* The stage's height is its ::before padding, in % of the card width. */
.c-cal-read__stage {
  position: relative;
  width: 100%;
}

.c-cal-read__stage::before {
  content: '';
  display: block;
  padding-top: var(--frame-own);
}

.c-cal-read__stage.is-grip::before {
  padding-top: var(--frame-grip);
}

/* The frame eases under is-armed, which reduced motion drops, so there it changes size with the cards. */
.c-cal-read__stage.is-armed::before {
  transition: padding-top var(--dur-cal-frame-shrink) var(--ease-in-out) var(--dur-cal-frame-wait);
}

.c-cal-read__stage.is-armed.is-grip::before {
  transition: padding-top var(--dur-cal-frame-grow) var(--ease-in-out) 0s;
}

.c-cal-read__card {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
}

/* Scoped under the card so it wins over ArtFrame's own frame whatever order their CSS loads in: the card's shadow reaches past its box. */
.c-cal-read__card .c-art {
  overflow: visible;
  background: none;
}

.c-cal-read__card img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: var(--radius-cal-card);
  box-shadow: var(--shadow-cal-card);
}

.c-cal-read__card--hand {
  z-index: var(--layer-hand);
}

/* Scaled from her centre, her settle would poke past the frame. */
.c-cal-read__card--character {
  z-index: var(--layer-character);
  margin-top: var(--character-top);
  opacity: 0;
  transform-origin: 50% 100%;
  pointer-events: none;
}

.c-cal-read__stage.is-grip .c-cal-read__card--character {
  opacity: 1;
}

.c-cal-read__stage.is-grip .c-cal-read__card--character img {
  box-shadow: var(--shadow-cal-card-gripped);
}

/* Letting go, her threat ring stays until she has gone. */
.c-cal-read__stage.is-armed:not(.is-grip) .c-cal-read__card--character img {
  transition: box-shadow 0s calc(var(--at-vanish) + var(--leg-vanish));
}

/* With one set of keyframes for both directions, a switch would not restart the move. */
.c-cal-read__stage.is-armed.is-grip .c-cal-read__card--hand {
  animation:
    c-cal-read-rise-grip var(--leg-rise) var(--ease-in-out) var(--at-rise) both,
    c-cal-read-tuck-grip var(--leg-tuck) var(--ease-in-out) var(--at-tuck) forwards;
}

.c-cal-read__stage.is-armed:not(.is-grip) .c-cal-read__card--hand {
  animation:
    c-cal-read-rise-release var(--leg-rise) var(--ease-in-out) var(--at-rise) both,
    c-cal-read-tuck-release var(--leg-tuck) var(--ease-in-out) var(--at-tuck) forwards;
}

.c-cal-read__stage.is-armed.is-grip .c-cal-read__card--character {
  animation: c-cal-read-appear var(--leg-appear) var(--ease-out) var(--at-appear) both;
}

.c-cal-read__stage.is-armed:not(.is-grip) .c-cal-read__card--character {
  animation: c-cal-read-vanish var(--leg-vanish) var(--ease-out) var(--at-vanish) both;
}

.c-cal-read__mode.is-armed.is-grip .c-cal-read__note {
  animation:
    c-cal-read-note-out-grip var(--leg-note-out) var(--ease-in-out) both,
    c-cal-read-note-in-grip var(--leg-note-in) var(--ease-in-out) var(--at-note-in) forwards;
}

.c-cal-read__mode.is-armed:not(.is-grip) .c-cal-read__note {
  animation:
    c-cal-read-note-out-release var(--leg-note-out) var(--ease-in-out) both,
    c-cal-read-note-in-release var(--leg-note-in) var(--ease-in-out) var(--at-note-in) forwards;
}

@keyframes c-cal-read-rise-grip {
  to {
    translate: 0 var(--rise);
  }
}

@keyframes c-cal-read-rise-release {
  to {
    translate: 0 var(--rise);
  }
}

@keyframes c-cal-read-tuck-grip {
  from {
    translate: 0 var(--rise);
  }

  to {
    translate: 0 0;
  }
}

@keyframes c-cal-read-tuck-release {
  from {
    translate: 0 var(--rise);
  }

  to {
    translate: 0 0;
  }
}

@keyframes c-cal-read-appear {
  from {
    opacity: 0;
    scale: var(--cal-grip-appear-scale);
  }

  to {
    opacity: 1;
    scale: 1;
  }
}

@keyframes c-cal-read-vanish {
  from {
    opacity: 1;
    scale: 1;
  }

  to {
    opacity: 0;
    scale: var(--cal-grip-appear-scale);
  }
}

@keyframes c-cal-read-note-out-grip {
  to {
    opacity: 0;
  }
}

@keyframes c-cal-read-note-out-release {
  to {
    opacity: 0;
  }
}

/* In a leg that ends a move, an implicit end value would take the value the earlier leg left. */
@keyframes c-cal-read-note-in-grip {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes c-cal-read-note-in-release {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@media (max-width: 47.99em) {
  .c-cal-read {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .c-cal-read__mid {
    grid-area: 1 / 1;
  }

  .c-cal-read__stage {
    width: min(78%, 20rem);
    margin: 0 auto;
  }
}

.c-cal-read__row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
  margin-top: 1.25rem;
}

.c-cal-read__row .c-cal-read__label {
  position: static;
  translate: none;
  white-space: nowrap;
}

.c-cal-read__spot {
  position: absolute;
  z-index: var(--layer-spot);
  left: var(--x, 0);
  top: var(--y, 0);
  width: 0.8rem;
  height: 0.8rem;
  translate: -50% -50%;
  border-radius: 50%;
  background: var(--color-ink);
  box-shadow:
    0 0 0 4px rgba(var(--rgb-threat), 0.5),
    0 0 1rem rgba(var(--rgb-threat), 1);
}

/* Forced colours drop box-shadows, which draw the labels' and the switch's edges. */
@media (forced-colors: active) {
  .c-cal-read__label,
  .c-cal-read__switch {
    outline: 1px solid CanvasText;
  }

  .c-cal-read__spot {
    forced-color-adjust: none;
    background: Highlight;
  }

  .c-cal-read__mode-button[aria-current='true'],
  .c-cal-read__label[aria-expanded='true'] {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }
}
</style>
