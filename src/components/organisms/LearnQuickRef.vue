<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import CardGlyph from '@/components/atoms/CardGlyph.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import SectionMarker from '@/components/molecules/SectionMarker.vue';
import { t } from '@/content';
import { quickReference } from '@/site/learnPlay';

defineProps<{ ids: Record<string, string> }>();

const plates = computed(() => quickReference());
</script>

<template>
  <section id="quick-reference" class="c-lquick" aria-labelledby="quick-reference-heading">
    <SectionMarker :heading="t('learnPlay.quick.title')" heading-id="quick-reference-heading">
      <template #kicker>{{ t('learnPlay.quick.kicker') }}</template>
    </SectionMarker>
    <div class="c-lquick__grid">
      <div v-for="plate in plates" :key="plate.title" class="c-lquick__plate">
        <span class="c-lquick__texture" aria-hidden="true" />
        <h3 class="c-lquick__title">{{ plate.title }}</h3>
        <template v-for="(group, i) in plate.groups" :key="i">
          <MonoLabel v-if="group.heading" tone="faint" class="c-lquick__head">{{ group.heading }}</MonoLabel>
          <component :is="group.lines.some((l) => l.n) ? 'ol' : 'ul'" class="c-lquick__lines">
            <li v-for="line in group.lines" :key="line.key">
              <RouterLink :to="{ hash: `#${ids[line.key]}` }" class="c-lquick__line">
                <span><span v-if="line.n" class="c-lquick__n">{{ line.n }}.</span>{{ line.label }}</span>
                <CardGlyph name="arrow-right" class="c-lquick__arrow" />
              </RouterLink>
            </li>
          </component>
        </template>
      </div>
    </div>
  </section>
</template>

<style>
.c-lquick {
  margin-top: var(--space-10);
}

.c-lquick__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
  gap: var(--space-4);
}

.c-lquick__plate {
  --chamfer: 0.75rem;
  --plate: polygon(
    var(--chamfer) 0,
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
  padding: var(--space-5) var(--space-5) var(--space-4);
}

.c-lquick__plate::before,
.c-lquick__plate::after,
.c-lquick__texture {
  content: '';
  position: absolute;
  inset: 1px;
  clip-path: var(--plate);
  pointer-events: none;
}

.c-lquick__plate::before {
  inset: 0;
  z-index: -3;
  background: rgba(var(--rgb-accent-text), 0.3);
}

.c-lquick__plate::after {
  z-index: -2;
  background: var(--color-hardware);
}

.c-lquick__texture {
  z-index: -1;
  background: var(--color-ink);
  opacity: 0.07;
  mask-image: var(--learn-common), radial-gradient(closest-side, transparent 40%, #000);
  mask-size: 13.75rem, 100% 100%;
  mask-composite: intersect;
}

.c-lquick__title {
  margin: 0 0 var(--space-2);
  font-family: var(--font-display);
  font-weight: 700;
  font-size: var(--size-h3);
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.c-lquick__head {
  display: block;
  margin: var(--space-4) 0 var(--space-1);
}

.c-lquick__lines {
  margin: 0;
  padding: 0;
  list-style: none;
}

.c-lquick__line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  min-height: 2.75rem;
  border-bottom: 1px solid var(--color-line);
  color: var(--color-accent-text);
  font-weight: 500;
  line-height: 1.35;
  text-decoration: none;
}

.c-lquick__n {
  display: inline-block;
  min-width: 1.375rem;
  font-weight: 700;
  color: var(--color-ink);
}

.c-lquick__arrow {
  flex: none;
  color: var(--color-ink-faint);
  transition: color var(--dur-2) var(--ease-out), translate var(--dur-2) var(--ease-out);
}

.c-lquick__line:hover {
  color: var(--color-ink-bright);
  text-decoration: none;
}

.c-lquick__line:hover .c-lquick__arrow {
  color: var(--color-accent-text);
  translate: 0.1875rem 0;
}

.c-lquick__line:active {
  background: rgba(var(--rgb-ink), 0.06);
}

@media (prefers-reduced-motion: reduce) {
  .c-lquick__arrow {
    transition: none;
  }
}
</style>
