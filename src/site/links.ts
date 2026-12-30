
import type { LocationQueryRaw, RouteLocationRaw } from 'vue-router';
import { currentLocale, DEFAULT_LOCALE, LOCALE_ROUTE_PATTERN } from '@/i18n/locales';
import { urls } from '@/data/universe';
import { CARD_WIDTHS } from '@/data/programs';
import { ART_WIDTHS } from '@/data/universe';
import { pad } from '@/site/format';
import type { ArtSource, OutboundKey, TryRoute } from '@/data/types';

const HAS_LOCALE_SEGMENT = LOCALE_ROUTE_PATTERN.length > 0;

/** Hidden route names: the router redirects them to Soon and each isHidden() guard drops its link (named-route objects only); public/sitemap.xml must be edited by hand to match. */
const HIDDEN_ROUTES: ReadonlySet<string> = new Set(['story', 'news']);

export function isHidden(target: RouteLocationRaw | undefined): boolean {
  return typeof target === 'object' && 'name' in target && HIDDEN_ROUTES.has(String(target.name));
}

export function to(
  name: string,
  params: Record<string, string> = {},
  extra: { hash?: string; query?: LocationQueryRaw } = {},
): RouteLocationRaw {
  /* `params` is a getter because ia.ts and soon.ts call to() at module level; reading currentLocale eagerly would freeze the locale at import time. */
  return {
    name,
    get params() {
      if (!HAS_LOCALE_SEGMENT) return { ...params };
      return {
        ...params,
        locale: currentLocale.value === DEFAULT_LOCALE ? '' : currentLocale.value,
      };
    },
    ...extra,
  };
}

const SOON_HASH: Record<OutboundKey, string> = {
  buy: '#buy',
  printAndPlay: '#print-and-play',
  tabletopSimulator: '#tts',
  rulebook: '#rulebook',
  rulesReference: '#rules-reference',
  discord: '#discord',
  youtube: '#youtube',
  instagram: '#instagram',
  boardgamegeek: '#bgg',
  architech: '#architech',
};

export interface ResolvedLink {
  href?: string;
  to?: RouteLocationRaw;
  external: boolean;
}

/** A destination written in a data file: use an outbound key, not a literal URL or a hand-written /soon link, so the link goes live the day `urls` gains an entry. */
export interface LinkSpec {
  to?: RouteLocationRaw;
  outbound?: OutboundKey;
}

/** The only place the asset host is decided: set VITE_ASSET_BASE only once every file under public/ is actually served from there, or every asset 404s at once. */
const ASSET_BASE = (import.meta.env.VITE_ASSET_BASE || import.meta.env.BASE_URL).replace(/\/$/, '');

export function asset(path: string): string {
  return path.startsWith('/') ? `${ASSET_BASE}${path}` : path;
}

const PRESS_WIDTHS = { avif: [560, 1080], webp: [560, 1080] };
const BOX_WIDTHS = { avif: [360, 480, 720, 960, 1200], webp: [480, 960] };
const TRAILER_WIDTHS = { avif: [640, 960, 1280], webp: [640, 1280] };
/** The full-bleed Gen Con photo. */
const COMMUNITY_WIDTHS = { avif: [480, 960, 1440, 1920, 2560], webp: [960, 1920] };
const AVATAR_WIDTHS = { avif: [256, 512], webp: [512] };
const FRAMED_AVATAR_WIDTHS = { avif: [184], webp: [184] };
const WALLPAPER_WIDTHS = { avif: [480, 960, 1600], webp: [960] };
const PHONE_WALLPAPER_WIDTHS = { avif: [320, 640], webp: [640] };
const INCURSION_WIDTHS = { avif: [240, 480, 960, 1920], webp: [480, 960] };
/** The Paths setup diagram's layers at a board 1000px and 2000px wide. */
const PATHS_BOARD_BASE_WIDTHS = { avif: [300, 600], webp: [300, 600] };
const PATHS_BOARD_COLUMN_WIDTHS = { avif: [158, 316], webp: [158, 316] };
const PATHS_CARD_WIDTHS = { avif: [256, 416], webp: [256, 416] };
const PATHS_PROGRAM_WIDTHS = { avif: [200, 400], webp: [200, 400] };
const CALEBRENA_TABLE_WIDTHS = { avif: [240, 480], webp: [240, 480] };
/** The Hand of Execution's card face, drawn at most 27rem wide. */
const HAND_CARD_WIDTHS = { avif: [480, 960], webp: [480, 960] };
const TRY_WIDTHS = { avif: [480, 960, 1200], webp: [480, 1200] };
const HERO_ART_WIDTHS = { avif: [640, 1280, 1920, 2560, 3200], webp: [1280, 2560] };
const PLAYMAT_WIDTHS = { avif: [640, 1280, 1920], webp: [1280, 1920] };
/** Rulebook diagrams on the Game Modes page, drawn at most about 22rem wide. */
const MODES_DIAGRAM_WIDTHS = { avif: [360, 720, 1080], webp: [720] };

/* find() takes the first match, so a nested prefix must sit above its parent. */
const WIDTHS_BY_PREFIX: [string, { avif: number[]; webp: number[] }][] = [
  ['/cards/', CARD_WIDTHS],
  ['/programs/', CARD_WIDTHS],
  ['/characters/', ART_WIDTHS],
  ['/press/covers/', PRESS_WIDTHS],
  ['/box-core/', BOX_WIDTHS],
  ['/trailer/', TRAILER_WIDTHS],
  ['/community/avatars/', AVATAR_WIDTHS],
  ['/community/avatars-framed/', FRAMED_AVATAR_WIDTHS],
  ['/community/wallpapers/', WALLPAPER_WIDTHS],
  ['/community/wallpapers-phone/', PHONE_WALLPAPER_WIDTHS],
  ['/community/obelisk-', HERO_ART_WIDTHS],
  ['/community/101-city-', HERO_ART_WIDTHS],
  ['/community/', COMMUNITY_WIDTHS],
  ['/incursions/paths-board/base-', PATHS_BOARD_BASE_WIDTHS],
  ['/incursions/paths-board/', PATHS_BOARD_COLUMN_WIDTHS],
  ['/incursions/paths-cards/', PATHS_CARD_WIDTHS],
  ['/incursions/paths-programs/', PATHS_PROGRAM_WIDTHS],
  ['/incursions/calebrena-table/', CALEBRENA_TABLE_WIDTHS],
  ['/incursions/card-TI-071X-EN-', HAND_CARD_WIDTHS],
  ['/incursions/', INCURSION_WIDTHS],
  ['/try-it/', TRY_WIDTHS],
  ['/learn/modes/', MODES_DIAGRAM_WIDTHS],
  ['/learn/playmat-', PLAYMAT_WIDTHS],
  ['/learn/', HERO_ART_WIDTHS],
  ['/rules/', HERO_ART_WIDTHS],
  ['/faq/', HERO_ART_WIDTHS],
  ['/universal/', HERO_ART_WIDTHS],
  ['/competition/', HERO_ART_WIDTHS],
];

export function pictureSources(src: string | null): ArtSource[] {
  const widths = src ? WIDTHS_BY_PREFIX.find(([prefix]) => src.startsWith(prefix))?.[1] : undefined;
  const stem = src?.replace(/-\d+\.[a-z0-9]+$/, '');
  if (!src || !widths || !stem || stem === src) return [];

  return (['avif', 'webp'] as const).map((ext) => ({
    type: `image/${ext}`,
    srcset: widths[ext].map((w) => `${asset(`${stem}-${w}.${ext}`)} ${w}w`).join(', '),
  }));
}

/** Upload every width listed here for each faction: data names only the JPEG, so a missing WebP just 404s. */
export function environmentSources(id: string): ArtSource[] {
  return [
    {
      type: 'image/webp',
      srcset: [768, 1600, 2400]
        .map((w) => `${asset(`/environments/${id}-${w}.webp`)} ${w}w`)
        .join(', '),
    },
  ];
}

/** The logos are cut at 720px and exported at 1x, 2x and 3x as `name`, `name@2x` and `name@3x`. */
export const logoSrcset = (name: string, ext: 'webp' | 'png') =>
  `${asset(`/logo/${name}.${ext}`)} 720w, ${asset(`/logo/${name}@2x.${ext}`)} 1440w, ${asset(`/logo/${name}@3x.${ext}`)} 2160w`;

export function outbound(key: OutboundKey): ResolvedLink {
  const href = urls[key];
  if (!href) return { to: to('soon', {}, { hash: SOON_HASH[key] }), external: false };

  /* Files we serve ourselves stay `external` so BaseLink opens them in a new tab and a large download doesn't navigate the page away. */
  return { href: asset(href), external: true };
}

export function soon(hash: string): RouteLocationRaw {
  return to('soon', {}, { hash });
}

/* `external` is required or BaseLink renders the href as plain text instead of an anchor. */
export function mailTo(address: string): ResolvedLink {
  return { href: `mailto:${address}`, external: true };
}

/* Renderers must call this rather than read `spec.to`, which is undefined on an outbound row and silently degrades to plain text. */
export function resolveLink(spec: LinkSpec): ResolvedLink {
  return spec.outbound ? outbound(spec.outbound) : { to: spec.to, external: false };
}

export function tryRouteLink(route: TryRoute): ResolvedLink {
  if (route.outbound) return outbound(route.outbound);
  return { to: to(route.route.name, {}, { hash: route.route.hash }), external: false };
}

/** A public URL: StoryView renders these anchors, and shared links point at them. */
export const chapterHash = (n: number) => `#ch-${pad(n)}`;
