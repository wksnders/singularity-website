<script setup lang="ts">
import { ref, toRef } from 'vue';
import IncursionHead from '@/components/molecules/IncursionHead.vue';
import PathsArena from '@/components/molecules/PathsArena.vue';
import PathsPlaque from '@/components/molecules/PathsPlaque.vue';
import PathsRite from '@/components/molecules/PathsRite.vue';
import PathsRoad from '@/components/molecules/PathsRoad.vue';
import RollLine from '@/components/molecules/RollLine.vue';
import { useMediaQuery } from '@/composables/useMediaQuery';
import { usePhaseDemo } from '@/composables/usePhaseDemo';
import { usePhaseWalk } from '@/composables/usePhaseWalk';
import { t } from '@/content';
import type { SquadDeal } from '@/site/paths';

const props = defineProps<{ mark: string; deal: SquadDeal }>();

const still = useMediaQuery('(prefers-reduced-motion: reduce)');
const demo = usePhaseDemo(toRef(props, 'deal'));

const section = ref<HTMLElement | null>(null);
const headingEl = ref<HTMLElement | null>(null);
const lineEl = ref<HTMLElement | null>(null);
const stageEl = ref<HTMLElement | null>(null);
const plaqueEl = ref<HTMLElement | null>(null);
const road = ref<InstanceType<typeof PathsRoad> | null>(null);

const { arrived, rollReady } = usePhaseWalk({
  section,
  parts: () => [headingEl.value, lineEl.value, stageEl.value, plaqueEl.value],
  stage: stageEl,
  line: lineEl,
  still,
  onFlow: (offset) => road.value?.flow(offset),
});

const { step, drawn, priority, order, live, playing, paused, opened, fading, readout, caption, sizers, spoken, label, restartLabel, toggle, restart } = demo;
</script>

<template>
  <section id="fight" ref="section" class="c-paths-phase" tabindex="-1" aria-labelledby="fight-title">
    <PathsRoad ref="road" />
    <PathsRite :mark="mark" :left="0.7" />
    <div class="l-wrap">
      <IncursionHead heading-id="fight-title">
        <template #heading>
          <span ref="headingEl" class="c-paths-phase__heading">
            <span>{{ t('incursion.paths.fight.headingA') }}</span>
            {{ ' ' }}
            <span>{{ t('incursion.paths.fight.headingB') }}</span>
          </span>
        </template>
        <template #line>
          <div ref="lineEl" class="c-paths-phase__line">
            <RollLine class="c-inc-head__line" :from="t('incursion.paths.fight.lineStory')" :to="t('incursion.paths.fight.linePhase')" :on="arrived && rollReady" :still="still" />
          </div>
        </template>
      </IncursionHead>

      <div ref="stageEl" class="c-paths-phase__stage">
        <PathsArena :deal="deal" :step="step" :drawn="drawn" :priority="priority" :order="order" :live="live" />
      </div>

      <div ref="plaqueEl" class="c-paths-phase__plaque">
        <PathsPlaque
          :caption="caption"
          :sizers="sizers"
          :spoken="spoken"
          :readout="readout"
          :label="label"
          :restart-label="restartLabel"
          :paused="paused"
          :playing="playing"
          :active="live"
          :opened="opened"
          :fading="fading"
          @toggle="toggle"
          @restart="restart"
        />
      </div>
    </div>
  </section>
</template>

<style>
/* isolation keeps the road canvas (z-index: -1) above this section's background. Clip sideways only, with clip (hidden would also clip vertically): the rite's seal sits half above the top edge. */
.c-paths-phase {
  position: relative;
  padding-bottom: var(--band-y);
  isolation: isolate;
  overflow-x: clip;
}

/* Each sentence is an inline-block, so the heading breaks between the two before it breaks inside either. */
.c-paths-phase__heading {
  display: block;
}

.c-paths-phase__heading > span {
  display: inline-block;
  max-width: 100%;
}
</style>
