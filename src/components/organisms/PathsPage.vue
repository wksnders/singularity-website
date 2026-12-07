<script setup lang="ts">
import { computed, ref } from 'vue';
import CountdownSeal from '@/components/molecules/CountdownSeal.vue';
import PathsEdge from '@/components/molecules/PathsEdge.vue';
import PathsPhase from '@/components/organisms/PathsPhase.vue';
import PathsProphecy from '@/components/organisms/PathsProphecy.vue';
import PathsRoster from '@/components/organisms/PathsRoster.vue';
import PathsRules from '@/components/organisms/PathsRules.vue';
import PathsSendoff from '@/components/organisms/PathsSendoff.vue';
import PathsSetup from '@/components/organisms/PathsSetup.vue';
import PathsThreshold from '@/components/organisms/PathsThreshold.vue';
import { asset } from '@/site/links';
import { printedDeal, shuffledDeal } from '@/site/paths';
import type { SquadDeal } from '@/site/paths';

const props = defineProps<{ aiId: string; mark: string | null }>();

const markSrc = computed(() => (props.mark ? asset(props.mark) : ''));

/* One deal for the whole page: the setup's reshuffle and the phase demo share it. UI state only, never in the URL. */
const deal = ref<SquadDeal>(printedDeal());
</script>

<template>
  <div class="c-paths-page">
    <PathsThreshold />
    <PathsRoster :mark="markSrc" />
    <div class="c-paths-page__break">
      <PathsEdge />
      <CountdownSeal class="c-paths-page__seal" :mark="markSrc" :left="0.84" />
    </div>
    <PathsSetup :mark="markSrc" :deal="deal" @shuffle="deal = shuffledDeal(deal)" />
    <PathsPhase :mark="markSrc" :deal="deal" />
    <PathsRules :mark="markSrc" />
    <PathsProphecy :ai-id="aiId" :mark="markSrc" />
    <PathsSendoff :ai-id="aiId" />
  </div>
</template>

<style>
/* Raised so the seal's lower half, hanging over the setup band that follows, is not painted over by it. */
.c-paths-page__break {
  position: relative;
  z-index: var(--z-above);
}

.c-paths-page__break .c-paths-page__seal {
  --seal-size: 3.5rem;

  position: absolute;
  z-index: var(--z-raised);
  left: 50%;
  top: 50%;
  translate: -50% -50%;
}
</style>
