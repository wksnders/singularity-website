<script setup lang="ts">
import { ROMAN } from '@/site/paths';
import type { PathsRule } from '@/site/paths';

/* `tray`: the compact row that sits on the board's slate, under the Path columns. */
defineProps<{ steps: PathsRule[]; index: number; tray?: boolean }>();
defineEmits<{ go: [i: number]; focus: [] }>();
</script>

<template>
  <ol class="c-paths-step-tabs" :class="{ 'c-paths-step-tabs--tray': tray }">
    <li v-for="(s, i) in steps" :key="s.id">
      <button
        type="button"
        class="c-paths-altar__tab c-paths-step-tabs__tab"
        :class="{ 'is-lit': i === index }"
        :aria-current="i === index ? 'step' : undefined"
        :aria-label="`${ROMAN[i]}. ${s.title}`"
        @click="$emit('go', i)"
        @focus="$emit('focus')"
      >
        <span>{{ ROMAN[i] }}</span>
      </button>
    </li>
  </ol>
</template>

<style>
.c-paths-step-tabs {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  margin: 0;
  padding: 0 var(--space-4);
  list-style: none;
}

.c-paths-step-tabs__tab {
  min-width: 2.75rem;
  min-height: 2.75rem;
  margin: 0 -5px;
  padding: 0.85rem 1.9rem 0.8rem;
  border: 0;
  font: 700 1.2rem/1 var(--font-display);
  letter-spacing: 0.14em;
  color: var(--color-ink-muted);
  cursor: pointer;
}

.c-paths-step-tabs__tab:hover,
.c-paths-step-tabs__tab.is-lit {
  color: var(--color-ink);
}

.c-paths-step-tabs__tab:focus-visible {
  outline: none;
}

/* The ring goes on the numeral: the tab's clip-path would cut an outline on its slanted sides. */
.c-paths-step-tabs__tab:focus-visible span {
  outline: 2px solid var(--color-ink);
  outline-offset: 0.3rem;
  border-radius: 0.2rem;
}

.c-paths-step-tabs--tray {
  flex-wrap: nowrap;
  padding: 0;
}

.c-paths-step-tabs--tray .c-paths-step-tabs__tab {
  padding: 0.7rem clamp(0.8rem, 1.6vw, 1.3rem) 0.65rem;
}

@media (max-width: 63.99em) {
  .c-paths-step-tabs__tab {
    padding: 0.7rem 1rem 0.65rem;
  }
}

/* Phones: four tabs a row, the last row centred. */
@media (max-width: 47.99em) {
  .c-paths-step-tabs {
    padding: 0;
  }

  .c-paths-step-tabs li {
    flex: 0 0 25%;
  }

  .c-paths-step-tabs__tab {
    width: 100%;
    padding: 0.7rem 0 0.65rem;
  }
}
</style>
