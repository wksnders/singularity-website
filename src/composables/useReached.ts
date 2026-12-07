import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { Ref } from 'vue';
import { useIntersection } from './useIntersection';
import { viewHeight } from './useMediaQuery';

/** `target` is a getter so it can read template refs. True once its element's bottom edge is in view or above it; false again when it drops back below the bottom of the view. Measured on scroll only while `within` is on screen, and again whenever `target` changes. */
export function useReached(target: () => HTMLElement | null, within: Readonly<Ref<HTMLElement | null>>) {
  const reached = ref(false);
  let frame = 0;
  let onScreen = false;

  const measure = () => {
    frame = 0;
    const rect = target()?.getBoundingClientRect();
    reached.value = Boolean(rect && rect.height > 0 && rect.bottom <= viewHeight());
  };

  const schedule = () => {
    if (onScreen && !frame) frame = requestAnimationFrame(measure);
  };

  watch(target, schedule, { flush: 'post' });

  useIntersection(within, (entry) => {
    onScreen = entry.isIntersecting;
    schedule();
  });

  onMounted(() => {
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
  });

  onBeforeUnmount(() => {
    removeEventListener('scroll', schedule);
    removeEventListener('resize', schedule);
    cancelAnimationFrame(frame);
  });

  return reached;
}
