<script setup lang="ts">
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import CostTag from '@/components/atoms/CostTag.vue';
import ArtFracture from '@/components/molecules/ArtFracture.vue';
import LightningStrikes from '@/components/molecules/LightningStrikes.vue';
import SquadWires from '@/components/molecules/SquadWires.vue';
import { t } from '@/content';
import { SQUAD_CAST, SQUAD_PATCH } from '@/data/invaderPage';
import { FIGURE_HEIGHT_AT_960, invaderArt } from '@/data/universe';
import { vHoldIdle } from '@/directives/holdIdle';
import { pictureSources } from '@/site/links';

const k = (key: string) => t(`incursion.invader.squads.${key}`);

/* The torn edge of each banner, in its own 450 by 400 units. */
const TORN = {
  left: '415,0 391,21 390,37 418,46 415,57 401,69 425,95 389,122 410,136 429,151 429,170 408,189 432,202 426,217 440,232 425,245 426,270 394,297 396,320 431,330 446,349 426,371 443,388 431,400',
  right: '32,0 4,21 3,37 34,46 25,57 13,69 41,95 2,122 21,136 44,151 39,170 19,189 47,202 35,217 48,232 41,245 36,270 7,297 15,320 40,330 53,349 42,371 51,388 40,400',
};
/* The banner's art is cut along the same edge the line draws. */
const cutAlong = (side: 'left' | 'right') => {
  const edge = TORN[side].split(' ').map((point) => {
    const [x, y] = point.split(',').map(Number);
    return `${(x / 4.5).toFixed(1)}% ${y / 4}%`;
  });
  return `polygon(${(side === 'left' ? ['0 0', ...edge, '0 100%'] : [...edge, '100% 100%', '100% 0']).join(', ')})`;
};
const SIDES = ['left', 'right'] as const;
const SHARDS = [
  { points: '0,4 18,0 22,24', at: 'translate(650 2012) rotate(-20)' },
  { points: '0,0 14,4 6,18', at: 'translate(600 2040) rotate(40)' },
  { points: '0,6 20,0 12,16', at: 'translate(700 1650) rotate(-8)' },
];
const VIEW = '0 1630 1200 400';
const figure = invaderArt.figure;
const banner = (side: 'left' | 'right') => ({ src: invaderArt.banners[side], alt: '', artist: null });
</script>

<template>
  <section class="c-inv-squads" aria-labelledby="squads-title">
    <h2 id="squads-title" class="c-inv-squads__title"><span>{{ k('headingStart') }}</span> <span>{{ k('headingEnd') }}</span></h2>
    <p class="l-sr-only">{{ k('scene') }}</p>
    <div class="c-inv-squads__view">
      <div class="c-inv-squads__scene" aria-hidden="true">
        <ArtFracture class="c-inv-squads__fracture" name="squads" />
        <svg class="c-inv-squads__layer" :viewBox="VIEW"><SquadWires /></svg>
        <div v-if="SQUAD_PATCH" v-hold-idle class="c-inv-squads__patch">
          <div class="c-inv-squads__card">
            <ArtFrame :art="{ ...SQUAD_PATCH, alt: '' }" ratio="420 / 572" fit="contain" :sources="pictureSources(SQUAD_PATCH.src)" sizes="(max-width: 47.99em) 20vw, 10vw" />
          </div>
          <CostTag class="c-inv-squads__cost">{{ k('cost') }}</CostTag>
        </div>
        <div v-for="side in SIDES" :key="side" :class="`c-inv-squads__banner c-inv-squads__banner--${side}`">
          <div class="c-inv-squads__torn" :style="{ clipPath: cutAlong(side) }">
            <ArtFrame :art="banner(side)" ratio="auto" :sources="pictureSources(invaderArt.banners[side])" sizes="(max-width: 47.99em) 75vw, 38vw" />
          </div>
          <svg class="c-inv-squads__layer" viewBox="0 0 450 400"><polyline :points="TORN[side]" /></svg>
        </div>
        <ArtFrame
          v-for="member in SQUAD_CAST"
          :key="member.x"
          class="c-inv-squads__member"
          :style="{ '--x': member.x, '--y': member.y, '--h': member.height }"
          :art="member.character ? { ...member.character.art, alt: '' } : null"
          placeholder=""
          ratio="640 / 784"
          fit="contain"
          :sources="pictureSources(member.character?.art.src ?? null)"
          sizes="(max-width: 47.99em) 34vw, 17vw"
        />
        <svg class="c-inv-squads__layer" :viewBox="VIEW">
          <polygon v-for="shard in SHARDS" :key="shard.points" class="c-inv-squads__shard" :points="shard.points" :transform="shard.at" />
        </svg>
        <ArtFrame
          class="c-inv-squads__figure"
          :art="{ src: figure, alt: '', artist: null }"
          ratio="auto"
          fit="contain"
          :size="{ width: 960, height: FIGURE_HEIGHT_AT_960 }"
          :sources="pictureSources(figure)"
          sizes="(max-width: 47.99em) 50vw, 25vw"
        />
        <svg class="c-inv-squads__layer" :viewBox="VIEW"><LightningStrikes /></svg>
      </div>
    </div>
  </section>
</template>

<style>
/* The scene is drawn in units of a 1200-wide page, and its own top is unit 1630. */
.c-inv-squads {
  position: relative;
  max-width: 130rem;
  margin: 6.5rem auto 0;
  container-type: inline-size;
}

.c-inv-squads__title {
  --u: calc(100cqw / 1200);

  position: absolute;
  inset: 0;
  z-index: var(--z-above);
  pointer-events: none;
  font-size: clamp(2rem, 4.33cqw, 5rem);
  line-height: 1;
  text-shadow: 0 2px 4px rgba(var(--rgb-shade), 0.9), 0 0 1.375rem rgba(var(--rgb-shade), 0.95);
}

.c-inv-squads__title span {
  position: absolute;
  top: calc(20 * var(--u));
  left: calc(72 * var(--u));
  white-space: nowrap;
}

.c-inv-squads__title span + span {
  left: calc(778 * var(--u));
}

.c-inv-squads__scene {
  --u: calc(100cqw / 1200);

  position: relative;
  height: calc(400 * var(--u));
}

.c-inv-squads__scene .c-art {
  background: none;
}

.c-inv-squads__fracture {
  --x: 300;
  --y: 111;
}

.c-inv-squads__layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.c-inv-squads__banner {
  position: absolute;
  top: 0;
  left: calc(-14 * var(--u));
  width: calc(450 * var(--u));
  height: calc(400 * var(--u));
  rotate: -1.4deg;
  filter: drop-shadow(0 1.875rem 1.875rem rgba(var(--rgb-shade), 0.7));
  -webkit-mask: linear-gradient(transparent, #000 30%);
  mask: linear-gradient(transparent, #000 30%);
}

.c-inv-squads__banner--right {
  left: calc(764 * var(--u));
  rotate: 1.2deg;
}

.c-inv-squads__torn {
  position: absolute;
  inset: 0;
}

.c-inv-squads__torn::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(rgba(var(--rgb-shade), 0.15), transparent 40%, rgba(var(--rgb-shade), 0.55));
}

.c-inv-squads__torn .c-art {
  width: 100%;
  height: 100%;
}

.c-inv-squads__banner polyline,
.c-inv-squads__shard {
  fill: none;
  stroke: rgba(var(--rgb-ink), 0.55);
  stroke-width: 1.4;
}

.c-inv-squads__shard {
  fill: rgba(var(--rgb-invader-holo), 0.1);
  stroke-width: 1;
}

.c-inv-squads__member,
.c-inv-squads__figure {
  position: absolute;
  left: calc(var(--x) * var(--u));
  top: calc((var(--y) - 1630) * var(--u));
  width: calc(var(--h) * 640 / 784 * var(--u));
  height: calc(var(--h) * var(--u));
  filter: drop-shadow(0 0.875rem 1rem rgba(var(--rgb-shade), 0.8));
}

.c-inv-squads__figure {
  --x: 450;
  --y: 1672;
  --h: 367.5;

  width: calc(300 * var(--u));
}

/* The patch rides the first line, which drops 14 units half way. */
.c-inv-squads__patch {
  position: absolute;
  left: 0;
  top: 0;
  width: calc(112 * var(--u));
  animation: c-inv-squads-send var(--dur-inv-patch) linear infinite;
  animation-play-state: var(--play-idle);
}

.c-inv-squads__card {
  filter: drop-shadow(0 0 0.625rem rgba(var(--rgb-invader-wire-left), 0.55)) drop-shadow(0 0.5rem 0.625rem rgba(var(--rgb-shade), 0.7));
  animation: c-inv-squads-shake var(--dur-inv-patch) linear infinite;
  animation-play-state: var(--play-idle);
}

.c-inv-squads__cost {
  position: absolute;
  left: 50%;
  top: 0.625rem;
  translate: -50% 0;
  animation: c-inv-squads-cost var(--dur-inv-patch) ease-out infinite;
  animation-play-state: var(--play-idle);
}

@keyframes c-inv-squads-send {
  0% {
    transform: translate(calc(380 * var(--u)), calc(106 * var(--u))) translate(-50%, -50%);
  }

  18% {
    transform: translate(calc(484 * var(--u)), calc(106 * var(--u))) translate(-50%, -50%);
  }

  30% {
    transform: translate(calc(507 * var(--u)), calc(106 * var(--u))) translate(-50%, -50%);
  }

  33% {
    transform: translate(calc(502 * var(--u)), calc(106 * var(--u))) translate(-50%, -50%);
  }

  46% {
    transform: translate(calc(500 * var(--u)), calc(106 * var(--u))) translate(-50%, -50%);
  }

  58% {
    transform: translate(calc(594 * var(--u)), calc(106 * var(--u))) translate(-50%, -50%);
  }

  61% {
    transform: translate(calc(606 * var(--u)), calc(120 * var(--u))) translate(-50%, -50%);
  }

  74% {
    transform: translate(calc(706 * var(--u)), calc(120 * var(--u))) translate(-50%, -50%);
  }

  92%,
  100% {
    transform: translate(calc(820 * var(--u)), calc(120 * var(--u))) translate(-50%, -50%);
  }
}

@keyframes c-inv-squads-shake {
  0%,
  18%,
  66%,
  100% {
    transform: none;
  }

  24%,
  48% {
    transform: rotate(-2.5deg);
  }

  30%,
  42% {
    transform: rotate(2.5deg);
  }

  36% {
    transform: rotate(-1.5deg);
  }

  54% {
    transform: rotate(1.5deg);
  }
}

/* It rides the patch the whole way and swells as the Deconstructor takes hold of it. */
@keyframes c-inv-squads-cost {
  0%,
  19%,
  28%,
  100% {
    transform: none;
  }

  24% {
    transform: scale(1.15);
  }
}

/* The heading splits above and below the scene, which shows its middle 600 units. */
@media (max-width: 47.99em) {
  .c-inv-squads {
    margin-top: 4.5rem;
    padding-block: 2.5rem;
  }

  .c-inv-squads__title {
    font-size: 2.25rem;
  }

  .c-inv-squads__title span {
    top: 0;
    left: var(--gutter);
  }

  .c-inv-squads__title span + span {
    inset: auto var(--gutter) 0 auto;
  }

  .c-inv-squads__view {
    clip-path: inset(0 0 -40rem);
  }

  .c-inv-squads__scene {
    --u: calc(100cqw / 600);

    left: calc(-300 * var(--u));
    width: calc(1200 * var(--u));
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-inv-squads__patch {
    transform: translate(calc(502 * var(--u)), calc(106 * var(--u))) translate(-50%, -50%);
  }

  .c-inv-squads__patch,
  .c-inv-squads__card,
  .c-inv-squads__cost {
    animation: none;
  }
}
</style>
