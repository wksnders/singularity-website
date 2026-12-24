<script setup lang="ts">
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import { t } from '@/content';
import { factions } from '@/data/universe';
import { environmentSources, to } from '@/site/links';

const count = factions.length;
/* From 960px each slice crops a painting scaled to the band's full height, which is wider than the slice; keep in step with --band-h. */
const sizes = '(min-width: 960px) 1950px, 100vw';
</script>

<template>
  <section class="c-factions" aria-labelledby="factions-title">
    <div class="c-factions__head">
      <div class="c-factions__tab">
        <MonoLabel tone="accent">{{ t('home.factions.kicker') }}</MonoLabel>
        <h2 id="factions-title" class="c-factions__title">{{ t('home.factions.title') }}</h2>
      </div>
    </div>

    <ul class="c-factions__list" role="list">
      <li
        v-for="(faction, i) in factions"
        :key="faction.id"
        role="listitem"
        class="c-factions__item"
        :style="{
          '--faction': faction.color,
          '--faction-text': faction.colorText,
          '--faction-glow-strong': `${faction.color}80`,
          '--i': i,
          '--n': count,
        }"
      >
        <BaseLink :to="to('faction', { factionId: faction.id })" class="c-factions__slice">
          <span class="c-factions__art" aria-hidden="true">
            <ArtFrame
              :art="faction.environment"
              ratio="auto"
              placeholder=""
              :sources="faction.environment ? environmentSources(faction.id) : []"
              :sizes="sizes"
            />
            <span class="c-factions__glow" aria-hidden="true"></span>
          </span>
          <span class="c-factions__text">
            <h3 class="c-factions__name">
              <span>{{ faction.name }}</span>
              <svg class="c-factions__arrow" viewBox="0 0 26 20" fill="none" aria-hidden="true">
                <path d="M1 10h22M15 2l8 8-8 8" stroke="currentColor" stroke-width="2.8" />
              </svg>
            </h3>
            <span class="c-factions__tag"><span class="c-factions__tag-line">{{ faction.tagline }}</span></span>
          </span>
        </BaseLink>
      </li>
    </ul>

    <!-- IncursionsBand tucks its ground under this foot: its margin-top and padding-top are measured against the foot's height and padding. -->
    <div class="c-factions__foot">
      <div class="c-factions__rail">
        <span class="c-factions__rail-line" aria-hidden="true"></span>
        <span class="c-factions__rail-plate" aria-hidden="true"></span>
        <span class="c-factions__rail-step" aria-hidden="true"></span>
        <span class="c-factions__rail-lit" aria-hidden="true"></span>
        <BaseLink :to="to('universe')" class="c-factions__more">
          {{ t('home.factions.link') }} <span aria-hidden="true">→</span>
        </BaseLink>
      </div>
    </div>
  </section>
</template>

<style>

/* Transparent and above the next band, so IncursionsBand's ground shows under the rail's slanted foot. */
.c-factions {
  container-type: inline-size;
  position: relative;
  z-index: var(--z-raised);
  overflow: hidden;
}

.c-factions__head {
  padding: clamp(3rem, 9vw, 4rem) var(--gutter) 1.25rem;
}

.c-factions__title {
  margin-top: var(--space-3);
  font-size: var(--size-h2);
  line-height: 1;
  text-wrap: balance;
}

.c-factions__list {
  display: flex;
  flex-direction: column;
  padding-top: 1.25rem;
}

.c-factions__item {
  margin-top: -1.25rem;
}

/* The slice's own background is the faction colour; the art is inset over it, so the 0.25rem left uncovered is the lit edge. */
.c-factions__slice {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: flex-end;
  min-height: 10.625rem;
  padding: 2.75rem 3rem 2.125rem var(--gutter);
  overflow: hidden;
  clip-path: polygon(0 0, 100% 1.25rem, 100% 100%, 0 calc(100% - 1.25rem));
  background: var(--faction);
  color: var(--color-ink);
  text-decoration: none;
}

.c-factions__slice:hover {
  color: var(--color-ink);
  text-decoration: none;
}

/* clip-path cuts off an outer focus ring, so focus is drawn inside the shape. */
.c-factions__slice:focus-visible {
  outline: none;
  box-shadow: none;
}

.c-factions__slice:focus-visible .c-factions__text {
  outline: 0.125rem solid var(--color-accent);
  outline-offset: 0.375rem;
  border-radius: 0.125rem;
}

.c-factions__art {
  position: absolute;
  inset: 0;
  overflow: hidden;
  clip-path: polygon(0 0.25rem, 100% 1.5rem, 100% 100%, 0 100%);
  background: var(--color-bg);
}

.c-factions__art > .c-art {
  position: absolute;
  inset: 0;
  height: 100%;
}

.c-factions__glow {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    to right,
    rgba(var(--rgb-bg), 0.9) 0%,
    rgba(var(--rgb-bg), 0.72) 58%,
    rgba(var(--rgb-bg), 0.6) 76%,
    rgba(var(--rgb-bg), 0) 98%
  );
}

.c-factions__text {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  pointer-events: none;
}

.c-factions__name {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-family: var(--font-faction);
  font-size: 1.25rem;
  font-weight: 400;
  letter-spacing: normal;
  line-height: 1.05;
  overflow-wrap: anywhere;
  color: var(--faction-text);
}

.c-factions__arrow {
  flex: none;
  width: 1.25em;
  height: auto;
  transition: transform var(--dur-2) var(--ease-out);
}

.c-factions__art .c-art__img {
  transition: filter var(--dur-4) var(--ease-out);
}

/* On a phone the tagline stops where the scrim is still dark enough for it. */
.c-factions__tag {
  padding-right: 3rem;
  font-size: var(--size-s);
  line-height: 1.4;
  color: rgba(var(--rgb-ink), 0.88);
}

.c-factions__slice:active .c-art__img {
  filter: brightness(1.15);
}

/* FINE_HOVER: keep in step. */
@media (hover: hover) and (pointer: fine) {
  .c-factions__slice:hover .c-art__img {
    filter: brightness(1.08);
  }
}

@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  .c-factions__slice:hover .c-factions__arrow {
    transform: translateX(0.25rem);
  }
}

.c-factions__foot {
  padding-bottom: 3.5rem;
}

/* Hangs from the last row's bottom edge, which drops 1.25rem across the band. */
.c-factions__rail {
  position: relative;
  z-index: 2;
  height: 2.875rem;
  margin-top: -1.3125rem;
  transform: rotate(atan2(1.25rem, 100cqw));
  transform-origin: 0 0;
}

.c-factions__rail-line,
.c-factions__rail-plate,
.c-factions__rail-step,
.c-factions__rail-lit {
  position: absolute;
  pointer-events: none;
}

/* The fill sits 0.0938rem horizontally inside every edge of the line's shape, so the line reads as an outline. */
.c-factions__rail-line {
  inset: 0;
  background: rgba(var(--rgb-accent-text), 0.5);
  clip-path: polygon(0 0, 100% 0, 100% 1.5rem, 16.875rem 1.5rem, 15.5rem 100%, 0 100%);
}

.c-factions__rail-plate {
  inset: 0.125rem 0 0.0938rem;
  background: var(--color-hardware);
  clip-path: polygon(0 0, 100% 0, 100% 1.2812rem, 16.875rem 1.2812rem, 15.5rem 100%, 0 100%);
}

.c-factions__rail-step {
  display: none;
}

/* Must follow the fills in the markup, so the lit edge covers the hardware too. */
.c-factions__rail-lit {
  inset: 0.125rem 0 auto;
  height: 1.875rem;
  background: linear-gradient(to bottom, rgba(var(--rgb-accent-text), 0.12), rgba(var(--rgb-accent-text), 0));
}

.c-factions__more {
  position: absolute;
  bottom: 0;
  left: 0;
  display: flex;
  align-items: center;
  column-gap: 0.25em;
  width: 15.5rem;
  height: 2.75rem;
  padding-left: var(--gutter);
  font-size: var(--size-body);
  font-weight: 600;
  white-space: nowrap;
  color: var(--color-accent);
}

.c-factions__more:hover {
  color: var(--color-ink-bright);
}

/* Inset: an outer ring is cut off by the band's overflow and the screen edge. */
.c-factions__more:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 0.125rem var(--color-accent);
}

@media (min-width: 60em) {
  /* --tilt-d is how far the band's edges rise across its width: one slope shared by the clip, the tab and the foot. */
  .c-factions {
    --tilt: 3.4deg;
  }

  .c-factions > * {
    --tilt-d: calc(100cqw * tan(var(--tilt)));
    --edge: max(var(--gutter), (100cqw - var(--width-content)) / 2 + var(--gutter));
    --band-h: 38.75rem;
  }

  .c-factions__head {
    padding: calc(var(--space-4) + var(--tilt-d)) 0 0;
  }

  .c-factions__tab {
    position: relative;
    z-index: 2;
    width: max-content;
    max-width: 100%;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: 1.25rem 4.5rem 1.125rem var(--edge);
    background: var(--color-bg);
    clip-path: polygon(0 0, calc(100% - 2.5rem) 0, 100% 100%, 0 100%);
    transform: rotate(calc(-1 * var(--tilt)));
    transform-origin: 0 100%;
  }

  .c-factions__title {
    margin-top: 0;
    white-space: nowrap;
  }

  .c-factions__list {
    position: relative;
    z-index: 1;
    flex-direction: row;
    height: calc(var(--band-h) + var(--tilt-d));
    margin-top: calc(-1 * var(--tilt-d) - 1.875rem);
    padding-top: 0;
    clip-path: polygon(0 var(--tilt-d), 100% 0, 100% var(--band-h), 0 100%);
  }

  /* Each slice overlaps the one before by its 2.5rem slant less a 0.1875rem seam; the end slices start 1.25rem narrower so the visible art is equal. */
  .c-factions__item {
    flex: 1 1 1.25rem;
    min-width: 0;
    margin-top: 0;
    margin-left: -2.3125rem;
  }

  .c-factions__item:first-child {
    flex-basis: 0;
    margin-left: 0;
  }

  .c-factions__item:last-child {
    flex-basis: 0;
  }

  .c-factions__slice {
    display: block;
    height: 100%;
    min-height: 0;
    padding: 0;
    clip-path: polygon(2.5rem 0, 100% 0, calc(100% - 2.5rem) 100%, 0 100%);
  }

  .c-factions__item:first-child .c-factions__slice {
    clip-path: polygon(0 0, 100% 0, calc(100% - 2.5rem) 100%, 0 100%);
  }

  .c-factions__item:last-child .c-factions__slice {
    clip-path: polygon(2.5rem 0, 100% 0, 100% 100%, 0 100%);
  }

  .c-factions__art {
    clip-path: polygon(2.75rem 0, 100% 0, calc(100% - 2.5rem) 100%, 0.25rem 100%);
  }

  .c-factions__item:first-child .c-factions__art {
    clip-path: polygon(0 0, 100% 0, calc(100% - 2.5rem) 100%, 0 100%);
  }

  .c-factions__item:last-child .c-factions__art {
    clip-path: polygon(2.75rem 0, 100% 0, 100% 100%, 0.25rem 100%);
  }

  .c-factions__item {
    --text-b: calc(1.75rem + var(--tilt-d) * (var(--i) / var(--n) + 0.22));
  }

  .c-factions__glow {
    background:
      linear-gradient(
        to top,
        rgba(var(--rgb-bg), 0.92) 0,
        rgba(var(--rgb-bg), 0.86) calc(var(--text-b) + 4rem),
        rgba(var(--rgb-bg), 0.55) calc(var(--text-b) + 9rem),
        transparent calc(var(--text-b) + 17rem)
      ),
      radial-gradient(130% 60% at 45% 100%, var(--faction-glow-strong), transparent 72%);
  }

  .c-factions__text {
    position: absolute;
    left: 1.5rem;
    right: 3.25rem;
    bottom: var(--text-b);
    gap: 0.75rem;
  }

  .c-factions__item:last-child .c-factions__text {
    right: 1.5rem;
  }

  .c-factions__name {
    font-size: 1.5rem;
  }

  .c-factions__tag {
    padding-right: 0;
    font-size: var(--size-body-s);
  }

  .c-factions__foot {
    padding-bottom: 4.5rem;
  }

  /* Pivots on the band's bottom-right corner, so its top edge is the band's bottom edge. */
  .c-factions__rail {
    height: 4.25rem;
    margin-top: calc(-1 * var(--tilt-d) - 1px);
    transform: rotate(calc(-1 * var(--tilt)));
    transform-origin: 100% 0;
  }

  /* Left of IncursionsBand's spine column (--edge + 30rem to + 34.5rem) the pieces are placed from the left edge; the link's tab from the right. */
  .c-factions__rail-line {
    clip-path: polygon(
      0 0,
      100% 0,
      100% 1.5rem,
      calc(100% - var(--edge)) 1.5rem,
      calc(100% - var(--edge) - 2.75rem) 100%,
      calc(100% - var(--edge) - 18rem) 100%,
      calc(100% - var(--edge) - 20.75rem) 1.5rem,
      calc(var(--edge) + 34.5rem) 1.5rem,
      calc(var(--edge) + 34.5rem) 0.125rem,
      0 0.125rem
    );
  }

  .c-factions__rail-plate {
    clip-path: polygon(
      calc(var(--edge) + 34.5938rem) 0,
      100% 0,
      100% 1.3125rem,
      calc(100% - var(--edge) - 0.0938rem) 1.3125rem,
      calc(100% - var(--edge) - 2.8438rem) 100%,
      calc(100% - var(--edge) - 17.9062rem) 100%,
      calc(100% - var(--edge) - 20.6562rem) 1.3125rem,
      calc(var(--edge) + 34.5938rem) 1.3125rem
    );
  }

  .c-factions__more {
    right: calc(var(--edge) + 2.75rem);
    left: auto;
    justify-content: center;
    width: 15.25rem;
    padding-left: 0;
  }
}

/* A mouse reveals the tagline, which lifts the name; touch screens always show it. FINE_HOVER: keep in step. */
@media (min-width: 60em) and (hover: hover) and (pointer: fine) {
  .c-factions__text {
    gap: 0;
  }

  .c-factions__tag {
    display: grid;
    grid-template-rows: 0fr;
    opacity: 0;
    transition:
      grid-template-rows var(--dur-3) var(--ease-out),
      opacity var(--dur-3) var(--ease-out);
  }

  .c-factions__tag-line {
    min-height: 0;
    overflow: hidden;
  }

  .c-factions__tag-line::before {
    content: '';
    display: block;
    height: var(--space-3);
  }

  .c-factions__slice:is(:hover, :focus-visible) .c-factions__tag {
    grid-template-rows: 1fr;
    opacity: 1;
  }
}

/* Room for the stepped tab left of the spine; narrower, the plate starts flush at the spine instead. */
@media (min-width: 64em) {
  .c-factions__rail-line {
    clip-path: polygon(
      0 0,
      100% 0,
      100% 1.5rem,
      calc(100% - var(--edge)) 1.5rem,
      calc(100% - var(--edge) - 2.75rem) 100%,
      calc(100% - var(--edge) - 18rem) 100%,
      calc(100% - var(--edge) - 20.75rem) 1.5rem,
      calc(var(--edge) + 37.125rem) 1.5rem,
      calc(var(--edge) + 35.75rem) 0.125rem,
      calc(var(--edge) + 28.75rem) 0.125rem,
      calc(var(--edge) + 27.0625rem) 1.625rem,
      calc(var(--edge) + 19.8438rem) 1.625rem,
      calc(var(--edge) + 19.1719rem) 0.875rem,
      calc(var(--edge) + 13.6719rem) 0.875rem,
      calc(var(--edge) + 13rem) 0.125rem,
      0 0.125rem
    );
  }

  .c-factions__rail-plate {
    clip-path: polygon(
      calc(var(--edge) + 35.875rem) 0,
      100% 0,
      100% 1.3125rem,
      calc(100% - var(--edge) - 0.0938rem) 1.3125rem,
      calc(100% - var(--edge) - 2.8438rem) 100%,
      calc(100% - var(--edge) - 17.9062rem) 100%,
      calc(100% - var(--edge) - 20.6562rem) 1.3125rem,
      calc(var(--edge) + 37.1875rem) 1.3125rem
    );
  }

  /* The 45° cuts are pre-skewed for --tilt; recompute them if --tilt changes. */
  .c-factions__rail-step {
    display: block;
    top: 0.125rem;
    left: calc(var(--edge) + 13.0938rem);
    width: 15.5625rem;
    height: 1.4062rem;
    background: var(--color-hardware);
    clip-path: polygon(0 0, 15.5625rem 0, 13.9812rem 1.4062rem, 6.7625rem 1.4062rem, 6.0875rem 0.6562rem, 0.5875rem 0.6562rem);
  }
}
</style>
