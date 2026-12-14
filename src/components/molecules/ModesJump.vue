<script setup lang="ts">
/* The texture masks in --learn-common, which the page must set. */
import type { RouteLocationRaw } from 'vue-router';
import BaseLink from '@/components/atoms/BaseLink.vue';

export interface JumpLink {
  key: string;
  name: string;
  detail: string;
  to: RouteLocationRaw;
  /** Links off the page. */
  out?: boolean;
}

defineProps<{ links: JumpLink[]; label: string }>();
</script>

<template>
  <div class="c-modes-jump">
    <span class="c-modes-jump__texture" aria-hidden="true" />
    <nav class="c-modes-jump__row l-wrap" :aria-label="label">
      <BaseLink
        v-for="link in links"
        :key="link.key"
        :to="link.to"
        class="c-modes-jump__link"
        :class="{ 'c-modes-jump__link--out': link.out }"
      >
        <span class="c-modes-jump__name">{{ link.name }}</span>
        <span class="c-modes-jump__detail"
          >{{ link.detail }}<span v-if="!link.out" class="c-modes-jump__down" aria-hidden="true">&nbsp;↓</span></span
        >
      </BaseLink>
    </nav>
  </div>
</template>

<style>
.c-modes-jump {
  /* The texture reaches --tex-top above the row, over the hero's foot. */
  --tex-top: 5rem;
  --tex-full: 1rem;
  --tex-fade: linear-gradient(
    to bottom,
    transparent 0,
    rgba(0, 0, 0, 0.55) calc((var(--tex-top) - var(--tex-full)) * 0.57),
    #000 calc(var(--tex-top) - var(--tex-full))
  );

  position: relative;
  isolation: isolate;
  border-bottom: 1px solid var(--color-line);
}

.c-modes-jump__texture {
  position: absolute;
  inset: calc(var(--tex-top) * -1) 0 0;
  z-index: -1;
  pointer-events: none;
  background: var(--color-ink);
  opacity: 0.07;
  mask-image: var(--learn-common), var(--tex-fade);
  mask-size: 24.375rem, 100% 100%;
  mask-repeat: repeat, no-repeat;
  mask-composite: intersect;
}

.c-modes-jump__row {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 0.625rem;
  padding-block: 1.125rem;
}

.c-modes-jump__link {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  min-height: var(--space-12);
  padding: 0.8rem var(--space-6);
  border: 1px solid rgba(var(--rgb-accent), 0.8);
  border-radius: var(--radius-pill);
  background: rgba(var(--rgb-bg), 0.85);
  box-shadow:
    0 0 0.75rem rgba(var(--rgb-accent), 0.18),
    inset 0 0 0.5rem rgba(var(--rgb-accent), 0.06);
  color: var(--color-ink);
  text-decoration: none;
  transition:
    background var(--dur-2) var(--ease-out),
    border-color var(--dur-2) var(--ease-out),
    color var(--dur-2) var(--ease-out),
    box-shadow var(--dur-2) var(--ease-out);
}

.c-modes-jump__link--out {
  margin-left: auto;
}

.c-modes-jump__name {
  font-size: var(--size-body);
  font-weight: 600;
  line-height: 1.1;
}

.c-modes-jump__detail {
  font-size: var(--size-body-s);
  color: var(--color-ink-muted);
}

.c-modes-jump__down {
  color: var(--color-accent-text);
}

.c-modes-jump__link:hover,
.c-modes-jump__link:focus-visible {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-on-accent);
  text-decoration: none;
  box-shadow: 0 0 1.5rem rgba(var(--rgb-accent), 0.3);
}

.c-modes-jump__link:focus-visible {
  box-shadow:
    0 0 0 0.125rem var(--color-bg),
    0 0 0 0.25rem var(--color-accent),
    0 0 1.5rem rgba(var(--rgb-accent), 0.3);
  border-radius: var(--radius-pill);
}

.c-modes-jump__link:hover :is(.c-modes-jump__detail, .c-modes-jump__down),
.c-modes-jump__link:focus-visible :is(.c-modes-jump__detail, .c-modes-jump__down) {
  color: var(--color-on-accent);
}

@media (max-width: 47.5em) {
  .c-modes-jump__row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
  }

  .c-modes-jump__link {
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 0;
    padding: 0.55rem 1.1rem;
    border-radius: var(--space-6);
  }

  .c-modes-jump__link:focus-visible {
    border-radius: var(--space-6);
  }

  .c-modes-jump__link--out {
    margin-left: 0;
  }

  .c-modes-jump__detail {
    font-size: var(--size-s);
  }
}
</style>
