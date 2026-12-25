<script setup lang="ts">
/* Click-to-play only: the iframe mounts on a user gesture and cc_load_policy=1 keeps captions on by default. */
import { nextTick, ref, watch } from 'vue';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import { useWarmArt } from '@/composables/useWarmArt';
import { t } from '@/content';
import { asset, pictureSources } from '@/site/links';
import { scaledSizes } from '@/site/pageScale';

const props = withDefaults(
  defineProps<{
    youTubeId?: string | null;
    title: string;
    placeholder?: string;
    ratio?: string;
    /** An asset path: the still, logo included. */
    poster?: string | null;
    /** Holds the poster back: on Home, until the hero's entrance is over. */
    deferPoster?: boolean;
    /** The poster's drawn width, as an <img> `sizes`. */
    sizes?: string;
    /** Seconds into the video that playback begins. */
    start?: number;
    /** Words on the poster's lower edge, hidden from screen readers: `title` is what the button says. */
    caption?: string;
  }>(),
  { placeholder: '[ poster frame — 16:9 ]', ratio: '16 / 9', poster: null, deferPoster: false, sizes: undefined, start: 0, caption: undefined },
);

const emit = defineEmits<{ play: [] }>();

/* The player's width on Home, used when no `sizes` is passed: 640px at most, the reading column's padding below that. */
const POSTER_SIZES = '(min-width: 680px) 640px, calc(100vw - 40px)';

const playing = ref(false);
const frame = ref<HTMLIFrameElement | null>(null);

watch(playing, async (on) => {
  if (!on) return;
  emit('play');
  await nextTick();
  frame.value?.focus({ preventScroll: true });
});

/* Autoplay needs a recent user gesture: call soon after a click. */
defineExpose({ play: () => (playing.value = true) });

const warm = useWarmArt();

/* Keep the youtube-nocookie host: it sets no tracking cookie until playback starts, which is what keeps this out of consent-banner scope. */
const src = () =>
  `https://www.youtube-nocookie.com/embed/${props.youTubeId}?autoplay=1&cc_load_policy=1${props.start ? `&start=${props.start}` : ''}`;
</script>

<template>
  <div class="c-video">
    <div v-if="poster" class="c-video__poster" :style="{ aspectRatio: ratio }" aria-hidden="true">
      <picture v-if="!deferPoster">
        <source v-for="source in pictureSources(poster)" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="scaledSizes(sizes ?? POSTER_SIZES)" />
        <img class="c-video__poster-img" :src="asset(poster)" alt="" :loading="warm ? 'eager' : 'lazy'" decoding="async" />
      </picture>
    </div>
    <ArtFrame v-else :ratio="ratio" radius="l" :placeholder="placeholder" />

    <button
      v-if="!playing"
      type="button"
      class="c-video__play"
      :aria-label="`${t('video.play')}: ${title}`"
      @click="playing = true"
    >
      <span class="c-video__disc" aria-hidden="true"><span class="c-video__tri" /></span>
      <span v-if="caption" class="c-video__caption" aria-hidden="true">{{ caption }}</span>
    </button>

    <iframe
      v-else-if="youTubeId"
      ref="frame"
      class="c-video__frame"
      :src="src()"
      :title="title"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
      allowfullscreen
    />

    <div v-else class="c-video__pending" role="status">
      <div>
        <MonoLabel tone="accent">{{ t('video.pendingKicker') }}</MonoLabel>
        <p class="c-video__pending-text">{{ t('video.pendingBody') }}</p>
        <UiButton variant="secondary" @click="playing = false">
          {{ t('video.backToPoster') }}
        </UiButton>
      </div>
    </div>
  </div>
</template>

<style>
.c-video {
  position: relative;
  border: 1px solid rgba(var(--rgb-ink), 0.12);
  border-radius: var(--radius-l);
  overflow: hidden;
}

.c-video__poster {
  position: relative;
  background: var(--color-surface);
}

.c-video__poster picture {
  display: contents;
}

.c-video__poster-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.c-video__play {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border: 0;
  background: linear-gradient(0deg, rgba(var(--rgb-bg), 0.5), rgba(var(--rgb-bg), 0.1));
  cursor: pointer;
}

.c-video__disc {
  width: 4.5rem;
  height: 4.5rem;
  display: grid;
  place-items: center;
  border-radius: var(--radius-pill);
  background: rgba(var(--rgb-accent), 0.92);
  box-shadow: 0 0 2.5rem rgba(var(--rgb-accent), 0.55);
}

.c-video__tri {
  width: 0;
  height: 0;
  margin-left: 0.3125rem;
  border-left: 1.125rem solid var(--color-on-accent);
  border-top: 0.6875rem solid transparent;
  border-bottom: 0.6875rem solid transparent;
}

.c-video__caption {
  position: absolute;
  inset: auto var(--space-4) 0 0;
  padding: var(--space-8) 0 clamp(0.7rem, 1.6vw, 1.25rem) clamp(0.9rem, 2vw, 1.5rem);
  font-size: clamp(1.0625rem, 1.35vw, 1.25rem);
  line-height: 1.3;
  text-align: left;
  color: var(--color-ink);
  text-shadow: var(--shadow-on-art);
}

.c-video__play:has(.c-video__caption) {
  background: linear-gradient(0deg, rgba(var(--rgb-bg), 0.88), rgba(var(--rgb-bg), 0.12) 45%, transparent);
}

.c-video__frame {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  background: var(--color-bg);
}

.c-video__pending {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: var(--space-6);
  text-align: center;
  background: rgba(var(--rgb-bg), 0.94);
}

.c-video__pending-text {
  margin: var(--space-3) auto var(--space-4);
  max-width: 44ch;
  font-size: var(--size-body);
  line-height: 1.6;
  color: var(--color-ink-muted);
}
</style>
