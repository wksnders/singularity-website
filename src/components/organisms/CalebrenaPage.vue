<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import CalebrenaFlight from '@/components/molecules/CalebrenaFlight.vue';
import CalebrenaPlaceholder from '@/components/molecules/CalebrenaPlaceholder.vue';
import CalebrenaBastion from '@/components/organisms/CalebrenaBastion.vue';
import CalebrenaReadHand from '@/components/organisms/CalebrenaReadHand.vue';
import CalebrenaRules from '@/components/organisms/CalebrenaRules.vue';
import CalebrenaSendoff from '@/components/organisms/CalebrenaSendoff.vue';
import CalebrenaSetup from '@/components/organisms/CalebrenaSetup.vue';
import CalebrenaStory from '@/components/organisms/CalebrenaStory.vue';
import { asset } from '@/site/links';
import type { CalebrenaPhase } from '@/site/calebrena';

const props = defineProps<{ aiId: string; mark: string | null }>();

const markSrc = computed(() => (props.mark ? asset(props.mark) : ''));

/* One count for the page: the bastion sets it, and setup reads it. */
const players = ref(2);
const phase = ref<CalebrenaPhase>('world-builder');

const rules = ref<InstanceType<typeof CalebrenaRules> | null>(null);

async function toBreaker() {
  await nextTick();
  void rules.value?.showPhase('world-breaker');
}
</script>

<template>
  <div class="c-cal-page">
    <CalebrenaBastion v-model:players="players" @to-breaker="toBreaker" />
    <CalebrenaFlight />
    <CalebrenaSetup :players="players" />
    <CalebrenaReadHand />
    <CalebrenaPlaceholder id="phase" copy="phase" ground="plain" :edge-seed="2" />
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
</style>
