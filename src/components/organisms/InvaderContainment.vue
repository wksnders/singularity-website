<script setup lang="ts">
import { ref } from 'vue';
import HazardBeacon from '@/components/atoms/HazardBeacon.vue';
import HoloProjector from '@/components/molecules/HoloProjector.vue';
import LabWall from '@/components/molecules/LabWall.vue';
import QuoteDecipher from '@/components/molecules/QuoteDecipher.vue';
import RetrievalStrip from '@/components/molecules/RetrievalStrip.vue';
import { UNDER_48EM, useMediaQuery, viewHeight } from '@/composables/useMediaQuery';
import { useScrollFrame } from '@/composables/useScrollFrame';
import { t } from '@/content';
import { CONTAINMENT_QUOTES } from '@/data/invaderPage';
import { quoteAt } from '@/site/invaderScroll';

const k = (key: string) => t(`incursion.invader.containment.${key}`);

const phone = useMediaQuery(UNDER_48EM);

const root = ref<HTMLElement | null>(null);
const heading = ref<HTMLElement | null>(null);
const quotes = ref<InstanceType<typeof QuoteDecipher>[]>([]);
const projector = ref<InstanceType<typeof HoloProjector> | null>(null);
const strip = ref<InstanceType<typeof RetrievalStrip> | null>(null);
const near = ref(0);

/* The bar's share that the quotes fill; the rest fills over this many px after the last. */
const QUOTES_SHARE = 0.9;
const LAST_STRETCH = 260;
/** Px of scroll over which the page's leading edge fades in, so at rest it leaves the hero's words clear. */
const EDGE_OVER = 240;

useScrollFrame(() => [root.value], () => {
  root.value?.style.setProperty('--edge', Math.min(1, window.scrollY / EDGE_OVER).toFixed(3));
  const vh = viewHeight();
  const eye = vh / 2;
  const middles = quotes.value.map((quote) => {
    const box = quote.root?.getBoundingClientRect();
    return box ? (box.top + box.bottom) / 2 : 0;
  });
  const last = middles.length - 1;
  const at = quoteAt(middles, eye);
  near.value = Math.round(at);
  quotes.value.forEach((quote, i) => quote.follow(middles[i], vh));
  projector.value?.show(at, middles[near.value]);
  const past = Math.max(0, eye - middles[last]);
  const headingFoot = heading.value?.getBoundingClientRect().bottom ?? 0;
  const stripTop = strip.value?.root?.getBoundingClientRect().top ?? 0;
  strip.value?.show((at / last) * QUOTES_SHARE + Math.min(1, past / LAST_STRETCH) * (1 - QUOTES_SHARE), past, headingFoot <= stripTop);
});
</script>

<template>
  <section ref="root" class="c-inv-contain" aria-labelledby="containment-title">
    <LabWall />
    <div class="c-inv-contain__wrap">
      <header class="c-inv-contain__head">
        <h2 id="containment-title" ref="heading" class="c-inv-contain__title">{{ k('heading') }}</h2>
        <HazardBeacon />
      </header>
      <p v-if="phone" class="c-inv-contain__intro">{{ k('introPhone') }}</p>
      <RetrievalStrip v-else ref="strip" />

      <div class="c-inv-contain__stage">
        <div class="c-inv-contain__projector">
          <HoloProjector ref="projector" class="c-inv-contain__holo" :phone="phone" />
        </div>
        <div class="c-inv-contain__quotes">
          <QuoteDecipher
            v-for="(quote, i) in CONTAINMENT_QUOTES"
            :key="quote.key"
            ref="quotes"
            class="c-inv-contain__quote"
            :class="{ 'is-on': i === near }"
            :text="k(`quotes.${quote.key}.text`)"
            :by="k(`quotes.${quote.key}.by`)"
            :back="i % 2 === 1"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<style>
.c-inv-contain {
  position: relative;
  background: var(--color-bg);
}

.c-inv-contain::before {
  content: '';
  position: absolute;
  inset: auto 0 100%;
  height: 16.25rem;
  opacity: var(--edge, 0);
  pointer-events: none;
  background: linear-gradient(transparent, rgba(var(--rgb-bg), 0.14) 28%, rgba(var(--rgb-bg), 0.5) 56%, rgba(var(--rgb-bg), 0.86) 84%, var(--color-bg));
}

.c-inv-contain__wrap {
  position: relative;
  max-width: 75rem;
  margin: 0 auto;
}

.c-inv-contain__head {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1.875rem;
  padding: 7.5rem var(--gutter) 0.625rem;
}

.c-inv-contain__title {
  font-size: clamp(3.75rem, 9.33vw, 7rem);
  line-height: 0.92;
  text-align: center;
}

.c-inv-contain__stage {
  position: relative;
  display: grid;
  grid-template-columns: 3fr 2fr;
}

.c-inv-contain__projector {
  container-type: inline-size;
}

/* The stage fits the window's height under the strip, and centres in what is left. */
.c-inv-contain__holo {
  --strip: 7.75rem;
  --u: min(100cqw / 720, (100svh - var(--strip)) / 880);

  position: sticky;
  top: calc(var(--strip) + (100svh - var(--strip) - 880 * var(--u)) / 2);
}

.c-inv-contain__quotes {
  position: relative;
  padding: 0 2.5rem var(--inv-research-overlap) 1.875rem;
}

.c-inv-contain__quote {
  --inv-quote-size: clamp(1.375rem, 2.83vw, 2.125rem);

  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 18.75rem;
  opacity: 0.32;
  transition: opacity var(--dur-2);
}

.c-inv-contain__quote:first-child {
  justify-content: flex-start;
  padding-top: 2.125rem;
}

.c-inv-contain__quote.is-on {
  opacity: 1;
}

@media (max-width: 47.99em) {
  .c-inv-contain__head {
    justify-content: flex-start;
    gap: 1rem;
    padding-top: 2.25rem;
  }

  .c-inv-contain__title {
    font-size: 1.9375rem;
    line-height: 1.05;
  }

  .c-inv-contain__intro {
    padding-inline: var(--gutter);
    line-height: 1.45;
    color: var(--color-ink-muted);
  }

  /* The stage's first 160 units are the heading's, above this box. */
  .c-inv-contain__stage {
    --u: calc(100cqw / 390);

    display: block;
    container-type: inline-size;
    padding-bottom: 6rem;
  }

  .c-inv-contain__projector {
    position: absolute;
    inset: 0;
    container-type: normal;
  }

  .c-inv-contain__holo {
    --u: calc(100cqw / 390);

    position: absolute;
    top: calc(-160 * var(--u));
  }

  .c-inv-contain__quotes {
    margin-left: calc(206 * var(--u));
    padding: calc(264 * var(--u)) 1rem 0 0;
  }

  .c-inv-contain__quote {
    --inv-quote-size: var(--size-body-s);
    --inv-quote-by-size: var(--size-label-xs);

    justify-content: flex-start;
    min-height: calc(170 * var(--u));
    padding-bottom: 1rem;
  }

  .c-inv-contain__quote:first-child {
    padding-top: 0;
  }
}

/* Nothing pins in a window this short. */
@media (min-width: 48em) and (max-height: 34.99em) {
  .c-inv-contain__holo {
    --u: calc(100cqw / 720);

    position: relative;
    top: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-inv-contain__quote {
    transition: none;
  }
}
</style>
