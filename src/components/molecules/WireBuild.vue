<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { useSeen } from '@/composables/useSeen';
import { tokenMs } from '@/site/calebrena';

withDefaults(defineProps<{ as?: 'div' | 'li' }>(), { as: 'div' });
const emit = defineEmits<{ seen: [] }>();

const root = ref<HTMLElement | null>(null);
const built = ref(false);
let settle: ReturnType<typeof setTimeout> | undefined;

useSeen(root, () => {
  emit('seen');
  settle = setTimeout(() => (built.value = true), tokenMs(root.value ?? document.documentElement, '--dur-cal-wire-settle'));
});

onBeforeUnmount(() => clearTimeout(settle));
</script>

<template>
  <component :is="as" ref="root" class="c-wire-build" :class="{ 'is-built': built }">
    <slot />
    <div class="c-wire-build__wire" aria-hidden="true"></div>
  </component>
</template>

<style>
@property --wire-cut {
  syntax: '<percentage>';
  inherits: true;
  initial-value: 0%;
}

/* What it wraps is in the DOM from the start, under the wire, so screen readers and print read it. */
.c-wire-build {
  --wire-cut: 0%;
  --wire-ground: var(--color-bg);

  position: relative;
  isolation: isolate;
}

.c-wire-build__wire {
  position: absolute;
  inset: -1px;
  z-index: var(--z-top);
  pointer-events: none;
  clip-path: inset(var(--wire-cut) 0 0 0);
  background: var(--wire-ground) var(--pattern-lattice-wire) center / 34px auto;
  box-shadow: inset 0 0 0 1px rgba(var(--rgb-ink), 0.35);
  border-radius: inherit;
  transition: --wire-cut var(--dur-cal-reveal) var(--ease-in-out);
}

.c-wire-build__wire::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: var(--wire-cut);
  height: 2px;
  background: var(--color-ink);
  box-shadow:
    0 0 1rem rgba(var(--rgb-threat), 1),
    0 0 0.3rem var(--color-ink-bright);
}

.c-wire-build__wire::after {
  content: '';
  position: absolute;
  inset: 0;
  background:
    linear-gradient(135deg, transparent calc(50% - 0.5px), rgba(var(--rgb-ink), 0.25) 50%, transparent calc(50% + 0.5px)),
    linear-gradient(45deg, transparent calc(50% - 0.5px), rgba(var(--rgb-ink), 0.25) 50%, transparent calc(50% + 0.5px));
}

.c-wire-build.is-built {
  --wire-cut: 101%;
}

@media (prefers-reduced-motion: reduce), print {
  .c-wire-build__wire {
    display: none;
  }
}
</style>
