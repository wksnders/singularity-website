<script setup lang="ts">
import { ref } from 'vue';
import { useModal } from '@/composables/useModal';
import { t } from '@/content';
import type { ArtSource } from '@/data/types';

const props = defineProps<{ open: boolean; src: string; sources: ArtSource[]; alt: string }>();
const emit = defineEmits<{ close: [] }>();

const closeButton = ref<HTMLButtonElement | null>(null);

const { dialog } = useModal({
  open: () => props.open,
  close: () => emit('close'),
  initialFocus: () => closeButton.value,
});
</script>

<template>
  <Teleport to="body">
    <div v-if="open" ref="dialog" class="c-cal-card" role="dialog" aria-modal="true" :aria-label="t('incursion.calebrena.bastion.dialogLabel')" @click.self="emit('close')">
      <figure class="c-cal-card__figure">
        <picture>
          <source v-for="source in sources" :key="source.type" :type="source.type" :srcset="source.srcset" sizes="min(30rem, 86vw)" />
          <img :src="src" :alt="alt" width="480" height="670" />
        </picture>
        <button ref="closeButton" type="button" class="c-cal-card__close" :aria-label="t('cardZoom.close')" @click="emit('close')">
          <span aria-hidden="true">&times;</span>
        </button>
      </figure>
    </div>
  </Teleport>
</template>

<style>
.c-cal-card {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  display: grid;
  place-items: center;
  padding: var(--space-6);
  background: rgba(var(--rgb-bg), 0.82);
  backdrop-filter: blur(6px);
}

.c-cal-card__figure {
  position: relative;
  margin: 0;
}

.c-cal-card__figure img {
  display: block;
  width: min(30rem, 86vw, calc(86svh * 63 / 88));
  height: auto;
  border-radius: 4.5% / 3.2%;
  box-shadow:
    0 2rem 5rem rgba(var(--rgb-shade), 0.8),
    0 0 4rem rgba(var(--rgb-threat), 0.45);
  animation: c-cal-card-in var(--dur-2) var(--ease-out);
}

@keyframes c-cal-card-in {
  from {
    opacity: 0;
    scale: 0.94;
  }
}

.c-cal-card__close {
  position: absolute;
  top: -1rem;
  right: -1rem;
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border: 0;
  border-radius: 50%;
  background: var(--color-ink);
  color: var(--color-bg);
  font-size: 1.4rem;
  line-height: 1;
  box-shadow: 0 0.4rem 1rem rgba(var(--rgb-shade), 0.6);
  cursor: pointer;
}

@media (prefers-reduced-motion: reduce) {
  .c-cal-card__figure img {
    animation: none;
  }
}
</style>
