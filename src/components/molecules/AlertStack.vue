<script setup lang="ts">
import { computed, ref } from 'vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import { useScrollFrame } from '@/composables/useScrollFrame';
import { viewHeight } from '@/composables/useMediaQuery';
import { t } from '@/content';
import { vHoldIdle } from '@/directives/holdIdle';
import { pad } from '@/site/format';
import { asset } from '@/site/links';

defineProps<{ mark: string | null }>();

const k = (key: string, vars?: Record<string, string>) => t(`incursion.invader.alerts.${key}`, vars);

/* In the stack's 1200-wide units; `land` and `correct` are seconds after the stack is reached. */
const ALERTS = [
  { key: 'latency', x: 78, y: 6, turn: -4, land: 0.1, correct: 1.9, blink: 1.1 },
  { key: 'interference', x: 716, y: 0, turn: 3, land: 0.45, correct: 2.3, blink: 0.75 },
  { key: 'connection', x: 196, y: 100, turn: 6, land: 0.8, correct: 2.7, blink: 1.45 },
  { key: 'overwrite', x: 604, y: 120, turn: -3, land: 1.2, blink: 0.55 },
];
/** Shares of the window's height: the stack lands above LANDS_AT, and starts over once it is under RESETS_AT or REST_PX above the window. */
const LANDS_AT = 0.86;
const RESETS_AT = 1.05;
const REST_PX = 200;

const root = ref<HTMLElement | null>(null);
const landed = ref(false);
const plates = computed(() => ALERTS.map((alert, i) => ({ ...alert, label: k('alert', { n: pad(i + 1) }) })));

useScrollFrame(
  () => [root.value],
  () => {
    const box = root.value?.getBoundingClientRect();
    if (!box) return;
    if (box.top > viewHeight() * RESETS_AT || box.bottom < -REST_PX) landed.value = false;
    else if (box.top < viewHeight() * LANDS_AT) landed.value = true;
  },
  { rootMargin: `${REST_PX * 2}px 0px` },
);
</script>

<template>
  <ul ref="root" class="c-alerts" :class="{ 'is-landed': landed }">
    <li
      v-for="alert in plates"
      :key="alert.key"
      class="c-alerts__alert"
      :class="{ 'is-corrected': alert.correct }"
      :style="{ '--x': alert.x, '--y': alert.y, '--turn': `${alert.turn}deg`, '--land': `${alert.land}s`, '--correct': `${alert.correct ?? 0}s`, '--blink': `${alert.blink}s` }"
    >
      <span class="c-alerts__label">
        <span v-hold-idle class="c-alerts__sign" aria-hidden="true">
          <i></i>
          <img v-if="mark && alert.correct" :src="asset(mark)" alt="" width="18" height="18" />
        </span>
        <span class="c-alerts__tag">
          <span>{{ alert.label }}</span>
          <b v-if="alert.correct" aria-hidden="true">{{ k('correction') }}</b>
        </span>
      </span>
      <strong class="c-alerts__text">{{ k(alert.key) }}</strong>
      <BaseLink v-if="!alert.correct" class="c-alerts__link" :to="{ hash: '#phase' }">{{ k('toPhase') }} <span aria-hidden="true">↓</span></BaseLink>
    </li>
  </ul>
</template>

<style>
/* The parent sets --u. */
.c-alerts {
  position: relative;
  height: calc(236 * var(--u));
  margin: 0;
  padding: 0;
  list-style: none;
}

.c-alerts__alert {
  position: absolute;
  left: calc(var(--x) * var(--u));
  top: calc(var(--y) * var(--u));
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  max-width: calc((1200 - var(--x)) * var(--u) - 1.5rem);
  padding: 0.75rem 1rem;
  border-radius: 0.25rem;
  background: rgba(var(--rgb-invader-plate), 0.95);
  box-shadow: inset 0 0 0 1px rgba(var(--rgb-ink), 0.28), 0 0.75rem 1.5rem rgba(var(--rgb-shade), 0.75);
  rotate: var(--turn);
  opacity: 0;
  scale: 0.9;
}

.c-alerts__label {
  display: flex;
  align-items: center;
  gap: 0.4375rem;
  font: 600 0.8125rem / 1 var(--font-label);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: rgba(var(--rgb-ink), 0.6);
}

.c-alerts__sign,
.c-alerts__tag {
  display: inline-grid;
  align-items: center;
}

.c-alerts__sign {
  justify-items: center;
  width: 1.125rem;
  height: 0.8125rem;
}

.c-alerts__sign > *,
.c-alerts__tag > * {
  grid-area: 1 / 1;
}

.c-alerts__sign i {
  border: 0.375rem solid transparent;
  border-top: 0;
  border-bottom: 0.625rem solid var(--color-invader-lamp);
  animation: c-alerts-blink var(--blink) steps(1) infinite;
  animation-play-state: var(--play-idle);
}

.c-alerts__sign img {
  max-width: none;
  width: 1.125rem;
  height: 1.125rem;
  opacity: 0;
  scale: 0.5;
}

.c-alerts__tag {
  position: relative;
  isolation: isolate;
  margin: -0.1875rem -0.3125rem;
  padding: 0.1875rem 0.3125rem;
}

.c-alerts__tag::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: 0.1875rem;
  background: var(--color-invader-redaction);
  box-shadow: inset 0 0 0 1px rgba(var(--rgb-invader-lock), 0.42);
  transform: scaleX(0);
  transform-origin: 0 50%;
}

.c-alerts__tag b {
  font-weight: 600;
  color: var(--color-invader-friendly);
  text-shadow: 0 0 0.625rem rgba(var(--rgb-invader-lamp-glow), 0.45);
  opacity: 0;
}

.c-alerts__text {
  font: 700 clamp(1.4375rem, 2.92cqw, 2.1875rem) / 1.05 var(--font-display);
  color: var(--color-ink);
}

.c-alerts__link {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: 0.375rem;
  min-height: 2.75rem;
  margin-block: -0.625rem;
  font: 600 clamp(1.1875rem, 2cqw, 1.5rem) / 1.1 var(--font-display);
  color: var(--color-invader-friendly);
  text-shadow: 0 0 0.625rem rgba(var(--rgb-invader-lamp-glow), 0.45);
  text-decoration: underline 1px rgba(var(--rgb-invader-lock), 0.5);
  text-underline-offset: 0.3125rem;
  transition: color var(--dur-1);
}

.c-alerts__link span {
  transition: translate var(--dur-1);
}

.c-alerts__link:hover {
  color: var(--color-ink-bright);
}

.c-alerts__link:hover span {
  translate: 0 0.1875rem;
}

/* Only the landed state has transitions, so leaving it is instant. */
.c-alerts.is-landed .c-alerts__alert {
  opacity: 1;
  scale: 1;
  transition: opacity var(--dur-inv-land) ease-out var(--land), scale var(--dur-inv-land) var(--ease-inv-land) var(--land);
}

.c-alerts.is-landed .is-corrected .c-alerts__tag::before {
  transform: none;
  transition: transform var(--dur-inv-correct) var(--ease-inv-wipe) var(--correct);
}

.c-alerts.is-landed .is-corrected :is(.c-alerts__tag b, .c-alerts__sign img) {
  opacity: 1;
  scale: 1;
  transition: opacity var(--dur-2) calc(var(--correct) + 0.3s), scale var(--dur-inv-correct) var(--ease-inv-land) calc(var(--correct) + 0.3s);
}

.c-alerts.is-landed .is-corrected :is(.c-alerts__tag > span, .c-alerts__sign i) {
  opacity: 0;
  scale: var(--gone, 1);
  transition: opacity var(--dur-2) calc(var(--correct) + 0.15s), scale var(--dur-2) calc(var(--correct) + 0.1s);
}

.c-alerts.is-landed .is-corrected .c-alerts__sign i {
  --gone: 0;
}

@keyframes c-alerts-blink {
  50% {
    border-bottom-color: rgba(var(--rgb-invader-lamp-glow), 0.2);
  }
}

@media (max-width: 47.99em) {
  .c-alerts {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    height: auto;
    padding: 0.5rem 0 0.25rem;
  }

  .c-alerts__alert {
    position: relative;
    left: auto;
    top: auto;
    max-width: 100%;
    margin-left: -0.25rem;
  }

  .c-alerts__alert:nth-child(2) {
    margin: -0.25rem 0 0 2.25rem;
    max-width: calc(100% - 2.25rem);
  }

  .c-alerts__alert:nth-child(3) {
    margin: -0.125rem 0 0 0.25rem;
  }

  .c-alerts__alert:nth-child(4) {
    margin: 0.625rem 0 0 0.875rem;
    max-width: calc(100% - 0.875rem);
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-alerts .c-alerts__alert,
  .c-alerts.is-landed :is(.c-alerts__alert, .c-alerts__alert *, .c-alerts__tag::before) {
    transition: none;
  }

  .c-alerts .c-alerts__alert {
    opacity: 1;
    scale: 1;
  }

  .c-alerts__sign i {
    animation: none;
  }

  .c-alerts .is-corrected .c-alerts__tag::before {
    transform: none;
    transition: none;
  }

  .c-alerts .is-corrected :is(.c-alerts__tag b, .c-alerts__sign img) {
    opacity: 1;
    scale: 1;
  }

  .c-alerts .is-corrected :is(.c-alerts__tag > span, .c-alerts__sign i) {
    opacity: 0;
  }
}

@media (forced-colors: active) {
  .c-alerts__alert {
    border: 1px solid CanvasText;
  }

  .c-alerts__tag b {
    background: Canvas;
  }
}
</style>
