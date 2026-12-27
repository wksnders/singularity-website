<script setup lang="ts">
import { computed } from 'vue';
import type { RouteLocationRaw } from 'vue-router';
import BaseLink from '@/components/atoms/BaseLink.vue';
import TextureBand from '@/components/atoms/TextureBand.vue';

export interface JumpLink {
  key: string;
  name: string;
  detail?: string;
  to: RouteLocationRaw;
  /** Links off the page. */
  out?: boolean;
  /** Drawn with an arrow pointing back. */
  back?: boolean;
  /** Sits at the far end of the row, as a link off the page does. */
  apart?: boolean;
}

const props = defineProps<{ links: JumpLink[]; label: string }>();
const plain = computed(() => props.links.every((link) => !link.detail));
</script>

<template>
  <TextureBand class="c-modes-jump">
    <nav class="c-modes-jump__row l-wrap" :class="{ 'c-modes-jump__row--plain': plain }" :aria-label="label">
      <!-- aria-current is written out: RouterLink ignores the hash and would mark every link to a place on this page. -->
      <BaseLink
        v-for="link in links"
        :key="link.key"
        :to="link.to"
        class="c-modes-jump__link"
        :class="{ 'c-modes-jump__link--out': link.out || link.apart, 'c-modes-jump__link--exit': link.out }"
        aria-current="false"
      >
        <span class="c-modes-jump__name"><span v-if="link.back" aria-hidden="true">←&nbsp;</span>{{ link.name }}</span>
        <span v-if="link.detail || !link.out" class="c-modes-jump__detail"
          >{{ link.detail }}<span v-if="!link.out" class="c-modes-jump__down" aria-hidden="true">&nbsp;↓</span></span
        >
      </BaseLink>
    </nav>
  </TextureBand>
</template>

<style>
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

/* Narrow enough that the Learn page's seven names fit one row from 72em; below that the row can wrap, so nothing is pushed to its end. */
.c-modes-jump__row--plain .c-modes-jump__link {
  padding-inline: 1.1rem;
}

.c-modes-jump__row--plain .c-modes-jump__link--exit {
  align-items: center;
}

@media (max-width: 71.99em) {
  .c-modes-jump__row--plain .c-modes-jump__link--out {
    margin-left: 0;
  }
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

  .c-modes-jump__row--plain .c-modes-jump__link {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  /* A link off the page has a row to itself, and so does an odd name before it. */
  .c-modes-jump__row--plain .c-modes-jump__link--exit,
  .c-modes-jump__row--plain .c-modes-jump__link:nth-child(odd):has(+ .c-modes-jump__link--exit),
  .c-modes-jump__row--plain .c-modes-jump__link:last-child:nth-child(odd) {
    grid-column: 1 / -1;
  }
}

/* Large browser text on a phone: two names do not fit side by side. */
@media (max-width: 18em) {
  .c-modes-jump__row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
