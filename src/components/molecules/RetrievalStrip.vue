<script setup lang="ts">
import { ref } from 'vue';
import { useChrome } from '@/composables/useChrome';
import { prefersReducedMotion } from '@/composables/useMediaQuery';
import { t } from '@/content';

const { navHidden } = useChrome();

/* One more than fills the widest strip, so the ticker can slide by a whole copy. */
const COPIES = 5;
const TICKER_PER_PX = 0.6;

const root = ref<HTMLElement | null>(null);
const fill = ref<HTMLElement | null>(null);
const pinned = ref(false);
const percent = ref<HTMLElement | null>(null);
const ticker = ref<HTMLElement | null>(null);

/** `retrieved` runs 0 to 1, and `lift` is how many px the strip has let go by. */
function show(retrieved: number, lift: number, isPinned: boolean) {
  const el = root.value;
  if (!el) return;
  const share = Math.round(retrieved * 100);
  el.style.translate = `0 ${-lift.toFixed(1)}px`;
  pinned.value = isPinned;
  if (fill.value) fill.value.style.scale = `${share / 100} 1`;
  if (percent.value) percent.value.textContent = t('incursion.invader.containment.percent', { n: share });
  const row = ticker.value;
  if (row && !prefersReducedMotion()) row.style.translate = `${-((window.scrollY * TICKER_PER_PX) % (row.scrollWidth / COPIES)).toFixed(1)}px 0`;
}

defineExpose({ root, show });
</script>

<template>
  <div ref="root" class="c-retrieval" :class="{ 'is-under-nav': !navHidden, 'is-pinned': pinned }">
    <span class="c-retrieval__glass" aria-hidden="true"></span>
    <div class="c-retrieval__box">
      <p class="c-retrieval__bar">
        <span ref="fill" class="c-retrieval__fill" aria-hidden="true"></span>
        <span>{{ t('incursion.invader.containment.retrieval') }}</span>
        <span ref="percent" class="c-retrieval__percent" aria-hidden="true"></span>
      </p>
      <div class="c-retrieval__ticker">
        <p class="l-sr-only">{{ t('incursion.invader.containment.warning') }}</p>
        <div ref="ticker" class="c-retrieval__row" aria-hidden="true">
          <span v-for="n in COPIES" :key="n" class="c-retrieval__warning">{{ t('incursion.invader.containment.warning') }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
.c-retrieval {
  position: sticky;
  top: 0;
  z-index: var(--z-top);
  padding-block: 1rem 1.6rem;
  transition: top var(--dur-3) var(--ease-out);
}

.c-retrieval.is-under-nav {
  top: var(--nav-height);
}

.c-retrieval__glass {
  position: absolute;
  inset: 0 calc(50% - 50vw);
  opacity: 0;
  pointer-events: none;
  background: linear-gradient(rgba(var(--rgb-bg), 0.55), rgba(var(--rgb-bg), 0.4) 62%, transparent);
  -webkit-backdrop-filter: blur(14px) saturate(1.15);
  backdrop-filter: blur(14px) saturate(1.15);
  -webkit-mask: linear-gradient(#000 62%, transparent);
  mask: linear-gradient(#000 62%, transparent);
  transition: opacity var(--dur-inv-pin);
}

.c-retrieval.is-pinned .c-retrieval__glass {
  opacity: 1;
}

.c-retrieval__box {
  position: relative;
  max-width: 47.5rem;
  margin: 0 auto;
}

.c-retrieval__bar {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-5);
  padding: 0.75rem 1.125rem;
  border-radius: 3px;
  overflow: hidden;
  background: rgba(var(--rgb-plate), 0.42);
  box-shadow: inset 0 0 0 1px rgba(var(--rgb-invader-holo), 0.28);
  font: 600 1.25rem / 1.3 var(--font-label);
}

.c-retrieval__bar > span:not(.c-retrieval__fill) {
  position: relative;
}

.c-retrieval__fill {
  position: absolute;
  inset: 0;
  scale: 0 1;
  transform-origin: 0 50%;
  background: linear-gradient(90deg, rgba(var(--rgb-invader-node), 0.18), rgba(var(--rgb-invader-holo), 0.34));
  box-shadow: inset -2px 0 0 var(--color-invader-holo);
}

.c-retrieval__percent {
  font-size: 1.125rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.c-retrieval__ticker {
  margin-top: 0.625rem;
  padding-block: 0.4375rem;
  overflow: hidden;
  border-block: 1px solid rgba(var(--rgb-invader-holo), 0.25);
  -webkit-mask: linear-gradient(90deg, transparent, #000 8% 92%, transparent);
  mask: linear-gradient(90deg, transparent, #000 8% 92%, transparent);
}

.c-retrieval__row {
  display: inline-flex;
  font: 600 var(--size-m) / 1.2 var(--font-label);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  white-space: nowrap;
  color: rgba(var(--rgb-invader-steel), 0.82);
  text-shadow: 0 1px 3px rgba(var(--rgb-shade), 0.85);
}

.c-retrieval__warning::after {
  content: '';
  display: inline-block;
  width: 1rem;
  height: 1rem;
  margin-inline: 1.375rem;
  vertical-align: -0.125rem;
  background: currentColor;
  -webkit-mask: url('@/assets/masks/biohazard.svg') 0 0 / 100% 100%;
  mask: url('@/assets/masks/biohazard.svg') 0 0 / 100% 100%;
}

/* Nothing pins in a window this short. */
@media (max-height: 34.99em) {
  .c-retrieval {
    position: relative;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-retrieval,
  .c-retrieval__glass {
    transition: none;
  }
}

@media (forced-colors: active) {
  .c-retrieval__fill {
    forced-color-adjust: none;
    background: Highlight;
    opacity: 0.5;
  }
}
</style>
