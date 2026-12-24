<script setup lang="ts">
import { computed, defineAsyncComponent, watch } from 'vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import MenuTile from '@/components/molecules/MenuTile.vue';
import { t } from '@/content';
import { factions } from '@/data/universe';
import { useMediaQuery } from '@/composables/useMediaQuery';
import { refreshToday, today, wideFocal } from '@/site/characters';
import { environmentSources, resolveLink, to } from '@/site/links';
import type { IaItem, IaSection } from '@/site/ia';

const RulesLookup = defineAsyncComponent(() => import('@/components/molecules/RulesLookup.vue'));

const props = defineProps<{ section: IaSection; open: boolean }>();

/* Keep in step with the 75em @media block below. */
const roomy = useMediaQuery('(min-width: 75em)');

const blocks = computed(() => (props.section.menu ?? []).filter((block) => block.kind !== 'featured' || roomy.value));

const label = (item: IaItem) => t(`ia.${item.key}.label`);
const note = (item: IaItem) => (item.note ? t(`ia.${item.key}.note`, { count: item.count ?? 0 }) : '');

const showsToday = (item: IaItem) => Boolean(item.today) && !roomy.value;
const todayWide = computed(() => ({ ...today.value.sceneArt, focal: wideFocal(today.value) }));

watch(
  () => props.open,
  (open) => {
    if (open) refreshToday();
  },
);
</script>

<template>
  <div class="c-mega">
    <div class="c-mega__inner l-wrap" :class="`c-mega__inner--${section.key}`">
      <template v-for="(block, i) in blocks" :key="i">
        <MenuTile
          v-if="block.kind === 'picture'"
          shape="picture"
          :link="resolveLink(block.item)"
          :label="label(block.item)"
          :note="note(block.item)"
          :art="block.item.art"
          :arrow="block.item.arrow"
          sizes="400px"
        />

        <RulesLookup
          v-else-if="block.kind === 'rules'"
          :link="resolveLink(block.item)"
          :label="label(block.item)"
          :art="block.item.art"
          :open="open"
          sizes="400px"
        />

        <div v-else-if="block.kind === 'factions'" class="c-mega__factions">
          <MenuTile
            v-for="faction in factions"
            :key="faction.id"
            shape="picture"
            class="c-mega__faction"
            :style="{ '--faction': faction.color }"
            :link="{ to: to('faction', { factionId: faction.id }), external: false }"
            :label="faction.name"
            :art="faction.environment"
            :sources="environmentSources(faction.id)"
            sizes="260px"
          />
        </div>

        <div v-else-if="block.kind === 'cards'" class="c-mega__cards" :class="{ 'has-today': block.items.some(showsToday) }">
          <MenuTile
            v-for="item in block.items"
            :key="item.key"
            :shape="showsToday(item) ? 'picture' : 'card'"
            :link="resolveLink(item)"
            :label="label(item)"
            :note="note(item)"
            :art="showsToday(item) ? todayWide : item.art"
            :sizes="showsToday(item) ? '300px' : undefined"
          />
        </div>

        <MenuTile
          v-else-if="block.kind === 'featured'"
          shape="picture"
          class="c-mega__featured"
          :link="{ to: to('character', { characterId: today.id }), external: false }"
          :label="today.name"
          :art="today.sceneArt"
          sizes="200px"
        >
          <span class="c-mega__featured-label"><span>{{ t('chrome.featured') }}</span></span>
        </MenuTile>

        <div v-else class="c-mega__list">
          <MonoLabel tone="faint" class="c-mega__title">{{ t(`ia.${block.key}.label`) }}</MonoLabel>
          <BaseLink v-for="item in block.items" :key="item.key" :link="resolveLink(item)" class="c-mega__row">
            <span class="c-mega__label">{{ label(item) }}</span>
            <span v-if="item.note" class="c-mega__note">{{ note(item) }}</span>
          </BaseLink>
        </div>
      </template>
    </div>
  </div>
</template>

<style>
/* Positions against `.c-nav`: giving `.c-nav__item` a position of its own moves the panel onto the chevron. */
.c-mega {
  --mega-tall: 15rem;
  --menu-inset: 0.875rem;
  position: absolute;
  inset-inline: 0;
  top: 100%;
  max-height: calc(100vh - var(--nav-height));
  max-height: calc(100dvh - var(--nav-height));
  overflow-y: auto;
  overscroll-behavior: contain;
  border-top: 1px solid var(--color-line);
  background: var(--color-surface);
  box-shadow: 0 1.5rem 3rem rgba(var(--rgb-bg), 0.6);
}

.c-mega__inner {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: var(--space-5);
  padding-block: var(--space-6);
}

.c-mega__inner--universe {
  grid-template: var(--mega-tall) / minmax(0, 1.15fr) minmax(0, 1.4fr) minmax(0, 1.15fr);
}

.c-mega__inner--learn {
  grid-template: var(--mega-tall) / minmax(0, 1fr) minmax(0, 1fr) 18.75rem;
}

.c-mega__inner--community {
  grid-template: var(--mega-tall) / minmax(0, 1fr) minmax(0, 1fr) 19rem;
}

.c-mega__factions {
  --menu-label: var(--size-body-s);
  display: grid;
  grid-template: repeat(2, minmax(0, 1fr)) / repeat(2, minmax(0, 1fr));
  gap: 0.625rem;
}

.c-mega__faction {
  border-bottom: 3px solid var(--faction);
}

.c-mega__cards {
  display: grid;
  grid-auto-rows: minmax(0, 1fr);
  gap: 0.625rem;
}

.c-mega__inner--community .c-mega__cards {
  --menu-thumb: 5rem;
}

.c-mega__inner--learn .c-mega__cards {
  --menu-thumb: 4rem;
}

.c-mega__inner--cards .c-mega__cards {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: minmax(4.625rem, auto);
  gap: 0.875rem;
}

.c-mega__cards.has-today {
  grid-template-rows: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr);
}

@media (min-width: 68.75em) {
  .c-mega__inner--cards .c-mega__cards {
    grid-template-columns: 1.25fr 1.15fr 1.3fr 1.1fr 1fr;
  }
}

@media (min-width: 75em) {
  .c-mega__inner--universe {
    grid-template-columns: minmax(0, 15.5fr) minmax(0, 22.4fr) minmax(0, 15.75fr) minmax(0, 10.75fr);
    column-gap: 1.125rem;
  }

  .c-mega__inner--community {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 21.25rem;
  }
}

.c-mega__featured {
  transform: perspective(56.25rem) rotateY(-10deg);
  transform-origin: 100% 50%;
}

.c-mega__featured:not(:focus-visible) {
  box-shadow:
    0 0 0 1px var(--color-line),
    -0.1875rem 0.5rem 1.125rem rgba(var(--rgb-shade), 0.35);
}

.c-mega__featured-label {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  font-size: var(--size-m);
  line-height: 1.4;
  color: var(--color-ink-muted);
  transition:
    grid-template-rows var(--dur-2) var(--ease-out),
    opacity var(--dur-2) var(--ease-out);
}

.c-mega__featured-label > span {
  min-height: 0;
  overflow: hidden;
}

.c-mega__featured:is(:hover, :focus-visible) .c-mega__featured-label {
  grid-template-rows: 1fr;
  opacity: 1;
}

.c-mega__title {
  display: block;
  margin-bottom: var(--space-3);
}

.c-mega__row {
  display: block;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-s);
  color: var(--color-ink);
}

.c-mega__row:hover {
  background: rgba(var(--rgb-ink), 0.07);
  color: var(--color-ink);
  text-decoration: none;
}

.c-mega__label {
  display: block;
  font-size: var(--size-m);
  font-weight: 500;
}

.c-mega__note {
  display: block;
  margin-top: 0.125rem;
  font-size: var(--size-label-m);
  color: var(--color-ink-soft);
}
</style>
