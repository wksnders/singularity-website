<script setup lang="ts">
import { ref } from 'vue';
import aiDish from '@/assets/invader/specimen-ai.svg';
import corruptionDish from '@/assets/invader/specimen-corruption.svg';
import powerDish from '@/assets/invader/specimen-power.svg';
import webs from '@/assets/invader/specimen-webs.svg';
import DnaStrand from '@/components/atoms/DnaStrand.vue';
import SpecimenArtGrowth from '@/components/molecules/SpecimenArtGrowth.vue';
import SpecimenCard from '@/components/molecules/SpecimenCard.vue';
import { prefersReducedMotion, viewHeight } from '@/composables/useMediaQuery';
import { useScrollFrame } from '@/composables/useScrollFrame';
import { t } from '@/content';
import { SPECIMEN_GROWTHS } from '@/data/invaderPage';
import strand from '@/data/strands/specimens.json';

const k = (key: string) => t(`incursion.invader.specimens.${key}`);

/* Each dish's middle, and the top of the label centred under it, in the scene's units. */
const SPECIMENS = [
  { type: 'power', dish: powerDish, x: 250, y: 3600, turn: -8, scale: 1, labelY: 3694, damage: 1 },
  { type: 'ai', dish: aiDish, x: 700, y: 3490, turn: 14, scale: 0.78, labelY: 3567, damage: 1 },
  { type: 'corruption', dish: corruptionDish, x: 500, y: 3880, turn: 4, scale: 1.2, labelY: 3990, damage: 1 },
] as const;
const TOP = 3250;
const WIDTH = 1200;
/** The share of the window's height the scene has been read to. */
const READ_TO = 0.85;

const scene = ref<HTMLElement | null>(null);

useScrollFrame(() => [scene.value], () => {
  const el = scene.value;
  if (!el || prefersReducedMotion()) return;
  const box = el.getBoundingClientRect();
  const unit = box.width / WIDTH;
  if (unit) el.style.setProperty('--line', (TOP + (viewHeight() * READ_TO - box.top) / unit).toFixed(0));
});
</script>

<template>
  <section class="c-inv-specimens" aria-labelledby="specimens-title">
    <div class="c-inv-specimens__plate">
      <h2 id="specimens-title" class="c-inv-specimens__title">{{ k('heading') }}</h2>
      <p class="c-inv-lede">{{ k('line') }}</p>
    </div>
    <div ref="scene" class="c-inv-specimens__scene">
      <div class="c-inv-specimens__units">
        <SpecimenArtGrowth v-for="growth in SPECIMEN_GROWTHS" :key="growth.x" :class="{ 'is-wide-only': growth.wideOnly }" :art="growth.art" :x="growth.x" :y="growth.y" :size="growth.size" />
        <img class="c-inv-specimens__webs" :src="webs" alt="" loading="lazy" decoding="async" />
        <DnaStrand :data="strand" />
        <img v-for="s in SPECIMENS" :key="s.type" class="c-inv-specimens__dish" :style="{ '--x': s.x, '--y': s.y, rotate: `${s.turn}deg`, scale: s.scale }" :src="s.dish" alt="" loading="lazy" decoding="async" />
        <SpecimenCard v-for="(s, i) in SPECIMENS" :key="s.type" class="c-inv-specimens__label" :style="{ '--x': s.x, '--y': s.labelY }" :n="i + 1" :type="s.type" :damage="s.damage" />
      </div>
    </div>
  </section>
</template>

<style>
.c-inv-specimens {
  position: relative;
  max-width: 75rem;
  margin: 0.375rem auto 0;
  container-type: inline-size;
}

/* The strands start behind the plate. */
.c-inv-specimens__plate {
  --cut: 0.875rem;

  position: relative;
  z-index: var(--z-raised);
  width: min(47.25rem, 100% - 2 * var(--gutter));
  margin: 0 auto;
  padding: 1.375rem 1.75rem 1.5rem;
  text-align: center;
  background: linear-gradient(var(--color-invader-figure-ground), var(--color-invader-plaque-foot));
  box-shadow: inset 0 0 0 1px rgba(var(--rgb-invader-steel), 0.12);
  clip-path: polygon(0 0, 100% 0, 100% calc(100% - var(--cut)), calc(100% - var(--cut)) 100%, var(--cut) 100%, 0 calc(100% - var(--cut)));
}

.c-inv-specimens__title {
  font-size: clamp(2.25rem, 4vw, 2.75rem);
  line-height: 1.04;
  text-wrap: balance;
}

.c-inv-specimens__plate .c-inv-lede {
  margin-top: 0.5rem;
}

/* The scene is 1200 units wide, and its top is unit 3250 of the drawing its parts are placed in. */
.c-inv-specimens__scene {
  --u: calc(100cqw / 1200);

  position: relative;
  height: calc(810 * var(--u));
  margin-top: calc(-24 * var(--u));
}

.c-inv-specimens__units {
  position: absolute;
  inset: calc(-3250 * var(--u)) 0 auto;
}

.c-inv-specimens__webs,
.c-inv-specimens__dish {
  position: absolute;
  max-width: none;
}

.c-inv-specimens__webs {
  left: 0;
  top: calc(3180 * var(--u));
  width: calc(1200 * var(--u));
  height: calc(900 * var(--u));
  clip-path: inset(0 0 clamp(0%, calc((4080 - var(--line, 99999)) / 9 * 1%), 100%));
}

.c-inv-specimens__dish {
  left: calc((var(--x) - 100) * var(--u));
  top: calc((var(--y) - 100) * var(--u));
  width: calc(200 * var(--u));
  height: calc(200 * var(--u));
}

.c-inv-specimens__label {
  position: absolute;
  left: calc(var(--x) * var(--u));
  top: calc(var(--y) * var(--u));
  translate: -50% 0;
}

/* The middle 784 units of the scene. */
@media (max-width: 47.99em) {
  .c-inv-specimens {
    margin-top: 3rem;
  }

  .c-inv-specimens__scene {
    --u: calc(100cqw / 784);

    left: calc(-83 * var(--u));
    width: calc(1200 * var(--u));
    margin-top: calc(-10 * var(--u));
  }

  /* Half its width clear of either side of the window. */
  .c-inv-specimens__label {
    left: clamp(83 * var(--u) + 5.4rem, var(--x) * var(--u), 867 * var(--u) - 5.4rem);
    max-width: 10.8rem;
  }

  .c-inv-specimens__scene .is-wide-only {
    display: none;
  }
}
</style>
