<script setup lang="ts">
import BinaryStrip from '@/components/atoms/BinaryStrip.vue';
import AlertStack from '@/components/molecules/AlertStack.vue';

defineProps<{ mark: string | null }>();

</script>

<template>
  <div class="c-inv-alerts">
    <div class="c-inv-alerts__scene">
      <AlertStack :mark="mark" />
      <BinaryStrip class="c-inv-alerts__binary" message="resist" />
    </div>
  </div>
</template>

<style>
/* Over the foot of the squads scene's fracture. */
.c-inv-alerts {
  position: relative;
  z-index: var(--z-raised);
  max-width: 75rem;
  margin: 0 auto;
  padding-top: 2.625rem;
  container-type: inline-size;
}

.c-inv-alerts__scene {
  --u: calc(100cqw / 1200);
}

.c-inv-alerts__binary {
  --binary-cells: 5;

  margin: -1.375rem 0 0 5%;
  font-size: 0.5625rem;
}

@media (max-width: 47.99em) {
  .c-inv-alerts {
    padding: 1rem var(--gutter) 0;
  }
}
</style>
