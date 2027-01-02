<script setup lang="ts">
/* Placeholder until the policy text is approved. Make no claims here about what data we collect or keep. */
import SecondaryHero from '@/components/organisms/SecondaryHero.vue';
import { t } from '@/content';
import { game } from '@/data/universe';
</script>

<template>
  <SecondaryHero glow="80% 60% at 30% 0%">
    <h1 class="privacy__title">{{ t('privacy.title') }}</h1>
  </SecondaryHero>

  <section class="l-band">
    <div class="l-wrap">
      <p class="l-lede">{{ t('privacy.pending') }}</p>
      <p v-if="game.supportEmail" class="l-lede privacy__contact">
        {{ t('privacy.contact') }}
        <a :href="`mailto:${game.supportEmail}`">{{ game.supportEmail }}</a>
      </p>
    </div>
  </section>
</template>

<style>
.privacy__title {
  font-size: var(--size-h2);
}

.privacy__contact {
  margin-top: var(--space-4);
}

.privacy__contact a {
  overflow-wrap: anywhere;
}
</style>
