<template>
  <div class="c-lab-wall" aria-hidden="true">
    <div class="c-lab-wall__face">
      <span class="c-lab-wall__light"></span>
      <span class="c-lab-wall__bench"></span>
      <span class="c-lab-wall__mark c-lab-wall__mark--shade"></span>
      <span class="c-lab-wall__mark c-lab-wall__mark--light"></span>
    </div>
  </div>
</template>

<style>
.c-lab-wall {
  position: absolute;
  inset: 0;
  pointer-events: none;
  -webkit-mask: linear-gradient(transparent, #000 13.75rem, #000 calc(100% - 8.75rem), transparent);
  mask: linear-gradient(transparent, #000 13.75rem, #000 calc(100% - 8.75rem), transparent);
}

/* The seams are four tiles across, 46% down. */
.c-lab-wall__face {
  position: sticky;
  top: 0;
  height: 100svh;
  min-height: 35rem;
  overflow: hidden;
  background:
    linear-gradient(90deg, rgba(var(--rgb-shade), 0.6) 1px, rgba(var(--rgb-invader-steel), 0.06) 1px 2px, transparent 2px) 25vw 0 / 25vw 100%,
    linear-gradient(transparent 46%, rgba(var(--rgb-shade), 0.6) 46% calc(46% + 1px), rgba(var(--rgb-invader-steel), 0.06) calc(46% + 1px) calc(46% + 2px), transparent calc(46% + 2px)),
    repeating-linear-gradient(0deg, rgba(var(--rgb-ink), 0.022) 0 1px, transparent 1px 3px),
    linear-gradient(110deg, transparent 22%, rgba(var(--rgb-invader-steel), 0.06) 40%, transparent 58%),
    linear-gradient(var(--color-invader-steel-top), var(--color-invader-steel) 55%, var(--color-invader-steel-foot));
}

.c-lab-wall__light {
  position: absolute;
  inset: 3.4rem 0 auto;
  height: 0.75rem;
  opacity: 0.55;
  background: var(--color-invader-glass);
  box-shadow:
    inset 0 2px 3px rgba(var(--rgb-shade), 0.8),
    0 1px 0 rgba(var(--rgb-invader-steel), 0.07);
}

.c-lab-wall__light::before {
  content: '';
  position: absolute;
  inset: 5px 0;
  background: linear-gradient(90deg, transparent 0 1%, rgba(var(--rgb-invader-holo), 0.5) 1% 11%, transparent 11% 12%, rgba(var(--rgb-invader-holo), 0.5) 12% 26%, transparent 26% 26.7%, rgba(var(--rgb-invader-holo), 0.5) 26.7% 34.3%, transparent 34.3% 35%, rgba(var(--rgb-invader-holo), 0.5) 35% 45%, transparent 45% 46%, rgba(var(--rgb-invader-holo), 0.5) 46% 62.7%, transparent 62.7% 63.7%, rgba(var(--rgb-invader-holo), 0.5) 63.7% 73%, transparent 73% 74%, rgba(var(--rgb-invader-holo), 0.5) 74% 87.3%, transparent 87.3% 88.4%, rgba(var(--rgb-invader-holo), 0.5) 88.4% 96.6%, transparent 96.6%);
  filter: drop-shadow(0 0 4px rgba(var(--rgb-invader-node), 0.8));
}

.c-lab-wall__bench {
  position: absolute;
  inset: auto 0 0;
  height: 22%;
  background:
    repeating-linear-gradient(0deg, rgba(var(--rgb-ink), 0.016) 0 1px, transparent 1px 3px),
    linear-gradient(var(--color-invader-bench), var(--color-invader-bench-foot));
  box-shadow:
    inset 0 2px 0 rgba(var(--rgb-invader-steel), 0.09),
    inset 0 3px 6px rgba(var(--rgb-shade), 0.6);
}

/* The hazard mark pressed into the steel: a dark copy down and right of a light one. */
.c-lab-wall__mark {
  position: absolute;
  right: max(0rem, 50vw - 37.5rem);
  top: 26rem;
  width: 20rem;
  aspect-ratio: 1;
  -webkit-mask: url('@/assets/masks/biohazard.svg') 0 0 / 100% 100%;
  mask: url('@/assets/masks/biohazard.svg') 0 0 / 100% 100%;
}

.c-lab-wall__mark--shade {
  background: rgba(var(--rgb-shade), 0.5);
  translate: 1px 1.5px;
}

.c-lab-wall__mark--light {
  background: rgba(var(--rgb-invader-steel), 0.08);
  translate: -1px -1px;
}

@media (max-width: 47.99em) {
  .c-lab-wall {
    -webkit-mask: linear-gradient(transparent, #000 7.5rem, #000 calc(100% - 2.5rem), transparent);
    mask: linear-gradient(transparent, #000 7.5rem, #000 calc(100% - 2.5rem), transparent);
  }

  .c-lab-wall__face {
    position: absolute;
    inset: 0;
    height: auto;
    background-size:
      50vw 100%,
      auto,
      auto,
      auto,
      auto;
    background-position:
      50vw 0,
      0 0,
      0 0,
      0 0,
      0 0;
  }

  .c-lab-wall__light {
    top: 9.4rem;
  }

  .c-lab-wall__bench {
    height: 13rem;
  }

  .c-lab-wall__mark {
    right: -0.5rem;
    top: 35rem;
    width: 14.4rem;
  }
}

/* A window too short to pin in keeps the wall's own height. */
@media (max-height: 34.99em) {
  .c-lab-wall__face {
    position: absolute;
    inset: 0;
    height: auto;
  }
}
</style>
