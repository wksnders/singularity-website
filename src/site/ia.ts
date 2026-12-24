/* Curated, editorial list: a route existing is not a reason to add an entry here. */

import type { RouteLocationRaw } from 'vue-router';
import type { Art } from '@/data/types';
import {
  bossPainting,
  characterById,
  communityDiscordArt,
  communityHeroArt,
  coreBoxRender,
  faqHeroArt,
  learnHeroArt,
  phoneWallpaper,
  programBySlug,
  rulesHeroArt,
  universalHeroArt,
} from '@/data/universe';
import { listedCount } from '@/site/cards';
import { competitionArt } from '@/site/competition';
import { isHidden, to } from '@/site/links';
import type { LinkSpec } from '@/site/links';

export interface IaItem extends LinkSpec {
  /** i18n key root: resolves to ia.<key>.label and ia.<key>.note in content/<locale>/ui.json. */
  key: string;
  note?: boolean;
  count?: number;
  arrow?: boolean;
  /** Shows the character of the day where the `featured` block doesn't fit. */
  today?: boolean;
  art?: Art | null;
  /** The mobile menu reads ia.<key>.mobileNote instead of ia.<key>.note. */
  mobileNote?: boolean;
  /** Replaces the section's `overviewArt` in the mobile menu while the reader is on this row's page or one inside it. */
  overviewArt?: Art | null;
}

export interface IaGroup {
  key: string;
  items: IaItem[];
}

export type MenuBlock =
  | { kind: 'picture'; item: IaItem }
  | { kind: 'rules'; item: IaItem }
  | { kind: 'factions' }
  | { kind: 'cards'; items: IaItem[] }
  | { kind: 'featured' }
  | ({ kind: 'list' } & IaGroup);

export interface IaSection {
  key: string;
  to: RouteLocationRaw;
  menu?: MenuBlock[];
  /** Rows under this section in the mobile menu; absent means one link straight to `to`. */
  mobile?: IaItem[];
  overviewArt?: Art | null;
  mobileFactions?: boolean;
  desktopOnly?: boolean;
}

export type ShortcutIcon = 'learn' | 'cards' | 'print' | 'players';

export interface IaShortcut extends IaItem {
  icon: ShortcutIcon;
}

const crop = (art: Art | null | undefined, x: number, y: number): Art | null => (art ? { ...art, focal: { x, y } } : null);
const picture = (src: string | null, x: number, y: number) => crop({ src, alt: '' }, x, y);

const allCards: IaItem = {
  key: 'cards.all',
  to: to('cards', {}, { query: { game: 'all' } }),
  note: true,
  count: listedCount('all'),
};

const universe: IaSection = {
  key: 'universe',
  to: to('universe'),
  menu: [
    { kind: 'picture', item: { key: 'universe.overview', to: to('universe'), arrow: true, art: crop(communityHeroArt, 0.52, 0.4) } },
    { kind: 'factions' },
    {
      kind: 'cards',
      items: [
        { key: 'universe.characters', to: to('characters'), note: true, today: true, art: crop(communityHeroArt, 0.6, 0.45) },
        /* Menu rows only: `universe.incursions` and `universe.universal` also name pages, breadcrumbs and a filter. */
        { key: 'universe.soloCoop', to: to('incursions'), note: true, art: picture(bossPainting('TI-003X-EN', 960), 0.5, 0.18) },
        { key: 'universe.anySquad', to: to('universal'), note: true, art: crop(universalHeroArt, 0.62, 0.5) },
      ],
    },
    { kind: 'featured' },
  ],
  overviewArt: crop(communityHeroArt, 0.5, 0.38),
  mobileFactions: true,
  mobile: [
    { key: 'universe.characters', to: to('characters'), note: true },
    allCards,
    {
      key: 'universe.soloCoop',
      to: to('incursions'),
      note: true,
      overviewArt: crop(characterById('joi')?.printings?.[0]?.sceneArt, 0.5, 0.25),
    },
    { key: 'universe.anySquad', to: to('universal'), note: true },
  ],
};

const cards: IaSection = {
  key: 'cards',
  to: to('cards'),
  desktopOnly: true,
  menu: [
    {
      kind: 'cards',
      items: [
        { ...allCards, art: crop(characterById('hanbei')?.cardArt, 0.5, 0.3) },
        {
          key: 'cards.competitive',
          to: to('cards'),
          note: true,
          count: listedCount('competitive'),
          art: crop(communityHeroArt, 0.82, 0.45),
        },
        {
          key: 'cards.incursions',
          to: to('cards', {}, { query: { game: 'incursions' } }),
          note: true,
          count: listedCount('incursions'),
          art: picture(bossPainting('TI-003X-EN', 960), 0.5, 0.18),
        },
        {
          key: 'cards.characters',
          to: to('cards', {}, { query: { type: 'characters' } }),
          note: true,
          count: listedCount('competitive', 'characters'),
          art: crop(characterById('onibaba')?.sceneArt, 0.5, 0.16),
        },
        {
          key: 'cards.programs',
          to: to('cards', {}, { query: { type: 'programs' } }),
          note: true,
          count: listedCount('competitive', 'programs'),
          art: crop(programBySlug('magnetic-core')?.sceneArt, 0.5, 0.45),
        },
      ],
    },
  ],
};

const story: IaSection = {
  key: 'story',
  to: to('story'),
  menu: [
    {
      kind: 'list',
      key: 'story.onThePage',
      items: [
        { key: 'story.chapters', to: to('story', {}, { hash: '#chapters' }), note: true },
        { key: 'story.soFar', to: to('story', {}, { hash: '#story-so-far' }), note: true },
        { key: 'story.graph', to: to('story', {}, { hash: '#story-graph' }), note: true },
        { key: 'story.convergence', to: to('story', {}, { hash: '#convergence' }), note: true },
      ],
    },
    {
      kind: 'list',
      key: 'story.chaptersGroup',
      items: [
        { key: 'story.ch01', to: to('story', {}, { hash: '#ch-01' }), note: true },
        { key: 'story.ch02', to: to('story', {}, { hash: '#ch-02' }), note: true },
        { key: 'story.ch03', to: to('soon', {}, { hash: '#story-chapter' }), note: true },
      ],
    },
    {
      kind: 'list',
      key: 'story.also',
      items: [
        { key: 'story.buy', outbound: 'buy', note: true },
        { key: 'story.pastVotes', to: to('soon', {}, { hash: '#vote' }), note: true },
      ],
    },
  ],
  mobile: [
    { key: 'story.chapters', to: to('story', {}, { hash: '#chapters' }), note: true },
    { key: 'story.soFar', to: to('story', {}, { hash: '#story-so-far' }), note: true },
    { key: 'story.graph', to: to('story', {}, { hash: '#story-graph' }), note: true },
    { key: 'story.convergence', to: to('story', {}, { hash: '#convergence' }), note: true },
  ],
};

const learn: IaSection = {
  key: 'learn',
  to: to('learn'),
  menu: [
    { kind: 'picture', item: { key: 'learn.paths', to: to('learn'), arrow: true, note: true, art: crop(learnHeroArt, 0.62, 0.45) } },
    { kind: 'rules', item: { key: 'learn.reference', to: to('rules'), art: crop(rulesHeroArt, 0.6, 0.4) } },
    {
      kind: 'cards',
      items: [
        {
          key: 'learn.modes',
          to: to('modes'),
          note: true,
          art: picture(phoneWallpaper('alley-showdown'), 0.6, 0.32),
        },
        {
          key: 'learn.competition',
          to: to('competition'),
          note: true,
          art: crop(competitionArt()[0], 0.5, 0.22),
        },
        { key: 'learn.faq', to: to('faq'), note: true, art: crop(faqHeroArt, 0.9, 0.4) },
        {
          key: 'learn.printAndPlay',
          outbound: 'printAndPlay',
          note: true,
          art: crop(programBySlug('spirit-flask')?.cardArt, 0.5, 0.3),
        },
      ],
    },
  ],
  overviewArt: crop(characterById('tori-daiyu')?.sceneArt, 0.5, 0.12),
  mobile: [
    { key: 'learn.modes', to: to('modes'), note: true },
    { key: 'learn.reference', to: to('rules'), note: true },
    { key: 'learn.competition', to: to('competition'), note: true },
    { key: 'learn.faq', to: to('faq'), note: true },
  ],
};

const news: IaSection = { key: 'news', to: to('news') };

const community: IaSection = {
  key: 'community',
  to: to('community'),
  menu: [
    {
      kind: 'picture',
      item: { key: 'community.discord', to: to('community', {}, { hash: '#discord' }), note: true, art: communityDiscordArt },
    },
    {
      kind: 'picture',
      item: {
        key: 'community.wallpapers',
        to: to('community', {}, { hash: '#wallpapers' }),
        note: true,
        art: crop(universalHeroArt, 0.6, 0.5),
      },
    },
    {
      kind: 'cards',
      items: [
        { key: 'community.support', to: to('community', {}, { hash: '#support' }), note: true, art: crop(rulesHeroArt, 0.78, 0.45) },
        { key: 'community.press', to: to('community', {}, { hash: '#press' }), note: true, art: picture(coreBoxRender, 0.5, 0.5) },
        {
          key: 'community.team',
          to: to('community', {}, { hash: '#team' }),
          note: true,
          art: crop(characterById('hanbei')?.sceneArt, 0.5, 0.22),
        },
      ],
    },
  ],
  overviewArt: crop(faqHeroArt, 0.5, 0.45),
  mobile: [
    { key: 'community.wallpapers', to: to('community', {}, { hash: '#wallpapers' }), note: true },
    { key: 'community.support', to: to('community', {}, { hash: '#support' }), note: true, mobileNote: true },
    { key: 'community.press', to: to('community', {}, { hash: '#press' }), note: true },
    { key: 'community.team', to: to('community', {}, { hash: '#team' }), note: true },
  ],
};

const shortcuts: IaShortcut[] = [
  { key: 'learn.paths', icon: 'learn', to: to('learn', {}, { hash: '#paths' }), note: true },
  { ...allCards, icon: 'cards' },
  { key: 'learn.printAndPlay', icon: 'print', outbound: 'printAndPlay', note: true, mobileNote: true },
  { key: 'universe.soloCoop', icon: 'players', to: to('incursions'), note: true },
];

export const mobileShortcuts = shortcuts.filter((item) => !isHidden(item.to));

export const primaryNav: IaSection[] = [universe, cards, story, learn, news, community].filter(
  (section) => !isHidden(section.to),
);

export const mobileNav: IaSection[] = primaryNav.filter((section) => !section.desktopOnly);

const footerAll: IaGroup[] = [
  {
    key: 'footer.universe',
    items: [
      { key: 'universe.world', to: to('universe', {}, { hash: '#world' }) },
      { key: 'universe.factions', to: to('universe', {}, { hash: '#factions' }) },
      /* Footer only: the missing menu rows are deliberate. */
      { key: 'universe.brands', to: to('brands') },
      { key: 'universe.characters', to: to('characters') },
      { key: 'universe.cards', to: to('cards') },
      { key: 'universe.incursions', to: to('incursions') },
      { key: 'universe.universal', to: to('universal') },
      { key: 'universe.lexicon', to: to('universe', {}, { hash: '#lexicon' }) },
    ],
  },
  {
    key: 'footer.story',
    items: [
      { key: 'story.chapters', to: to('story', {}, { hash: '#chapters' }) },
      { key: 'story.soFar', to: to('story', {}, { hash: '#story-so-far' }) },
      { key: 'story.graph', to: to('story', {}, { hash: '#story-graph' }) },
      { key: 'story.convergence', to: to('story', {}, { hash: '#convergence' }) },
    ],
  },
  {
    key: 'footer.learn',
    items: [
      { key: 'learn.paths', to: to('learn', {}, { hash: '#paths' }) },
      { key: 'learn.modes', to: to('modes') },
      { key: 'learn.videos', to: to('learn', {}, { hash: '#videos' }) },
      { key: 'learn.reference', to: to('rules') },
      { key: 'learn.errata', to: to('soon', {}, { hash: '#errata' }) },
      { key: 'learn.competition', to: to('competition') },
      { key: 'learn.faq', to: to('faq') },
    ],
  },
  {
    key: 'footer.news',
    items: [
      { key: 'news.announcements', to: to('news', {}, { query: { category: 'announcement' } }) },
      { key: 'news.upcoming', to: to('news', {}, { query: { category: 'upcoming' } }) },
      { key: 'news.events', to: to('news', {}, { query: { category: 'events' } }) },
    ],
  },
  {
    key: 'footer.community',
    items: [
      { key: 'community.discord', to: to('community', {}, { hash: '#discord' }) },
      { key: 'community.press', to: to('community', {}, { hash: '#press' }) },
      { key: 'community.wallpapers', to: to('community', {}, { hash: '#wallpapers' }) },
      { key: 'community.support', to: to('community', {}, { hash: '#support' }) },
      { key: 'community.team', to: to('community', {}, { hash: '#team' }) },
    ],
  },
];

export const footerColumns: IaGroup[] = footerAll
  .map((group) => ({ ...group, items: group.items.filter((item) => !isHidden(item.to)) }))
  .filter((group) => group.items.length > 0);

/** Socials render from data URLs, not from the IA (they are outbound). */
export const socialKeys = ['discord', 'youtube', 'instagram', 'boardgamegeek'] as const;
