<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import { pictureSources } from '@/site/links';
import type { Art, ArtSource } from '@/data/types';
import type { ResolvedLink } from '@/site/links';

const props = withDefaults(
  defineProps<{
    link: ResolvedLink;
    label: string;
    note?: string;
    art?: Art | null;
    shape?: 'picture' | 'card';
    sources?: ArtSource[];
    sizes?: string;
    arrow?: boolean;
  }>(),
  { note: '', art: null, shape: 'card', sources: undefined, sizes: '130px' },
);

const route = useRoute();
const router = useRouter();

/* RouterLink ignores query and hash, so it would mark every Cards or Community row current. */
const current = computed(() =>
  props.link.to && router.resolve(props.link.to).fullPath === route.fullPath ? 'page' : 'false',
);

const decorative = computed(() => (props.art ? { ...props.art, alt: '' } : null));
</script>

<template>
  <BaseLink :link="link" class="c-menu-tile" :class="`c-menu-tile--${shape}`" :aria-current="current">
    <span class="c-menu-tile__art" aria-hidden="true">
      <ArtFrame :art="decorative" ratio="auto" placeholder="" :sources="sources ?? pictureSources(art?.src ?? null)" :sizes="sizes" />
    </span>
    <span class="c-menu-tile__text">
      <span class="c-menu-tile__label">
        {{ label }}
        <svg v-if="arrow" class="c-menu-tile__arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </span>
      <span v-if="note" class="c-menu-tile__note">{{ note }}</span>
      <slot />
    </span>
  </BaseLink>
</template>

<style>
.c-menu-tile {
  border-radius: var(--radius-m);
  overflow: hidden;
  color: var(--color-ink);
  background: rgba(var(--rgb-ink), 0.05);
}

.c-menu-tile:hover {
  color: var(--color-ink);
  text-decoration: none;
}

.c-menu-tile[aria-current='page']:not(:focus-visible) {
  box-shadow: 0 0 0 1px rgba(var(--rgb-accent), 0.55);
}

.c-menu-tile .c-art {
  height: 100%;
  background: none;
}

.c-menu-tile .c-art__img {
  transition: filter var(--dur-2) var(--ease-out);
}

.c-menu-tile:is(:hover, :focus-visible) .c-art__img {
  filter: brightness(1.12);
}

.c-menu-tile__label {
  display: block;
  font-size: var(--menu-label, var(--size-body-l));
  font-weight: 600;
  line-height: 1.2;
}

.c-menu-tile__note {
  display: block;
  margin-top: 0.125rem;
  font-size: var(--size-m);
  line-height: 1.3;
  color: var(--color-ink-muted);
}

.c-menu-tile--card {
  display: flex;
  align-items: stretch;
  min-height: 3.25rem;
}

.c-menu-tile--card:hover {
  background: rgba(var(--rgb-ink), 0.09);
}

.c-menu-tile--card .c-menu-tile__art {
  position: relative;
  flex: 0 0 var(--menu-thumb, 4.5rem);
}

.c-menu-tile--card .c-art {
  position: absolute;
  inset: 0;
}

.c-menu-tile--card .c-menu-tile__text {
  align-self: center;
  min-width: 0;
  padding: var(--space-1) var(--menu-inset);
}

.c-menu-tile--picture {
  position: relative;
  display: block;
  height: 100%;
}

.c-menu-tile--picture .c-menu-tile__art {
  position: absolute;
  inset: 0;
}

.c-menu-tile--picture .c-menu-tile__text {
  position: absolute;
  inset: auto 0 0;
  padding: 2.25rem var(--menu-inset) var(--menu-foot, 0.75rem);
  background: var(--scrim-menu);
}

.c-menu-tile--picture .c-menu-tile__label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.c-menu-tile__arrow {
  flex: 0 0 auto;
  width: 1.125rem;
  height: 1.125rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
