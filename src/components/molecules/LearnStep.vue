<script setup lang="ts">

import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import CardGlyph from '@/components/atoms/CardGlyph.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import LearnRichText from '@/components/molecules/LearnRichText.vue';
import { t } from '@/content';
import { pad } from '@/site/format';
import type { LearnStep } from '@/site/learnPlay';

const props = defineProps<{
  step: LearnStep;
  lit: boolean;

  titles: Record<string, { id: string; title: string }>;
}>();

const hash = computed(() => `#${props.step.id}`);
</script>

<template>
  <article :id="step.id" class="c-lstep" :class="{ 'is-lit': lit, 'c-lstep--untabbed': !step.chapterIndex }">
    <span class="c-lstep__texture" aria-hidden="true" />
    <span class="c-lstep__lit" aria-hidden="true" />
    <p v-if="step.chapterIndex" class="c-lstep__tab">
      <MonoLabel as="span" tone="accent" size="xs">{{ t('learnPlay.step') }} {{ pad(step.index) }} / {{ pad(step.count) }}</MonoLabel>
    </p>
    <h3 v-if="!step.hideTitle" class="c-lstep__title">
      <RouterLink :to="{ hash }" class="c-lstep__link">{{ step.title }}</RouterLink>
    </h3>
    <slot name="board" />
    <div class="c-lstep__body">
      <template v-for="(block, i) in step.blocks" :key="i">
        <p v-if="block.kind === 'p'"><LearnRichText :text="block.text ?? ''" /></p>
        <p v-else-if="block.kind === 'lead'" class="c-lstep__lead"><LearnRichText :text="block.text ?? ''" /></p>
        <p v-else-if="block.kind === 'goal'" class="c-lstep__goal"><LearnRichText :text="block.text ?? ''" /></p>
        <ol v-else-if="block.kind === 'item'" class="c-lstep__items" :start="block.n">
          <li><LearnRichText :text="block.text ?? ''" /></li>
        </ol>
        <ol v-else-if="block.kind === 'list'" class="c-lstep__items">
          <li v-for="(item, j) in block.items" :key="j"><LearnRichText :text="item" /></li>
        </ol>
        <ul v-else-if="block.kind === 'bullets'" class="c-lstep__items">
          <li v-for="(item, j) in block.items" :key="j"><LearnRichText :text="item" /></li>
        </ul>
        <ul v-else-if="block.kind === 'jump'" class="c-lstep__jumps">
          <li v-for="key in block.steps" :key="key">
            <RouterLink
              v-if="titles[key]"
              :to="{ hash: `#${titles[key].id}` }"
              class="c-lstep__jump"
              >{{ titles[key].title }} <CardGlyph name="arrow-right" class="c-lstep__arrow" /></RouterLink
            >
          </li>
        </ul>
      </template>
    </div>
  </article>
</template>

<style>
.c-lstep {
  --chamfer: 0.875rem;
  --tab-width: 9.375rem;
  --tab-depth: 1rem;
  --tab-left: 1.125rem;
  --plate: polygon(
    var(--chamfer) 0,
    var(--tab-left) 0,
    calc(var(--tab-left) + var(--tab-depth)) var(--tab-depth),
    calc(var(--tab-left) + var(--tab-width) - var(--tab-depth)) var(--tab-depth),
    calc(var(--tab-left) + var(--tab-width)) 0,
    calc(100% - var(--chamfer)) 0,
    100% var(--chamfer),
    100% calc(100% - var(--chamfer)),
    calc(100% - var(--chamfer)) 100%,
    var(--chamfer) 100%,
    0 calc(100% - var(--chamfer)),
    0 var(--chamfer)
  );

  position: relative;
  isolation: isolate;
  padding: var(--space-8) var(--space-5) var(--space-4);
  scroll-margin-top: 30vh;
}

.c-lstep--untabbed {
  --tab-depth: 0rem;
}

.c-lstep::before,
.c-lstep::after,
.c-lstep__texture,
.c-lstep__lit {
  content: '';
  position: absolute;
  inset: 1px;
  clip-path: var(--plate);
  pointer-events: none;
}

.c-lstep::before {
  inset: 0;
  z-index: -4;
  background: rgba(var(--rgb-accent-text), 0.38);
}

.c-lstep::after {
  z-index: -3;
  background: var(--color-hardware);
}

.c-lstep__texture {
  z-index: -2;
  background: var(--color-ink);
  opacity: 0.07;
  mask-image: var(--learn-common), radial-gradient(closest-side, transparent 40%, #000);
  mask-size: 13.75rem, 100% 100%;
  mask-composite: intersect;
}

.c-lstep__lit {
  z-index: -1;
  opacity: 0;
  background: linear-gradient(to bottom, rgba(var(--rgb-accent-text), 0.12), rgba(var(--rgb-accent-text), 0)) top / 100% 1.875rem no-repeat;
  transition: opacity var(--dur-3);
}

.c-lstep.is-lit .c-lstep__lit {
  opacity: 1;
}

.c-lstep__tab {
  position: absolute;
  top: -0.6875rem;
  left: var(--tab-left);
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--tab-width);
  height: 1.375rem;
  margin: 0;
}

.c-lstep__title {
  margin: var(--space-1) 0 0;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: var(--size-h3);
  line-height: 1.15;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.c-lstep__link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--color-ink);
  text-decoration: none;
}

.c-lstep__link:hover {
  color: var(--color-ink-bright);
}

.c-lstep__body p,
.c-lstep__body li {
  margin: var(--space-2) 0;
  font-size: var(--size-body-l);
  line-height: 1.55;
  color: var(--color-ink);
}

.c-lstep__body .c-lstep__lead {
  font-size: var(--size-body-s);
  color: var(--color-ink-soft);
}

.c-lstep__goal {
  font-weight: 600;
}

.c-lstep__body .c-lstep__goal {
  color: var(--color-ink);
}

.c-lstep__items {
  margin: 0;
  padding-left: var(--space-6);
}

.c-lstep__items li::marker {
  font-weight: 700;
  color: var(--color-ink);
}

.c-lstep__jumps {
  margin: var(--space-3) 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: var(--space-2);
}

.c-lstep__jump {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 2.75rem;
  padding: 0 var(--space-4);
  border-left: 2px solid rgba(var(--rgb-accent-text), 0.6);
  background: rgba(var(--rgb-ink), 0.04);
  color: var(--color-accent-text);
  font-weight: 500;
  text-decoration: none;
  transition:
    background var(--dur-2) var(--ease-out),
    color var(--dur-2) var(--ease-out);
}

.c-lstep__jump:hover {
  background: rgba(var(--rgb-ink), 0.08);
  color: var(--color-ink-bright);
  text-decoration: none;
}

.c-lstep__jump:active {
  background: rgba(var(--rgb-ink), 0.12);
}

.c-lstep__arrow {
  flex: none;
}

/* A step that isn't the current one dims its text with the softer ink colours, not opacity, so its contrast stays known (5:1 and up). */
.c-lstep:not(.is-lit) .c-lstep__link,
.c-lstep:not(.is-lit) .c-lstep__body p,
.c-lstep:not(.is-lit) .c-lstep__body li,
.c-lstep:not(.is-lit) .c-lstep__items li::marker {
  color: var(--color-ink-soft);
}

.c-lstep:not(.is-lit) .c-lstep__body .c-lstep__lead {
  color: var(--color-ink-faint);
}

@media (prefers-reduced-motion: reduce) {
  .c-lstep__lit,
  .c-lstep__jump {
    transition: none;
  }
}
</style>
