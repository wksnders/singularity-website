<script setup lang="ts">
import BinaryStrip from '@/components/atoms/BinaryStrip.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import FractureBand from '@/components/molecules/FractureBand.vue';
import TriedItLine from '@/components/molecules/TriedItLine.vue';
import { t } from '@/content';
import { game, invader, rogueAIs } from '@/data/universe';
import { outbound, to } from '@/site/links';

const props = defineProps<{ aiId: string }>();

const k = (key: string, vars?: Record<string, string>) => t(`incursion.invader.sendoff.${key}`, vars);

const others = rogueAIs.filter((ai) => ai.id !== props.aiId);
const facts = [k('players', { players: game.incursionsPlayers }), t('incursion.hero.playTime', { minutes: invader.minutesPerPlayer }), k('complexity')];
</script>

<template>
  <section id="sendoff" class="c-inv-sendoff" tabindex="-1" aria-labelledby="sendoff-title">
    <div class="c-inv-sendoff__scene">
      <FractureBand name="sendoff" class="c-inv-sendoff__fracture" />
      <div class="c-inv-sendoff__text">
        <h2 id="sendoff-title" class="c-inv-sendoff__title">{{ k('heading') }}</h2>
        <ul class="c-inv-sendoff__facts">
          <li v-for="fact in facts" :key="fact">{{ fact }}</li>
        </ul>
        <div class="c-inv-sendoff__ways">
          <UiButton variant="primary" :link="outbound('buy')">{{ t('chrome.buy') }}</UiButton>
          <UiButton v-for="ai in others" :key="ai.id" :to="to('incursion', { aiId: ai.id })">{{ k(`face.${ai.id}`) }}</UiButton>
        </div>
        <TriedItLine class="c-inv-sendoff__tried" />
        <BinaryStrip class="c-inv-sendoff__binary" message="one" />
      </div>
    </div>
  </section>
</template>

<style>
.c-inv-sendoff {
  position: relative;
  max-width: 130rem;
  margin: 0 auto;
  padding-top: 4rem;
  container-type: inline-size;
}

/* The fracture starts 180 units above the words and ends below them. */
.c-inv-sendoff__scene {
  --u: calc(100cqw / 1200);

  position: relative;
  min-height: calc(460 * var(--u));
}

.c-inv-sendoff__fracture {
  --x: 660;
  --y: -180;
  --zoom: 2.15;
  --band-x: 10;
  --band-y: -50;
  --band: 412;
}

.c-inv-sendoff__text {
  position: relative;
  width: min(37.5rem, 47cqw);
  margin-left: max(6cqw, 50cqw - 33rem);
}

.c-inv-sendoff__title {
  font-size: clamp(2.75rem, 6cqw, 4.5rem);
  line-height: 0.98;
}

.c-inv-sendoff__facts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.375rem;
  margin: 1.5rem 0 0;
  padding: 0;
  list-style: none;
  color: rgba(var(--rgb-ink), 0.62);
}

.c-inv-sendoff__ways {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 0.875rem;
  margin-top: 2.5rem;
}

.c-inv-sendoff__tried {
  margin-top: var(--space-5);
}

.c-inv-sendoff__binary {
  --binary-cells: 5;

  margin: 1.875rem -0.75rem 0;
}

@media (max-width: 47.99em) {
  .c-inv-sendoff {
    padding: 1.875rem 0 7rem;
  }

  .c-inv-sendoff__scene {
    min-height: 0;
  }

  .c-inv-sendoff__text {
    width: auto;
    margin: 1.375rem var(--gutter) 0;
  }

  .c-inv-sendoff__title {
    font-size: 4.25rem;
  }

  .c-inv-sendoff__ways {
    gap: 0.625rem;
  }
}
</style>
