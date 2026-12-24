import { nextTick, onBeforeUnmount } from 'vue';
import { NavigationFailureType, isNavigationFailure, useRouter } from 'vue-router';
import type { RouteLocationNormalized } from 'vue-router';
import { glideToElement, jumpTo, plainClick } from '@/site/glide';

/* router/index.ts neither scrolls nor moves focus on a query-only change, so a menu link that makes one does both here. */
async function land(target: RouteLocationNormalized, from: RouteLocationNormalized, duplicated: boolean): Promise<void> {
  /* The router calls /learn and /learn/ duplicates, though their paths differ. */
  if (!duplicated && target.path !== from.path) return;
  if (target.hash && (duplicated || target.hash !== from.hash)) return;
  await nextTick();
  const anchor = target.hash ? document.getElementById(target.hash.slice(1)) : null;
  if (anchor) {
    void glideToElement(anchor, true);
    return;
  }
  jumpTo(0);
  document.getElementById('main')?.focus({ preventScroll: true });
}

export function useMenuLanding() {
  const router = useRouter();
  let stopLanding = (): void => {};

  /* For a capture-phase listener: a navigation with nothing to load finishes before the click bubbles up to the menu. */
  function landFrom(event: MouseEvent): void {
    const link = (event.target as Element | null)?.closest('a');
    if (!link || link.target === '_blank' || !plainClick(event)) return;
    const href = link.getAttribute('href');
    stopLanding();
    const stops = [
      router.afterEach((target, from, failure) => {
        /* Another navigation, such as a filter tapped while the link's page loads, can finish before the link's own. */
        if (router.resolve((target.redirectedFrom ?? target).fullPath).href !== href) return;
        /* A double tap cancels its own first navigation, and the second still has to land. */
        if (isNavigationFailure(failure, NavigationFailureType.cancelled)) return;
        stopLanding();
        const duplicated = isNavigationFailure(failure, NavigationFailureType.duplicated);
        if (!failure || duplicated) void land(target, from, duplicated);
      }),
      /* A navigation that throws skips afterEach, and the router logs the error only when nothing listens for it. */
      router.onError((error) => {
        stopLanding();
        console.error(error);
      }),
    ];
    stopLanding = () => stops.forEach((stop) => stop());
  }

  onBeforeUnmount(() => stopLanding());

  return { landFrom };
}
