import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { Ref } from 'vue';
import { viewHeight } from '@/composables/useMediaQuery';

/** The band of the window that is read, as shares of its height from the top. */
const BAND = { top: 0.3, bottom: 0.4 };

/**
 * The id of the section in view. `beforeFirst` is what is marked while every section is still below the band: the first section, or none.
 * Between two sections the mark stays where it was, and past the last section the last one keeps it.
 */
export function useActiveSection(ids: () => string[], { beforeFirst }: { beforeFirst: 'first' | 'none' }): Ref<string> {
  const active = ref(beforeFirst === 'first' ? (ids()[0] ?? '') : '');
  /* The page's height changes with no scroll when an entry opens or a filter runs. */
  let page: ResizeObserver | null = null;

  function measure(): void {
    const top = viewHeight() * BAND.top;
    const bottom = viewHeight() * BAND.bottom;
    const sections = ids().flatMap((id) => {
      const box = document.getElementById(id)?.getBoundingClientRect();
      return box?.height ? [{ id, box }] : [];
    });
    const first = sections[0];
    const last = sections.at(-1);
    if (!first || !last) return;
    const inBand = sections.find(({ box }) => box.top < bottom && box.bottom > top);
    if (inBand) active.value = inBand.id;
    else if (first.box.top >= bottom) active.value = beforeFirst === 'first' ? first.id : '';
    else if (last.box.bottom <= top) active.value = last.id;
  }

  onMounted(() => {
    addEventListener('scroll', measure, { passive: true });
    page = new ResizeObserver(measure);
    page.observe(document.documentElement);
  });

  watch(() => ids().join(','), measure, { flush: 'post' });

  onBeforeUnmount(() => {
    removeEventListener('scroll', measure);
    page?.disconnect();
  });

  return active;
}
