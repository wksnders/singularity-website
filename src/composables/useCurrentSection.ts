/* Not RouterLink's active state: these routes are siblings, so it would light a section only on its own page. */

import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { RouteLocationRaw } from 'vue-router';
import type { IaSection } from '@/site/ia';

const trim = (path: string) => (path.length > 1 ? path.replace(/\/+$/, '') : path);

export const within = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

export function useCurrentSection(sections: IaSection[]) {
  const route = useRoute();
  const router = useRouter();

  function place(target: RouteLocationRaw | undefined): { path: string; hash: string } | null {
    if (!target) return null;
    try {
      const resolved = router.resolve(target);
      return { path: trim(resolved.path), hash: resolved.hash };
    } catch {
      return null;
    }
  }

  const here = computed(() => trim(route.path));

  /* Deepest match wins: /universe/cards is inside Universe's address but has its own section. */
  const currentSection = computed<IaSection | null>(() => {
    let best: IaSection | null = null;
    let depth = 1;
    for (const section of sections) {
      const path = place(section.to)?.path ?? '';
      if (path.length > depth && within(here.value, path)) {
        best = section;
        depth = path.length;
      }
    }
    return best;
  });

  return { here, place, currentSection };
}
