<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import CalebrenaFlight from '@/components/molecules/CalebrenaFlight.vue';
import CalebrenaBastion from '@/components/organisms/CalebrenaBastion.vue';
import CalebrenaPhase from '@/components/organisms/CalebrenaPhase.vue';
import CalebrenaReadHand from '@/components/organisms/CalebrenaReadHand.vue';
import CalebrenaRules from '@/components/organisms/CalebrenaRules.vue';
import CalebrenaSendoff from '@/components/organisms/CalebrenaSendoff.vue';
import CalebrenaSetup from '@/components/organisms/CalebrenaSetup.vue';
import CalebrenaStory from '@/components/organisms/CalebrenaStory.vue';
import { asset } from '@/site/links';
import type { CalebrenaPhase as RulesPhase } from '@/site/calebrena';

const props = defineProps<{ aiId: string; mark: string | null }>();

const markSrc = computed(() => (props.mark ? asset(props.mark) : ''));

const players = ref(2);
const phase = ref<RulesPhase>('world-builder');

const rules = ref<InstanceType<typeof CalebrenaRules> | null>(null);

/* The calling link's own hash does the scrolling, and this opens the named phase in the rules. */
async function showRules(to: RulesPhase) {
  await nextTick();
  void rules.value?.showPhase(to);
}
</script>

<template>
  <div class="c-cal-page">
    <CalebrenaBastion v-model:players="players" @to-breaker="showRules('world-breaker')" />
    <CalebrenaFlight />
    <CalebrenaSetup :players="players" />
    <CalebrenaReadHand />
    <CalebrenaPhase :players="players" @to-rules="showRules('world-builder')" />
    <CalebrenaRules ref="rules" v-model:phase="phase" />
    <CalebrenaStory :ai-id="aiId" />
    <CalebrenaSendoff :ai-id="aiId" :mark="markSrc" />
  </div>
</template>

<style>
/* Its own stacking context, so the bands' edge cubes and wire edges stay under the nav and the dialog. */
.c-cal-page {
  position: relative;
  isolation: isolate;
}

@media (max-width: 47.99em) {
  .c-cal-page .l-wrap {
    padding-left: var(--gutter-cal-start-phone);
  }
}
</style>
