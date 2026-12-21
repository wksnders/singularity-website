<script setup lang="ts">
import CardImage from '@/components/atoms/CardImage.vue';

defineProps<{ cards: { src: string | null; caption: string }[]; label: string }>();
</script>

<template>
  <ul class="c-tray" :class="{ 'c-tray--many': cards.length > 3, 'c-tray--few': cards.length < 3 }" :aria-label="label">
    <li v-for="card in cards" :key="card.caption" class="c-tray__card">
      <CardImage :art="{ src: card.src, alt: '' }" placeholder="" sizes="168px" />
      <span>{{ card.caption }}</span>
    </li>
  </ul>
</template>

<style>
.c-tray {
  --card: 9.375rem;

  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(0, var(--card)));
  gap: 0.875rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.c-tray--few {
  --card: 10.5rem;
}

.c-tray--many {
  --card: 7.375rem;
}

.c-tray__card {
  display: grid;
  align-content: start;
  gap: 0.5rem;
  font-size: var(--size-m);
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
  color: var(--color-ink-muted);
  animation: c-tray-in var(--dur-inv-settle) ease-out both;
}

.c-tray__card .c-art {
  box-shadow:
    0 0 0 1px rgba(var(--rgb-ink), 0.18),
    0 0.6rem 1.5rem rgba(var(--rgb-shade), 0.6);
}

@keyframes c-tray-in {
  from {
    opacity: 0;
    translate: 0 0.5rem;
  }
}

@media (max-width: 47.99em) {
  .c-tray {
    grid-template-columns: repeat(auto-fit, minmax(0, min(var(--card), 45%)));
  }

  .c-tray--many {
    grid-template-columns: repeat(4, minmax(0, var(--card)));
    gap: 0.5rem;
  }

  .c-tray__card {
    font-size: var(--size-s);
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-tray__card {
    animation: none;
  }
}
</style>
