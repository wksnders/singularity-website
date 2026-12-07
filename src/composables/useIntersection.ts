import { onBeforeUnmount, onMounted } from 'vue';
import type { Ref } from 'vue';

/** Calls `onChange` with `target`'s IntersectionObserver entry for as long as the component is mounted; `stop` ends it early. */
export function useIntersection(target: Readonly<Ref<Element | null>>, onChange: (entry: IntersectionObserverEntry) => void, options?: IntersectionObserverInit) {
  let io: IntersectionObserver | undefined;

  const stop = () => {
    io?.disconnect();
    io = undefined;
  };

  onMounted(() => {
    if (!target.value) return;
    io = new IntersectionObserver(([entry]) => entry && onChange(entry), options);
    io.observe(target.value);
  });

  onBeforeUnmount(stop);

  return { stop };
}
