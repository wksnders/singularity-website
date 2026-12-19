<script setup lang="ts">
import BaseLink from '@/components/atoms/BaseLink.vue';
import type { RouteLocationRaw } from 'vue-router';

withDefaults(
  defineProps<{
    to: RouteLocationRaw;
    tone?: 'quiet' | 'accent';
    size?: 's' | 'm' | 'l';
    arrow?: boolean;
    /** Below 47.99em the link draws as an outlined pill, for a stack of buttons on a phone. */
    pillOnPhone?: boolean;
  }>(),
  {
    tone: 'quiet',
    size: 's',
    arrow: false,
    pillOnPhone: false,
  },
);
</script>

<template>
  <BaseLink class="c-text-link" :class="[`c-text-link--${tone}`, `c-text-link--${size}`, { 'c-text-link--pill-phone': pillOnPhone }]" :to="to"
    ><span class="c-text-link__words"><slot /></span><span v-if="arrow" aria-hidden="true">&nbsp;→</span></BaseLink
  >
</template>

<style>
/* min-height is the 44px tap-target floor. */
.c-text-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  font-weight: 500;
  text-decoration: none;
}

.c-text-link__words {
  text-decoration: underline;
  text-underline-offset: 0.25em;
}

.c-text-link--s {
  font-size: var(--size-body-s);
}

.c-text-link--m {
  font-size: var(--size-body);
}

.c-text-link--l {
  font-size: var(--size-body-xl);
  font-weight: 600;
}

.c-text-link--quiet {
  color: var(--color-ink-muted);
}

.c-text-link--quiet .c-text-link__words {
  text-decoration-color: var(--color-line-strong);
}

.c-text-link--quiet:hover {
  color: var(--color-ink);
}

.c-text-link--quiet:hover .c-text-link__words {
  text-decoration-color: var(--color-ink);
}

.c-text-link--accent {
  color: var(--color-accent-text);
}

.c-text-link--accent .c-text-link__words {
  text-decoration-color: rgba(var(--rgb-accent-text), 0.35);
  text-underline-offset: 0.1875rem;
}

.c-text-link--accent:hover {
  color: var(--color-ink-bright);
}

/* Drawn as UiButton's secondary variant is, and placed last so it outranks the tone and size above. */
@media (max-width: 47.99em) {
  .c-text-link--pill-phone {
    justify-content: center;
    min-height: 3rem;
    padding-inline: var(--space-6);
    border: 1px solid var(--color-line-strong);
    border-radius: var(--radius-pill);
    font-size: var(--size-body);
    color: var(--color-ink);
    transition: background var(--dur-2) var(--ease-out);
  }

  /* base.css underlines a:hover, so the pill clears the underline on hover too. */
  .c-text-link--pill-phone,
  .c-text-link--pill-phone:hover,
  .c-text-link--pill-phone .c-text-link__words {
    text-decoration: none;
  }

  .c-text-link--pill-phone:hover {
    background: rgba(var(--rgb-ink), 0.08);
    color: var(--color-ink);
  }
}
</style>
