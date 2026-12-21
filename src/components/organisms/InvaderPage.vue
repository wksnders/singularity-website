<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import InvaderAlerts from '@/components/organisms/InvaderAlerts.vue';
import InvaderContainment from '@/components/organisms/InvaderContainment.vue';
import InvaderPhases from '@/components/organisms/InvaderPhases.vue';
import InvaderRecoveredResearch from '@/components/organisms/InvaderRecoveredResearch.vue';
import InvaderRules from '@/components/organisms/InvaderRules.vue';
import InvaderSendoff from '@/components/organisms/InvaderSendoff.vue';
import InvaderSetup from '@/components/organisms/InvaderSetup.vue';
import InvaderSpecimens from '@/components/organisms/InvaderSpecimens.vue';
import InvaderSquads from '@/components/organisms/InvaderSquads.vue';
import InvaderStory from '@/components/organisms/InvaderStory.vue';
import { provideWarmArt } from '@/composables/useWarmArt';

defineProps<{ aiId: string; mark: string | null }>();

const playerCount = ref(4);
const root = ref<HTMLElement | null>(null);

provideWarmArt(computed(() => Boolean(root.value)));

/* An attribute, not a class: Vue rewrites a section's class when its own state changes. */
let io: IntersectionObserver | undefined;
onMounted(() => {
  io = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) target.toggleAttribute('data-offscreen', !isIntersecting);
    },
    { rootMargin: '25%' },
  );
  for (const section of root.value?.children ?? []) io.observe(section);
});
onBeforeUnmount(() => io?.disconnect());
</script>

<template>
  <div ref="root" class="c-inv-page">
    <InvaderContainment />
    <InvaderRecoveredResearch v-model:player-count="playerCount" />
    <InvaderSetup :player-count="playerCount" />
    <InvaderSquads />
    <InvaderAlerts :mark="mark" />
    <InvaderPhases :player-count="playerCount" />
    <InvaderSpecimens />
    <InvaderRules />
    <InvaderStory :ai-id="aiId" />
    <InvaderSendoff :ai-id="aiId" />
  </div>
</template>

<style>
/* Its own opaque layer over the hero, which sticks behind it. */
.c-inv-page {
  /* How far the research notes start up beside the last quote. */
  --inv-research-overlap: 18.75rem;

  position: relative;
  z-index: var(--z-raised);
  isolation: isolate;
  overflow-x: clip;
  background: var(--color-bg);
}

.c-inv-page > [data-offscreen] *,
.c-inv-page > [data-offscreen] *::before,
.c-inv-page > [data-offscreen] *::after {
  animation-play-state: paused !important;
}

.c-inv-title {
  font-size: clamp(2.25rem, 5vw, 3.75rem);
  line-height: 0.98;
}

.c-inv-lede {
  font-size: var(--size-body-xl);
  line-height: 1.55;
  color: var(--color-ink-muted);
}
</style>
