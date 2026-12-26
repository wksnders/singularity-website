<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import CardImage from '@/components/atoms/CardImage.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import CardFace from '@/components/molecules/CardFace.vue';
import CardText from '@/components/molecules/CardText.vue';
import LearnRichText from '@/components/molecules/LearnRichText.vue';
import { useMediaQuery } from '@/composables/useMediaQuery';
import { t } from '@/content';
import { linesOf } from '@/site/cards';
import { revealBox } from '@/site/glide';
import { practiceTurn } from '@/site/learnLanding';
import type { PracticeProgram } from '@/site/learnLanding';
import { crashRule, learnText } from '@/site/learnPlay';
import { damageTokenSources, damageTokens, ramTokenSources } from '@/site/modes';
import { scaledSizes } from '@/site/pageScale';

/* Drawn widths, as an <img> `sizes`: change with the styles below. */
const FOE_SIZES = '(min-width: 60em) 176px, 120px';
const CARD_SIZES = '(min-width: 60em) 187px, (min-width: 40em) 208px, 29vw';
const RAM_SIZES = '36px';
const DAMAGE_SIZES = '53px';

const turn = practiceTurn();
const stacked = useMediaQuery('(max-width: 59.99em)');

const played = ref<PracticeProgram[]>([]);
const used = ref(turn.stacks.map(() => 0));
type Outcome = { kind: 'start' } | { kind: 'short'; name: string; cost: string } | { kind: 'standing'; program: string; character: string; next: string };
const outcome = ref<Outcome>({ kind: 'start' });
/** Presses so far: a program that cannot be paid for twice running is said twice. */
const presses = ref(0);
/** The stack whose program could not be paid for, until its shake ends. */
const failed = ref<number | null>(null);

const damage = computed(() => played.value.reduce((n, p) => n + p.damage, turn.damage));
const ram = computed(() => played.value.reduce((n, p) => n - Number(p.program.cost), turn.ram));
const crashed = computed(() => damage.value >= turn.foe.hp);

const spent = (i: number) => used.value[i] >= turn.stacks[i].programs.length;
/* A stack with nothing left to activate keeps showing the program it used. */
const topOf = (i: number) => Math.min(used.value[i], turn.stacks[i].programs.length - 1);

const goal = computed(() => learnText('top', 'goal'));

const result = ref<HTMLElement | null>(null);
const onward = ref<InstanceType<typeof UiButton> | null>(null);
const hand = ref<HTMLElement | null>(null);

async function reset(): Promise<void> {
  played.value = [];
  used.value = turn.stacks.map(() => 0);
  outcome.value = { kind: 'start' };
  presses.value = 0;
  failed.value = null;
  await nextTick();
  /* The button pressed is gone now, which would drop its focus to the page. */
  hand.value?.querySelector('button')?.focus({ preventScroll: true });
  if (stacked.value && hand.value) revealBox(hand.value.getBoundingClientRect(), () => hand.value !== null);
}

async function activate(i: number): Promise<void> {
  const stack = turn.stacks[i];
  const move = stack.programs[topOf(i)];
  presses.value += 1;
  failed.value = null;
  if (Number(move.program.cost) > ram.value) {
    outcome.value = { kind: 'short', name: move.program.name, cost: move.program.cost };
    failed.value = i;
  } else {
    played.value.push(move);
    used.value[i] += 1;
    outcome.value = { kind: 'standing', program: move.program.name, character: stack.character.name, next: stack.programs[topOf(i)].program.name };
  }
  await nextTick();
  /* The pressed stack is disabled now, which would drop its focus to the page. */
  if (crashed.value) (onward.value?.$el as HTMLElement | undefined)?.focus({ preventScroll: true });
  if (stacked.value && result.value) revealBox(result.value.getBoundingClientRect(), () => result.value !== null);
}
</script>

<template>
  <div class="c-practice" :class="{ 'is-crashed': crashed }">
    <div class="c-practice__foe">
      <div class="c-practice__foe-card">
        <CardFace :art="turn.foe.cardArt" :placeholder="turn.foe.name" :lines="linesOf(turn.foeCard)" :sizes="FOE_SIZES" />
        <div class="c-practice__damage" aria-hidden="true">
          <span class="c-practice__tokens">
            <img v-for="(worth, k) in damageTokens(turn.damage)" :key="k" v-bind="damageTokenSources(worth)" :sizes="scaledSizes(DAMAGE_SIZES)" alt="" />
          </span>
          <span v-for="(move, p) in played" :key="p" class="c-practice__tokens c-practice__tokens--new">
            <img v-for="(worth, k) in damageTokens(move.damage)" :key="k" v-bind="damageTokenSources(worth)" :sizes="scaledSizes(DAMAGE_SIZES)" alt="" />
          </span>
        </div>
      </div>
      <div>
        <h3 class="c-practice__foe-name">{{ turn.foe.name }}</h3>
        <p>{{ t('learn.move.damage', { n: damage, health: turn.foe.hp }) }}</p>
      </div>
    </div>

    <div class="c-practice__turn">
      <p class="c-practice__ram">
        <img v-for="k in turn.ram" :key="k" v-bind="ramTokenSources(k <= turn.ram - ram ? 'spent' : 'unspent')" :sizes="scaledSizes(RAM_SIZES)" alt="" />
        <span>{{ played.length ? t('learn.move.ramLeft', { n: ram }) : t('learn.move.ram', { n: ram }) }}</span>
      </p>
      <div ref="hand" class="c-practice__hand">
        <button
          v-for="(stack, i) in turn.stacks"
          :key="stack.character.id"
          type="button"
          class="c-practice__stack"
          :class="{ 'is-failed': failed === i }"
          :disabled="crashed || spent(i)"
          :aria-current="spent(i) ? 'true' : undefined"
          @click="activate(i)"
          @animationend.self="failed = null"
        >
          <span class="c-practice__cards">
            <CardImage class="c-practice__under" :art="{ ...stack.character.cardArt, alt: '' }" :placeholder="stack.character.name" :sizes="CARD_SIZES" />
            <!-- Every program of the stack is here from the start, so the next one is loaded before it comes up. -->
            <span class="c-practice__programs">
              <CardImage
                v-for="(move, p) in stack.programs"
                :key="move.program.slug"
                class="c-practice__program"
                :class="{ 'is-top': p === topOf(i), 'is-dealt': p > 0 && p === topOf(i) }"
                :art="{ ...move.program.cardArt, alt: '' }"
                :placeholder="move.program.name"
                :sizes="CARD_SIZES"
              />
            </span>
          </span>
          <span>
            <strong class="c-practice__name">{{ stack.programs[topOf(i)].program.name }}</strong>
            <span class="c-practice__line">{{ t('learnPlay.alt.cost', { n: stack.programs[topOf(i)].program.cost }) }}</span>
            <span v-for="(rule, r) in stack.programs[topOf(i)].program.rules" :key="r" class="c-practice__line"><CardText :text="rule" /></span>
            <span class="l-sr-only">{{ t('learn.move.onStack', { name: stack.character.name }) }}</span>
          </span>
        </button>
      </div>
    </div>

    <div ref="result" class="c-practice__result" :class="{ 'c-practice__result--start': outcome.kind === 'start' }" aria-live="polite">
      <template v-if="crashed">
        <p><strong class="c-practice__verdict">{{ t('learn.move.crashed') }}</strong><LearnRichText :text="crashRule()" /></p>
        <p class="c-practice__goal">{{ goal }}</p>
        <div class="c-practice__after">
          <UiButton ref="onward" variant="primary" :to="{ hash: '#try' }">{{ t('learn.try.heading') }}<span aria-hidden="true">&nbsp;↓</span></UiButton>
          <UiButton variant="secondary" @click="reset">{{ t('learn.move.again') }}</UiButton>
        </div>
      </template>
      <p v-else-if="outcome.kind === 'start'">{{ t('learn.move.start') }}</p>
      <p v-else-if="outcome.kind === 'short'" :key="presses">
        <strong class="c-practice__verdict">{{ t('learn.move.short') }}</strong>{{ t('learn.move.shortBy', { name: outcome.name, cost: outcome.cost, ram }) }}
      </p>
      <p v-else>
        <strong class="c-practice__verdict">{{ t('learn.move.standing') }}</strong>{{ t('learn.move.standingNext', { program: outcome.program, character: outcome.character, next: outcome.next, ram }) }}
      </p>
    </div>
  </div>
</template>

<style>
.c-practice {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-6);
}

.c-practice__foe {
  display: grid;
  grid-template-columns: 7.5rem minmax(0, 1fr);
  gap: 1.1rem;
  align-items: center;
  color: var(--color-ink-muted);
}

.c-practice__foe-card {
  container-type: inline-size;
  position: relative;
  transition: rotate var(--dur-4) var(--ease-out);
}

.c-practice__foe-card .c-art__img {
  transition: filter var(--dur-4) var(--ease-out);
}

.c-practice.is-crashed .c-practice__foe-card {
  rotate: -5deg;
}

.c-practice.is-crashed .c-practice__foe-card .c-art__img {
  filter: grayscale(1) brightness(0.55);
}

.c-practice__damage {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 2cqi;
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

.c-practice__foe-name {
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 2.2vw, 2rem);
  font-weight: 700;
  line-height: 1.05;
  color: var(--color-ink);
}

.c-practice__ram {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  margin-bottom: var(--space-4);
  font-weight: 600;
}

.c-practice__ram img {
  width: 2.25rem;
  height: 2.25rem;
  object-fit: contain;
}

.c-practice__ram span {
  margin-left: 0.4rem;
}

.c-practice__hand {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(0.6rem, 2vw, 1.5rem);
}

.c-practice__stack {
  display: grid;
  grid-template-rows: auto 1fr;
  gap: 0.6rem;
  justify-items: center;
  align-content: start;
  min-width: 0;
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-ink);
  font: inherit;
  text-align: center;
  cursor: pointer;
}

.c-practice__stack:disabled {
  cursor: default;
}

.c-practice__stack:disabled:not([aria-current]) {
  opacity: 0.5;
}

.c-practice__stack.is-failed {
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

.c-practice__cards {
  position: relative;
  display: block;
  width: 100%;
  max-width: 13rem;
  padding-top: 26%;
}

.c-practice__cards .c-art {
  box-shadow: 0 0.75rem 2rem rgba(var(--rgb-shade), 0.55);
}

.c-practice__cards .c-practice__under {
  position: absolute;
  inset: 0 0 auto;
  filter: brightness(0.72);
}

.c-practice__programs {
  position: relative;
  display: grid;
}

.c-practice__programs .c-practice__program {
  grid-area: 1 / 1;
  visibility: hidden;
  transition:
    translate var(--dur-2) var(--ease-out),
    box-shadow var(--dur-2) var(--ease-out);
}

.c-practice__programs .c-practice__program.is-top {
  visibility: visible;
}

.c-practice__programs .c-practice__program.is-dealt {
  animation: c-practice-deal var(--dur-4) var(--ease-out);
}

@keyframes c-practice-deal {
  from {
    opacity: 0;
    translate: 0 0.75rem;
  }
}

@media (hover: hover) {
  .c-practice__stack:enabled:hover .c-practice__program {
    translate: 0 -0.5rem;
    box-shadow:
      0 0 0 2px var(--color-accent),
      0 1rem 2.5rem rgba(var(--rgb-shade), 0.6);
  }
}

.c-practice__stack[aria-current] .c-practice__program {
  translate: 0 -0.5rem;
  box-shadow: 0 0 0 3px var(--color-accent);
}

.c-practice__name {
  display: block;
  font-weight: 600;
  line-height: 1.15;
}

.c-practice__line {
  display: block;
  margin-top: 0.2rem;
  font-size: var(--size-body-s);
  line-height: 1.35;
  color: var(--color-ink-muted);
  text-wrap: balance;
}

.c-practice__result {
  display: grid;
  gap: var(--space-3);
  align-content: start;
  justify-items: start;
  min-height: 7.5rem;
  line-height: 1.5;
}

.c-practice__result--start {
  color: var(--color-ink-muted);
}

.c-practice__verdict {
  display: block;
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.2;
}

.c-practice__goal {
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-line);
  color: var(--color-ink-muted);
}

.c-practice__after {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  align-items: center;
}

@media (min-width: 60em) {
  .c-practice {
    grid-template-columns: minmax(0, 26rem) minmax(0, 1fr);
    grid-template-rows: auto 1fr;
    column-gap: 3.5rem;
  }

  .c-practice__foe {
    grid-template-columns: 11rem minmax(0, 1fr);
    gap: var(--space-6);
  }

  .c-practice__turn {
    grid-column: 2;
    grid-row: 1 / span 2;
  }

  .c-practice__cards {
    max-width: 15rem;
  }
}

/* Large browser text on a phone: a third of the row is too narrow for a program's name. */
@media (max-width: 18em) {
  .c-practice__hand {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-6);
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-practice__foe-card,
  .c-practice__foe-card .c-art__img,
  .c-practice__programs .c-practice__program {
    transition: none;
  }

  .c-practice__stack.is-failed,
  .c-practice__tokens--new img,
  .c-practice__programs .c-practice__program.is-dealt {
    animation: none;
  }
}
</style>
