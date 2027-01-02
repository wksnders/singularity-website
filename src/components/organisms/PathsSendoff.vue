<script setup lang="ts">
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import RitualCircle from '@/components/molecules/RitualCircle.vue';
import TriedItLine from '@/components/molecules/TriedItLine.vue';
import { t } from '@/content';
import { game, pathsOfTerminus, rogueAIs } from '@/data/universe';
import { outbound, pictureSources, to } from '@/site/links';
import { paths } from '@/site/paths';

const wall = paths.map((p) => ({ id: p.id, art: { src: p.painting, alt: '' }, sources: pictureSources(p.painting) }));
const props = defineProps<{ aiId: string }>();

const others = rogueAIs.filter((ai) => ai.id !== props.aiId);
</script>

<template>
  <section class="c-paths-sendoff">
    <div class="c-paths-sendoff__wall" aria-hidden="true">
      <ArtFrame v-for="p in wall" :key="p.id" class="c-paths-sendoff__painting" :art="p.art" ratio="auto" :focal="{ x: 0.5, y: 0.2 }" :sources="p.sources" sizes="25vw" />
    </div>
    <RitualCircle class="c-paths-sendoff__circle" />
    <div class="l-wrap c-paths-sendoff__body">
      <h2 class="c-paths-sendoff__title">{{ t('incursion.paths.sendoff.heading') }}</h2>
      <p class="c-paths-sendoff__facts">
        <span>{{ game.incursionsPlayers }} {{ t('home.incursions.players') }}</span>
        <span>{{ t('incursion.hero.playTime', { minutes: pathsOfTerminus.minutesPerPlayer }) }}</span>
        <span>{{ t('incursion.paths.sendoff.complexity') }}</span>
      </p>
      <div class="c-paths-sendoff__ways">
        <UiButton variant="primary" :link="outbound('buy')">{{ t('chrome.buy') }}</UiButton>
        <UiButton v-for="ai in others" :key="ai.id" :to="to('incursion', { aiId: ai.id })">
          {{ t('incursion.paths.sendoff.face', { name: ai.name }) }}
        </UiButton>
      </div>
      <TriedItLine class="c-paths-sendoff__tried" />
    </div>
  </section>
</template>

<style>
.c-paths-sendoff {
  position: relative;
  overflow: hidden;
  padding-block: clamp(4rem, 10vw, 6.5rem);
  text-align: center;
}

/* One column per Path: keep in step with paths.length and the 25vw sizes hint. */
.c-paths-sendoff__wall {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  opacity: 0.55;
}

.c-paths-sendoff__wall .c-paths-sendoff__painting {
  height: 100%;
  background: none;
}

.c-paths-sendoff::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: var(--z-raised);
  background: radial-gradient(60% 80% at 50% 50%, rgba(var(--rgb-bg), 0.65), var(--color-bg) 85%);
}

.c-paths-sendoff__circle {
  position: absolute;
  z-index: var(--z-raised);
  left: 50%;
  top: 50%;
  width: min(44rem, 110vw);
  translate: -50% -50%;
}

.c-paths-sendoff__body {
  position: relative;
  z-index: var(--z-above);
  display: grid;
  justify-items: center;
  gap: var(--space-8);
}

.c-paths-sendoff__title {
  max-width: 14ch;
  font-size: clamp(2.75rem, 7vw, 5.5rem);
  line-height: 1;
  text-wrap: balance;
}

.c-paths-sendoff__facts {
  margin-top: calc(-1 * var(--space-3));
  font-size: var(--size-body-s);
  color: var(--color-ink-soft);
}

.c-paths-sendoff__facts span + span::before {
  content: '·';
  margin-inline: 0.6rem;
}

.c-paths-sendoff__ways {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-3);
}

.c-paths-sendoff__tried {
  justify-content: center;
  margin-top: calc(-1 * var(--space-3));
}
</style>
