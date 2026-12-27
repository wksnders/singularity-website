<script setup lang="ts">
import { computed } from 'vue';
import BrandMark from '@/components/atoms/BrandMark.vue';
import CardGlyph from '@/components/atoms/CardGlyph.vue';
import TbdValue from '@/components/atoms/TbdValue.vue';
import CardText from '@/components/molecules/CardText.vue';
import LearnTerm from '@/components/molecules/LearnTerm.vue';
import type { TermState } from '@/components/molecules/LearnTerm.vue';
import { brandById } from '@/data/universe';
import { inlineRuns } from '@/site/learnPlay';
import type { LearnBlock } from '@/site/learnPlay';

const props = defineProps<{
  text: string;
  /** Blocks added at the end of a rollover, by the id of its mark. */
  more?: Record<string, LearnBlock[]>;
}>();
defineEmits<{ term: [state: TermState] }>();

const runs = computed(() => inlineRuns(props.text));
</script>

<template>
  <span class="c-rich"
    ><span v-for="(run, r) in runs" :key="r" :class="{ 'c-rich__run': run.nowrap }"
      ><template v-for="(seg, i) in run.segments" :key="i"
        ><CardText v-if="seg.kind === 'text'" :text="seg.text" /><strong v-else-if="seg.kind === 'bold'"><CardText :text="seg.text" /></strong
        ><LearnTerm v-else-if="seg.kind === 'term'" :id="seg.id" :text="seg.text" :more="more?.[seg.id]" @change="$emit('term', $event)" /><CardGlyph
          v-else-if="seg.kind === 'glyph'"
          :name="seg.name" /><BrandMark
          v-else-if="seg.kind === 'brand'"
          class="c-rich__brand"
          :icon="brandById(seg.id)?.icon"
          :name="brandById(seg.id)?.name ?? seg.id"
          :size="20"
          :labelled="!seg.silent" /><TbdValue v-else :placeholder="seg.text" /></template></span
  ></span>
</template>

<style>
.c-rich__run {
  white-space: nowrap;
}

.c-rich__brand {
  display: inline-block;
  vertical-align: -0.25em;
}
</style>
