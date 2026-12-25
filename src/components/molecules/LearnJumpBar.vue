<script setup lang="ts">
/* Not sticky on purpose: the site's header already owns the pinned slot. */
import { ref, watch } from 'vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import { useActiveSection } from '@/composables/useActiveSection';
import { prefersReducedMotion } from '@/composables/useMediaQuery';
import { t } from '@/content';
import type { SectionEntry } from '@/site/sections';

const props = defineProps<{ sections: SectionEntry[] }>();

const active = useActiveSection(() => props.sections.map((section) => section.id), { beforeFirst: 'none' });
const row = ref<HTMLElement | null>(null);

/* Moves the row only: `scrollIntoView` would move the page as well. */
watch(
  active,
  (id) => {
    const box = row.value;
    const link = id ? box?.querySelector<HTMLElement>('[aria-current="true"]') : null;
    box?.scrollTo({
      left: link ? link.offsetLeft - (box.clientWidth - link.offsetWidth) / 2 : 0,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  },
  { flush: 'post' },
);
</script>

<template>
  <nav class="c-learn-jump" :aria-label="t('wayfinding.onThisPage')">
    <div ref="row" class="c-learn-jump__row">
      <!-- aria-current is written out: RouterLink ignores the hash and would mark every one of these. -->
      <BaseLink
        v-for="section in sections"
        :key="section.id"
        class="c-learn-jump__link"
        :to="{ hash: `#${section.id}` }"
        :aria-current="active === section.id ? 'true' : 'false'"
        >{{ section.label }}</BaseLink
      >
    </div>
  </nav>
</template>

<style>
.c-learn-jump {
  position: relative;
  background: var(--color-bg);
  border-block: 1px solid var(--color-line);
}

.c-learn-jump__row {
  position: relative;
  display: flex;
  gap: var(--space-1);
  max-width: var(--width-content);
  margin-inline: auto;
  padding-inline: calc(var(--gutter) - var(--space-3));
  overflow-x: auto;
  scrollbar-width: none;
}

.c-learn-jump__link {
  flex: none;
  display: flex;
  align-items: center;
  min-height: 3rem;
  padding: 0 var(--space-3);
  font-size: var(--size-body-s);
  font-weight: 500;
  color: var(--color-ink-soft);
  white-space: nowrap;
}

.c-learn-jump__link:focus-visible {
  outline-offset: -0.25rem;
}

.c-learn-jump__link:hover {
  color: var(--color-ink);
  text-decoration: none;
}

.c-learn-jump__link[aria-current='true'] {
  color: var(--color-ink);
  box-shadow: inset 0 -0.1875rem var(--color-accent);
}

@media (forced-colors: active) {
  .c-learn-jump__link[aria-current='true'] {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }
}
</style>
