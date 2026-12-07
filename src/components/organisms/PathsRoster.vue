<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import TextLink from '@/components/atoms/TextLink.vue';
import { t } from '@/content';
import { pathsOfTerminus } from '@/data/universe';
import { pictureSources } from '@/site/links';
import { shrinkToFit } from '@/site/fitText';
import { ROMAN, paths, slotted } from '@/site/paths';

defineProps<{ mark: string }>();

const PLAYERS = [1, 2, 3, 4];
/* The fade-out before the swap: keep equal to --dur-2 on __who and __face. */
const SWITCH_MS = 200;
/* A phone's painting box is never wider than this, so even a 3x screen takes the 960 the hero has already loaded. */
const SIZES = '(max-width: 47.99em) min(100vw, 320px), 50vw';
const { base, perPlayer } = pathsOfTerminus.health;

const index = ref(0);
const players = ref(2);
const switching = ref(false);
const path = computed(() => paths[index.value]);
const health = computed(() => base + perPlayer * players.value);
const healthLine = computed(() => slotted(t('incursion.paths.roster.health', { base, perPlayer }), 'label'));

/* Every painting is in the page, so paging never waits on a download; only the open one shows, and only it has alt text. */
const paintings = paths.map((p) => ({
  id: p.id,
  art: { src: p.painting, alt: p.paintingAlt },
  sources: pictureSources(p.painting),
  focal: { x: p.face.x, y: 0.18 },
}));

const nameEl = ref<HTMLElement | null>(null);

/* The name keeps one line at its row's fixed height: a name too long for it shrinks to fit. */
function fitName() {
  const el = nameEl.value;
  if (el) shrinkToFit(el, () => ({ needed: el.scrollWidth, room: el.clientWidth }));
}

let timer: ReturnType<typeof setTimeout> | undefined;
/* Clicks during the fade add up, so three quick clicks move three Paths. */
let pending = 0;

function page(step: number) {
  pending += step;
  if (timer) return;
  switching.value = true;
  timer = setTimeout(async () => {
    index.value = (((index.value + pending) % paths.length) + paths.length) % paths.length;
    pending = 0;
    timer = undefined;
    switching.value = false;
    await nextTick();
    fitName();
  }, SWITCH_MS);
}

onMounted(() => {
  fitName();
  addEventListener('resize', fitName);
  document.fonts?.ready.then(fitName);
});

onBeforeUnmount(() => {
  removeEventListener('resize', fitName);
  clearTimeout(timer);
});
</script>

<template>
  <section id="paths" class="c-paths-roster" :class="{ 'is-switching': switching }" tabindex="-1" :aria-label="t('incursion.paths.roster.label')">
    <div class="c-paths-roster__words">
      <div class="c-paths-roster__pager">
        <span class="c-paths-roster__position">{{ t('incursion.paths.roster.position', { n: ROMAN[index], total: ROMAN[paths.length - 1] }) }}</span>
        <button type="button" class="c-paths-roster__page" :aria-label="t('incursion.paths.roster.prev')" @click="page(-1)">←</button>
        <button type="button" class="c-paths-roster__page" :aria-label="t('incursion.paths.roster.next')" @click="page(1)">→</button>
      </div>

      <div class="c-paths-roster__who" aria-live="polite">
        <p class="c-paths-roster__epithet">{{ path.epithet }}</p>
        <h2 ref="nameEl" class="c-paths-roster__name">
          <img class="c-paths-roster__mark" :src="mark" alt="" width="384" height="384" decoding="async" loading="lazy" />
          <span>{{ path.name }}</span>
        </h2>
        <!-- Every Path's line is laid out in one cell, so the block keeps the height of the longest and nothing below moves when paging. -->
        <div class="c-paths-roster__quotes">
          <p v-for="p in paths" :key="p.id" class="c-paths-roster__quote" :class="{ 'is-on': p.id === path.id }" :aria-hidden="p.id !== path.id">{{ t('incursion.paths.roster.quote', { text: p.flavour }) }}</p>
        </div>
      </div>

      <div class="c-paths-roster__stats">
        <span class="c-paths-roster__hp" aria-hidden="true">{{ health }}</span>
        <div>
          <p class="l-sr-only">{{ t('incursion.paths.roster.healthNow', { players, hp: health }) }}</p>
          <p class="c-paths-roster__health">
            {{ healthLine[0] }}<b>{{ t('incursion.paths.roster.healthLabel') }}</b>{{ healthLine[1] }}
          </p>
          <div class="c-paths-roster__players" role="group" :aria-label="t('incursion.paths.roster.players')">
            <button
              v-for="n in PLAYERS"
              :key="n"
              type="button"
              class="c-paths-roster__count"
              :aria-current="players === n ? 'true' : undefined"
              @click="players = n"
            >
              {{ t('incursion.paths.roster.playerCount', { n }) }}
            </button>
          </div>
        </div>
      </div>

      <TextLink class="c-paths-roster__lore" :to="{ hash: '#story' }">{{ t('incursion.paths.roster.lore') }}</TextLink>
    </div>

    <div class="c-paths-roster__art">
      <ArtFrame
        v-for="p in paintings"
        :key="p.id"
        class="c-paths-roster__face"
        :class="{ 'is-on': p.id === path.id }"
        :art="p.id === path.id ? p.art : { ...p.art, alt: '' }"
        ratio="auto"
        :focal="p.focal"
        :sources="p.sources"
        :sizes="SIZES"
      />
    </div>
  </section>
</template>

<style>
/* Nothing moves vertically when paging: the block's top is fixed, the name row has a fixed height and the quotes share one cell. */
.c-paths-roster {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  min-height: min(54rem, 100svh);
}

.c-paths-roster__words {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  padding: clamp(4rem, 11vh, 7.5rem) clamp(1.25rem, 4vw, 3.5rem) clamp(2rem, 5vw, 4rem) max(var(--gutter), calc(50vw - var(--width-content) / 2));
}

.c-paths-roster__who,
.c-paths-roster__face {
  transition: opacity var(--dur-2);
}

.c-paths-roster__art .c-paths-roster__face:not(.is-on),
.c-paths-roster.is-switching .c-paths-roster__who,
.c-paths-roster.is-switching .c-paths-roster__face {
  opacity: 0;
}

.c-paths-roster__pager {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: clamp(1.5rem, 4vh, 2.75rem);
}

.c-paths-roster__position {
  margin-right: auto;
  font-size: var(--size-body-s);
  font-variant-numeric: tabular-nums;
  color: var(--color-ink-faint);
}

.c-paths-roster__page {
  width: 2.75rem;
  height: 2.75rem;
  border: 0;
  border-radius: 0.6rem;
  background: none;
  box-shadow: inset 0 0 0 1px var(--color-line-strong);
  color: var(--color-ink);
  cursor: pointer;
}

.c-paths-roster__page:hover {
  box-shadow: inset 0 0 0 1px var(--color-ink);
}

.c-paths-roster__epithet {
  font-size: var(--size-body-xl);
  color: var(--color-ink-muted);
}

.c-paths-roster__name {
  --name-size: clamp(3.5rem, 7vw, 6rem);

  display: flex;
  align-items: center;
  gap: 0.3em;
  height: var(--name-size);
  margin-top: 0.35rem;
  overflow: hidden;
  font-size: var(--name-size);
  line-height: 0.95;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

.c-paths-roster__mark {
  flex: none;
  width: 0.82em;
  height: 0.82em;
}

.c-paths-roster__quotes {
  display: grid;
  max-width: 30rem;
  margin-top: var(--space-5);
}

.c-paths-roster__quote {
  grid-area: 1 / 1;
  visibility: hidden;
  font-size: var(--size-h3);
  font-style: italic;
  line-height: 1.5;
  color: var(--color-ink-muted);
}

.c-paths-roster__stats {
  display: flex;
  align-items: center;
  gap: var(--space-5);
  margin-top: var(--space-8);
  padding-top: var(--space-7);
  border-top: 1px solid var(--color-line);
}

.c-paths-roster__hp {
  display: grid;
  flex: none;
  place-items: center;
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 50%;
  box-shadow: inset 0 0 0 2px var(--color-ink);
  font: 700 1.5rem var(--font-display);
  font-variant-numeric: tabular-nums;
}

.c-paths-roster__health {
  color: var(--color-ink-muted);
}

.c-paths-roster__health b {
  font-weight: 600;
  color: var(--color-ink);
}

.c-paths-roster__players {
  display: inline-flex;
  margin-top: 0.45rem;
  padding: var(--space-1);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  box-shadow: inset 0 0 0 1px var(--color-line);
}

/* The chips stay slim; their hit area is the 44px floor. */
.c-paths-roster__count {
  position: relative;
  padding: 0.3rem 0.75rem;
  border: 0;
  border-radius: var(--radius-pill);
  background: none;
  font: 600 var(--size-s) var(--font-body);
  color: var(--color-ink-muted);
  cursor: pointer;
  transition:
    background var(--dur-2),
    color var(--dur-2);
}

.c-paths-roster__count::after {
  content: '';
  position: absolute;
  inset: 50% 0 auto;
  height: 2.75rem;
  translate: 0 -50%;
}

.c-paths-roster__quote.is-on {
  visibility: visible;
}

.c-paths-roster__count[aria-current='true'] {
  background: var(--color-ink);
  color: var(--color-bg);
}

.c-paths-roster__lore {
  justify-self: start;
  margin-top: var(--space-5);
}

.c-paths-roster__art {
  position: relative;
  background: var(--color-threat-deep);
  box-shadow: inset 1px 0 0 var(--color-threat);
}

/* Scoped under __art so it wins over ArtFrame's own frame whatever order their CSS loads in. */
.c-paths-roster__art .c-paths-roster__face {
  position: absolute;
  inset: 0;
  background: none;
}

@media (max-width: 47.99em) {
  .c-paths-roster {
    grid-template-columns: 1fr;
  }

  .c-paths-roster__art {
    order: -1;
    height: 30rem;
    box-shadow: inset 0 -1px 0 var(--color-threat);
  }

  .c-paths-roster__words {
    padding: var(--space-7) var(--gutter) var(--space-10);
  }

  .c-paths-roster__pager {
    margin-bottom: var(--space-5);
  }

  .c-paths-roster__name {
    --name-size: 3.5rem;
  }

}
</style>
