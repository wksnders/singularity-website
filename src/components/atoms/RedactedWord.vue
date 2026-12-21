<script setup lang="ts">
/** `typed` is how many letters of `friendly` are written on the bar, and `i` is the word's place in the story. */
defineProps<{ real: string; friendly: string; typed: number; lifted: boolean; i: number }>();
</script>

<template>
  <span class="c-redacted" :class="{ 'is-lifted': lifted }" :style="{ '--i': i }"
    ><span class="c-redacted__real">{{ real }}</span
    ><span class="c-redacted__friendly" aria-hidden="true">{{ friendly.slice(0, typed) }}<span class="c-redacted__rest">{{ friendly.slice(typed) }}</span></span
    ><span class="c-redacted__was" aria-hidden="true">{{ real }}</span
  ></span>
</template>

<style>
.c-redacted {
  position: relative;
  isolation: isolate;
  display: inline-grid;
  justify-items: center;
  padding: 0 0.12em;
  cursor: help;
}

.c-redacted:hover {
  z-index: var(--z-above);
}

.c-redacted::before {
  content: '';
  position: absolute;
  inset: 0.14em -0.05em 0.1em -0.08em;
  border-radius: 0.1875rem;
  background: var(--color-invader-redaction);
  box-shadow: inset 0 0 0 1px rgba(var(--rgb-invader-lock), 0.42);
  transform-origin: 100% 50%;
}

.c-redacted__real,
.c-redacted__friendly {
  grid-area: 1 / 1;
  position: relative;
  white-space: nowrap;
}

.c-redacted__real {
  color: var(--color-invader-blush);
  text-shadow: 0 0 0.75rem rgba(var(--rgb-invader-lamp-glow), 0.55);
  opacity: 0;
}

.c-redacted__friendly {
  font-weight: 600;
  color: var(--color-invader-friendly);
  text-shadow: 0 0 0.625rem rgba(var(--rgb-invader-lamp-glow), 0.45);
}

.c-redacted__rest {
  visibility: hidden;
}

/* What a bar covers, while the pointer rests on it. */
.c-redacted__was {
  position: absolute;
  left: 0;
  bottom: calc(100% + 0.1875rem);
  z-index: var(--z-top);
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  background: var(--color-bg);
  box-shadow: inset 0 0 0 1px rgba(var(--rgb-ink), 0.3), 0 0.375rem 0.875rem rgba(var(--rgb-shade), 0.6);
  font: 500 0.875rem / 1.2 var(--font-body);
  color: rgba(var(--rgb-ink), 0.85);
  text-decoration: line-through var(--color-invader-lamp);
  white-space: nowrap;
  opacity: 0;
  translate: 0 0.25rem;
  pointer-events: none;
  transition: opacity var(--dur-2), translate var(--dur-2);
}

.c-redacted:not(.is-lifted):hover .c-redacted__was {
  opacity: 1;
  translate: 0 0;
}

/* Only the lifted state has transitions, so putting the bars back is instant. */
.c-redacted.is-lifted {
  cursor: auto;
}

.c-redacted.is-lifted::before {
  transform: scaleX(0);
  transition: transform var(--dur-inv-lift) var(--ease-inv-wipe) calc(var(--i) * var(--dur-inv-lift-gap));
}

.c-redacted.is-lifted .c-redacted__friendly {
  opacity: 0;
  transition: opacity var(--dur-2) calc(var(--i) * var(--dur-inv-lift-gap));
}

.c-redacted.is-lifted .c-redacted__real {
  opacity: 1;
  transition: opacity var(--dur-inv-correct) calc(var(--i) * var(--dur-inv-lift-gap) + 0.18s);
}

@media (prefers-reduced-motion: reduce) {
  .c-redacted :is(.c-redacted__real, .c-redacted__friendly, .c-redacted__was),
  .c-redacted.is-lifted::before {
    transition: none;
  }
}

@media (forced-colors: active) {
  .c-redacted::before {
    background: Mark;
  }

  .c-redacted:not(.is-lifted) .c-redacted__friendly {
    forced-color-adjust: none;
    color: MarkText;
    text-shadow: none;
  }

  .c-redacted__was {
    border: 1px solid CanvasText;
  }
}
</style>
