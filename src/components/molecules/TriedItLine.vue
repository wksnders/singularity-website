<script setup lang="ts">
import BaseLink from '@/components/atoms/BaseLink.vue';
import BggMark from '@/components/atoms/BggMark.vue';
import { t } from '@/content';
import { outbound } from '@/site/links';
</script>

<template>
  <p class="c-tried">
    <span>{{ t('home.tryIt.bgg.lead') }}</span>
    <BaseLink :link="outbound('boardgamegeek')" class="c-tried__link">
      <BggMark /><span>{{ t('home.tryIt.bgg.link') }} <span aria-hidden="true">→</span></span>
    </BaseLink>
  </p>
</template>

<style>
.c-tried {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 var(--space-3);
  color: var(--color-ink-muted);
}

.c-tried__link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  font-weight: 500;
}
</style>
