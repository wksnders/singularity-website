import { onBeforeUnmount, onMounted, watch } from 'vue';

/** Runs `frame` in requestAnimationFrame on scroll and resize while one of `targets` is on screen, so `frame` should write to elements rather than to reactive state. */
export function useScrollFrame(targets: () => (Element | null | undefined)[], frame: () => void, options?: IntersectionObserverInit) {
  let raf = 0;
  let io: IntersectionObserver | undefined;
  const onScreen = new Set<Element>();

  const run = () => {
    raf = 0;
    frame();
  };

  const request = () => {
    if (!raf) raf = requestAnimationFrame(run);
  };

  const onMove = () => {
    if (onScreen.size) request();
  };

  const observe = (els: (Element | null | undefined)[]) => {
    if (!io) return;
    io.disconnect();
    onScreen.clear();
    for (const el of els) if (el) io.observe(el);
    request();
  };

  /* A target that mounts after this component is observed once it appears. */
  watch(targets, observe, { flush: 'post' });

  onMounted(() => {
    io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) onScreen.add(entry.target);
        else onScreen.delete(entry.target);
      }
      request();
    }, options);
    observe(targets());
    addEventListener('scroll', onMove, { passive: true });
    addEventListener('resize', request);
  });

  onBeforeUnmount(() => {
    io?.disconnect();
    removeEventListener('scroll', onMove);
    removeEventListener('resize', request);
    cancelAnimationFrame(raf);
  });

  return { request };
}
