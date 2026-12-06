<script setup lang="ts">
import { computed } from 'vue';
import BrandMark from '@/components/atoms/BrandMark.vue';
import TbdValue from '@/components/atoms/TbdValue.vue';
import CardText from '@/components/molecules/CardText.vue';
import LearnTerm from '@/components/molecules/LearnTerm.vue';
import { brandById } from '@/data/universe';
import { inlineSegments } from '@/site/learnPlay';

const props = defineProps<{ text: string }>();

const segments = computed(() => inlineSegments(props.text));
</script>

<template>
  <template v-for="(seg, i) in segments" :key="i">
    <CardText v-if="seg.kind === 'text'" :text="seg.text" />
    <strong v-else-if="seg.kind === 'bold'"><CardText :text="seg.text" /></strong>
    <LearnTerm v-else-if="seg.kind === 'term'" :text="seg.text" />
    <BrandMark
      v-else-if="seg.kind === 'brand'"
      class="c-rich__brand"
      :icon="brandById(seg.id)?.icon"
      :name="brandById(seg.id)?.name ?? seg.id"
      :size="20"
      labelled
    />
    <TbdValue v-else :placeholder="seg.text" />
  </template>
</template>

<style>
.c-rich__brand {
  display: inline-block;
  vertical-align: -0.25em;
}
</style>
