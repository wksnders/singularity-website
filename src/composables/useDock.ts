/* Content docked under a pinned stage holds still while the stage holds, but the browser's own scrolls to it (focus, links, find-in-page) assume it moved with the page. */
import { onBeforeUnmount, onMounted } from 'vue';
import type { Ref } from 'vue';
import { useSeekCatch } from '@/composables/useSeekCatch';
import { jumpTo, registerHold } from '@/site/glide';

export interface DockOpts {
  docked: Readonly<Ref<boolean>>;
  /** Px of hold left from scroll position `y`; takes and returns window px, as scroll positions are. */
  holdLeft: (y: number) => number;
  below: Readonly<Ref<HTMLElement | null>>;
  vh: Readonly<Ref<number>>;
  pageW: Readonly<Ref<number>>;
}

/** Pushes the browser's scrolls into `below` on by the hold left; returns its focusin handler. */
export function useDock({ docked, holdLeft, below, vh, pageW }: DockOpts): (event: FocusEvent) => void {
  useSeekCatch({ docked, holdLeft, vh, pageW });

  let unregisterHold = () => {};
  onMounted(() => {
    unregisterHold = registerHold((el) => (docked.value && below.value?.contains(el) ? holdLeft(window.scrollY) : 0));
  });
  onBeforeUnmount(() => unregisterHold());

  return (event) => {
    const target = event.target as Element;
    if (!docked.value || !target.matches(':focus-visible')) return;
    const left = holdLeft(window.scrollY);
    /* Client rects against the window's height, in window px as the scroll is: the target may sit under more zoom than the page that docks it. */
    if (left > 0 && target.getBoundingClientRect().bottom > vh.value) {
      jumpTo(window.scrollY + left);
      const overshoot = target.getBoundingClientRect().bottom - vh.value;
      if (overshoot > 0) jumpTo(window.scrollY + overshoot);
    }
  };
}
