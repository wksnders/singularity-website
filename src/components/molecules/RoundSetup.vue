<script setup lang="ts">
import { computed, ref } from 'vue';
import { t } from '@/content';
import { calebrenaTableArt } from '@/data/universe';
import { asset, pictureSources } from '@/site/links';
import { tokenSources } from '@/site/modes';
import { scaledSizes } from '@/site/pageScale';

const props = defineProps<{
  mutationBack: string;
  fold: boolean;
}>();

/* Kept here, as the fold itself comes and goes with the window's width. */
const open = ref(false);
const onToggle = (event: Event) => (open.value = (event.target as HTMLDetailsElement).open);

const SIZES = { card: '46px', token: '72px' };

const picture = (path: string) => ({ src: asset(path), sources: pictureSources(path) });
const backs = computed(() => [calebrenaTableArt.architechBack, props.mutationBack].map(picture));

const rows = computed(() =>
  (
    [
      { key: 'modifiers', token: null },
      { key: 'squads', token: { ...tokenSources('battery'), width: 240, height: 171 } },
      { key: 'first', token: { ...tokenSources('runtime-priority'), width: 240, height: 252 } },
    ] as const
  ).map((row) => ({ ...row, title: t(`incursions.round.before.${row.key}.title`), body: t(`incursions.round.before.${row.key}.body`) })),
);
</script>

<template>
  <component :is="fold ? 'details' : 'div'" class="c-round-setup" :class="{ 'c-round-setup--fold': fold }" v-bind="fold ? { open, onToggle } : {}">
    <component :is="fold ? 'summary' : 'div'" class="c-round-setup__head">
      <h3 class="c-round-setup__title">{{ t('incursions.round.before.title') }}</h3>
    </component>
    <ol class="c-round-setup__rows">
      <li v-for="row in rows" :key="row.key" class="c-round-setup__row">
        <span class="c-round-setup__art">
          <img
            v-if="row.token"
            :src="row.token.src"
            :srcset="row.token.srcset"
            :sizes="scaledSizes(SIZES.token)"
            alt=""
            :width="row.token.width"
            :height="row.token.height"
            loading="lazy"
            decoding="async"
          />
          <template v-else>
            <picture v-for="back in backs" :key="back.src" class="c-round-setup__card">
              <source v-for="source in back.sources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="scaledSizes(SIZES.card)" />
              <img :src="back.src" alt="" width="480" height="671" loading="lazy" decoding="async" />
            </picture>
          </template>
        </span>
        <div>
          <h4 class="c-round-setup__name">{{ row.title }}</h4>
          <p class="c-round-setup__body">{{ row.body }}</p>
        </div>
      </li>
    </ol>
  </component>
</template>

<style>
.c-round-setup {
  --art: 4.5rem;
  --card: 2.9rem;
}

.c-round-setup__title {
  font-family: var(--font-display);
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1.2;
}

.c-round-setup__rows {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-8);
  margin-top: 0.9rem;
  padding: 0;
  list-style: none;
}

.c-round-setup__row {
  display: grid;
  grid-template-columns: var(--art) minmax(0, 1fr);
  align-items: start;
  gap: var(--space-4);
}

.c-round-setup__art {
  display: flex;
  align-items: center;
}

.c-round-setup__art img {
  display: block;
  width: 100%;
  height: auto;
}

.c-round-setup__card {
  flex: none;
  width: var(--card);
}

.c-round-setup__card img {
  border-radius: 0.3rem;
  box-shadow: var(--elevation-2);
}

.c-round-setup__card + .c-round-setup__card {
  margin-left: -1.3rem;
  rotate: 6deg;
}

.c-round-setup__name {
  font-family: var(--font-display);
  font-size: var(--size-h3);
  font-weight: 700;
  line-height: 1.2;
}

.c-round-setup__body {
  margin-top: 0.2rem;
  line-height: 1.45;
  color: var(--color-ink-muted);
}

@media (min-width: 60em) {
  .c-round-setup {
    --art: 3.5rem;
    --card: 2.3rem;
  }

  .c-round-setup__title {
    font-size: 1.5rem;
  }

  .c-round-setup__rows {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-4);
  }
}

.c-round-setup--fold {
  --art: 3.25rem;
  --card: 2.2rem;

  border-block: 1px solid var(--color-line-strong);
}

.c-round-setup--fold .c-round-setup__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 3.25rem;
  list-style: none;
  cursor: pointer;
}

.c-round-setup--fold .c-round-setup__head::-webkit-details-marker {
  display: none;
}

.c-round-setup--fold .c-round-setup__head::after {
  content: '';
  width: 0.6rem;
  height: 0.6rem;
  margin-right: 0.3rem;
  border: solid var(--color-threat-text);
  border-width: 0 2px 2px 0;
  rotate: 45deg;
  translate: 0 -0.15rem;
}

.c-round-setup--fold[open] .c-round-setup__head::after {
  rotate: 225deg;
  translate: 0 0.15rem;
}

.c-round-setup--fold .c-round-setup__title {
  font-size: 1.375rem;
}

.c-round-setup--fold .c-round-setup__rows {
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  margin: var(--space-1) 0 var(--space-4);
}

.c-round-setup--fold .c-round-setup__row {
  gap: var(--space-3);
}
</style>
