<script setup lang="ts">
/* The rules every Incursion shares, each beside the piece of the game it is about. */
import { computed } from 'vue';
import { t } from '@/content';
import { cardFace } from '@/data/programs';
import { bossCardFace, calebrenaTableArt, invaderArt } from '@/data/universe';
import { asset, pictureSources } from '@/site/links';
import { roundBosses } from '@/site/roundArt';
import type { RoundBoss } from '@/site/roundRing';

const props = defineProps<{ boss: RoundBoss }>();

/* Amulet of Kill Process, a card that cancels programs. */
const BLOCKER = cardFace('SC-170P-EN') ?? '/box-core/card-back-480.webp';
const BATTERY = '/tokens/battery-chit-240.webp';
const ATTACKERS: Record<RoundBoss, string[]> = {
  'paths-of-terminus': [bossCardFace('TI-005X-EN', 480), bossCardFace('TI-006X-EN', 480)],
  calebrena: [bossCardFace('TI-007X-EN', 480)],
  invader: [invaderArt.cards.invader],
};

const rules = computed(() => [
  { id: 'phase', art: ATTACKERS[props.boss] },
  { id: 'block', art: [BLOCKER] },
  { id: 'battery', art: [BATTERY] },
  { id: 'difficulty', art: [calebrenaTableArt.architechBack, roundBosses[props.boss].mutationBack] },
]);
</script>

<template>
  <div class="c-round-rules" :class="`c-round-rules--${boss}`">
    <h3 class="c-round-rules__title">{{ t('incursions.round.rules.title') }}</h3>
    <ul class="c-round-rules__rows">
      <li v-for="rule in rules" :key="rule.id" class="c-round-rules__row">
        <span class="c-round-rules__art" :class="`c-round-rules__art--${rule.id}`" aria-hidden="true" @dragstart.prevent>
          <picture v-for="src in rule.art" :key="src">
            <source v-for="source in pictureSources(src)" :key="source.type" :type="source.type" :srcset="source.srcset" sizes="110px" />
            <img :src="asset(src)" alt="" loading="lazy" decoding="async" />
          </picture>
        </span>
        <div>
          <h4 class="c-round-rules__name">{{ t(`incursions.round.rules.${rule.id}.title`) }}</h4>
          <p class="c-round-rules__body">{{ t(`incursions.round.rules.${rule.id}.body`) }}</p>
        </div>
      </li>
    </ul>
  </div>
</template>

<style>
.c-round-rules {
  --tint: var(--rgb-round-paths);
  --card: 6.25rem;
}

.c-round-rules--calebrena {
  --tint: var(--rgb-round-calebrena);
}

.c-round-rules--invader {
  --tint: var(--rgb-round-invader);
}

.c-round-rules__title {
  font-family: var(--font-display);
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1.2;
  text-align: center;
}

.c-round-rules__rows {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-6);
  margin-top: var(--space-5);
  padding: 0;
  list-style: none;
}

.c-round-rules__row {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  text-align: center;
}

.c-round-rules__art {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: calc(var(--card) * 1.5);
}

.c-round-rules__art picture {
  flex: none;
  width: var(--card);
}

.c-round-rules__art img {
  display: block;
  width: 100%;
  aspect-ratio: var(--ratio-card);
  object-fit: cover;
  border-radius: 5% / 3.6%;
  box-shadow: 0 0.3rem 0.8rem rgba(var(--rgb-shade), 0.65);
}

/* Two cards, fanned. */
.c-round-rules__art picture:first-child:not(:last-child) {
  margin-right: calc(var(--card) * -0.3);
  rotate: -6deg;
}

.c-round-rules__art picture:last-child:not(:first-child) {
  rotate: 6deg;
}

.c-round-rules__art--phase img {
  box-shadow:
    0 0 0 2px rgb(var(--tint)),
    0 0 1.6rem rgba(var(--tint), 0.7);
}

.c-round-rules__art--battery img {
  aspect-ratio: auto;
  border-radius: 0;
  box-shadow: none;
  filter: drop-shadow(0 0.3rem 0.5rem rgba(var(--rgb-shade), 0.7));
}

/* Crossed out of the game. */
.c-round-rules__art--block img {
  filter: grayscale(1) brightness(0.55);
}

.c-round-rules__art--block::before,
.c-round-rules__art--block::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 1;
  width: calc(var(--card) * 1.25);
  height: 0.4rem;
  border-radius: 1rem;
  translate: -50% -50%;
  rotate: 52deg;
  background: var(--color-threat-text);
  box-shadow: 0 0 1rem var(--color-threat);
}

.c-round-rules__art--block::after {
  rotate: -52deg;
}

.c-round-rules__name {
  font-family: var(--font-display);
  font-size: var(--size-h3);
  font-weight: 700;
  line-height: 1.2;
  text-wrap: balance;
}

.c-round-rules__body {
  margin-top: 0.3rem;
  line-height: 1.45;
  color: var(--color-ink-muted);
  text-wrap: balance;
}

/* Each picture beside its words. */
@media (max-width: 47.99em) {
  .c-round-rules {
    --card: 4rem;
  }

  .c-round-rules__title {
    font-size: 1.5rem;
  }

  .c-round-rules__rows {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-4);
  }

  .c-round-rules__row {
    flex-direction: row;
    align-items: center;
    text-align: left;
  }

  .c-round-rules__art {
    flex: none;
    width: calc(var(--card) * 1.85);
  }
}

@media (forced-colors: active) {
  .c-round-rules__art {
    forced-color-adjust: none;
  }
}
</style>
