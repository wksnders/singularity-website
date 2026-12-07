<script setup lang="ts">
import { computed } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import { t } from '@/content';
import { squadName } from '@/composables/usePhaseDemo';
import { pathsInitiativeBack } from '@/data/universe';
import { pictureSources } from '@/site/links';
import { pathById, paths } from '@/site/paths';
import type { SquadDeal } from '@/site/paths';

const props = defineProps<{
  deal: SquadDeal;
  step: number;
  drawn: string | null;
  priority: number;
  order: string[];
  live: boolean;
}>();

const SLOTS = [0, 'shrine', 1] as const;

const picture = (path: string) => ({ art: { src: path, alt: '' }, sources: pictureSources(path) });

const cards = Object.fromEntries(
  paths.map((p) => [
    p.id,
    {
      name: p.name,
      card: picture(p.card),
      program: picture(p.tierOne.card),
      tierOne: p.tierOne.name,
    },
  ]),
);

const programAlt = (id: string) => t('incursion.paths.fight.topOfStack', { program: cards[id].tierOne, path: cards[id].name });

const back = picture(pathsInitiativeBack(416));
/* Mounted from the start, showing the first Path until a draw, so the first draw animates. */
const drawnArt = computed(() => picture(((props.drawn ? pathById(props.drawn) : null) ?? paths[0]).painting));

const acting = (id: string) => (props.step === 3 && props.order[0] === id) || (props.step === 4 && props.order[1] === id);
const pulsing = (slot: number) => (props.step === 2 || props.step === 5) && props.priority === slot;
</script>

<template>
  <div class="c-paths-arena" :class="{ 'is-live': live }">
    <template v-for="slot in SLOTS" :key="slot">
      <div v-if="slot === 'shrine'" class="c-paths-arena__shrine">
        <div class="c-paths-arena__deck" :class="{ 'is-drawn': live }">
          <ArtFrame v-for="n in 3" :key="n" class="c-paths-arena__back" :art="back.art" ratio="auto" radius="s" :sources="back.sources" sizes="7rem" />
          <ArtFrame class="c-paths-arena__drawn" :art="drawnArt.art" ratio="auto" radius="s" :focal="{ x: 0.5, y: 0.18 }" :sources="drawnArt.sources" sizes="7rem" />
        </div>
        <span class="c-paths-arena__stone"><span>{{ t('incursion.paths.fight.assaultDeck') }}</span></span>
      </div>

      <div v-else class="c-paths-arena__squad" :class="{ 'has-priority': live && priority === slot }">
        <div class="c-paths-arena__stand">
          <svg class="c-paths-arena__ring" viewBox="-100 -22 200 44" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <ellipse rx="98" ry="20" />
            <ellipse class="c-paths-arena__ring-thin" rx="86" ry="16" />
            <ellipse rx="70" ry="12" />
            <rect class="c-paths-arena__ring-point" x="-3" y="-3" width="6" height="6" transform="translate(-98 0) rotate(45)" />
            <rect class="c-paths-arena__ring-point" x="-3" y="-3" width="6" height="6" transform="translate(98 0) rotate(45)" />
          </svg>
          <div class="c-paths-arena__paths">
            <div v-for="id in deal[slot]" :key="id" class="c-paths-arena__path" :class="{ 'is-pulse': pulsing(slot), 'is-acting': acting(id) }">
              <ArtFrame class="c-paths-arena__card" :art="{ ...cards[id].card.art, alt: cards[id].name }" ratio="var(--ratio-card)" radius="s" :sources="cards[id].card.sources" sizes="9rem" />
              <ArtFrame class="c-paths-arena__program" :art="{ ...cards[id].program.art, alt: programAlt(id) }" ratio="var(--ratio-card)" radius="s" :sources="cards[id].program.sources" sizes="9rem" />
            </div>
          </div>
        </div>
        <p class="c-paths-arena__squad-name">{{ squadName(slot) }}</p>
      </div>
    </template>
  </div>
</template>

<style>
.c-paths-arena {
  display: grid;
  grid-template-columns: auto auto auto;
  justify-content: center;
  align-items: end;
  gap: clamp(1rem, 5vw, 4.5rem);
}

.c-paths-arena__squad {
  display: grid;
  justify-items: center;
  gap: 1.15rem;
  transition: filter var(--dur-4);
}

/* The squad's circle sits under its cards; the name follows in flow, so a long translated name wraps instead of running into the other squad's. */
.c-paths-arena__stand {
  position: relative;
}

/* Dimmed by brightness, never opacity: the road must not show through the cards. */
.c-paths-arena.is-live .c-paths-arena__squad:not(.has-priority) {
  filter: brightness(0.38) saturate(0.55);
}

.c-paths-arena__squad-name {
  max-width: 100%;
  font: 700 var(--size-h3)/1 var(--font-display);
  letter-spacing: 0.1em;
  text-align: center;
  text-transform: uppercase;
  text-wrap: balance;
  color: var(--color-ink-faint);
  transition: color var(--dur-4);
}

.c-paths-arena__squad.has-priority .c-paths-arena__squad-name {
  color: var(--color-ink);
}

.c-paths-arena__ring {
  position: absolute;
  z-index: 0;
  left: -9%;
  bottom: -1.5rem;
  width: 118%;
  overflow: visible;
  fill: none;
  stroke: rgba(var(--rgb-ink), 0.2);
  stroke-width: 1;
  transition:
    stroke var(--dur-4),
    filter var(--dur-4);
}

.c-paths-arena__ring-thin {
  stroke-dasharray: 2 5;
}

.c-paths-arena__ring-point {
  fill: rgba(var(--rgb-ink), 0.3);
  stroke: none;
  transition: fill var(--dur-4);
}

.c-paths-arena__squad.has-priority .c-paths-arena__ring {
  stroke: rgba(var(--rgb-threat), 0.9);
  filter: drop-shadow(0 0 6px rgba(var(--rgb-threat), 0.8));
}

.c-paths-arena__squad.has-priority .c-paths-arena__ring-point {
  fill: var(--color-threat);
}

.c-paths-arena__paths {
  position: relative;
  z-index: var(--z-raised);
  display: grid;
  grid-template-columns: repeat(2, clamp(5.5rem, 10vw, 8.75rem));
  gap: clamp(0.6rem, 1.6vw, 1.3rem);
}

.c-paths-arena__paths::before {
  content: '';
  position: absolute;
  inset: -14% -24%;
  z-index: -1;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(var(--rgb-threat), 0.38) 35%, rgba(var(--rgb-threat), 0.14) 62%, transparent);
  opacity: 0.8;
  pointer-events: none;
  transition: opacity var(--dur-4);
}

.c-paths-arena__squad.has-priority .c-paths-arena__paths::before {
  opacity: 1;
}

.c-paths-arena__path {
  position: relative;
}

/* The cards are ArtFrames: these are scoped one level deeper so they win over its own frame whatever order their CSS loads in. */
.c-paths-arena__path .c-paths-arena__card,
.c-paths-arena__path .c-paths-arena__program {
  background: none;
}

.c-paths-arena__path .c-paths-arena__card {
  box-shadow: 0 0.6rem 1.4rem rgba(var(--rgb-shade), 0.65);
}

.c-paths-arena__path .c-paths-arena__program {
  z-index: var(--z-above);
  margin-top: -24%;
  box-shadow:
    0 -0.4rem 1.2rem rgba(var(--rgb-shade), 0.55),
    0 0.8rem 1.6rem rgba(var(--rgb-shade), 0.6);
  transition:
    transform var(--dur-4) var(--ease-out),
    box-shadow var(--dur-4) var(--ease-out);
}

.c-paths-arena__path.is-pulse .c-paths-arena__card {
  animation: c-paths-arena-pulse calc(2 * var(--dur-4)) var(--ease-out) 1;
}

@keyframes c-paths-arena-pulse {
  40% {
    box-shadow:
      0 0 0 2px var(--color-ink),
      0 0 2.2rem rgba(var(--rgb-threat), 0.8);
  }
}

.c-paths-arena__path.is-acting .c-paths-arena__program {
  transform: translateY(-22%) scale(1.24);
  box-shadow:
    0 0 0 2px var(--color-ink),
    0 0 2.5rem rgba(var(--rgb-threat), 0.7),
    0 1.6rem 3rem rgba(var(--rgb-shade), 0.8);
}

.c-paths-arena__shrine {
  display: grid;
  justify-items: center;
  padding-bottom: 2.4rem;
}

.c-paths-arena__deck {
  position: relative;
  z-index: var(--z-raised);
  width: clamp(5rem, 9vw, 7rem);
  aspect-ratio: var(--ratio-card);
  margin-bottom: -0.4rem;
  perspective: 600px;
}

.c-paths-arena__deck::before {
  content: '';
  position: absolute;
  inset: -30% -75%;
  z-index: -1;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(var(--rgb-threat), 0.55) 35%, rgba(var(--rgb-threat), 0.22) 62%, transparent);
  pointer-events: none;
}

.c-paths-arena__deck .c-paths-arena__back,
.c-paths-arena__deck .c-paths-arena__drawn {
  position: absolute;
  inset: 0;
  background: none;
}

.c-paths-arena__deck .c-paths-arena__back {
  box-shadow: 0 0 0 1px rgba(var(--rgb-ink), 0.22);
}

.c-paths-arena__back:nth-child(1) {
  translate: 5px 5px;
  filter: brightness(0.5);
}

.c-paths-arena__back:nth-child(2) {
  translate: 2.5px 2.5px;
  filter: brightness(0.75);
}

.c-paths-arena__deck .c-paths-arena__back:nth-child(3) {
  filter: brightness(1.2) contrast(1.05);
  box-shadow:
    0 0 0 1.5px rgba(var(--rgb-ink), 0.7),
    0 0 1.25rem rgba(var(--rgb-threat), 0.45),
    0 0.9rem 1.8rem rgba(var(--rgb-shade), 0.75);
}

.c-paths-arena__deck .c-paths-arena__drawn {
  opacity: 0;
  transform: rotateY(90deg);
  box-shadow:
    0 0 0 2px var(--color-ink),
    0 0 2.5rem rgba(var(--rgb-threat), 0.55),
    0 1rem 2rem rgba(var(--rgb-shade), 0.8);
  transition:
    transform var(--dur-4) var(--ease-out),
    opacity var(--dur-1);
}

.c-paths-arena__deck.is-drawn .c-paths-arena__drawn {
  opacity: 1;
  transform: translateY(calc(-100% - 1rem)) rotateY(0);
}

.c-paths-arena__stone {
  position: relative;
  display: grid;
  place-items: center;
  min-width: clamp(7rem, 12vw, 9.5rem);
  min-height: 3.4rem;
  padding-inline: 1.25rem;
  background: linear-gradient(180deg, var(--color-altar-stone-top), var(--color-altar-stone-foot));
  clip-path: polygon(9% 0, 91% 0, 100% 100%, 0 100%);
  box-shadow:
    inset 0 2px 0 var(--color-threat),
    inset 0 1.2rem 1.4rem -1rem rgba(var(--rgb-threat), 0.45);
}

.c-paths-arena__stone span {
  position: relative;
  padding-top: 0.35rem;
  font: 700 var(--size-label-s)/1 var(--font-display);
  letter-spacing: 0.14em;
  text-align: center;
  text-transform: uppercase;
  color: var(--color-ink-muted);
}

@media (max-width: 47.99em) {
  .c-paths-arena {
    grid-template-columns: 1fr 1fr;
    gap: 1.25rem 0.9rem;
  }

  .c-paths-arena__shrine {
    grid-column: 1 / -1;
    grid-row: 1;
    padding-bottom: var(--space-2);
  }

  .c-paths-arena__deck {
    width: 4.5rem;
  }

  .c-paths-arena__deck.is-drawn .c-paths-arena__drawn {
    transform: translateX(calc(100% + 1rem)) rotateY(0);
  }

  .c-paths-arena__squad-name {
    font-size: var(--size-label-m);
  }

  .c-paths-arena__paths {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.45rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-paths-arena__path .c-paths-arena__program,
  .c-paths-arena__deck .c-paths-arena__drawn,
  .c-paths-arena__squad,
  .c-paths-arena__ring {
    transition: none;
  }

  .c-paths-arena__path.is-pulse .c-paths-arena__card {
    animation: none;
  }

  .c-paths-arena__path.is-acting .c-paths-arena__program {
    transform: none;
  }
}
</style>
