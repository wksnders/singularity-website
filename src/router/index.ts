import { nextTick } from 'vue';
import {
  createRouter,
  createWebHistory,
  START_LOCATION,
  type RouteRecordRaw,
} from 'vue-router';
import { LOCALE_ROUTE_PATTERN, setLocale } from '@/i18n/locales';
import { t } from '@/content';
import { endHeroIntro } from '@/composables/useChrome';
import { prefersReducedMotion } from '@/composables/useMediaQuery';
import { glideToElement, jumpTo } from '@/site/glide';
import { urls } from '@/data/universe';
import { isHidden, to } from '@/site/links';

/* Locale prefix appears only once a code is added to LOCALES; public anchors and query params never change either way. */
const prefix = LOCALE_ROUTE_PATTERN ? `/:locale(${LOCALE_ROUTE_PATTERN})?` : '';
const path = (segment: string) => (segment ? `${prefix}/${segment}` : `${prefix}/`);

/* The printed QR codes' paths are fixed by the print run: never rename or drop one (.ai/printed-qr-codes.reference.md). */
const PRINTED_BOSSES: Record<string, string> = { invader: 'invader', calebrena: 'calebrena', paths: 'paths-of-terminus' };
const FROM_QR = { from: 'qr' };
const localeOf = (params: Record<string, unknown>) => (params.locale ? { locale: params.locale as string } : {});

const routes: RouteRecordRaw[] = [
  {
    path: path(''),
    name: 'home',
    component: () => import('@/views/HomeView.vue'),
    meta: { titleKey: 'meta.home' },
  },
  {
    path: path('universe'),
    name: 'universe',
    component: () => import('@/views/UniverseView.vue'),
    meta: { titleKey: 'meta.universe' },
  },
  {
    path: path('universe/factions/:factionId'),
    name: 'faction',
    component: () => import('@/views/FactionView.vue'),
    props: true,
  },
  {
    path: path('universe/brands'),
    name: 'brands',
    component: () => import('@/views/BrandsView.vue'),
    meta: { titleKey: 'meta.brands' },
  },
  {
    path: path('universe/brands/:brandId'),
    name: 'brand',
    component: () => import('@/views/BrandView.vue'),
    props: true,
  },
  {
    path: path('universe/characters'),
    name: 'characters',
    component: () => import('@/views/CharactersView.vue'),
    meta: { titleKey: 'meta.characters' },
  },
  {
    path: path('universe/characters/:characterId'),
    name: 'character',
    component: () => import('@/views/CharacterView.vue'),
    props: true,
  },
  {
    path: path('universe/cards'),
    name: 'cards',
    component: () => import('@/views/CardsView.vue'),
    meta: { titleKey: 'meta.cards' },
  },
  {
    path: path('universe/incursions'),
    name: 'incursions',
    component: () => import('@/views/IncursionsView.vue'),
    meta: { titleKey: 'meta.incursions' },
  },
  {
    path: path('universe/incursions/:aiId'),
    name: 'incursion',
    component: () => import('@/views/IncursionView.vue'),
    props: true,
  },
  {
    path: path('universe/universal'),
    name: 'universal',
    component: () => import('@/views/UniversalView.vue'),
    meta: { titleKey: 'meta.universal' },
  },
  {
    path: path('story'),
    name: 'story',
    component: () => import('@/views/StoryView.vue'),
    meta: { titleKey: 'meta.story' },
  },
  {
    path: path('learn'),
    name: 'learn',
    component: () => import('@/views/LearnView.vue'),
    meta: { titleKey: 'meta.learn' },
  },
  {
    path: path('learn/deck-building'),
    name: 'deckBuilding',
    component: () => import('@/views/DeckBuildingView.vue'),
    meta: { titleKey: 'meta.deckBuilding' },
  },
  {
    path: path('learn/rules'),
    name: 'rules',
    component: () => import('@/views/RulesView.vue'),
    meta: { titleKey: 'meta.rules' },
  },
  {
    path: path('learn/modes'),
    name: 'modes',
    component: () => import('@/views/ModesView.vue'),
    meta: { titleKey: 'meta.modes' },
  },
  {
    path: path('learn/competition'),
    name: 'competition',
    component: () => import('@/views/CompetitionView.vue'),
    meta: { titleKey: 'meta.competition' },
  },
  {
    path: path('learn/faq'),
    name: 'faq',
    component: () => import('@/views/FaqView.vue'),
    meta: { titleKey: 'meta.faq' },
  },
  {
    path: path('news'),
    name: 'news',
    component: () => import('@/views/NewsView.vue'),
    meta: { titleKey: 'meta.news' },
  },
  {
    path: path('community'),
    name: 'community',
    component: () => import('@/views/CommunityView.vue'),
    meta: { titleKey: 'meta.community' },
  },
  {
    path: path('privacy'),
    name: 'privacy',
    component: () => import('@/views/PrivacyView.vue'),
    meta: { titleKey: 'meta.privacy' },
  },
  {
    path: path('start'),
    redirect: (r) => ({ name: 'learn', params: localeOf(r.params), query: FROM_QR }),
  },
  {
    path: path('rules'),
    redirect: (r) => ({ name: 'rules', params: localeOf(r.params), query: FROM_QR }),
  },
  {
    path: path(`start/incursions/:boss(${Object.keys(PRINTED_BOSSES).join('|')})`),
    redirect: (r) => ({
      name: 'incursion',
      params: { ...localeOf(r.params), aiId: PRINTED_BOSSES[r.params.boss as string] },
      query: FROM_QR,
    }),
  },
  {
    path: path('architech'),
    component: () => import('@/views/SoonView.vue'),
    beforeEnter: () => {
      if (!urls.architech) return to('soon');
      window.location.replace(urls.architech);
      return false;
    },
  },
  {
    path: path('soon'),
    name: 'soon',
    component: () => import('@/views/SoonView.vue'),
    meta: { titleKey: 'meta.soon' },
  },
  {
    path: `${prefix}/:pathMatch(.*)*`,
    name: 'not-found',
    component: () => import('@/views/SoonView.vue'),
    meta: { titleKey: 'meta.notFound', notFound: true },
  },
];

const hashId = (hash: string): string => {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return hash.slice(1);
  }
};

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(target, from, savedPosition) {
    if (savedPosition) {
      jumpTo(savedPosition.top);
      return false;
    }
    /* A query-only change (a filter) leaves the page where it is. A repeat of the same address with a hash is a second click on an in-page link (vue-router passes the current route as both `to` and `from`) and glides again, so a query write that changes nothing must skip navigating (useQuery.ts, useStack.ts). */
    const samePlace = target.path === from.path && target.hash === from.hash;
    const repeat = target.fullPath === from.fullPath;
    if (samePlace && !(repeat && target.hash)) return false;
    if (target.hash) {
      /* Not `{ el }`: the router would measure a target inside the home hero's sticky dock where it waits, not where it lands. */
      const el = document.getElementById(hashId(target.hash));
      if (el) return glideToElement(el, from === START_LOCATION).then(() => false as const);
      return { el: target.hash, behavior: prefersReducedMotion() ? 'auto' : 'smooth' };
    }
    jumpTo(0);
    return false;
  },
});

router.beforeEach((target) => {
  setLocale(target.params.locale);
  if (isHidden({ name: target.name ?? undefined })) return to('soon');
});

router.afterEach(async (target, from) => {
  const key = target.meta.titleKey;
  if (typeof key === 'string') document.title = t(key);
  /* Home's entrance hides and dims the nav on a cold load only. Must run before Home mounts, or the nav dips on in-app arrival. */
  if (from !== START_LOCATION) endHeroIntro();

  /* Move focus to <main> (tabindex="-1") so keyboard and screen-reader users land on the new page, except on cold load, on a hash target (scrollBehavior owns those), and on a same-path change, where useQueryFilter's router.replace would steal focus mid-keystroke. */
  if (from === START_LOCATION) return;
  if (target.hash) return;
  if (target.path === from.path) return;

  await nextTick();
  /* preventScroll: scrollBehavior has already decided where the page sits. */
  document.getElementById('main')?.focus({ preventScroll: true });
});
