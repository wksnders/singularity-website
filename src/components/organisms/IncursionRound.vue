<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import BrandMark from '@/components/atoms/BrandMark.vue';
import RoundRing from '@/components/molecules/RoundRing.vue';
import RoundRules from '@/components/molecules/RoundRules.vue';
import RoundTurn from '@/components/molecules/RoundTurn.vue';
import { useIntersection } from '@/composables/useIntersection';
import { UNDER_48EM, useMediaQuery, viewHeight } from '@/composables/useMediaQuery';
import { useRoundDemo } from '@/composables/useRoundDemo';
import { t } from '@/content';
import { hideBrokenArt } from '@/site/brokenArt';
import { glideToElement } from '@/site/glide';
import { asset, pictureSources } from '@/site/links';
import { scaledSizes } from '@/site/pageScale';
import { slotted } from '@/site/paths';
import { patternUrl } from '@/site/patterns';
import { roundBosses } from '@/site/roundArt';
import { END, phaseAt, playerAt, ROUND_BOSSES, ROUND_PLAYERS, STEPS, STRIKE, VIEW } from '@/site/roundRing';
import type { RoundBoss } from '@/site/roundRing';

/** Less of the ring than this on screen is too little to follow. */
const LEAST_SEEN = 0.15;
const ART_WAIT_MS = 1000;
const BOSS_SIZES = '(min-width: 60em) 262px, 33vw';

const k = (key: string, params?: Record<string, string | number>) => t(`incursions.round.${key}`, params);

const players = ref(4);
const boss = ref<RoundBoss>('calebrena');
/* The stylesheet's `min-width: 60em`. */
const wide = useMediaQuery('(min-width: 60em)');
const phone = useMediaQuery(UNDER_48EM);
/* A zoomed desktop window is as narrow as a phone, but has a mouse or keyboard to press the steps with. */
const touch = useMediaQuery(`${UNDER_48EM} and (pointer: coarse)`);
/* Phones with very large text, where five names on one line would run into each other. */
const cramped = useMediaQuery('(max-width: 18em)');

const texture = { '--round-texture': `url(${patternUrl('incursions-texture')})` };
const sentence = computed(() => slotted(k('say'), 'players'));
const bosses = ROUND_BOSSES.map((id) => {
  const { painting, ...art } = roundBosses[id];
  return { id, ...art, src: asset(painting), sources: pictureSources(painting) };
});

const say = ref<HTMLElement | null>(null);
const ring = ref<HTMLElement | null>(null);
const caption = ref<HTMLElement | null>(null);
const turn = ref<HTMLElement | null>(null);

const away = ref(false);
useIntersection(ring, (entry) => (away.value = entry.intersectionRatio < LEAST_SEEN), { threshold: LEAST_SEEN });

function inView(): boolean {
  const box = ring.value?.getBoundingClientRect();
  if (!box) return false;
  return Math.min(box.bottom, viewHeight()) - Math.max(box.top, 0) >= box.height * LEAST_SEEN;
}

/** Resolves once the ring's pictures can be drawn, or after a while: a slow file must not hold it up. */
async function artReady(): Promise<void> {
  await nextTick();
  const pictures = [...(ring.value?.querySelectorAll('img') ?? [])].map((img) => img.decode().catch(() => undefined));
  await Promise.race([Promise.all(pictures), new Promise((resolve) => setTimeout(resolve, ART_WAIT_MS))]);
}

async function intoView(): Promise<boolean> {
  await nextTick();
  if (!say.value || !ring.value || !caption.value || !turn.value) return false;
  const box = ring.value.getBoundingClientRect();
  const header = parseFloat(getComputedStyle(ring.value).scrollMarginTop) || 0;
  const bottom = caption.value.getBoundingClientRect().bottom;
  if (box.top >= header - 1 && bottom <= viewHeight() + 1) return true;
  const whole = Math.max(bottom, turn.value.getBoundingClientRect().bottom) - say.value.getBoundingClientRect().top;
  await glideToElement(whole <= viewHeight() - header ? say.value : ring.value, false, { focus: false });
  return inView();
}

const { at, passed, drawing, playing, label, toggle, jump, turnTo } = useRoundDemo({
  players,
  boss,
  away,
  intoView,
  artReady,
});

const player = computed(() => playerAt(at.value));
const phase = computed(() => phaseAt(at.value));

/** What the ring is showing, in a few plain words. */
const line = computed(() => {
  const n = player.value + 1;
  if (phase.value === STRIKE) return k(`captions.strike.${boss.value}`);
  if (phase.value === END) return k(players.value === 1 ? 'captions.nextAlone' : 'captions.next', { n: n === players.value ? 1 : n + 1 });
  return k(`captions.${['startUp', 'activation', 'refresh'][phase.value]}`, { n });
});
</script>

<template>
  <section id="round" class="c-round" tabindex="-1" aria-labelledby="round-title" :style="texture" @error.capture="hideBrokenArt">
    <span class="c-round__edge" aria-hidden="true"></span>
    <div class="l-wrap c-round__layout">
      <h2 id="round-title" class="l-sr-only">{{ t('incursions.sections.round') }}</h2>

      <div ref="say" class="c-round__say">
        <p class="c-round__line">
          {{ sentence[0] }}<select v-model="players" class="c-round__players" :aria-label="t('incursion.common.players')">
            <option v-for="n in ROUND_PLAYERS" :key="n" :value="n">{{ k(n === 1 ? 'playerOne' : 'playerMany', { n }) }}</option></select
          >{{ sentence[1] }}
        </p>
        <div class="c-round__bosses" role="group" :aria-label="k('boss')" @dragstart.prevent>
          <button
            v-for="option in bosses"
            :key="option.id"
            type="button"
            class="c-round__boss"
            :aria-current="option.id === boss ? 'true' : undefined"
            @click="boss = option.id"
          >
            <picture class="c-round__painting">
              <source v-for="source in option.sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="scaledSizes(BOSS_SIZES)" />
              <img :src="option.src" alt="" loading="lazy" decoding="async" />
            </picture>
            <BrandMark v-if="!phone" :icon="option.brand" :name="option.name" :size="36" />
            <span>{{ option.name }}</span>
          </button>
        </div>
      </div>

      <div ref="ring" class="c-round__ring" :style="{ aspectRatio: `${VIEW.width} / ${VIEW.height}` }">
        <RoundRing :players="players" :boss="boss" :at="at" :passed="passed" :drawing="drawing" :playing="playing" :label="label" @turn="turnTo" @toggle="toggle" />
      </div>

      <p ref="caption" class="c-round__caption" :class="{ 'is-strike': phase === STRIKE }" :aria-live="playing ? 'off' : 'polite'">{{ line }}</p>

      <div ref="turn" class="c-round__turn">
        <RoundTurn
          :player="player"
          :phase="phase"
          :passed="passed"
          :boss="roundBosses[boss]"
          :layout="wide || cramped ? 'rail' : 'line'"
          :fixed="touch"
          :playing="playing"
          :label="label"
          @step="jump(player * STEPS + $event)"
          @toggle="toggle"
        />
      </div>

      <RoundRules class="c-round__rules" :boss="boss" />
    </div>
  </section>
</template>

<style>
/* A cut panel that overlaps what is above and below it by the depth of the cut. */
.c-round {
  --cut: var(--round-cut);
  --tab: var(--round-tab);

  position: relative;
  z-index: var(--z-raised);
  isolation: isolate;
  margin-block: calc(-1 * var(--cut));
  padding-block: 3.75rem var(--space-16);
}

.c-round__edge {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  filter: drop-shadow(0 0 0.9rem rgba(var(--rgb-threat), 0.55));
}

/* The ground is the shape, and its lit edge the same shape a line's width larger. */
.c-round__edge::before,
.c-round__edge::after {
  --line: 0px;

  content: '';
  position: absolute;
  inset: 0;
  clip-path: polygon(
    0 calc(var(--cut) + var(--line)),
    calc(50% - var(--tab) - var(--cut)) calc(var(--cut) + var(--line)),
    calc(50% - var(--tab)) var(--line),
    calc(50% + var(--tab)) var(--line),
    calc(50% + var(--tab) + var(--cut)) calc(var(--cut) + var(--line)),
    100% calc(var(--cut) + var(--line)),
    100% calc(100% - var(--cut) - var(--line)),
    calc(50% + var(--tab) + var(--cut)) calc(100% - var(--cut) - var(--line)),
    calc(50% + var(--tab)) calc(100% - var(--line)),
    calc(50% - var(--tab)) calc(100% - var(--line)),
    calc(50% - var(--tab) - var(--cut)) calc(100% - var(--cut) - var(--line)),
    0 calc(100% - var(--cut) - var(--line))
  );
}

.c-round__edge::before {
  background: linear-gradient(90deg, rgba(var(--rgb-threat), 0.5), var(--color-threat-text) 35% 65%, rgba(var(--rgb-threat), 0.5));
}

.c-round__edge::after {
  --line: 2px;

  background:
    radial-gradient(60rem 34rem at 50% 50%, rgba(var(--rgb-threat), 0.2), transparent),
    var(--color-round-ground);
}

.c-round::before {
  content: '';
  position: absolute;
  inset: var(--cut) 0;
  opacity: 0.05;
  background: var(--color-threat-text);
  -webkit-mask: var(--round-texture) 50% 0 / 18.75rem;
  mask: var(--round-texture) 50% 0 / 18.75rem;
  pointer-events: none;
}

.c-round__layout {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
}

.c-round__say,
.c-round__ring {
  scroll-margin-top: var(--scroll-offset);
}

.c-round__say {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
}

.c-round__line {
  flex: none;
  font-family: var(--font-display);
  font-size: 2.25rem;
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
}

/* The arrow is two half-filled squares. */
.c-round__players {
  min-height: 2.75rem;
  padding: 0 1.4rem 0 0.15rem;
  border: 0;
  border-bottom: 2px solid rgba(var(--rgb-threat-text), 0.6);
  border-radius: 0;
  appearance: none;
  background:
    linear-gradient(45deg, transparent 50%, var(--color-threat-text) 50%) calc(100% - 0.55rem) 58% / 0.45rem 0.45rem no-repeat,
    linear-gradient(-45deg, transparent 50%, var(--color-threat-text) 50%) calc(100% - 0.1rem) 58% / 0.45rem 0.45rem no-repeat;
  font: inherit;
  color: var(--color-threat-text);
  cursor: pointer;
  field-sizing: content;
}

.c-round__players option {
  background: var(--color-surface-raised);
  font: 400 var(--size-body) var(--font-body);
  color: var(--color-ink);
}

.c-round__bosses {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.6rem;
  width: 100%;
}

.c-round__boss {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  gap: 0.7rem;
  min-width: 0;
  min-height: 4.25rem;
  padding: var(--space-2) 0.8rem;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-m);
  background: var(--color-bg);
  font-family: var(--font-display);
  font-size: var(--size-h3);
  font-weight: 700;
  line-height: 1.05;
  text-align: left;
  color: var(--color-ink-muted);
  cursor: pointer;
}

.c-round__painting,
.c-round__painting::after {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  border-radius: calc(var(--radius-m) - 1px);
}

.c-round__painting::after {
  content: '';
  z-index: auto;
  background: linear-gradient(90deg, rgba(var(--rgb-bg), 0.88) 30%, rgba(var(--rgb-bg), 0.25));
}

.c-round__painting img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 60% 18%;
}

.c-round__boss:hover,
.c-round__boss[aria-current='true'] {
  color: var(--color-ink-bright);
}

.c-round__boss[aria-current='true'] {
  border-color: var(--color-threat-text);
}

/* The focus ring is a shadow too. */
.c-round__boss[aria-current='true']:not(:focus-visible) {
  box-shadow: 0 0 1.4rem rgba(var(--rgb-threat), 0.5);
}

.c-round__boss:focus-visible {
  border-radius: var(--radius-m);
}

.c-round__ring {
  width: min(100%, 29rem, max(16.5rem, 100vh - 16rem));
  margin-inline: auto;
}

.c-round__turn {
  min-width: 0;
}

/* Its own part of the panel, under a line in the panel's edge colours. */
.c-round__rules {
  margin-top: var(--space-10);
  padding-top: var(--space-12);
  background: linear-gradient(90deg, transparent, var(--color-threat-text) 35% 65%, transparent) top / 100% 2px no-repeat;
}

/* Room for two lines, so nothing under it moves as the words change. */
.c-round__caption {
  min-height: 2.4em;
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.2;
  text-align: center;
  text-wrap: balance;
  color: var(--color-ink-bright);
}

.c-round__caption.is-strike {
  color: var(--color-threat-text);
}

@media (min-width: 60em) {
  .c-round__layout {
    grid-template-columns: minmax(0, 36rem) minmax(0, 24rem);
    align-items: center;
    justify-content: center;
    column-gap: var(--space-16);
  }

  .c-round__say {
    grid-column: 1 / -1;
    flex-direction: row;
    gap: var(--space-5);
  }

  .c-round__bosses {
    flex: 1;
    width: auto;
  }

  .c-round__ring {
    grid-area: 2 / 1;
  }

  .c-round__caption {
    grid-area: 3 / 1;
  }

  .c-round__turn {
    grid-area: 2 / 2 / span 2;
  }

  .c-round__rules {
    grid-column: 1 / -1;
  }
}

@media (max-width: 47.99em) {
  .c-round {
    --cut: var(--round-cut-phone);
    --tab: var(--round-tab-phone);

    padding-block: var(--space-10) 2.75rem;
  }

  .c-round__layout {
    gap: var(--space-2);
  }

  .c-round__line {
    font-size: 1.75rem;
  }

  .c-round__bosses {
    gap: 0.4rem;
  }

  .c-round__boss {
    align-items: flex-end;
    padding: 0.4rem var(--space-2);
    font-size: var(--size-body-l);
  }

  /* Dark enough behind a name of two lines, too. */
  .c-round__painting::after {
    background: linear-gradient(0deg, rgba(var(--rgb-bg), 0.9) 25%, rgba(var(--rgb-bg), 0.72) 68%, rgba(var(--rgb-bg), 0.1));
  }

  .c-round__painting img {
    object-position: 50% 16%;
  }

  .c-round__ring {
    width: min(100%, 18.5rem);
  }

  .c-round__rules {
    margin-top: var(--space-8);
    padding-top: var(--space-9);
  }
}

@media (max-width: 18em) {
  .c-round__line {
    font-size: 1.5rem;
    text-align: center;
    white-space: normal;
  }

  .c-round__bosses {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (forced-colors: active) {
  /* Its arrow is a background, which these colours drop. */
  .c-round__players {
    appearance: auto;
  }

  .c-round__boss[aria-current='true'] {
    forced-color-adjust: none;
    border-color: Highlight;
    outline: 2px solid Highlight;
    color: var(--color-ink-bright);
  }

  .c-round .c-round__boss:focus-visible {
    outline: 3px solid CanvasText;
    outline-offset: 3px;
  }
}
</style>
