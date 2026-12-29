<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import CardImage from '@/components/atoms/CardImage.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import CardText from '@/components/molecules/CardText.vue';
import LearnRichText from '@/components/molecules/LearnRichText.vue';
import TableCharacter from '@/components/molecules/TableCharacter.vue';
import TokenButton from '@/components/molecules/TokenButton.vue';
import CardDetail from '@/components/organisms/CardDetail.vue';
import { useCardParam } from '@/composables/useCardParam';
import { FINE_HOVER, prefersReducedMotion, UNDER_48EM, useMediaQuery } from '@/composables/useMediaQuery';
import { t } from '@/content';
import type { Program } from '@/data/types';
import { playmatArt } from '@/data/universe';
import { vHoldIdle } from '@/directives/holdIdle';
import { cardBySlug } from '@/site/cards';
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
const FOE_SIZES = '(min-width: 48em) 212px, (min-width: 30em) 166px, 35vw';
const CHARACTER_SIZES = '(min-width: 48em) 212px, (min-width: 32em) 150px, 30vw';
const RESOLVING_SIZES = '(min-width: 48em) 174px, (min-width: 32em) 130px, 26vw';
/* The program's width times --picked. */
const PROGRAM_SIZES = '(min-width: 48em) 318px, (min-width: 32em) 286px, 57vw';
const DAMAGE_SIZES = '60px';
const RAM_SIZES = '72px';
const MAT_SIZES = '(min-width: 48em) 1080px, (min-width: 32.5em) 764px, 147vw';
const RESOLVING_MS = 1500;

const turn = practiceTurn();
const piles = turn.stacks.map(({ programs, under }) => [...programs.map(({ program }) => program), ...under]);

const stacked = useMediaQuery(UNDER_48EM);
/* Where this is false, or by touch or pen, the first press picks a program up and the second activates it. */
const canPoint = useMediaQuery(`${FINE_HOVER} and (min-width: 40em)`);

const played = shallowRef<PracticeProgram[]>([]);
type Outcome = { kind: 'short'; name: string; cost: string } | { kind: 'standing'; program: string; character: string; next: string };
const outcome = shallowRef<Outcome | null>(null);
/** Keys the result's words, so the same refusal twice running is read out twice. */
const presses = ref(0);
const failed = ref<number | null>(null);
const picked = ref<number | null>(null);
const resolving = shallowRef<{ program: Program; key: number } | null>(null);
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
    resolving.value = { program: move.program, key: presses.value };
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

/* The fade is on the card inside, as both animate translate. */
function fly(el: HTMLElement, from: DOMRect): void {
  if (prefersReducedMotion()) return;
  const at = el.getBoundingClientRect();
  el.animate(
    [
      { translate: `${from.left - at.left}px ${from.top - at.top}px`, scale: from.width / at.width },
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
        <div class="c-practice__lean">
          <div class="c-practice__foe-card">
            <TableCharacter :character="turn.foe" :sizes="FOE_SIZES" @click="zoom.openCard(turn.foe.id)" />
            <div class="c-practice__damage">
              <TokenButton class="c-practice__damage-tokens" :tip="stacked ? 'below' : 'beside'" :says="damageSays">
                <span class="c-practice__tokens">
                  <img v-for="(worth, k) in damageTokens(turn.damage)" :key="k" v-bind="damageTokenSources(worth)" :sizes="scaledSizes(DAMAGE_SIZES)" alt="" />
                </span>
                <span v-for="(move, p) in played" :key="p" class="c-practice__tokens c-practice__tokens--new">
                  <img v-for="(worth, k) in damageTokens(move.damage)" :key="k" v-bind="damageTokenSources(worth)" :sizes="scaledSizes(DAMAGE_SIZES)" alt="" />
                </span>
              </TokenButton>
            </div>
          </div>
        </div>
        <div v-if="resolving" :key="resolving.key" ref="laid" class="c-practice__resolving" :style="{ '--lies': `${RESOLVING_MS}ms` }" aria-hidden="true">
          <CardImage :art="{ ...resolving.program.cardArt, alt: '' }" :placeholder="resolving.program.name" :sizes="RESOLVING_SIZES" />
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
        <div class="c-practice__lean">
          <div class="c-mat__art" aria-hidden="true">
            <div class="c-mat__sheet">
              <ArtFrame :art="playmatArt" ratio="var(--mat-w) / var(--mat-h)" placeholder="" :sources="pictureSources(playmatArt.src)" :sizes="MAT_SIZES" />
            </div>
          </div>
          <div class="c-mat__sheet">
            <TokenButton class="c-mat__rams" tip="beside" :says="ramSays" :style="{ '--rams': turn.ram }">
              <img v-for="k in turn.ram" :key="k" class="c-mat__ram" :class="{ 'is-short': failed !== null }" :style="{ '--n': k - 1 }" v-bind="ramFace(k)" :sizes="scaledSizes(RAM_SIZES)" alt="" />
            </TokenButton>
            <div v-for="({ character }, i) in turn.stacks" :key="character.id" class="c-mat__character" :style="{ '--k': i }">
              <TableCharacter :character="character" :sizes="CHARACTER_SIZES" @click="zoom.openCard(character.id)" />
            </div>
          </div>
        </div>
        <div class="c-mat__sheet c-mat__programs">
          <template v-for="({ character }, i) in turn.stacks" :key="character.id">
            <!-- The programs under the top are disabled buttons too: another element there would skip the pile's transition. -->
            <button
              v-for="(program, p) in piles[i]"
              :key="program.slug"
              :ref="keep(program.slug)"
              v-hold-idle
              type="button"
              class="c-mat__program"
              :class="{
                'is-top': depthOf(i, p) === 0,
                'is-live': depthOf(i, p) === 0 && !crashed,
                'is-failed': failed === i && depthOf(i, p) === 0,
                'is-picked': picked === i && depthOf(i, p) === 0,
                'is-away': resolving?.program.slug === program.slug,
              }"
              :style="{ '--k': i, '--d': depthOf(i, p) }"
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
          </template>
        </div>
      </div>

      <!-- Below 48em the mat's RAM spaces are outside its window. -->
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
  /* --x0, --y0, --rw and --rh are the part of the picture in view. */
  --x0: 820;
  --y0: 10;
  --rw: 1402;
  --rh: 1237;
  /* One of the picture's units, on the page. */
  --u: calc(100cqi / var(--rw));
  --stack-mid: 1056;
  --stack-step: 464.5;
  --card-w: 376;
  --program-w: 376;
  --program-foot: 1219;
  --resolving-w: 376;
  /* The scale of a picked program: change with PROGRAM_SIZES. */
  --picked: 2.2;
  --her: clamp(6.5rem, 30vw, 9rem);
  /* How many times its size a leaning box is laid out at: it is drawn that large, then shrunk, or its words blur. */
  --drawn: 1;

  container-type: inline-size;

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

/* Over the mat, as an activated program flies up from it; no pointer, as from 48em this box also covers the words and the buttons. */
.c-practice__her {
  position: relative;
  z-index: var(--z-above);
  height: calc(var(--her) / (var(--ratio-card)));
  pointer-events: none;
}

/* A length in here that is not a share of the box is in em, which grows with --drawn. */
.c-practice__lean {
  position: absolute;
  inset: 0;
  font-size: calc(var(--drawn) * 1rem);
}

.c-practice__foe-card {
  container-type: inline-size;
  position: absolute;
  top: 0;
  left: calc(50% - var(--her) / 2);
  width: var(--her);
  border-radius: 4.4% / 3.15%;
  box-shadow:
    0 0.25em 0.4em rgba(var(--rgb-shade), 0.6),
    0 1.1em 1.75em rgba(var(--rgb-shade), 0.6);
  pointer-events: auto;
  transition: rotate var(--dur-4) var(--ease-out);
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
  filter: drop-shadow(0 0.15em 0.3em rgba(var(--rgb-shade), 0.75));
}

.c-practice__tokens--new img {
  filter: drop-shadow(0 0 0.5em rgba(var(--rgb-threat), 0.95));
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
  width: calc(var(--resolving-w) * var(--u));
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

/* Room for the longest message below 48em, so the mat holds still: measure again if the wording changes. */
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

@media (max-width: 47.99em) {
  /* Clear of her name. */
  .c-practice__damage {
    bottom: 22%;
  }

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
    filter: drop-shadow(0 0 0.5em rgba(var(--rgb-threat), 0.9));
  }
}

.c-mat {
  position: relative;
  z-index: var(--z-raised);
  aspect-ratio: var(--rw) / var(--rh);
  user-select: none;
}

.c-mat__art {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 0.875em;
  box-shadow:
    0 0.3em 0.5em rgba(var(--rgb-shade), 0.6),
    0 1.5em 2.5em rgba(var(--rgb-shade), 0.65);
}

.c-mat__art::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow:
    inset 0 0 0 0.0625em rgba(var(--rgb-ink), 0.16),
    inset 0 0 3.5em rgba(var(--rgb-shade), 0.45);
}

.c-mat__sheet {
  position: absolute;
  left: calc(var(--x0) / var(--rw) * -100%);
  top: calc(var(--y0) / var(--rh) * -100%);
  width: calc(var(--mat-w) / var(--rw) * 100%);
  aspect-ratio: var(--mat-w) / var(--mat-h);
}

.c-mat__character {
  position: absolute;
  left: calc((var(--stack-mid) + var(--stack-step) * var(--k) - var(--card-w) / 2) / var(--mat-w) * 100%);
  top: calc(52 / var(--mat-h) * 100%);
  width: calc(var(--card-w) / var(--mat-w) * 100%);
  border-radius: 4.4% / 3.15%;
  box-shadow: 0 0.3em 0.9em rgba(var(--rgb-shade), 0.6);
}

/* Over the characters, so only its cards take the pointer. */
.c-mat__programs {
  pointer-events: none;
}

.c-mat__program {
  --big: 1;
  /* The first stack grows from its left and the last from its right, to stay on the mat. */
  --shift: calc((1 - var(--k)) * (var(--big) - 1) * 50%);
  --deep: calc(var(--d) * -24 * var(--u));
  --card-shadow: 0 0.3rem 0.9rem rgba(var(--rgb-shade), 0.6);

  position: absolute;
  left: calc((var(--stack-mid) + var(--stack-step) * var(--k) - var(--program-w) / 2) / var(--mat-w) * 100%);
  bottom: calc((var(--mat-h) - var(--program-foot)) / var(--mat-h) * 100%);
  z-index: calc(3 - var(--d));
  width: calc(var(--program-w) / var(--mat-w) * 100%);
  padding: 0;
  border: 0;
  background: none;
  cursor: zoom-in;
  pointer-events: auto;
  transform-origin: 50% 100%;
  transform: translateY(var(--deep));
  scale: var(--big);
  translate: var(--shift) 0;
  transition:
    transform var(--dur-3) var(--ease-out),
    scale var(--dur-2) var(--ease-out),
    translate var(--dur-2) var(--ease-out),
    filter var(--dur-2) var(--ease-out);
}

.c-mat__program img {
  pointer-events: none;
}

.c-mat__program .c-art {
  box-shadow: var(--card-shadow);
  transition: translate var(--dur-2) var(--ease-out);
}

.c-mat__program:disabled {
  filter: brightness(0.8);
  pointer-events: none;
}

.c-mat__program.is-live {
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
    translate: calc(var(--shift) - 0.4rem) 0;
  }
  40%,
  80% {
    translate: calc(var(--shift) + 0.4rem) 0;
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
  .c-mat__program:hover .c-art {
    translate: 0 -0.2rem;
  }
}

@media (min-width: 40em) {
  .c-mat__program.is-live:focus-visible {
    --big: 1.5;

    z-index: 20;
  }
}

@media (hover: hover) and (min-width: 40em) {
  .c-mat__program.is-live:hover {
    --big: 1.5;

    z-index: 20;
    transition-delay: var(--dur-1);
  }

  .c-mat__program.is-live:hover .c-art {
    translate: none;
    animation: none;
  }
}

.c-mat__program.is-live.is-picked {
  --big: var(--picked);

  z-index: 20;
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
  filter: drop-shadow(0 0.15em 0.3em rgba(var(--rgb-shade), 0.7));
}

@media (min-width: 48em) {
  .c-practice__table {
    --x0: 0;
    --y0: 0;
    --rw: var(--mat-w);
    --rh: var(--mat-h);
    --program-w: 437;
    --program-foot: 1267;
    --resolving-w: 357;
    --her: calc(var(--card-w) * var(--u));
    --her-h: calc(var(--her) / (var(--ratio-card)) + var(--space-4));
    --picked: 2;
    --tilt: 10deg;
    --drawn: 2;

    grid-template-columns: 36% minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) auto auto auto auto;
    gap: 0;
    /* Small enough for a short window to hold the words and the programs together. */
    max-width: max(50.5rem, 1.76 * (100svh - 13.5rem));
  }

  /* Three views of one table: each has the eye in the same place, over the middle of the top of her card. */
  .c-practice__her,
  .c-mat,
  .c-mat__programs {
    perspective: 80rem;
  }

  .c-mat,
  .c-mat__programs {
    perspective-origin: 50% calc(-1 * var(--her-h));
  }

  /* --edge is how far below a box's top the mat's near edge is, which every leaning thing hinges on. */
  .c-practice__lean {
    --edge: calc(var(--mat-h) * var(--u));

    inset: 0 auto auto 0;
    width: calc(var(--drawn) * 100%);
    height: calc(var(--drawn) * 100%);
    transform-origin: 0 0;
    transform: translateY(var(--edge)) rotateX(var(--tilt)) translateY(calc(-1 * var(--edge))) scale(calc(1 / var(--drawn)));
  }

  /* The site's focus ring and the rollovers are sized in rem. */
  .c-practice__lean :focus-visible {
    outline-width: calc(var(--drawn) * 0.125rem);
    box-shadow:
      0 0 0 calc(var(--drawn) * 0.125rem) var(--color-bg),
      0 0 0 calc(var(--drawn) * 0.25rem) var(--color-accent);
  }

  .c-practice__lean .c-token__tip {
    scale: var(--drawn);
    transform-origin: calc(-1 * var(--gap)) 0;
  }

  .c-practice__her .c-practice__lean {
    --edge: calc(var(--her-h) + var(--mat-h) * var(--u));
  }

  .c-practice__her {
    grid-row: 1 / 5;
    align-self: end;
    perspective-origin: 50% 0;
    /* Room for the longest message beside her, so the mat holds still: measure again if the wording changes. */
    margin-top: max(0px, 12.75rem - var(--her) / (var(--ratio-card)));
  }

  .c-practice__foe-card {
    left: calc((var(--stack-mid) + var(--stack-step) - var(--card-w) / 2) / var(--mat-w) * 100%);
    width: calc(var(--card-w) / var(--mat-w) * 100%);
  }

  .c-practice__resolving {
    right: auto;
    left: calc((var(--stack-mid) - var(--resolving-w) / 2) * var(--u));
  }

  .c-practice__task {
    grid-column: 1;
    grid-row: 2;
  }

  .c-practice__words {
    grid-column: 1;
    grid-row: 3;
    min-height: 0;
    margin-top: var(--space-2);
  }

  .c-practice__acts {
    grid-column: 1 / -1;
    grid-row: 4;
    justify-self: start;
    margin-top: var(--space-3);
  }

  .c-mat {
    grid-row: 5;
    margin-top: var(--space-4);
  }

  .c-mat .c-mat__rams {
    display: block;
  }

  .c-practice__ram {
    display: none;
  }

  /* Lying on the mat, then standing at its edge: the same functions in the same order, or it does not turn from one to the other. */
  .c-mat__program {
    transform: translateY(calc((var(--mat-h) - var(--program-foot)) * var(--u))) rotateX(var(--tilt)) translateY(calc(-28 * var(--u) + var(--deep))) scale(calc(var(--card-w) / var(--program-w)));
    transition-duration: var(--dur-4), var(--dur-2), var(--dur-2), var(--dur-2);
  }

  .c-mat__program.is-top {
    transform: translateY(0) rotateX(0deg) translateY(0) scale(1);
  }
}

@media (min-width: 64em) {
  .c-practice__table {
    --picked: 1.5;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-practice__foe-card,
  .c-practice__foe-card .c-art__img,
  .c-mat__program {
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
