<script setup lang="ts">
import { computed } from 'vue';
import BrandMark from '@/components/atoms/BrandMark.vue';
import TextLink from '@/components/atoms/TextLink.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import { t } from '@/content';
import { to } from '@/site/links';
import { ACTIVATION, STRIKE } from '@/site/roundRing';

defineProps<{
  /** 0-based. */
  player: number;
  phase: number;
  /** How much of an Activation has passed, 0 to 1. */
  passed: number;
  boss: { name: string; brand: string | null };
  layout: 'rail' | 'line';
  /** Shows the steps without letting them be pressed: on phones the link above them leaves no room for buttons. */
  fixed: boolean;
  playing: boolean;
  label: string;
}>();

const emit = defineEmits<{ step: [phase: number]; toggle: [] }>();

const learn = computed(() => to('learn', {}, { hash: '#turn' }));
const steps = computed(() => ['startUp', 'activation', 'refresh', 'incursion', 'end'].map((key) => t(`incursions.round.steps.${key}`)));
</script>

<template>
  <div class="c-round-turn" :class="`c-round-turn--${layout}`">
    <div class="c-round-turn__head">
      <p class="c-round-turn__who" aria-live="polite">{{ t('incursions.round.turn', { n: player + 1 }) }}</p>
      <TextLink class="c-round-turn__learn" :to="learn" size="m" arrow>{{ t('incursions.round.learn') }}</TextLink>
    </div>
    <ol class="c-round-turn__steps">
      <li
        v-for="(step, i) in steps"
        :key="i"
        class="c-round-turn__step"
        :class="{ 'is-past': i < phase, 'is-now': i === phase, 'c-round-turn__step--incursion': i === STRIKE, 'c-round-turn__step--main': i === ACTIVATION, 'c-round-turn__step--note': i !== STRIKE && i !== ACTIVATION }"
        :style="i === ACTIVATION ? { '--passed': i === phase ? passed : i < phase ? 1 : 0 } : undefined"
      >
        <component
          :is="fixed ? 'span' : 'button'"
          class="c-round-turn__button"
          :aria-current="i === phase ? 'step' : undefined"
          v-bind="fixed ? {} : { type: 'button', onClick: () => emit('step', i) }"
        >
          <BrandMark v-if="i === STRIKE && layout === 'rail'" :key="boss.name" class="c-round-turn__mark" :icon="boss.brand" :name="boss.name" :size="38" />
          <span v-else class="c-round-turn__dot" aria-hidden="true"></span>
          {{ step }}
        </component>
      </li>
    </ol>
    <UiButton class="c-round-turn__play" @click="emit('toggle')">
      <span class="c-round-turn__glyph" aria-hidden="true">{{ playing ? '❚❚' : '▶\uFE0E' }}</span>
      {{ label }}
    </UiButton>
  </div>
</template>

<style>
.c-round-turn__who {
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1;
}

.c-round-turn__steps {
  padding: 0;
  list-style: none;
}

.c-round-turn__step {
  position: relative;
}

/* The line on to the next step. */
.c-round-turn__step::after {
  content: '';
  position: absolute;
  background: rgba(var(--rgb-accent), 0.28);
  pointer-events: none;
}

.c-round-turn__step:last-child::after {
  display: none;
}

.c-round-turn__step.is-past::after {
  background: var(--color-accent);
}

.c-round-turn__button {
  position: relative;
  z-index: var(--z-raised);
  width: 100%;
  border: 0;
  border-radius: var(--radius-s);
  background: none;
  font-weight: 600;
  color: var(--color-ink-muted);
}

button.c-round-turn__button {
  cursor: pointer;
}

.c-round-turn__step--incursion .c-round-turn__button {
  color: var(--color-threat-text);
}

.c-round-turn__step.is-now .c-round-turn__button,
button.c-round-turn__button:hover {
  color: var(--color-ink-bright);
}

.c-round-turn__dot {
  width: 1rem;
  height: 1rem;
  border-radius: 50%;
  background: var(--color-round-dot);
  box-shadow: inset 0 0 0 2px rgba(var(--rgb-accent), 0.6);
}

.is-past > .c-round-turn__button > .c-round-turn__dot {
  background: var(--color-accent);
}

.is-now > .c-round-turn__button > .c-round-turn__dot {
  background: var(--color-ink-bright);
  box-shadow: 0 0 0.8rem var(--color-accent);
}

/* Activation takes most of a turn, so the other steps are set small. */
.c-round-turn--rail .c-round-turn__step--note .c-round-turn__button {
  min-height: 2.75rem;
  font-size: var(--size-body);
  font-weight: 400;
}

.c-round-turn__step--note .c-round-turn__dot,
.c-round-turn--line .c-round-turn__step--note .c-round-turn__dot {
  width: 0.6rem;
  height: 0.6rem;
}

.c-round-turn--line .c-round-turn__step--note .c-round-turn__dot {
  margin-block: 0.15rem;
}

.c-round-turn--line .c-round-turn__step--note .c-round-turn__button {
  font-weight: 400;
}

.c-round-turn--rail .c-round-turn__step--main .c-round-turn__button {
  min-height: 5.5rem;
  font-size: 1.625rem;
  font-weight: 700;
}

/* A bar down the rail that fills while it lasts. */
.c-round-turn--rail .c-round-turn__step--main .c-round-turn__dot {
  width: 1.1rem;
  height: 5rem;
  border-radius: 0.55rem;
}

.c-round-turn--line .c-round-turn__step--main .c-round-turn__dot {
  width: 82%;
  height: 0.9rem;
  border-radius: 0.45rem;
}

.c-round-turn__step--main .c-round-turn__button > .c-round-turn__dot {
  --way: 180deg;

  background: linear-gradient(var(--way), var(--color-accent) calc(var(--passed) * 100%), var(--color-round-dot) 0);
}

.c-round-turn--line .c-round-turn__step--main .c-round-turn__button > .c-round-turn__dot {
  --way: 90deg;
}

.c-round-turn__glyph {
  margin-right: 0.55rem;
  font-size: 0.8em;
}

.c-round-turn--rail .c-round-turn__steps {
  margin-top: 0.9rem;
}

.c-round-turn--rail .c-round-turn__button {
  display: grid;
  grid-template-columns: 2.4rem 1fr;
  align-items: center;
  gap: var(--space-3);
  min-height: 3.05rem;
  padding: 0.4rem var(--space-3) 0.4rem 0.25rem;
  font-size: var(--size-h3);
  line-height: 1.3;
  text-align: left;
}

.c-round-turn--rail .c-round-turn__dot {
  justify-self: center;
}

/* From this step's dot to the next one's, or to the mark that stands in for it. */
.c-round-turn--rail .c-round-turn__step::after {
  top: calc(50% + 0.3rem);
  left: calc(1.45rem - 1px);
  width: 2px;
  height: 1.35rem;
}

.c-round-turn--rail .c-round-turn__step--main::after {
  top: calc(50% + 2.5rem);
}

.c-round-turn--rail .c-round-turn__step:has(+ .c-round-turn__step--incursion)::after {
  height: 1.4rem;
}

.c-round-turn--rail .c-round-turn__step--incursion::after {
  top: calc(50% + 1.2rem);
  height: 1.4rem;
}

.c-round-turn__mark {
  border-radius: 50%;
}

.c-round-turn--rail .c-round-turn__step--incursion.is-now .c-round-turn__button {
  background: linear-gradient(90deg, rgba(var(--rgb-threat), 0.42), rgba(var(--rgb-threat), 0.12));
}

.is-now .c-round-turn__mark {
  box-shadow: 0 0 1rem var(--color-threat);
}

.c-round-turn--rail .c-round-turn__play {
  margin-top: var(--space-4);
}

.c-round-turn__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  column-gap: var(--space-3);
}

/* Its height is for a finger, not for show. */
.c-round-turn__learn {
  margin-block: -0.6rem;
}

.c-round-turn--line {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 0.4rem var(--space-4);
  width: 100%;
  max-width: 40rem;
  margin-inline: auto;
}

/* Beside the heading, though it comes after the steps it plays. */
.c-round-turn--line .c-round-turn__play {
  grid-area: 1 / 2;
  min-height: 2.75rem;
}

.c-round-turn--line .c-round-turn__steps {
  grid-area: 2 / 1 / auto / -1;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2.2fr) minmax(0, 1fr) minmax(0, 1.3fr) minmax(0, 1.2fr);
}

/* Clear of the steps under it. */
.c-round-turn--line .c-round-turn__learn {
  margin-bottom: -0.4rem;
}

.c-round-turn--line .c-round-turn__head {
  justify-content: start;
  column-gap: var(--space-5);
}

.c-round-turn--line .c-round-turn__button {
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 0.35rem;
  min-height: 2.75rem;
  padding: 0.35rem 0;
  text-align: center;
  font-size: var(--size-body);
  line-height: 1.2;
}

.c-round-turn--line .c-round-turn__dot {
  width: 0.9rem;
  height: 0.9rem;
}

.c-round-turn--line .c-round-turn__step::after {
  top: 0.75rem;
  left: 50%;
  width: 50%;
  height: 2px;
}

/* The steps differ in width, so each draws its own half of the line before it. */
.c-round-turn--line .c-round-turn__step + .c-round-turn__step::before {
  content: '';
  position: absolute;
  top: 0.75rem;
  left: 0;
  width: 50%;
  height: 2px;
  background: rgba(var(--rgb-accent), 0.28);
  pointer-events: none;
}

.c-round-turn--line .c-round-turn__step.is-past + .c-round-turn__step::before {
  background: var(--color-accent);
}

.c-round-turn--line .c-round-turn__step--incursion .c-round-turn__dot {
  rotate: 45deg;
  border-radius: 0;
  box-shadow: inset 0 0 0 2px var(--color-threat);
}

.c-round-turn--line .c-round-turn__step--incursion.is-now .c-round-turn__dot {
  background: var(--color-round-incursion);
  box-shadow: 0 0 0.9rem var(--color-threat);
}

@media (max-width: 47.99em) {
  .c-round-turn__who {
    font-size: var(--size-h3);
  }

  .c-round-turn--line .c-round-turn__steps {
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1.5fr) minmax(0, 1.05fr) minmax(0, 1.3fr) minmax(0, 1.03fr);
  }

  .c-round-turn--line .c-round-turn__step--note:first-child .c-round-turn__button {
    white-space: nowrap;
  }

  /* As large as the five names go without touching on a 320px phone. */
  .c-round-turn--line .c-round-turn__button {
    font-size: clamp(var(--size-label-xs), 3.8vw, var(--size-m));
  }

  .c-round-turn--line .c-round-turn__play {
    padding-inline: 1.1rem;
  }
}

/* Without motion Activation shows full while it lasts. */
@media (prefers-reduced-motion: reduce) {
  .c-round-turn__step--main.is-now .c-round-turn__button > .c-round-turn__dot {
    background: var(--color-ink-bright);
  }
}

/* The narrowest phones, so the link beside Play stays on one line. */
@media (max-width: 22em) {
  .c-round-turn--line {
    column-gap: 0.4rem;
  }

  .c-round-turn--line .c-round-turn__play {
    padding-inline: 0.8rem;
  }

  .c-round-turn--line .c-round-turn__learn {
    white-space: nowrap;
  }

  .c-round-turn--line .c-round-turn__glyph {
    display: none;
  }
}

/* A window too narrow for any phone: its scrollbar takes room as well. */
@media (max-width: 19.5em) {
  .c-round-turn--line .c-round-turn__play {
    padding-inline: 0.6rem;
  }

  .c-round-turn--line .c-round-turn__steps {
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1.5fr) minmax(2.75rem, 1.05fr) minmax(0, 1.3fr) minmax(2.75rem, 1.03fr);
  }
}

/* Phones with very large text. */
@media (max-width: 18em) {
  .c-round-turn--rail .c-round-turn__button {
    font-size: var(--size-body);
  }

  .c-round-turn--rail .c-round-turn__step--main .c-round-turn__button {
    font-size: var(--size-h3);
  }

  .c-round-turn .c-round-turn__play {
    max-width: 100%;
    padding-inline: var(--space-3);
    white-space: normal;
  }
}

@media (forced-colors: active) {
  .c-round-turn__dot {
    border: 2px solid ButtonText;
  }

  .c-round-turn__step::after,
  .c-round-turn__step.is-past::after,
  .c-round-turn--line .c-round-turn__step + .c-round-turn__step::before,
  .c-round-turn--line .c-round-turn__step.is-past + .c-round-turn__step::before,
  .is-past > .c-round-turn__button > .c-round-turn__dot {
    forced-color-adjust: none;
    background: ButtonText;
  }

  .c-round-turn .c-round-turn__steps .c-round-turn__step.is-now .c-round-turn__button {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }
}
</style>
