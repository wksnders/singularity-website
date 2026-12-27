<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import CardImage from '@/components/atoms/CardImage.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import CardFace from '@/components/molecules/CardFace.vue';
import CardText from '@/components/molecules/CardText.vue';
import LearnRichText from '@/components/molecules/LearnRichText.vue';
import TokenButton from '@/components/molecules/TokenButton.vue';
import CardDetail from '@/components/organisms/CardDetail.vue';
import { useCardParam } from '@/composables/useCardParam';
import { FINE_HOVER, prefersReducedMotion, useMediaQuery } from '@/composables/useMediaQuery';
import { t } from '@/content';
import type { Program } from '@/data/types';
import { playmatArt } from '@/data/universe';
import { vHoldIdle } from '@/directives/holdIdle';
import { cardBySlug, linesOf } from '@/site/cards';
import { revealBox } from '@/site/glide';
import { practiceTurn } from '@/site/learnLanding';
import type { PracticeProgram } from '@/site/learnLanding';
import { learnText } from '@/site/learnPlay';
import type { LearnBlock } from '@/site/learnPlay';
import { pictureSources } from '@/site/links';
import { damageTokenSources, damageTokens, ramTokenSources } from '@/site/modes';
import { scaledSizes } from '@/site/pageScale';
import { token, tokenMs } from '@/site/tokens';

/* The widest each is drawn, as an <img> `sizes`: change with the styles below. */
const FOE_SIZES = '(min-width: 60em) 152px, (min-width: 30em) 144px, 30vw';
const CARD_SIZES = '(min-width: 60em) 140px, (min-width: 32em) 130px, 26vw';
/* CARD_SIZES times the scale of a picked program: 1.5 from 60em, 2.2 below. */
const PROGRAM_SIZES = '(min-width: 60em) 210px, (min-width: 32em) 286px, 57vw';
const DAMAGE_SIZES = '60px';
const RAM_SIZES = '72px';
const MAT_SIZES = '(min-width: 60em) 808px, (min-width: 32.5em) 764px, 147vw';
const RESOLVING_MS = 1500;
const FLIGHT_PASSES = 6;

const turn = practiceTurn();
const piles = turn.stacks.map(({ programs, under }) => [...programs.map(({ program }) => program), ...under]);

const stacked = useMediaQuery('(max-width: 59.99em)');
/* Where this is false, or by touch or pen, the first press picks a program up and the second activates it. */
const canPoint = useMediaQuery(`${FINE_HOVER} and (min-width: 40em)`);

const played = shallowRef<PracticeProgram[]>([]);
type Outcome = { kind: 'short'; name: string; cost: string } | { kind: 'standing'; program: string; character: string; next: string };
const outcome = shallowRef<Outcome | null>(null);
/** Keys the result's words, so the same refusal twice running is read out twice. */
const presses = ref(0);
const failed = ref<number | null>(null);
const picked = ref<number | null>(null);
const resolving = shallowRef<{ program: Program; key: number; width: number } | null>(null);
let resolvingTimer = 0;

const damage = computed(() => played.value.reduce((n, p) => n + p.damage, turn.damage));
const ram = computed(() => played.value.reduce((n, p) => n - Number(p.program.cost), turn.ram));
const crashed = computed(() => damage.value >= turn.foe.hp);

const used = computed(() => turn.stacks.map(({ programs }) => programs.filter((move) => played.value.includes(move)).length));
const depthOf = (i: number, p: number) => (p - used.value[i] + piles[i].length) % piles[i].length;
const topOf = (i: number) => piles[i][used.value[i] % piles[i].length];

const goal = computed(() => learnText('top', 'goal'));
const pressTwice = computed(() => !canPoint.value || picked.value !== null);
const start = computed(() => t(pressTwice.value ? 'learn.move.startTouch' : 'learn.move.start'));
const damageSays = computed(() => t('learn.move.damage', { n: damage.value, health: turn.foe.hp }));
const ramSays = computed(() => t(played.value.length ? 'learn.move.ramLeft' : 'learn.move.ram', { n: ram.value }));
const crashedMore = computed<Record<string, LearnBlock[]>>(() => ({
  crashed: [{ kind: 'example', text: t('learn.move.crashedHer', { health: turn.foe.hp, n: damage.value }) }],
}));
const ramFace = (k: number) => ramTokenSources(k <= turn.ram - ram.value ? 'spent' : 'unspent');

const words = ref<HTMLElement | null>(null);
const mat = ref<HTMLElement | null>(null);
const laid = ref<HTMLElement | null>(null);
const onward = ref<InstanceType<typeof UiButton> | null>(null);
const acts = ref<HTMLElement | null>(null);
const cards = new Map<string, HTMLElement>();
const keep = (slug: string) => (el: Element | ComponentPublicInstance | null) => {
  if (el instanceof HTMLElement) cards.set(slug, el);
};
const topCard = (i: number) => cards.get(topOf(i).slug);

const zoom = useCardParam({ isKnown: (slug) => Boolean(cardBySlug(slug)) });
const zoomed = computed(() => (zoom.slug.value ? cardBySlug(zoom.slug.value) : null));

let pressedWith: string | null = null;

function onPointerDown(event: PointerEvent): void {
  pressedWith = event.pointerType;
}

/* On the way up, not down: a finger that goes on to scroll the page leaves the program picked up. */
function onPointerUp(event: PointerEvent): void {
  if (picked.value !== null && !topCard(picked.value)?.contains(event.target as Node)) picked.value = null;
}

onMounted(() => {
  document.addEventListener('pointerdown', onPointerDown);
  document.addEventListener('pointerup', onPointerUp);
});
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointerDown);
  document.removeEventListener('pointerup', onPointerUp);
  window.clearTimeout(resolvingTimer);
});

function press(i: number, program: Program, event: MouseEvent): void {
  /* A keyboard click has a detail of 0, and some browsers' clicks have no pointerType. */
  const via = event.detail === 0 ? 'key' : (event as PointerEvent).pointerType || pressedWith || 'mouse';
  pressedWith = null;
  /* The rest of a double click lands on the next program, or on a won table. */
  if (event.detail > 1 && picked.value !== i) return;
  if (crashed.value) zoom.openCard(program.slug);
  else if (picked.value === i || (canPoint.value && via !== 'touch' && via !== 'pen')) void activate(i);
  else picked.value = i;
}

async function activate(i: number): Promise<void> {
  const { character, programs } = turn.stacks[i];
  const move = programs[used.value[i]];
  if (!move) {
    if (import.meta.env.DEV) throw new Error('[learn] the practice turn ran out of programs before it was won');
    return;
  }
  const { name, cost } = move.program;
  const paid = Number(cost) <= ram.value;
  const card = topCard(i);
  const from = card?.getBoundingClientRect();
  const held = document.activeElement === card;
  presses.value += 1;
  picked.value = null;
  failed.value = paid ? null : i;
  if (paid) {
    played.value = [...played.value, move];
    outcome.value = { kind: 'standing', program: name, character: character.name, next: topOf(i).name };
    resolving.value = { program: move.program, key: presses.value, width: card?.offsetWidth ?? 0 };
    window.clearTimeout(resolvingTimer);
    resolvingTimer = window.setTimeout(() => (resolving.value = null), RESOLVING_MS);
  } else {
    outcome.value = { kind: 'short', name, cost };
  }
  await nextTick();
  if (paid && from && laid.value) fly(laid.value, from);
  /* An activated program is disabled, which would drop its focus to the page. */
  if (crashed.value) (onward.value?.$el as HTMLElement | undefined)?.focus({ preventScroll: true });
  else if (paid && held) topCard(i)?.focus({ preventScroll: true });
  const said = words.value?.getBoundingClientRect();
  if (!said) return;
  const bottom = crashed.value ? Math.max(said.bottom, acts.value?.getBoundingClientRect().bottom ?? 0) : said.bottom;
  revealBox({ top: said.top, bottom }, () => words.value !== null);
}

/* The table is leaned back, so a px of the page is not a px of it: the start is found by placing and measuring. The fade is on the card inside, as both animate translate. */
function fly(el: HTMLElement, from: DOMRect): void {
  if (prefersReducedMotion()) return;
  let x = 0;
  let y = 0;
  let size = 1;
  for (let i = 0; i < FLIGHT_PASSES; i += 1) {
    el.style.translate = `${x}px ${y}px`;
    el.style.scale = String(size);
    const at = el.getBoundingClientRect();
    size *= from.width / at.width;
    x += from.left - at.left;
    y += from.top - at.top;
  }
  el.style.translate = '';
  el.style.scale = '';
  el.animate(
    [
      { translate: `${x}px ${y}px`, scale: size },
      { translate: '0 0', scale: 1 },
    ],
    { duration: tokenMs('--dur-4'), easing: token('--ease-out') },
  );
}

async function reset(): Promise<void> {
  played.value = [];
  outcome.value = null;
  presses.value = 0;
  failed.value = null;
  picked.value = null;
  resolving.value = null;
  await nextTick();
  /* The button pressed is gone now, which would drop its focus to the page. */
  topCard(0)?.focus({ preventScroll: true });
  if (stacked.value && mat.value) revealBox(mat.value.getBoundingClientRect(), () => mat.value !== null);
}
</script>

<template>
  <div class="c-practice" :class="{ 'is-crashed': crashed, 'is-fresh': presses === 0 }" @keydown.enter="$event.repeat && $event.preventDefault()">
    <div class="c-practice__table">
      <div class="c-practice__her">
        <h3 class="l-sr-only">{{ turn.foe.name }}</h3>
        <div class="c-practice__foe-card">
          <CardFace :art="turn.foe.cardArt" :placeholder="turn.foe.name" :lines="linesOf(turn.foeCard)" :sizes="FOE_SIZES" />
          <button type="button" class="c-practice__look" aria-haspopup="dialog" :aria-label="turn.foe.name" @click="zoom.openCard(turn.foe.id)" />
          <div class="c-practice__damage">
            <TokenButton class="c-practice__damage-tokens" tip="below" :says="damageSays">
              <span class="c-practice__tokens">
                <img v-for="(worth, k) in damageTokens(turn.damage)" :key="k" v-bind="damageTokenSources(worth)" :sizes="scaledSizes(DAMAGE_SIZES)" alt="" />
              </span>
              <span v-for="(move, p) in played" :key="p" class="c-practice__tokens c-practice__tokens--new">
                <img v-for="(worth, k) in damageTokens(move.damage)" :key="k" v-bind="damageTokenSources(worth)" :sizes="scaledSizes(DAMAGE_SIZES)" alt="" />
              </span>
            </TokenButton>
          </div>
        </div>
        <div v-if="resolving" :key="resolving.key" ref="laid" class="c-practice__resolving" :style="{ width: `${resolving.width}px`, '--lies': `${RESOLVING_MS}ms` }" aria-hidden="true">
          <CardImage :art="{ ...resolving.program.cardArt, alt: '' }" :placeholder="resolving.program.name" :sizes="CARD_SIZES" />
        </div>
      </div>

      <p class="c-practice__task">{{ crashed ? turn.foe.name : t('learn.move.lead') }}</p>

      <div ref="words" class="c-practice__words" aria-live="polite">
        <p class="l-sr-only">{{ damageSays }}</p>
        <template v-if="crashed">
          <p class="c-practice__verdict"><LearnRichText :text="t('learn.move.crashed')" :more="crashedMore" /></p>
          <p>{{ goal }}</p>
        </template>
        <p v-else-if="!outcome" class="c-practice__start">{{ start }}</p>
        <p v-else-if="outcome.kind === 'short'" :key="`short-${presses}`">
          <strong class="c-practice__verdict c-practice__verdict--short">{{ t('learn.move.short') }}</strong>
          {{ t('learn.move.shortBy', { name: outcome.name, cost: outcome.cost, ram }) }}
        </p>
        <p v-else :key="`standing-${presses}`">
          <strong class="c-practice__verdict">{{ t('learn.move.standing') }}</strong>
          {{ t('learn.move.standingNext', { program: outcome.program, character: outcome.character, next: outcome.next, ram }) }}
        </p>
      </div>

      <div ref="mat" class="c-mat">
        <div class="c-mat__art" aria-hidden="true">
          <div class="c-mat__sheet">
            <ArtFrame :art="playmatArt" ratio="var(--mat-w) / var(--mat-h)" placeholder="" :sources="pictureSources(playmatArt.src)" :sizes="MAT_SIZES" />
          </div>
        </div>
        <div class="c-mat__sheet">
          <TokenButton class="c-mat__rams" tip="beside" :says="ramSays" :style="{ '--rams': turn.ram }">
            <img v-for="k in turn.ram" :key="k" class="c-mat__ram" :class="{ 'is-short': failed !== null }" :style="{ '--n': k - 1 }" v-bind="ramFace(k)" :sizes="scaledSizes(RAM_SIZES)" alt="" />
          </TokenButton>
          <div v-for="({ character }, i) in turn.stacks" :key="character.id" class="c-mat__stack" :style="{ '--k': i }">
            <button type="button" class="c-mat__card c-mat__character" aria-haspopup="dialog" :aria-label="character.name" @click="zoom.openCard(character.id)">
              <CardImage :art="{ ...character.cardArt, alt: '' }" :placeholder="character.name" :sizes="CARD_SIZES" />
            </button>
            <!-- The programs under the top are disabled buttons too: another element there would skip the pile's transition. -->
            <button
              v-for="(program, p) in piles[i]"
              :key="program.slug"
              :ref="keep(program.slug)"
              v-hold-idle
              type="button"
              class="c-mat__card c-mat__program"
              :class="{
                'is-live': depthOf(i, p) === 0 && !crashed,
                'is-failed': failed === i && depthOf(i, p) === 0,
                'is-picked': picked === i && depthOf(i, p) === 0,
                'is-away': resolving?.program.slug === program.slug,
              }"
              :style="{ '--d': depthOf(i, p) }"
              :disabled="depthOf(i, p) !== 0"
              :aria-hidden="depthOf(i, p) !== 0 ? 'true' : undefined"
              :aria-haspopup="crashed ? 'dialog' : undefined"
              :aria-pressed="pressTwice && !crashed && depthOf(i, p) === 0 ? picked === i : undefined"
              @click="press(i, program, $event)"
              @blur="picked = null"
              @keydown.esc="picked = null"
              @animationend.self="failed = null"
            >
              <CardImage :art="{ ...program.cardArt, alt: '' }" :placeholder="program.name" :sizes="PROGRAM_SIZES" />
              <span class="l-sr-only">
                {{ program.name }}. {{ t('learnPlay.alt.cost', { n: program.cost }) }}.
                <span v-for="(rule, r) in program.rules" :key="r"><CardText :text="rule" /> </span>
                {{ t('learn.move.onStack', { name: character.name }) }}
              </span>
            </button>
          </div>
        </div>
      </div>

      <!-- Below 60em the mat's RAM spaces are outside its window. -->
      <div class="c-practice__ram" :class="{ 'is-short': failed !== null }">
        <TokenButton class="c-practice__ram-tokens" tip="above" :says="ramSays">
          <img v-for="k in turn.ram" :key="k" v-bind="ramFace(k)" :sizes="scaledSizes(RAM_SIZES)" alt="" />
        </TokenButton>
      </div>

      <div v-if="presses > 0" ref="acts" class="c-practice__acts">
        <UiButton v-if="crashed" ref="onward" variant="primary" :to="{ hash: '#try' }">{{ t('learn.try.heading') }}<span aria-hidden="true">&nbsp;↓</span></UiButton>
        <UiButton variant="secondary" class="c-practice__again" @click="reset"><span aria-hidden="true">↺&nbsp;</span>{{ t(crashed ? 'learn.move.again' : 'learn.move.restart') }}</UiButton>
      </div>
    </div>

    <CardDetail :open="zoom.open.value" :row="zoomed" :printing="zoom.printing.value" @close="zoom.close()" @printing="zoom.setPrinting($event)" />
  </div>
</template>

<style>
/* Cards and tokens are placed in the playmat picture's own units, --mat-w by --mat-h, to sit on its printed spaces: a new crop moves every number measured in them, here and under .c-mat. */
.c-practice__table {
  --mat-w: 2230;
  --mat-h: 1247;
  --stack-x: 863;
  --stack-w: 386;
  --stack-step: 464.5;
  --her: clamp(6.5rem, 30vw, 9rem);

  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--space-4);
  max-width: 30rem;
  margin-inline: auto;
}

.c-practice__table > * {
  grid-column: 1 / -1;
  min-width: 0;
}

/* Over the mat, as an activated program flies up from it; no pointer, as from 60em this box also covers the words and the buttons. */
.c-practice__her {
  position: relative;
  z-index: var(--z-above);
  height: calc(var(--her) / (var(--ratio-card)));
  pointer-events: none;
}

.c-practice__foe-card {
  container-type: inline-size;
  position: absolute;
  top: 0;
  left: calc(50% - var(--her) / 2);
  width: var(--her);
  pointer-events: auto;
  transition: rotate var(--dur-4) var(--ease-out);
}

.c-practice__foe-card .c-art {
  box-shadow:
    0 0.25rem 0.4rem rgba(var(--rgb-shade), 0.6),
    0 1.1rem 1.75rem rgba(var(--rgb-shade), 0.6);
}

.c-practice__foe-card .c-art__img {
  transition: filter var(--dur-4) var(--ease-out);
}

.c-practice.is-crashed .c-practice__foe-card {
  rotate: -5deg;
}

.c-practice.is-crashed .c-practice__foe-card .c-token__tip {
  rotate: 5deg;
}

.c-practice.is-crashed .c-practice__foe-card .c-art__img {
  filter: grayscale(1) brightness(0.55);
}

.c-practice__look,
.c-mat__card {
  padding: 0;
  border: 0;
  background: none;
  cursor: zoom-in;
}

.c-practice__look {
  position: absolute;
  inset: 0;
}

.c-practice__damage {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  pointer-events: none;
}

.c-practice__damage-tokens {
  display: grid;
  justify-items: center;
  gap: 2cqi;
  pointer-events: auto;
}

.c-practice__tokens {
  display: flex;
}

.c-practice__tokens img {
  width: 30cqi;
  height: 30cqi;
  object-fit: contain;
  filter: drop-shadow(0 0.15rem 0.3rem rgba(var(--rgb-shade), 0.75));
}

.c-practice__tokens--new img {
  filter: drop-shadow(0 0 0.5rem rgba(var(--rgb-threat), 0.95));
  animation: c-practice-drop var(--dur-4) var(--ease-out) backwards;
}

.c-practice__tokens--new img + img {
  animation-delay: 80ms;
}

@keyframes c-practice-drop {
  from {
    opacity: 0;
    scale: 1.8;
  }
}

.c-practice__resolving {
  position: absolute;
  top: 0;
  right: calc(50% + var(--her) / 2 + 0.6rem);
  bottom: 0;
  height: fit-content;
  margin-block: auto;
  transform-origin: 0 0;
}

.c-practice__resolving .c-art {
  box-shadow:
    0 0 0 2px var(--color-accent),
    0 0.75rem 2rem rgba(var(--rgb-shade), 0.6);
  animation: c-practice-lay var(--lies) var(--ease-out) forwards;
}

@keyframes c-practice-lay {
  from,
  76% {
    opacity: 1;
    translate: 0 0;
  }

  to {
    opacity: 0;
    translate: 0 1.5rem;
  }
}

.c-practice__task {
  font-size: clamp(1.0625rem, 1.35vw, 1.25rem);
  font-weight: 600;
  line-height: 1.4;
}

/* Room for the longest message below 60em, so the mat holds still: measure again if the wording changes. */
.c-practice__words {
  min-height: 6.5rem;
  margin-top: calc(var(--space-2) - var(--space-4));
  color: var(--color-ink-muted);
}

.c-practice__words:has(.c-term__tip) {
  position: relative;
  z-index: 4;
}

.c-practice__start {
  font-size: var(--size-body-l);
}

.c-practice__verdict {
  display: block;
  margin-bottom: 0.2rem;
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 2.4vw, 1.875rem);
  font-weight: 700;
  line-height: 1.15;
  color: var(--color-ink);
  animation: c-practice-said var(--dur-3) var(--ease-out);
}

.c-practice.is-crashed .c-practice__verdict {
  font-size: clamp(1.75rem, 3vw, 2.375rem);
}

.c-practice__verdict--short {
  color: rgb(var(--rgb-threat-text));
}

@keyframes c-practice-said {
  from {
    opacity: 0;
    translate: 0 0.4rem;
  }
}

.c-practice__ram {
  grid-column: 1;
  align-self: center;
}

.c-practice__ram-tokens {
  display: flex;
  gap: 0.3rem;
}

.c-practice__ram-tokens img {
  position: relative;
  width: clamp(2rem, 9vw, 2.75rem);
  height: clamp(2rem, 9vw, 2.75rem);
  object-fit: contain;
}

.c-practice__acts {
  position: relative;
  z-index: var(--z-top);
  display: flex;
  flex-wrap: wrap;
  grid-column: 2;
  gap: var(--space-3);
  align-items: center;
  align-self: center;
}

/* The words for a win take one more line here. */
@media (max-width: 22em) {
  .c-practice__words {
    min-height: 6.75rem;
  }
}

/* Large browser text on a phone: the reset does not fit beside the RAM, and the words wrap further. */
@media (max-width: 18em) {
  .c-practice__acts {
    grid-column: 1 / -1;
  }

  .c-practice__task {
    min-height: 2.8em;
  }

  .c-practice__words {
    min-height: 8.25rem;
  }
}

@media (max-width: 14em) {
  .c-practice__words {
    min-height: 11.25rem;
  }
}

@media (max-width: 59.99em) {
  .c-practice.is-crashed .c-practice__acts {
    grid-column: 1 / -1;
  }

  .c-practice.is-crashed .c-practice__ram {
    order: 1;
  }
}

.c-practice__acts .c-practice__again {
  min-height: 2.75rem;
  padding-inline: var(--space-4);
}

.c-practice__ram.is-short img,
.c-mat__ram.is-short {
  animation: c-practice-ram var(--dur-4) var(--ease-out);
}

@keyframes c-practice-ram {
  40% {
    scale: 1.18;
    filter: drop-shadow(0 0 0.5rem rgba(var(--rgb-threat), 0.9));
  }
}

/* --x0, --y0, --rw and --rh are the part of the picture in view. */
.c-mat {
  --x0: 820;
  --y0: 10;
  --rw: 1402;
  --rh: 1237;
  --card-shadow: 0 0.3rem 0.9rem rgba(var(--rgb-shade), 0.6);

  position: relative;
  z-index: var(--z-raised);
  aspect-ratio: var(--rw) / var(--rh);
  user-select: none;
}

.c-mat__art {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: var(--radius-m);
  box-shadow:
    0 0.3rem 0.5rem rgba(var(--rgb-shade), 0.6),
    0 1.5rem 2.5rem rgba(var(--rgb-shade), 0.65);
}

.c-mat__art::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow:
    inset 0 0 0 1px rgba(var(--rgb-ink), 0.16),
    inset 0 0 3.5rem rgba(var(--rgb-shade), 0.45);
}

.c-mat__sheet {
  position: absolute;
  left: calc(var(--x0) / var(--rw) * -100%);
  top: calc(var(--y0) / var(--rh) * -100%);
  width: calc(var(--mat-w) / var(--rw) * 100%);
  aspect-ratio: var(--mat-w) / var(--mat-h);
}

.c-mat__stack {
  position: absolute;
  left: calc((var(--stack-x) + var(--stack-step) * var(--k)) / var(--mat-w) * 100%);
  top: calc(52 / var(--mat-h) * 100%);
  width: calc(var(--stack-w) / var(--mat-w) * 100%);
  height: calc(1188 / var(--mat-h) * 100%);
}

.c-mat__card {
  position: absolute;
  left: 1.3%;
  display: block;
  width: 97.4%;
  transition:
    top var(--dur-3) var(--ease-out),
    scale var(--dur-2) var(--ease-out),
    filter var(--dur-2) var(--ease-out);
}

.c-mat__card img {
  pointer-events: none;
}

.c-mat__card .c-art {
  box-shadow: var(--card-shadow);
  transition: translate var(--dur-2) var(--ease-out);
}

.c-mat__character {
  top: 0;
}

.c-mat__program {
  top: calc((642 - var(--d) * 24) / 1188 * 100%);
  z-index: calc(3 - var(--d));
}

.c-mat__program:disabled {
  filter: brightness(0.8);
  pointer-events: none;
}

/* The first stack grows from its left and the last from its right, to stay on the mat. */
.c-mat__program.is-live {
  transform-origin: calc(var(--k) * 50%) 100%;
  cursor: pointer;
}

.c-mat__program.is-live .c-art {
  box-shadow:
    0 0 0 2px rgba(var(--rgb-accent), 0.75),
    var(--card-shadow);
}

.is-fresh .c-mat__program.is-live .c-art {
  animation: c-practice-ready 1.6s ease-in-out infinite alternate;
  animation-play-state: var(--play-idle);
}

@keyframes c-practice-ready {
  from {
    box-shadow:
      0 0 0 2px rgba(var(--rgb-accent), 0.2),
      var(--card-shadow);
  }
}

.c-mat__program.is-away {
  visibility: hidden;
}

.c-mat__program.is-failed {
  animation: c-practice-nudge var(--dur-4) var(--ease-out);
}

@keyframes c-practice-nudge {
  20%,
  60% {
    translate: -0.4rem 0;
  }
  40%,
  80% {
    translate: 0.4rem 0;
  }
}

.c-practice.is-crashed .c-mat__program {
  filter: brightness(0.55) saturate(0.6);
}

@media (hover: hover) {
  .c-practice__damage-tokens:hover .c-practice__tokens img {
    scale: 1.3;
  }

  .c-practice__ram-tokens img:hover,
  .c-mat__rams .c-mat__ram:hover {
    z-index: var(--z-raised);
    scale: 1.45;
  }

  /* The card inside is lifted, not the button: that would leave the pointer at its foot, and flicker. */
  .c-mat__card:hover .c-art {
    translate: 0 -0.2rem;
  }
}

@media (min-width: 40em) {
  .c-mat__program.is-live:focus-visible {
    z-index: 20;
    scale: 1.5;
  }
}

@media (hover: hover) and (min-width: 40em) {
  .c-mat__program.is-live:hover {
    z-index: 20;
    scale: 1.5;
    transition-delay: var(--dur-1);
  }

  .c-mat__program.is-live:hover .c-art {
    translate: none;
    animation: none;
  }
}

.c-mat__program.is-live.is-picked {
  z-index: 20;
  scale: 2.2;
}

.c-mat__program.is-live.is-picked .c-art {
  box-shadow:
    0 0 0 3px var(--color-accent),
    0 1rem 2.5rem rgba(var(--rgb-shade), 0.8);
  translate: none;
  animation: none;
}

.c-mat .c-mat__rams {
  --run: calc(172.3 * (var(--rams) - 1) + 136);

  position: absolute;
  left: calc(44 / var(--mat-w) * 100%);
  top: calc(55 / var(--mat-h) * 100%);
  display: none;
  width: calc(136 / var(--mat-w) * 100%);
  height: calc(var(--run) / var(--mat-h) * 100%);
}

.c-mat__ram {
  position: absolute;
  left: 0;
  top: calc(172.3 * var(--n) / var(--run) * 100%);
  width: 100%;
  aspect-ratio: 1;
  object-fit: contain;
  filter: drop-shadow(0 0.15rem 0.3rem rgba(var(--rgb-shade), 0.7));
}

@media (min-width: 60em) {
  .c-practice__table {
    --her: 9.5rem;
    --tilt: 10deg;

    container-type: inline-size;
    grid-template-columns: 36% minmax(0, 1fr);
    grid-template-rows: auto 1fr auto auto;
    gap: 0;
    max-width: 50.5rem;
    perspective: 80rem;
    perspective-origin: 50% 0;
  }

  /* Two boxes leaned as one table: both hinge on the mat's near edge, which from her box is past the mat's margin and height. */
  .c-practice__her,
  .c-mat {
    transform: rotateX(var(--tilt));
  }

  .c-practice__her {
    grid-row: 1 / 4;
    height: auto;
    min-height: calc(var(--her) / (var(--ratio-card)));
    transform-origin: 50% calc(100% + var(--space-4) + 100cqi * var(--mat-h) / var(--mat-w));
  }

  .c-practice__foe-card {
    left: calc((var(--stack-x) + var(--stack-step) + var(--stack-w) / 2) / var(--mat-w) * 100% - var(--her) / 2);
  }

  .c-practice__resolving {
    right: auto;
    left: calc(var(--stack-x) / var(--mat-w) * 100%);
  }

  .c-practice__task {
    grid-column: 1;
    grid-row: 1;
  }

  .c-practice__words {
    grid-column: 1;
    grid-row: 2;
    min-height: 0;
    margin-top: var(--space-2);
  }

  .c-practice__acts {
    grid-column: 1;
    grid-row: 3;
    align-self: end;
    justify-self: start;
    margin-top: var(--space-3);
  }

  .c-mat {
    --x0: 0;
    --y0: 0;
    --rw: var(--mat-w);
    --rh: var(--mat-h);

    grid-row: 4;
    margin-top: var(--space-4);
    transform-origin: 50% 100%;
  }

  .c-mat .c-mat__rams {
    display: block;
  }

  .c-practice__ram {
    display: none;
  }

  .c-mat__program.is-live.is-picked {
    scale: 1.5;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-practice__foe-card,
  .c-practice__foe-card .c-art__img,
  .c-mat__card {
    transition: none;
  }

  .c-practice__tokens--new img,
  .c-practice__resolving .c-art,
  .c-practice__verdict,
  .c-practice__ram.is-short img,
  .c-mat__ram.is-short,
  .is-fresh .c-mat__program.is-live .c-art {
    animation: none;
  }
}

@media (forced-colors: active) {
  .c-mat__program.is-live .c-art {
    outline: 2px solid;
  }
}
</style>
