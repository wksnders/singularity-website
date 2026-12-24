<script setup lang="ts"> 
import BaseLink from '@/components/atoms/BaseLink.vue';
import CardGlyph from '@/components/atoms/CardGlyph.vue';
import { outbound } from '@/site/links';
import { tokenGlyph } from '@/site/glyphs';
import type { RuleSeg } from '@/site/rules';

defineProps<{
  segs: RuleSeg[];
  /** Words and glyphs only, for text that is itself inside a link. */
  plain?: boolean;
}>();
defineEmits<{ card: [id: string] }>();
</script>

<template>
  <template v-for="seg in segs" :key="seg.key">
    <a v-if="!plain && seg.kind === 'ref'" class="c-rt__ref" :href="`#${seg.target}`">
      <component :is="seg.hit ? 'mark' : 'span'">{{ seg.text }}</component>
    </a>
    <BaseLink v-else-if="!plain && seg.kind === 'guide'" class="c-rt__ref" :link="outbound('rulebook')">
      <component :is="seg.hit ? 'mark' : 'span'">{{ seg.text }}</component>
    </BaseLink>
    <button
      v-else-if="!plain && seg.kind === 'card'"
      type="button"
      class="c-rt__card"
      @click="$emit('card', seg.target as string)"
    >
      <component :is="seg.hit ? 'mark' : 'span'">{{ seg.text }}</component>
    </button>
    <span v-else-if="seg.kind === 'token' && seg.word" class="c-rt__tok">
      <component :is="seg.target && !plain ? 'a' : 'span'" :href="seg.target && !plain ? `#${seg.target}` : undefined">
        <CardGlyph v-if="tokenGlyph[seg.text]" :name="tokenGlyph[seg.text]" />
        <span v-else aria-hidden="true">{{ seg.text }}</span>
        <span class="l-sr-only">{{ seg.word }}</span>
      </component>
    </span>
    <component v-else :is="seg.hit ? 'mark' : 'span'">{{ seg.text }}</component>
  </template>
</template>

<style>
.c-rt__ref {
  color: var(--color-accent-text);
  text-decoration: underline;
  text-decoration-color: rgba(var(--rgb-accent), 0.35);
  text-underline-offset: 0.1875rem;
}

.c-rt__ref:hover {
  color: var(--color-ink-bright);
}

.c-rt__tok {
  font-family: var(--font-label);
  font-weight: 500;
  font-size: 0.9em;
}
 
.c-rt__card {
  padding: 0;
  border: 0;
  border-bottom: 1px dashed var(--color-line-dashed);
  background: none;
  color: var(--color-ink);
  font: inherit;
  cursor: pointer;
}

.c-rt__card:hover {
  border-bottom-color: var(--color-accent);
  color: var(--color-ink-bright);
}

.c-rt__card::after {
  content: ' ⌄';
  font-family: var(--font-label);
  font-weight: 500;
  font-size: 0.8em;
  color: var(--color-ink-faint);
}

mark {
  background: var(--color-accent-wash);
  color: var(--color-ink);
  border-radius: var(--radius-s);
  padding-inline: 0.125rem;
}
</style>
