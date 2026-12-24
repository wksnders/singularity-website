<script setup lang="ts">

import { computed } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import FactionDot from '@/components/atoms/FactionDot.vue';
import { environmentSources, to } from '@/site/links';
import type { Faction } from '@/data/types';

const props = defineProps<{
  faction: Faction;
  placeholder: string;
}>();

const sources = computed(() =>
  props.faction.environment ? environmentSources(props.faction.id) : [],
);
</script>

<template>
  <BaseLink
    :to="to('faction', { factionId: faction.id })"
    class="c-faction"
    :style="{ '--faction': faction.color, '--faction-text': faction.colorText }"
  >
    <span class="c-faction__art">
      <!-- `sizes` is wider than the tile: the 4 / 3 crop draws the painting wider than its frame. -->
      <ArtFrame
        :art="faction.environment"
        ratio="4 / 3"
        :placeholder="placeholder"
        :sources="sources"
        sizes="(min-width: 900px) 460px, (min-width: 540px) 90vw, 180vw"
      />
      <span class="c-faction__scrim" aria-hidden="true" />
    </span>
    <div class="c-faction__body">
      <h3 class="c-faction__name">
        <FactionDot :color="faction.color" :size="9" />
        {{ faction.name }}
      </h3>
      <span class="c-faction__tagline">{{ faction.tagline }}</span>
    </div>
  </BaseLink>
</template>

<style>
.c-faction {
  display: block;
  background: var(--color-surface-raised);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-l);
  overflow: hidden;
  color: var(--color-ink);
}

.c-faction:hover {
  color: var(--color-ink);
  text-decoration: none;
}

.c-faction__art {
  position: relative;
  display: block;
}

.c-faction__scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to top,
    var(--color-surface-raised) 0%,
    rgba(var(--rgb-surface-raised), 0.5) 20%,
    rgba(var(--rgb-bg), 0.16) 62%
  );
}

.c-faction__body {
  display: block;
  padding: var(--space-5);
  border-top: 0.125rem solid var(--faction);
}

.c-faction__name {
  display: flex;
  align-items: first baseline;
  gap: var(--space-2);
  font-family: var(--font-faction);
  font-size: 1.125rem;
  font-weight: 400;
}

.c-faction__tagline {
  display: block;
  margin-top: var(--space-2);
  font-size: var(--size-m);
  color: var(--color-ink-soft);
}
</style>
