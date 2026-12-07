<script setup lang="ts">
import { RouterLink } from 'vue-router';
import CardGlyph from '@/components/atoms/CardGlyph.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import { t } from '@/content';
import { TURN_PHASES } from '@/site/learnPlay';
import type { TurnPhase } from '@/site/learnPlay';

defineProps<{
  current: TurnPhase | null;
  /** Each phase's first step id. When given, the phases are links that glide to it. */
  links?: Record<TurnPhase, string>;
}>();
</script>

<template>
  <component :is="links ? 'nav' : 'div'" class="c-ltrack" :aria-label="links ? t('learnPlay.phases.label') : undefined">
    <template v-for="(phase, i) in TURN_PHASES" :key="phase">
      <component
        :is="links ? RouterLink : 'span'"
        :to="links ? { hash: `#${links[phase]}` } : undefined"
        class="c-ltrack__phase"
        :class="{ 'is-on': phase === current }"
        :aria-current="links && phase === current ? 'step' : undefined"
      >
        <MonoLabel as="span" size="xs" tone="faint">{{ i + 1 }}</MonoLabel>
        {{ t(`learnPlay.phases.${phase}`) }}
      </component>
      <CardGlyph v-if="i < TURN_PHASES.length - 1" name="arrow-right" class="c-ltrack__arrow" />
    </template>
  </component>
</template>

<style>
.c-ltrack {
  --chamfer: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-3);
  border: 1px solid rgba(var(--rgb-accent-text), 0.38);
  background: var(--color-hardware);
  clip-path: polygon(var(--chamfer) 0, 100% 0, 100% calc(100% - var(--chamfer)), calc(100% - var(--chamfer)) 100%, 0 100%, 0 var(--chamfer));
}

.c-ltrack__phase {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.25rem 0.5rem;
  color: var(--color-ink-soft);
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 0.875rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  white-space: nowrap;
  text-decoration: none;
}

a.c-ltrack__phase {
  min-height: 2.75rem;
}

a.c-ltrack__phase:not(.is-on):hover {
  color: var(--color-ink-bright);
  text-decoration: none;
}

.c-ltrack__phase.is-on {
  background: var(--color-accent);
  color: var(--color-on-accent);
  box-shadow: var(--glow-accent);
}

.c-ltrack__phase.is-on .c-mono {
  color: inherit;
}

.c-ltrack__arrow {
  flex: none;
  color: var(--color-ink-faint);
}
</style>
