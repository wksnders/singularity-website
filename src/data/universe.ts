/* THE data file: adding a faction, brand, character, box, product or chapter means adding an entry here, nothing may assume the counts are fixed, boxes/products/chapters must stay three SEPARATE arrays (see the note above Box in types.ts), [PLACEHOLDER] marks invented copy, and any user-visible string here is only a fallback that content/<locale> markdown of the matching slug overrides. */

import type {
  Art,
  Boss,
  BossGroup,
  Box,
  Brand,
  Chapter,
  Character,
  Clip,
  Faction,
  FormEndpoint,
  NewsCategory,
  OutboundUrls,
  PlayMode,
  Printing,
  PressGroup,
  Product,
  Program,
  RogueAI,
  Story,
  TryRoute,
  TryTier,
  Video,
  Wallpaper,
} from './types';
import { allPrograms, cardFace } from './programs';

const noArt = { src: null, alt: '', artist: null };

/** WebP stops low because alpha triples its size. */
export const ART_WIDTHS = { avif: [640, 1280, 1920, 2560], webp: [640, 1280] };

/* The locale suffix is stripped because one illustration serves every localisation; card faces keep the full id because those are language-specific. */
const illustration = (kind: 'art' | 'scene', printedId: string) =>
  `/characters/${kind}/${printedId.replace(/-[A-Z]{2}$/, '')}-1280.webp`;

const CHARACTER_ARTIST = 'Héctor Sevilla Luján';

export const game = {
  name: 'Singularity.exe',
  studio: 'Octothorpe',
  studioLegalName: 'Octothorpe, LLC',
  studioCity: 'Salt Lake City',
  publisher: 'Panda',
  crossoverGame: 'Middara',
  /* The whole game's range across every mode, starting at 1 because solo is Incursions, a separate product: never render this as what the core box contains. */
  players: '1\u20134',
  /** Its own field: Incursions is a separate box, so this is not the same claim as `players`. */
  incursionsPlayers: '1\u20134',
  /** The core box's competitive modes only, which start at two: not `players`. */
  competitivePlayers: '2\u20134',
  minutesPerPlayer: 30,
  /* No price here: three editions at three prices, so price lives on `products[]`. */
  releaseDate: null as string | null,
  /* The store is the authority on shipping, so keep this null and link out rather than mirror a region list the site cannot keep true. */
  shipsTo: null as string | null,
  ageRating: '14+',
  supportEmail: 'singularity-support@octothorpe.com' as string | null,
  /* Press, trade and licensing share this one inbox; each surface labels it for its own context. */
  enquiriesEmail: 'singularity-press@octothorpe.com',
  trailerYouTubeId: '_eyxoFI4F-8',

  trailerPoster: '/trailer/poster-1280.webp',
  /* The Learn page's video. Null plays the trailer from `trailerStart`, where it turns to how the game plays; a video of its own starts at 0. */
  learnVideo: null as { youTubeId: string; poster: string } | null,
  trailerStart: 47,
  rulesUpdated: '2026-08-16' as string | null,
  copyrightFrom: 2023,
};

/** Null keeps these forms rendered disabled and saying why; opening one means putting the endpoint here AND making the component POST it and report the real result, which `SupportForm` already does provided its `url` answers with CORS headers. */
export const formEndpoints = {
  support: null as FormEndpoint | null,
};

/** Must name the store `urls.buy` leads to. */
export const buyStoreName = 'Gamefound';

/** Launch-day replacements happen HERE, not in nine page templates. */
export const urls: OutboundUrls = {
  /* `refcode` credits the site for pledges in Gamefound's referral report. It must stay before the `#`, or Gamefound never receives it. */
  buy: 'https://gamefound.com/en/projects/octothorpe/singularityexe/rewards?refcode=ikMU3D5XuUeADhDK1JzFGQ#/section/rewards',
  printAndPlay: '/downloads/singularity-competitive-print-and-play.zip',
  /* This Workshop item id will not change: the same item becomes the full game at ship, and the "preview" wording lives in the `tts` route's `caveatKey` below. */
  tabletopSimulator: 'https://steamcommunity.com/sharedfiles/filedetails/?id=2968522499',
  /* Absolute on purpose: these two are cached immutable and must not follow VITE_ASSET_BASE, so revising one means uploading under a new prefix and editing this line. */
  rulebook:
    'https://octothorpe-singularity-website.sfo3.cdn.digitaloceanspaces.com/v1/downloads/singularity-core-rulebook.pdf',
  /* The lookup document, offered BESIDE the rules page and never instead of it. */
  rulesReference:
    'https://octothorpe-singularity-website.sfo3.cdn.digitaloceanspaces.com/v1/downloads/singularity-core-reference.pdf',
  discord: 'https://discord.com/invite/XBRfaufKsk',
  /* A channel, not a video: the trailer and how-to-plays embed by id from `game` and videos[]. */
  youtube: 'https://www.youtube.com/@octothorpegames',
  instagram: 'https://www.instagram.com/octothorpegames/',
  boardgamegeek: 'https://boardgamegeek.com/boardgame/379846/singularityexe',
  architech: 'https://gamefound.com/en/projects/octothorpe/singularityexe#/section/architechs-edition-37452',
};

/* Every way to meet the game short of buying it, ordered by what it costs. */
export const tryRoutes: TryRoute[] = [
  {
    id: 'fullGame',
    tier: 'free',
    route: { name: 'learn', hash: '#video' },
    requiresKeys: [],
    costNote: null,
    minutes: null,
    caveatKey: null,
  },
  {
    id: 'howToPlay',
    tier: 'free',
    route: { name: 'learn', hash: '#video' },
    requiresKeys: [],
    costNote: null,
    minutes: null,
    caveatKey: null,
    alsoOnLearn: 'videos',
  },
  {
    id: 'rules',
    tier: 'free',
    outbound: 'rulesReference',
    requiresKeys: [],
    costNote: null,
    minutes: null,
    caveatKey: null,
    alsoOnLearn: 'rules',
  },
  {
    id: 'cards',
    tier: 'free',
    route: { name: 'cards' },
    requiresKeys: [],
    costNote: null,
    minutes: null,
    caveatKey: null,
  },
  {
    id: 'printAndPlay',
    tier: 'effort',
    outbound: 'printAndPlay',
    requiresKeys: ['try.requires.printer', 'try.requires.cutter'],
    costNote: null,
    minutes: null,
    caveatKey: 'try.caveat.competitiveOnly',
  },
  {
    id: 'tts',
    tier: 'owned',
    outbound: 'tabletopSimulator',
    requiresKeys: ['try.requires.tts'],
    costNote: 'paid-third-party',
    minutes: null,
    caveatKey: 'try.caveat.preview',
  },
];

export const TRY_TIERS: TryTier[] = ['free', 'effort', 'owned'];

export const tryRoutesOfTier = (tier: TryTier) => tryRoutes.filter((r) => r.tier === tier);

function assertTryRoutes(): void {
  if (import.meta.env.PROD) return;
  for (const route of tryRoutes) {
    if (route.tier !== 'free') continue;
    if (route.requiresKeys.length || route.costNote) {
      console.warn(
        `[universe] try route "${route.id}" is tier "free" but states a requirement or a cost.`,
      );
    }
  }
}
assertTryRoutes();

/** Null shows the placeholder frame. */
export const ttsShot: string | null = '/try-it/tabletop-simulator-1200.webp';

export const coreBoxRender: string | null = '/try-it/core-box-cutout-1200.webp';

export const learnHeroArt: Art = {
  src: '/learn/celestial-bodies-2560.webp',
  alt: '',
  focal: { x: 0.52, y: 0.3 },
};

/** LearnPracticeTurn places its cards on this picture's printed spaces: a new crop moves them. */
export const playmatArt: Art = { src: '/learn/playmat-1920.webp', alt: '' };

export const rulesHeroArt: Art = {
  src: '/rules/subnet-operations-2560.webp',
  alt: '',
  focal: { x: 0.6, y: 0.4 },
};

export const faqHeroArt: Art = {
  src: '/faq/night-at-the-club-2560.webp',
  alt: '',
  focal: { x: 0.65, y: 0.4 },
};

export const universalHeroArt: Art = {
  src: '/universal/evolving-forest-2560.webp',
  alt: '',
  focal: { x: 0.55, y: 0.4 },
};

export const communityHeroArt: Art = {
  src: '/community/obelisk-2560.webp',
  alt: '',
  focal: { x: 0.5, y: 0.33 },
};

/** The Discord band's backdrop: the city from 101's scene, without 101. The focal point keeps the moon in every crop. */
export const communityDiscordArt: Art = {
  src: '/community/101-city-2560.webp',
  alt: '',
  focal: { x: 0.5, y: 0 },
  artist: CHARACTER_ARTIST,
};

/** Five formats, not a competitive/co-op pair. */
export const modes: PlayMode[] = [
  { id: 'ffa', name: 'Free-for-all' },
  { id: 'duel', name: '1v1 duel' },
  { id: 'teams', name: '2v2 teams' },
  { id: 'draft', name: 'Draft' },
  { id: 'incursions', name: 'Incursions (co-op & solo)', players: '1\u20134' },
];

/** `focalX` crops the 4/3 shelf tiles and the Home faction band's slices; the Faction hero overrides it. */
const plate = (id: string, focalX: number): Art => ({
  src: `/environments/${id}-1600.jpg`,
  alt: '',
  focal: { x: focalX, y: 0.5 },
});

export const factions: Faction[] = [
  {
    id: 'monarchy-of-boom',
    color: '#9F539E',
    colorText: '#D08FCF',
    name: 'Monarchy of Boom',
    tagline: 'Rock, roll, and rebellion.',
    brandIds: ['scrap-brigade', 'benobasas-fist', 'chaos-verve', 'mega-byte'],
    environment: plate('monarchy-of-boom', 0.6),
  },
  {
    id: 'hana-mori',
    color: '#3BB76B',
    colorText: '#6FDD9B',
    name: 'Hana Mori',
    tagline: 'The real world is out there, somewhere.',
    brandIds: ['bloom-and-never', 'ark-totem', 'feralesque', 'de-crypt'],
    environment: plate('hana-mori', 0.38),
  },
  {
    id: 'celestial-shogunate',
    color: '#F19531',
    colorText: '#F7B265',
    name: 'Celestial Shogunate',
    tagline: 'Let others chase power. We chase preservation.',
    brandIds: ['infinite-divine', 'onryoki-noh', 'zodiac-reliquary', 'forbidden-archives'],
    environment: plate('celestial-shogunate', 1),
  },
  {
    id: 'subnet-86',
    color: '#12BADA',
    colorText: '#5FD9F2',
    name: 'Subnet 86',
    tagline: 'Prisons have patterns. And patterns crack.',
    brandIds: ['data-nation', 'hostile-rewrite', 'endless-chain', 'masquerade'],
    environment: plate('subnet-86', 0.7),
  },
];

/** Derived from the id rather than stored, so a mark can't point at the wrong brand and an unbuilt one 404s; null opts a brand out and renders the faction dot instead. */
const mark = (id: string) => `/brands/${id}.png`;
const rogueBrand = (id: string) => `/rogue-ai/${id}.png`;

const factionBrand = (
  id: string,
  factionId: string,
  name: string,
  extra: Partial<Brand> = {},
): Brand => ({
  id,
  factionId,
  name,
  icon: mark(id),
  kind: 'faction',
  ...extra,
});

/** What a faction-less brand (Common, LuX Vault) wears in place of a faction's `color` and `colorText`. */
export const universalTone = { color: '#909495', colorText: '#909495' };

export const brands: Brand[] = [
  factionBrand('scrap-brigade', 'monarchy-of-boom', 'Scrap Brigade'),
  factionBrand('benobasas-fist', 'monarchy-of-boom', "Benobasa's Fist"),
  factionBrand('chaos-verve', 'monarchy-of-boom', 'Chaos Verve'),
  factionBrand('mega-byte', 'monarchy-of-boom', 'Mega Byte'),
  factionBrand('bloom-and-never', 'hana-mori', 'Bloom & Never'),
  factionBrand('ark-totem', 'hana-mori', 'Ark Totem'),
  factionBrand('feralesque', 'hana-mori', 'Feralesque'),
  factionBrand('de-crypt', 'hana-mori', 'De-Crypt'),
  factionBrand('infinite-divine', 'celestial-shogunate', 'Infinite Divine'),
  factionBrand('onryoki-noh', 'celestial-shogunate', 'Onryoki Noh'),
  factionBrand('zodiac-reliquary', 'celestial-shogunate', 'Zodiac Reliquary'),
  factionBrand('forbidden-archives', 'celestial-shogunate', 'Forbidden Archives', {
    facetSubType: 'Scroll',
  }),
  factionBrand('data-nation', 'subnet-86', 'Data Nation'),
  factionBrand('hostile-rewrite', 'subnet-86', 'Hostile Rewrite'),
  factionBrand('endless-chain', 'subnet-86', 'Endless Chain'),
  factionBrand('masquerade', 'subnet-86', 'Masquerade'),
  {
    id: 'common',
    factionId: null,
    name: 'Common',
    icon: mark('common'),
    kind: 'universal',
  },
  {
    id: 'lux-vault',
    factionId: null,
    name: 'LuX Vault',
    icon: mark('lux-vault'),
    kind: 'personal',
    unlock: 'challenges',
    announcedCount: 10,
  },
];

/* Card text is DATA, not pixels, so it stays searchable, linkable by errata and translatable; the cards live in programs.ts and are re-exported here so every import site stays `@/data/universe`, whose header notes that a card's typos are the printed ones. */
export const programs: Program[] = [...allPrograms];


/* Scene-only alternates. `art` is skipped, not faked from the composite. */
const ALT_WITHOUT_CUTOUT = new Set(['SC-037A-EN', 'SC-014A-EN', 'MQ-002A-EN']);

/* A guest `name` is what makes resolvePrinting() report isReflavour. */
const MIDDARA = (name: string) => ({ name, source: 'Middara', licensor: 'Succubus Publishing' });

const altPrinting = (
  id: string,
  characterName: string,
  guest?: { name: string; source: string; licensor: string },
): Printing => ({
  id,
  label: 'ALT ART',
  ...(guest ?? {}),
  art: {
    ...noArt,
    src: ALT_WITHOUT_CUTOUT.has(id) ? null : illustration('art', id),
    alt: `${guest?.name ?? characterName}, character art`,
    artist: CHARACTER_ARTIST,
  },
  sceneArt: {
    ...noArt,
    src: illustration('scene', id),
    alt: `${guest?.name ?? characterName} in their world`,
    artist: CHARACTER_ARTIST,
  },
  cardArt: {
    ...noArt,
    src: cardFace(id),
    alt: `${guest?.name ?? characterName} character card`,
    artist: CHARACTER_ARTIST,
  },
});

/* Three art objects derived from the name so an alt cannot describe the wrong person; which surface may use which is the ART note in types.ts. */
const character = (
  input: Omit<Character, 'art' | 'sceneArt' | 'cardArt' | 'storyIds'>,
): Character => ({
  ...input,
  art: {
    ...noArt,
    src: illustration('art', input.cardId),
    alt: `${input.name}, character art`,
    artist: CHARACTER_ARTIST,
  },
  sceneArt: {
    ...noArt,
    src: illustration('scene', input.cardId),
    alt: `${input.name} in their world`,
    artist: CHARACTER_ARTIST,
    /* Heads sit high in some illustrations, so a centre crop cuts them off; a character needing its own focal sets it in its own character() call. */
    focal: { x: 0.5, y: 0.3 },
  },
  /* The alt names WHICH card; the card's wording is read from the hidden block beside the image, so the alt does not carry the rules. */
  cardArt: {
    ...noArt,
    src: cardFace(input.cardId),
    alt: `${input.name} character card`,
    artist: CHARACTER_ARTIST,
  },
  storyIds: [],
});

export const characters: Character[] = [
  character({
    id: 'gargaunaut-prime',
    cardId: 'FA-004C-EN',
    order: 420,
    name: 'Gargaunaut Prime',
    hp: 11,
    factionIds: ['celestial-shogunate', 'monarchy-of-boom'],
    brandIds: ['forbidden-archives', 'zodiac-reliquary', 'scrap-brigade'],
    set: 'EX1',
    abilityText:
      'Archivist\nDuring Update, if active characters in this squad have a total of 2 or more armor, gain an ink token.',
    abilityName: 'Kinstugi',
    epithet: 'Broken Elegist',
    flavour:
      'Every crack is a progression to perfection.',
  }),
  character({
    id: 'hanbei',
    cardId: 'SC-001C-EN',
    printings: [altPrinting('SC-001A-EN', 'Hanbei', MIDDARA('Nightingale'))],
    order: 10,
    name: 'Hanbei',
    hp: 11,
    factionIds: ['celestial-shogunate', 'subnet-86'],
    brandIds: ['zodiac-reliquary', 'data-nation', 'endless-chain'],
    set: 'CORE',
    abilityText:
      'You may swap one additional time each turn. You cannot activate an [AMB] after your first swap.',
    abilityName: 'Casual Tactics',
    epithet: 'Aloof Savant',
    flavour:
      'Every simulation indicates that you\'ve already lost. Need we bother ourselves with the rest?',
  }),
  character({
    id: 'iro',
    cardId: 'SC-002C-EN',
    order: 20,
    name: 'Iro',
    hp: 9,
    factionIds: ['celestial-shogunate'],
    brandIds: ['infinite-divine', 'zodiac-reliquary'],
    set: 'CORE',
    abilityText:
      'You may have friendly characters not be suspended when they activate.',
    abilityName: 'Reality Bender',
    epithet: 'Dimensional Monk',
    wideFocalY: 0.42,
    flavour:
      'The shortest journey between any two points is Iro.',
  }),
  character({
    id: 'kagemusha',
    cardId: 'SC-003C-EN',
    order: 30,
    name: 'Kagemusha',
    hp: 8,
    factionIds: ['celestial-shogunate', 'subnet-86'],
    brandIds: ['zodiac-reliquary', 'endless-chain'],
    set: 'CORE',
    abilityText:
      'While the total cost of patches attached to Kagemusha is 3 or more, Kagemusha has stealth.',
    abilityName: 'Sinister Shadow',
    epithet: 'Tyrant Princess',
    flavour:
      'I dwell in shadow so you may burst in flame.',
  }),
  character({
    id: 'magus',
    cardId: 'SC-004C-EN',
    order: 40,
    name: 'Magus',
    hp: 10,
    factionIds: ['celestial-shogunate'],
    brandIds: ['zodiac-reliquary', 'infinite-divine'],
    set: 'CORE',
    abilityText:
      '[AMB] Magus may immediately activate any cost 1 patch in his stack at cost 0.',
    abilityName: 'Ancient Spark',
    epithet: 'Wish Bringer',
    flavour:
      'The dragon of discipline is stronger than the impulse of conflict.',
  }),
  character({
    id: 'mi-ko',
    cardId: 'SC-005C-EN',
    order: 50,
    name: 'Mi-KO',
    hp: 8,
    factionIds: ['celestial-shogunate', 'hana-mori'],
    brandIds: ['infinite-divine', 'bloom-and-never'],
    set: 'CORE',
    abilityText:
      'When a patch activated by Mi-KO attaches, she may have the attach target heal itself by 1 [H] or lose 1 [H].',
    abilityName: 'Binary Devotion',
    epithet: 'Shrine Maiden',
    flavour:
      'To understand our reality, we must examine its simplest form... 0 and 1.',
  }),
  character({
    id: 'onibaba',
    cardId: 'SC-006C-EN',
    order: 60,
    name: 'Onibaba',
    hp: 10,
    factionIds: ['celestial-shogunate', 'monarchy-of-boom'],
    brandIds: ['onryoki-noh', 'scrap-brigade'],
    set: 'CORE',
    abilityText:
      'While Onibaba has 4 or more armor, you may give any commands she activates +2 [P].',
    abilityName: 'Forge the Dragon-Jaw',
    epithet: 'Inferno Blacksmith',
    flavour:
      'Face your demons. No one loves you more.',
  }),
  character({
    id: 'piiko',
    cardId: 'FA-002C-EN',
    order: 430,
    name: 'Piiko',
    hp: 9,
    factionIds: ['celestial-shogunate', 'hana-mori'],
    brandIds: ['forbidden-archives', 'ark-totem'],
    set: 'EX1',
    abilityText:
      'Archivist\nDuring Update, if Piiko has exactly 1 program in her stack, gain an ink token.',
    abilityName: 'Nature\'s Lore',
    epithet: 'Primal Scribe',
    flavour:
      'The network\'s wilderness is a story written in code.',
  }),
  character({
    id: 'ral-kaid',
    cardId: 'FA-003C-EN',
    order: 440,
    name: 'Ral Kaid',
    hp: 10,
    factionIds: ['celestial-shogunate', 'subnet-86'],
    brandIds: ['forbidden-archives', 'hostile-rewrite'],
    set: 'EX1',
    abilityText:
      'Archivist\nOnce per turn, when a character in this squad resolves a non-scroll program with cost 3 or more, gain an ink token.',
    abilityName: 'Underworld Register',
    epithet: 'The Antiquarian',
    wideFocalY: 0.45,
    flavour:
      '"The most important texts are on subjects nobody knows, written with words never meant to be read."',
  }),
  character({
    id: 'ri-se',
    cardId: 'FA-001C-EN',
    printings: [altPrinting('FA-001A-EN', 'Ri • Se')],
    order: 450,
    name: 'Ri • Se',
    hp: 10,
    factionIds: ['celestial-shogunate'],
    brandIds: ['forbidden-archives', 'onryoki-noh'],
    set: 'EX1',
    abilityText:
      'Archivist\n[AMB] Gain an ink token, then you may spend 2 [RAM] to gain another ink token.',
    abilityName: 'Inspired Calligraphy',
    epithet: 'Animated Brush',
    flavour:
      'The effortlessness of the art is the mark of its beauty.',
  }),
  character({
    id: 'satellite-137',
    cardId: 'SC-007C-EN',
    printings: [altPrinting('SC-007A-EN', 'Satellite 137')],
    order: 70,
    name: 'Satellite 137',
    hp: 13,
    factionIds: ['celestial-shogunate'],
    brandIds: ['zodiac-reliquary', 'onryoki-noh'],
    set: 'CORE',
    abilityText:
      '[AMB] Target squad takes 1 [P], then Satellite 137 takes 2 [P].',
    abilityName: 'Orbital Crash',
    epithet: 'Ancient Relic',
    flavour:
      'Beep. Bop. Boop. SLAM.',
  }),
  character({
    id: 'shiho-zenji',
    cardId: 'SC-008C-EN',
    order: 80,
    name: 'Shiho Zenji',
    hp: 8,
    factionIds: ['celestial-shogunate'],
    brandIds: ['onryoki-noh', 'infinite-divine'],
    set: 'CORE',
    abilityText:
      'You may give commands that target Shiho Zenji -1 [P], -1 [A], -1 [C], and +1 [H].',
    abilityName: 'Surreality',
    epithet: 'Enlightened Fantasia',
    flavour:
      'Our eyes get lost in the details until it is too late to see the obvious.',
  }),
  character({
    id: 'toshiro',
    cardId: 'SC-009C-EN',
    printings: [altPrinting('SC-009A-EN', 'Toshiro')],
    order: 90,
    name: 'Toshiro',
    hp: 10,
    factionIds: ['celestial-shogunate'],
    brandIds: ['onryoki-noh', 'infinite-divine'],
    set: 'CORE',
    abilityText:
      'While Toshiro has an attached patch, you may give any command he activates with cost 2 or more +1 [P].',
    abilityName: 'Soul Code',
    epithet: 'Unmatched Ronin',
    flavour:
      'Soul and code are not so different. Both can be perfected.',
  }),
  character({
    id: 'yama-uba',
    cardId: 'SC-010C-EN',
    order: 100,
    name: 'Yama Uba',
    hp: 7,
    factionIds: ['celestial-shogunate', 'hana-mori'],
    brandIds: ['zodiac-reliquary', 'ark-totem'],
    set: 'CORE',
    abilityText:
      'Once per turn, when Yama Uba is dealt damage, you may place a relic token on target patch.',
    abilityName: 'Rip in the Bag',
    epithet: 'Treasure Hoarder',
    wideFocalY: 0.4,
    flavour:
      'The pain you deal others is the bag you\'ll always carry.',
  }),
  character({
    id: 'bronwyn',
    cardId: 'DC-002C-EN',
    order: 460,
    name: 'Bronwyn',
    hp: 10,
    factionIds: ['hana-mori'],
    brandIds: ['de-crypt', 'bloom-and-never'],
    set: 'EX1',
    abilityText:
      'When Bronwyn activates a program, you may deal 1 [C] to target character in this squad or heal 1 [H] to target undead character.',
    abilityName: 'Naturalistic Polarity',
    epithet: 'Mire Witch',
    flavour:
      'The living can only subsist off the dead. Do you truly believe the converse isn\'t true?',
  }),
  character({
    id: 'calamity',
    cardId: 'SC-011C-EN',
    order: 110,
    name: 'Calamity',
    hp: 12,
    factionIds: ['hana-mori'],
    brandIds: ['feralesque', 'ark-totem'],
    set: 'CORE',
    abilityText:
      'While Calamity has an attached Totem, you may give commands that target her -1 [P] or +1 [H].',
    abilityName: 'Runic Infusion',
    epithet: 'Rune-born Colossus',
    flavour:
      'Triumph is etched in stone and sealed with strength.',
  }),
  character({
    id: 'dugu-squad',
    cardId: 'SC-012C-EN',
    order: 120,
    name: 'Dugu Squad',
    hp: 9,
    factionIds: ['hana-mori'],
    brandIds: ['feralesque', 'bloom-and-never', 'ark-totem'],
    set: 'CORE',
    abilityText:
      'During Initialize, Dugu Squad may heal itself by 1 [H].',
    abilityName: 'Reinforcements',
    epithet: 'Tribe of Ghosts',
    flavour:
      'Koata! Ma poto! Dugu dugu dugu dugu.',
  }),
  character({
    id: 'he4p',
    cardId: 'DC-003C-EN',
    order: 470,
    name: 'He4p',
    hp: 7,
    factionIds: ['hana-mori', 'monarchy-of-boom'],
    brandIds: ['de-crypt', 'scrap-brigade'],
    set: 'EX1',
    abilityText:
      'When a character in this squad activates a program with reclamation, that character gains 1 armor.',
    abilityName: 'Necrotic Retrofit',
    epithet: 'Pile of Bones',
    flavour:
      '"Get it through that thick skull. Those bones are brittle! They won\'t stop a patch!" -Vasquez, Bounty Hunter',
  }),
  character({
    id: 'j-kuma',
    cardId: 'SC-013C-EN',
    order: 130,
    name: 'J-Kuma',
    hp: 12,
    factionIds: ['hana-mori', 'celestial-shogunate'],
    brandIds: ['ark-totem', 'zodiac-reliquary'],
    set: 'CORE',
    abilityText:
      '[AMB] Gain 1 virtual [RAM].',
    abilityName: 'Token Pittance',
    epithet: 'Hermit Dilettante',
    flavour:
      'Ah, the legendary indulgences of physical space... now that I\'d like to taste.',
  }),
  character({
    id: 'jean-ok',
    cardId: 'SC-016C-EN',
    order: 140,
    name: 'Jean O.K.',
    hp: 9,
    factionIds: ['hana-mori', 'subnet-86'],
    brandIds: ['bloom-and-never', 'hostile-rewrite'],
    set: 'CORE',
    abilityText:
      '[AMB] Target character initializes or updates.',
    abilityName: 'Forced Evolution',
    epithet: 'Reckless Bioneer',
    flavour:
      'Every fight is an act of experimentation, a chemical reaction waiting to explode.',
  }),
  character({
    id: 'kodama',
    cardId: 'SC-014C-EN',
    printings: [altPrinting('SC-014A-EN', 'Kodama')],
    order: 150,
    name: 'Kodama',
    hp: 9,
    factionIds: ['hana-mori'],
    brandIds: ['bloom-and-never', 'ark-totem'],
    set: 'CORE',
    abilityText:
      'You may give any commands Kodama activates +1 [H].',
    abilityName: 'Spirit Weave',
    epithet: 'Canopy Mystic',
    flavour:
      'We are leaf fall, moss on the vine, mere splinters of a singularity.',
  }),
  character({
    id: 'moka',
    cardId: 'SC-015C-EN',
    order: 160,
    name: 'Moka',
    hp: 11,
    factionIds: ['hana-mori'],
    brandIds: ['ark-totem', 'feralesque'],
    set: 'CORE',
    abilityText:
      'Moka counts as a Totem.',
    abilityName: 'Lore Bearer',
    epithet: 'Unbreakable Pillar',
    wideFocalY: 0.28,
    flavour:
      'They seek to remain. We seek to return. I seek to renew.',
  }),
  character({
    id: 'o-mori',
    cardId: 'DC-001C-EN',
    printings: [altPrinting('DC-001A-EN', 'O-mori')],
    order: 480,
    name: 'O-mori',
    hp: 9,
    factionIds: ['hana-mori', 'celestial-shogunate'],
    brandIds: ['de-crypt', 'infinite-divine'],
    set: 'EX1',
    abilityText:
      '[AMB] If Shisha Sosei is in O-mori\'s stack, she may immediately activate it for cost 1.',
    abilityName: 'Grave Beckon',
    epithet: 'Stitched Jiangshi',
    flavour:
      'All you thought forever lost still dances at my fingertips.',
  }),
  character({
    id: 'rekka',
    cardId: 'SC-017C-EN',
    printings: [altPrinting('SC-017A-EN', 'Rekka', MIDDARA('Rook'))],
    order: 170,
    name: 'Rekka',
    hp: 16,
    factionIds: ['hana-mori', 'monarchy-of-boom'],
    brandIds: ['feralesque', 'scrap-brigade'],
    set: 'CORE',
    abilityText:
      'Rekka cannot activate more than one program from his stack each Activation phase.',
    abilityName: 'Restrained',
    epithet: 'Shackled Beast',
    flavour:
      'Don\'t be worried about what I\'ve done. Be worried about what I\'m going to do.',
  }),
  character({
    id: 'shred',
    cardId: 'SC-018C-EN',
    printings: [altPrinting('SC-018A-EN', 'Shred')],
    order: 180,
    name: 'Shred',
    hp: 9,
    factionIds: ['hana-mori', 'celestial-shogunate'],
    brandIds: ['feralesque', 'onryoki-noh'],
    set: 'CORE',
    abilityText:
      'When Shred resolves a command on target character, you may unattach a patch with cost 2 or less from that character.',
    abilityName: 'Rend',
    epithet: 'Apex Predator',
    flavour:
      'We are all illusion, but the hunt transcends.',
  }),
  character({
    id: 'snap-dragon-lily',
    cardId: 'SC-019C-EN',
    order: 190,
    name: 'Snap Dragon Lily',
    hp: 8,
    factionIds: ['hana-mori'],
    brandIds: ['bloom-and-never', 'feralesque'],
    set: 'CORE',
    abilityText:
      'Your opponents must spend 1 [RAM] to swap out a damaged character.',
    abilityName: 'Ensnare',
    epithet: 'Bloodvine Cultivator',
    flavour:
      'Consume to grow. That\'s the law beneath all programmatic biology.',
  }),
  character({
    id: 'voss',
    cardId: 'DC-004C-EN',
    printings: [altPrinting('DC-004A-EN', 'Voss')],
    order: 490,
    name: 'Voss',
    hp: 8,
    factionIds: ['hana-mori', 'subnet-86'],
    brandIds: ['de-crypt', 'hostile-rewrite'],
    set: 'EX1',
    abilityText:
      'If Voss has 8 or more damage, he is undead.',
    abilityName: 'Beyond Mortality',
    epithet: 'Death\'s Edge',
    flavour:
      'You\'ve never truly lived nor died until you\'ve tasted both at once, friend.',
  }),
  character({
    id: 'yvelette',
    cardId: 'SC-020C-EN',
    order: 200,
    name: 'Yvelette',
    hp: 8,
    factionIds: ['hana-mori', 'monarchy-of-boom'],
    brandIds: ['ark-totem', 'bloom-and-never', 'chaos-verve'],
    set: 'CORE',
    abilityText:
      '[AMB] Heal 5 [H].',
    abilityName: 'Rainbow Cascade',
    epithet: 'Chromatic Dancer',
    flavour:
      'Code doesn\'t stagnate. It moves. It breathes. It dances.',
  }),
  character({
    id: 'benobasa',
    cardId: 'SC-021C-EN',
    order: 210,
    name: 'Benobasa',
    hp: 13,
    factionIds: ['monarchy-of-boom', 'celestial-shogunate'],
    brandIds: ['benobasas-fist', 'onryoki-noh'],
    set: 'CORE',
    abilityText:
      'While Benobasa would have stealth, he instead has taunt.',
    abilityName: 'Legendary',
    epithet: 'Paragon of Funk',
    flavour:
      'My sound is seismic, and my fists are furious.',
  }),
  character({
    id: 'bliztron',
    cardId: 'SC-022C-EN',
    order: 220,
    name: 'Bliztron',
    hp: 9,
    factionIds: ['monarchy-of-boom'],
    brandIds: ['benobasas-fist', 'chaos-verve'],
    set: 'CORE',
    abilityText:
      '[AMB] Suspend target character. That character cannot be targeted for the remainder of this phase.',
    abilityName: 'Shock and Awe',
    epithet: 'Rolling Flash',
    flavour:
      'If you wheel and deal in shock value, get inline.',
  }),
  character({
    id: 'burger-808',
    cardId: 'MB-003C-EN',
    order: 500,
    name: 'Burger 808',
    hp: 15,
    factionIds: ['monarchy-of-boom'],
    brandIds: ['mega-byte', 'scrap-brigade'],
    set: 'EX1',
    abilityText:
      'Programs Burger 808 activates get cost +1. Burger 808 may swap out and activate programs from his stack while suspended.',
    abilityName: 'Tortoise & the Hare',
    epithet: 'Cereal Killer',
    wideFocalY: 0.3,
    flavour:
      '"We\'ve awoken a monster. It\'s only a matter of time before h-" -Leonard, Cereal Enthusiast',
  }),
  character({
    id: 'ezplosio',
    cardId: 'SC-023C-EN',
    order: 230,
    name: 'Ezplosio',
    hp: 7,
    factionIds: ['monarchy-of-boom', 'subnet-86'],
    brandIds: ['scrap-brigade', 'hostile-rewrite'],
    set: 'CORE',
    abilityText:
      'When Ezplosio crashes, target squad takes 3 [P].',
    abilityName: 'Dangerous Toys',
    epithet: 'The Great',
    flavour:
      'Unstable in every single way.',
  }),
  character({
    id: 'hungry-and-hounds',
    cardId: 'MB-002C-EN',
    printings: [altPrinting('MB-002A-EN', 'Hungry & Hounds')],
    order: 510,
    name: 'Hungry & Hounds',
    hp: 8,
    factionIds: ['monarchy-of-boom', 'hana-mori'],
    brandIds: ['mega-byte', 'feralesque'],
    set: 'EX1',
    abilityText:
      '[AMB] Hungry and Hounds cannot be suspended this turn. Consume target Food patch.',
    abilityName: 'Rolling Ravenous',
    epithet: 'Rocket Derby',
    flavour:
      'We deliver food professionally and we eat food professionally! We don\'t decide which until we\'ve seen it though.',
  }),
  character({
    id: 'overtoad',
    cardId: 'SC-024C-EN',
    printings: [altPrinting('SC-024A-EN', 'Overtoad')],
    order: 240,
    name: 'Overtoad',
    hp: 13,
    factionIds: ['monarchy-of-boom', 'hana-mori'],
    brandIds: ['benobasas-fist', 'ark-totem'],
    set: 'CORE',
    abilityText:
      'When a friendly character would take [P] damage, Overtoad may lose 1 [H] to reduce that damage by 1.',
    abilityName: 'Rock the Block',
    epithet: 'Biotic Boombox',
    wideFocalY: 0.45,
    flavour:
      'Puts the hop in hip hop.',
  }),
  character({
    id: 'ritz',
    cardId: 'MB-004C-EN',
    order: 520,
    name: 'Ritz',
    hp: 10,
    factionIds: ['monarchy-of-boom', 'subnet-86'],
    brandIds: ['mega-byte', 'endless-chain'],
    set: 'EX1',
    abilityText:
      'While Ritz is suspended and has an attached patch, he has taunt.',
    abilityName: 'Savory Temptation',
    epithet: 'Rolling Dispenser',
    wideFocalY: 0.32,
    flavour:
      'If you smell the food, Ritz rolling away is all that will save you from your appetite.',
  }),
  character({
    id: 'roxie-the-mallet',
    cardId: 'SC-025C-EN',
    order: 250,
    name: 'Roxie the Mallet',
    hp: 11,
    factionIds: ['monarchy-of-boom'],
    brandIds: ['chaos-verve', 'scrap-brigade', 'benobasas-fist'],
    set: 'CORE',
    abilityText:
      'You may give commands that Roxie activates +1 [P] or +1 [A] if at least one of their targets has more health than Roxie.',
    abilityName: 'Rise Against',
    epithet: 'Metallic Idol',
    flavour:
      'Submit to my surge of sound and metal.',
  }),
  character({
    id: 'sansho',
    cardId: 'MB-001C-EN',
    order: 530,
    name: 'Sansho',
    hp: 9,
    factionIds: ['monarchy-of-boom', 'celestial-shogunate'],
    brandIds: ['mega-byte', 'onryoki-noh'],
    set: 'EX1',
    abilityText:
      'When Sansho consumes, deal 1 [P] to target character.',
    abilityName: 'Dragon Diner',
    epithet: 'Gastro-Caretaker',
    flavour:
      'Everything those dogs eat comes back as fire.',
  }),
  character({
    id: 'scrapper',
    cardId: 'SC-026C-EN',
    order: 260,
    name: 'Scrapper',
    hp: 9,
    factionIds: ['monarchy-of-boom'],
    brandIds: ['scrap-brigade', 'chaos-verve'],
    set: 'CORE',
    abilityText:
      'When Scrapper resolves her first command each turn, you may add 1 armor to any target character.',
    abilityName: 'Gifted Welder',
    epithet: 'Queen of the Broken Heap',
    flavour:
      'Fully broken? Nah. Just pre-repurposed.',
  }),
  character({
    id: 'tonk0r',
    cardId: 'SC-027C-EN',
    order: 270,
    name: 'Tonk0r',
    hp: 9,
    factionIds: ['monarchy-of-boom'],
    brandIds: ['scrap-brigade', 'benobasas-fist'],
    set: 'CORE',
    abilityText:
      'When Tonk0r activates a command, you may remove 1 armor from Tonk0r to give that command +1 [P].',
    abilityName: 'Magnetic Crush',
    epithet: '#3H416 T-Z Loader',
    wideFocalY: 0.42,
    flavour:
      'L0ading...Lo4ding...L04din9...C0mpl3t3! C u L8r 4r3nd.',
  }),
  character({
    id: 'twisted-6',
    cardId: 'SC-028C-EN',
    printings: [altPrinting('SC-028A-EN', 'Twisted-6'), altPrinting('SC-028B-EN', 'Twisted-6', MIDDARA('Remi'))],
    order: 280,
    name: 'Twisted-6',
    hp: 9,
    factionIds: ['monarchy-of-boom', 'hana-mori'],
    brandIds: ['chaos-verve', 'feralesque'],
    set: 'CORE',
    abilityText:
      'You may give patches attached to Twisted-6, and [EXE] or [RCT] effects she uses, +1 [P] or -1 [P].',
    abilityName: 'Savage Graffiti',
    epithet: 'Urban Prowler',
    flavour:
      'The night is my jungle. The paint is my code.',
  }),
  character({
    id: 'white-noise',
    cardId: 'SC-029C-EN',
    order: 290,
    name: 'White Noise',
    hp: 13,
    factionIds: ['monarchy-of-boom', 'subnet-86'],
    brandIds: ['benobasas-fist', 'endless-chain'],
    set: 'CORE',
    abilityText:
      'When White Noise resolves a program on target character, White Noise may spend 2 [H] to cycle that character.',
    abilityName: 'Sonic Resonator',
    epithet: 'King of Clubs',
    flavour:
      'This sound? It\'s bleach for your ears.',
  }),
  character({
    id: 'zaximus-defender',
    cardId: 'SC-030C-EN',
    order: 300,
    name: 'Zaximus Defender',
    hp: 8,
    factionIds: ['monarchy-of-boom'],
    brandIds: ['scrap-brigade', 'benobasas-fist'],
    set: 'CORE',
    abilityText:
      'Once during each Activation phase, when Zaximus Defender becomes suspended, you may give him 2 armor.',
    abilityName: 'Reactive Scrap',
    epithet: 'Junk Constructor',
    flavour:
      'Your technology is trash, but in my hands, it\'s treasure.',
  }),
  character({
    id: '101',
    cardId: 'SC-031C-EN',
    order: 310,
    name: '101',
    hp: 9,
    factionIds: ['subnet-86', 'celestial-shogunate'],
    brandIds: ['data-nation', 'infinite-divine'],
    set: 'CORE',
    abilityText:
      'The first time 101 crashes, gain 3 battery tokens.',
    abilityName: 'Energy Heart',
    epithet: 'Cyber Deity',
    flavour:
      'The spirit of the untouchable moon descends.',
  }),
  character({
    id: 'naix',
    cardId: 'SC-032C-EN',
    printings: [altPrinting('SC-032A-EN', '/naix')],
    order: 320,
    name: '/naix',
    hp: 8,
    factionIds: ['subnet-86'],
    brandIds: ['endless-chain', 'data-nation'],
    set: 'CORE',
    abilityText:
      '[AMB] Unattach target patch.',
    abilityName: 'Handy Trick',
    epithet: 'Jolly Pilferette',
    flavour:
      'Oh, this is just a bit of fun. Don\'t mistake it for a plan.',
  }),
  character({
    id: 'archidex',
    cardId: 'SC-033C-EN',
    order: 330,
    name: 'Archidex',
    hp: 9,
    factionIds: ['subnet-86'],
    brandIds: ['data-nation', 'endless-chain'],
    set: 'CORE',
    abilityText:
      'Archidex may activate programs from the top or bottom of her stack.',
    abilityName: 'Infinite Index',
    epithet: 'Fount of Knowledge',
    flavour:
      'It\'s not what you know, it\'s how fast you know.',
  }),
  character({
    id: 'broker',
    cardId: 'MQ-001C-EN',
    order: 540,
    name: 'Broker',
    hp: 8,
    factionIds: ['subnet-86', 'celestial-shogunate'],
    brandIds: ['masquerade', 'zodiac-reliquary'],
    set: 'EX1',
    abilityText:
      '[AMB] Activate up to X cost 1 masks in Broker\'s stack at cost 0. X is your spent [RAM].',
    abilityName: 'Occult Boutique',
    epithet: 'Six-tail Merchant',
    wideFocalY: 0.3,
    flavour:
      'A lantern\'s glow emerges from the midnight fog, whispers inviting you to buy.',
  }),
  character({
    id: 'cosma',
    cardId: 'SC-034C-EN',
    order: 340,
    name: 'Cosma',
    hp: 13,
    factionIds: ['subnet-86', 'hana-mori'],
    brandIds: ['endless-chain', 'bloom-and-never'],
    set: 'CORE',
    abilityText:
      'Cosma may reset for 1 [RAM].',
    abilityName: 'Immaculate Design',
    epithet: 'Goddess Architect',
    wideFocalY: 0.36,
    flavour:
      'One day is one loop, one cycle, one infinity.',
  }),
  character({
    id: 'grandmaster-hash',
    cardId: 'SC-036C-EN',
    order: 350,
    name: 'Grandmaster Hash',
    hp: 10,
    factionIds: ['subnet-86', 'monarchy-of-boom'],
    brandIds: ['data-nation', 'chaos-verve'],
    set: 'CORE',
    abilityText:
      'The first time Grandmaster Hash targets a suspended character with a command each turn, you may give that command +1 [A].',
    abilityName: 'Calculated Frequency',
    epithet: 'Beat Dynamo',
    flavour:
      'For those with the skills, emotion is just a formula.',
  }),
  character({
    id: 'joi',
    cardId: 'SC-037C-EN',
    printings: [altPrinting('SC-037A-EN', 'Joi')],
    order: 360,
    name: 'Joi',
    hp: 10,
    factionIds: ['subnet-86', 'monarchy-of-boom'],
    brandIds: ['hostile-rewrite', 'chaos-verve'],
    set: 'CORE',
    abilityText:
      'You may give the first patch that targets Joi each turn cost -1 to a minimum cost of 1. If you do, target enemy player gains a battery.',
    abilityName: 'Malleable',
    epithet: 'Soul Hacker',
    flavour:
      'Innocence and corruption only reach their fullest potentials together.',
  }),
  character({
    id: 'mastermind',
    cardId: 'MQ-002C-EN',
    printings: [altPrinting('MQ-002A-EN', 'Mastermind')],
    order: 550,
    name: 'Mastermind',
    hp: 13,
    factionIds: ['subnet-86', 'hana-mori'],
    brandIds: ['masquerade', 'feralesque'],
    set: 'EX1',
    abilityText:
      'Friendly characters may activate Masks from the top of any stack.',
    abilityName: 'Spirit of One',
    epithet: 'Faceless Forest',
    flavour:
      'You can leave the forest, but the forest will never leave you.',
  }),
  character({
    id: 'null-constructor',
    cardId: 'SC-038C-EN',
    order: 370,
    name: 'Null Constructor',
    hp: 10,
    factionIds: ['subnet-86'],
    brandIds: ['hostile-rewrite', 'data-nation'],
    set: 'CORE',
    abilityText:
      '[AMB] Cycle target enemy character, then you may cycle that character again.',
    abilityName: 'Brainstorm',
    epithet: 'The Lost Boy',
    flavour:
      'To reflect on the server is to be the server, reflecting itself.',
  }),
  character({
    id: 'que3n',
    cardId: 'MQ-003C-EN',
    order: 560,
    name: 'Que3n',
    hp: 9,
    factionIds: ['subnet-86', 'monarchy-of-boom'],
    brandIds: ['masquerade', 'benobasas-fist'],
    set: 'EX1',
    abilityText:
      'When an enemy character resolves a program that targets Que3n, she may cycle any target enemy character.',
    abilityName: 'Programmatic Deterrent',
    epithet: 'Blade Warden',
    flavour:
      '"Strength earns obedience. Cunning commands fear."',
  }),
  character({
    id: 'sector-probe',
    cardId: 'SC-039C-EN',
    order: 380,
    name: 'Sector Probe',
    hp: 10,
    factionIds: ['subnet-86'],
    brandIds: ['data-nation', 'hostile-rewrite'],
    set: 'CORE',
    abilityText:
      'When a tag is unattached, Sector Probe may lose 1 [H] to cycle target character.',
    abilityName: 'Interference',
    epithet: 'Omnipresent Virus',
    flavour:
      'Reality is a toy just begging to be broken.',
  }),
  character({
    id: 'the-host',
    cardId: 'MQ-004C-EN',
    order: 570,
    name: 'The Host',
    hp: 11,
    factionIds: ['subnet-86'],
    brandIds: ['masquerade', 'data-nation'],
    set: 'EX1',
    abilityText:
      'The first time each enemy character resolves a [MSK] effect each turn, you may deal 1 [A] to that character.',
    abilityName: 'Coercive Induction',
    epithet: 'Dramatis Personae',
    wideFocalY: 0.5,
    flavour:
      'Welcome to the neotheater. We can\'t wait to see what you do next.',
  }),
  character({
    id: 'tori-daiyu',
    cardId: 'SC-035C-EN',
    order: 390,
    name: 'Tori-Daiyu',
    hp: 10,
    factionIds: ['subnet-86'],
    brandIds: ['endless-chain', 'hostile-rewrite', 'data-nation'],
    set: 'CORE',
    abilityText:
      '[AMB] You may reorder the stacks of all active friendly characters.',
    abilityName: 'Prime Edict',
    epithet: 'Analytical Puppeteer',
    flavour:
      'With order, precision, and my oversight, every task is trivial.',
  }),
  character({
    id: 'zakhi',
    cardId: 'SC-040C-EN',
    printings: [altPrinting('SC-040A-EN', 'Zakhi', MIDDARA('Zeke'))],
    order: 400,
    name: 'Zakhi',
    hp: 10,
    factionIds: ['subnet-86', 'celestial-shogunate'],
    brandIds: ['endless-chain', 'infinite-divine', 'onryoki-noh'],
    set: 'CORE',
    abilityText:
      '[AMB] Deal X [A] or X [P]. X is the number of patches attached to the target.',
    abilityName: 'Judgment',
    epithet: 'Heaven\'s Razor',
    flavour:
      'If the server has a will, I am the precise instrument of its power.',
  }),
  character({
    id: 'lux',
    cardId: 'SC-041C-EN',
    order: 410,
    name: 'LuX',
    hp: 9,
    factionIds: 'any',
    brandIds: [],
    set: 'CORE',
    personalBrandId: 'lux-vault',
    abilityText:
      'When LuX resolves the first program from her stack each turn, you may heal 1 [H]. LuX may activate Common programs from the top of any stack.',
    abilityName: 'Attuned to Relics',
    epithet: 'Druidic Seeker',
    wideFocalY: 0.52,
    flavour:
      'Patience. As trite as it is, great leaps forward often require a few steps back.',
  }),
  /* Written in faction blocks, READ in `order`: moving a row changes nothing. */
].sort((a, b) => a.order - b.order);

/** Dev-only: catches a typo'd brand id or a `factionIds` that disagrees with the character's brands, both of which render a plausible wrong page. */
function assertCharacterShape(): void {
  if (import.meta.env.PROD) return;
  const seen = new Set<string>();
  const orders = new Set<number>();
  for (const c of characters) {
    if (seen.has(c.id)) console.warn(`[universe] duplicate character id "${c.id}".`);
    seen.add(c.id);

    if (orders.has(c.order)) console.warn(`[universe] duplicate character order ${c.order}.`);
    orders.add(c.order);

    const fromBrands: string[] = [];
    for (const brandId of [...c.brandIds, ...(c.personalBrandId ? [c.personalBrandId] : [])]) {
      const brand = brands.find((b) => b.id === brandId);
      if (!brand) {
        console.warn(`[universe] character "${c.id}" points at unknown brand "${brandId}".`);
        continue;
      }
      if (brand.factionId && !fromBrands.includes(brand.factionId)) {
        fromBrands.push(brand.factionId);
      }
    }

    if (c.factionIds === 'any') continue;

    if (!c.factionIds.length) {
      console.warn(`[universe] character "${c.id}" belongs to no faction.`);
    }
    if ([...c.factionIds].sort().join() !== [...fromBrands].sort().join()) {
      console.warn(
        `[universe] character "${c.id}" lists factions [${c.factionIds.join(', ')}] ` +
          `but their brands say [${fromBrands.join(', ')}].`,
      );
    }
    if (fromBrands.length && c.factionIds[0] !== fromBrands[0]) {
      console.warn(
        `[universe] character "${c.id}" has home faction "${c.factionIds[0]}" ` +
          `but their first brand is in "${fromBrands[0]}".`,
      );
    }
  }
}
assertCharacterShape();

/* Incursions sit outside the faction system and use their own colour. */
export const rogueAIs: RogueAI[] = [
  {
    id: 'paths-of-terminus',
    name: 'Paths of Terminus',
    art: { ...noArt },
    brand: rogueBrand('paths-of-terminus'),
  },
  { id: 'calebrena', name: 'Calebrena', art: { ...noArt }, brand: rogueBrand('calebrena') },
  { id: 'invader', name: 'Invader', art: { ...noArt }, brand: rogueBrand('invader') },
];

/* Painting files drop the printed id's locale suffix, as character art does. */
export const bossPainting = (printedId: string, width: number, format: 'webp' | 'avif' = 'webp') =>
  `/incursions/${printedId.replace(/-[A-Z]{2}$/, '')}-${width}.${format}`;

export const FIGURE_HEIGHT_AT_960 = 1176;

/** The same width ladder as the painting. */
export const bossFigure = (printedId: string, width: number, format: 'webp' | 'avif' = 'webp', variant?: string) =>
  `/incursions/figure-${printedId.replace(/-[A-Z]{2}$/, '')}${variant ? `-${variant}` : ''}-${width}.${format}`;

/** Card faces keep the locale suffix, unlike bossPainting. */
export const bossCardFace = (printedId: string, width: number) => `/incursions/card-${printedId}-${width}.webp`;

const boss = (input: Omit<Boss, 'set' | 'art' | 'cardArt'>): Boss => ({
  ...input,
  set: 'INC',
  art: { ...noArt, src: bossPainting(input.cardId, 960), alt: `${input.name}, ${input.epithet}, boss painting` },
  cardArt: { ...noArt, src: bossCardFace(input.cardId, 960), alt: `${input.name}, ${input.epithet}, boss card` },
});

export const bosses: Boss[] = [
  boss({
    id: 'deconstructor',
    cardId: 'TI-002X-EN',
    order: 10,
    name: 'Deconstructor',
    epithet: 'Hivespawn',
    encounterId: 'invader',
    hp: '16',
    abilityName: 'Mindless Wreck',
    abilityText: 'Patches targeting characters in other squads get cost +1.',
    secondText: 'When Deconstructor crashes, either choose an overwritten program to return to any position in its origin stack, or draw an Architech Design.',
    flavour: 'A husk. A small fragment of something that was once whole.',
  }),
  boss({
    id: 'invader',
    cardId: 'TI-001X-EN',
    order: 20,
    name: 'Invader',
    epithet: 'Dimensional Horror',
    encounterId: 'invader',
    hp: '24',
    abilityName: 'Substance Instability',
    abilityText: 'When a command deals damage to Invader, Invader also loses X [H]. X is equal to the damage dealt.',
    secondText: null,
    flavour: 'An interconnected hivemind whose reach extends deep into the network\'s recesses.',
  }),
  boss({
    id: 'moo-mua',
    cardId: 'TI-003X-EN',
    order: 30,
    name: 'Moo Mua',
    epithet: 'Necrotic Sovereign',
    encounterId: 'paths-of-terminus',
    hp: '4 + 3 [x] [#P]',
    abilityName: null,
    abilityText: 'When Moo Mua is crashed, place her Crash Protocol face-up on the battlefield as active. Then, the current player draws one Architech Design.',
    secondText: null,
    flavour: 'In the distance, on the path to destruction, an army amasses.',
  }),
  boss({
    id: 'ender-blossom',
    cardId: 'TI-004X-EN',
    order: 40,
    name: 'Ender Blossom',
    epithet: 'Mutated Calyx',
    encounterId: 'paths-of-terminus',
    hp: '4 + 3 [x] [#P]',
    abilityName: null,
    abilityText: 'When Ender Blossom is crashed, place her Crash Protocol face-up on the battlefield as active. Then, the current player draws one Architech Design.',
    secondText: null,
    flavour: 'A mass warping of flora: an environment marred by the path of dissolution.',
  }),
  boss({
    id: 'devolver',
    cardId: 'TI-005X-EN',
    order: 50,
    name: 'Devolver',
    epithet: 'Accursed Harvester',
    encounterId: 'paths-of-terminus',
    hp: '4 + 3 [x] [#P]',
    abilityName: null,
    abilityText: 'When Devolver is crashed, place his Crash Protocol face-up on the battlefield as active. Then, the current player draws one Architech Design.',
    secondText: null,
    flavour: 'An insatiable hunger spurred on by an emaciated host. A twisted herald on the path to absolution.',
  }),
  boss({
    id: 'xr-81',
    cardId: 'TI-006X-EN',
    order: 60,
    name: 'XR-81',
    epithet: 'Nanite Virus',
    encounterId: 'paths-of-terminus',
    hp: '4 + 3 [x] [#P]',
    abilityName: null,
    abilityText: 'When XR-81 is crashed, place her Crash Protocol face-up on the battlefield as active. Then, the current player draws one Architech Design.',
    secondText: null,
    flavour: 'The sky darkens and simulated reality spasms. A harbinger on the path to salvation.',
  }),
  boss({
    id: 'calebrena-world-builder',
    cardId: 'TI-007X-EN',
    order: 70,
    name: 'Calebrena',
    epithet: 'World Builder',
    encounterId: 'calebrena',
    hp: '12 [x] [#P]',
    abilityName: null,
    abilityText: 'Calebrena and the squad she is in cannot be targeted while she has bastion tokens. When a Hand crashes, remove a bastion token from Calebrena.',
    secondText: 'Calebrena and Hands cannot be cycled or suspended while they have armor.',
    flavour: 'Fragments of memory architecture and corrupted soul-code. Unsatisfactory. Objectionable.',
  }),
  boss({
    id: 'calebrena-world-breaker',
    cardId: 'TI-008X-EN',
    order: 80,
    name: 'Calebrena',
    epithet: 'World Breaker',
    encounterId: 'calebrena',
    hp: '12 [x] [#P]',
    abilityName: null,
    abilityText: 'Programs activated by gripped characters get cost +1 when targeting Calebrena.',
    secondText: 'Calebrena and Hands cannot be cycled or suspended while they have armor.',
    flavour: 'An atmosphere of unacceptable imperfection. A blight on a network in need of cleansing.',
  }),
];

/** BossBackdrop's drifting wall, left to right; phones show only the first five (its nth-child rule). */
export const bossWall: string[] = [
  'invader',
  'calebrena-world-builder',
  'xr-81',
  'ender-blossom',
  'deconstructor',
  'devolver',
  'moo-mua',
  'calebrena-world-breaker',
].map((id) => bossPainting(bosses.find((b) => b.id === id)?.cardId ?? id, 480));

const HAND_HEIGHTS_AT_960 = {
  'TI-069X': 889,
  'TI-070X': 1197,
  'TI-071X': 920,
  'TI-072X': 1115,
  'TI-073X': 923,
  'TI-074X': 895,
  'TI-075X': 1086,
  'TI-076X': 878,
  'TI-077X': 822,
} as const;

export type HandKey = keyof typeof HAND_HEIGHTS_AT_960;

export const handPainting = (key: HandKey, width: number) => `/incursions/hand-${key}-${width}.webp`;

export const BOSS_PAINTING_HEIGHT_AT_960 = 1344;

const hand = (painting: HandKey) => ({ painting, src: handPainting(painting, 960), height: HAND_HEIGHTS_AT_960[painting] });

export const incursionsHeroCards = {
  hands: (['TI-074X', 'TI-069X'] as const).map(hand),
  designs: ['TI-127D-EN', 'TI-122D-EN', 'TI-125D-EN'],
  mutationBack: 'calebrena-mutation-EN',
};

const worldBuilder = bosses.find((b) => b.id === 'calebrena-world-builder');

/** Hand i sits under letter i of the hero's title. */
export const calebrenaHeroArt = {
  painting: worldBuilder && { ...worldBuilder.art, height: BOSS_PAINTING_HEIGHT_AT_960 },
  hands: (['TI-077X', 'TI-075X', 'TI-070X', 'TI-076X', 'TI-069X', 'TI-074X', 'TI-073X', 'TI-072X', 'TI-071X'] as const).map(hand),
};

/** Its alt text is `incursions.unlocks.packAlt` in ui.json. */
export const dominationPack: Art = { ...noArt, src: '/incursions/domination-pack-960.webp' };

/** Paths of Terminus page facts and art, in the setup diagram's left-to-right order (the first two are its Squad Omega). `tierOne` is the Tier I program on top of each Path's stack as the printed setup diagram shows it, by its printed card ID; `face` is where the face sits in its painting, as fractions of width and height. */
export const pathsOfTerminus = {
  paths: [
    { bossId: 'moo-mua', tierOne: { cardId: 'TI-036X-EN', name: 'Sealed in Stone' }, face: { x: 0.42, y: 0.2 } },
    { bossId: 'ender-blossom', tierOne: { cardId: 'TI-030X-EN', name: 'Evolution Path' }, face: { x: 0.48, y: 0.2 } },
    { bossId: 'devolver', tierOne: { cardId: 'TI-044X-EN', name: 'Corroding Spores' }, face: { x: 0.5, y: 0.3 } },
    { bossId: 'xr-81', tierOne: { cardId: 'TI-050X-EN', name: 'Cryatik Knife' }, face: { x: 0.58, y: 0.14 } },
  ],
  /** The printed "4 + 3 [x] [#P]": every Path's health is base + perPlayer × players. */
  health: { base: 4, perPlayer: 3 },
  /** This Incursion's own playing time; each Incursion has its own, and none is the core game's `minutesPerPlayer`. */
  minutesPerPlayer: '30\u201345',
  /** Program cut-outs for the frieze, left to right, by printed card ID, with each file's height at 200px wide. */
  frieze: [
    ['TI-040X-EN', 191], ['TI-030X-EN', 193], ['TI-048X-EN', 204], ['TI-036X-EN', 229],
    ['TI-044X-EN', 205], ['TI-051X-EN', 258], ['TI-039X-EN', 221], ['TI-038X-EN', 155],
    ['TI-050X-EN', 306], ['TI-032X-EN', 164], ['TI-042X-EN', 246], ['TI-046X-EN', 245],
    ['TI-035X-EN', 192], ['TI-033X-EN', 206], ['TI-053X-EN', 248], ['TI-041X-EN', 189],
  ] as [cardId: string, height: number][],
};

const unlocalised = (cardId: string) => cardId.replace(/-[A-Z]{2}$/, '');

/** Crops of printed card faces from the setup diagram, kept apart from the real faces (`card-…` beside the bosses' own), which would replace them. */
export const pathsCardFace = (cardId: string, width: number) => `/incursions/paths-cards/card-${cardId}-${width}.webp`;
export const pathsInitiativeBack = (width: number) => `/incursions/paths-cards/back-paths-of-terminus-initiative-EN-${width}.webp`;
export const pathsMutationBack = '/incursions/back-paths-of-terminus-mutation-EN-480.webp';
/** Program art cut out of its background; art carries no locale, like `/programs/`. */
export const pathsProgram = (cardId: string, width: number) => `/incursions/paths-programs/${unlocalised(cardId)}-${width}.webp`;
/** Layers of the Paths setup diagram, cut to BASE_WIDTH and LAYER_WIDTH in `site/pathsBattlefield.ts`: recut both together. `layer` is 'base' or a Path's printed card ID. */
export const pathsBoard = (layer: string, width: number) => `/incursions/paths-board/${layer === 'base' ? layer : unlocalised(layer)}-${width}.webp`;

/** Calebrena page facts, with `hands` in the hero's seat order (`calebrenaHeroArt.hands`), each with its printed name and health. */
export const calebrena = {
  hands: [
    { key: 'TI-077X', name: 'The Claw', health: 6 },
    { key: 'TI-075X', name: 'Hand of Vortices', health: 6 },
    { key: 'TI-070X', name: 'Hand of Commandments', health: 6 },
    { key: 'TI-076X', name: 'Hand of Misdirection', health: 6 },
    { key: 'TI-069X', name: 'Hand of Infernus', health: 6 },
    { key: 'TI-074X', name: 'Hand of Absolution', health: 6 },
    { key: 'TI-073X', name: 'Hand of Revelation', health: 6 },
    { key: 'TI-072X', name: 'Hand of Stasis', health: 6 },
    { key: 'TI-071X', name: 'Hand of Execution', health: 6 },
  ] as { key: HandKey; name: string; health: number }[],
  /** The printed "12 [x] [#P]". */
  healthPerPlayer: 12,
  bastionPerPlayer: 2,
  /** This Incursion's own playing time, as `pathsOfTerminus.minutesPerPlayer`. */
  minutesPerPlayer: '30\u201345',
};

/** The setup table's art: the `calebrena-table/` files are crops of her printed setup diagram, and a clean file uploaded under its canonical name replaces one line here. */
export const calebrenaTableArt = {
  bastionToken: '/incursions/calebrena-table/token-bastion-480.webp',
  /** The bastion token file's size in px. */
  bastionTokenSize: { width: 480, height: 511 },
  evocationTop: '/incursions/calebrena-table/card-TI-062X-EN-480.webp',
  disassemblyTop: '/incursions/calebrena-table/card-TI-055X-EN-480.webp',
  handBack: '/incursions/calebrena-table/back-calebrena-hand-EN-480.webp',
  cataclysmBack: '/incursions/calebrena-table/back-calebrena-cataclysm-EN-480.webp',
  architechBack: '/incursions/calebrena-table/back-architech-design-EN-480.webp',
  mutationBack: '/incursions/back-calebrena-mutation-EN-480.webp',
};

export const invader = {
  /** This Incursion's own playing time, as `pathsOfTerminus.minutesPerPlayer`. */
  minutesPerPlayer: '30\u201345',
};

const invaderProgram = (name: string, cardId: string) => ({ name, src: `/incursions/art-${unlocalised(cardId)}-960.webp` });

/** Invader's program art, printed cards and card backs, which have no records of their own. */
export const invaderArt = {
  programs: {
    tethers: invaderProgram('Grasping Tethers', 'TI-009X-EN'),
    fulmination: invaderProgram('Sinister Fulmination', 'TI-013X-EN'),
    coagulated: invaderProgram('Coagulated Assault', 'TI-017X-EN'),
    rampant: invaderProgram('Rampant Spread', 'TI-021X-EN'),
    malignance: invaderProgram('Shaped Malignance', 'TI-016X-EN'),
    sudden: invaderProgram('Sudden Animation', 'TI-012X-EN'),
    dissolve: invaderProgram('Dissolve', 'TI-011X-EN'),
  },
  figure: bossFigure('TI-002X-EN', 960),
  programSize: { width: 960, height: 546 },
  cards: {
    invader: bossCardFace('TI-001X-EN', 480),
    deconstructor: bossCardFace('TI-002X-EN', 480),
    tethers: bossCardFace('TI-009X-EN', 480),
    invade: bossCardFace('TI-028X-EN', 480),
    overCorruption: bossCardFace('TI-027X-EN', 480),
  },
  backs: {
    invader: '/incursions/back-invader-EN-480.webp',
    stages: [1, 2, 3, 4].map((stage) => `/incursions/back-invader-stage-${stage}-EN-480.webp`),
    architech: calebrenaTableArt.architechBack,
    mutation: '/incursions/back-invader-mutation-EN-480.webp',
  },
  banners: { left: '/incursions/invader-squad-left-960.webp', right: '/incursions/invader-squad-right-960.webp' },
};

export type InvaderProgramArt = keyof typeof invaderArt.programs;

/** The four Hands take the players, in order. This list and the two below are single files, not ladders: never pass one to `pictureSources`. */
export const roundHands = (['TI-069X', 'TI-073X', 'TI-076X', 'TI-072X'] satisfies HandKey[]).map(
  (key) => `/incursions/round/hand-${key}-256.webp`,
);
/** The first character of each starter deck, in `starterDecks` order. */
export const roundSeats = ['SC-007C', 'SC-030C', 'SC-014C', 'SC-032C'].map((id) => `/incursions/round/seat-${id}-128.webp`);
export const roundEyes = ['1-220', '2-240', '3-240', '5-220'].map((eye) => `/incursions/invader-eye-${eye}.webp`);

/** Display order; the first boss is shown on load. */
export const bossGroups: BossGroup[] = [
  { encounterId: 'paths-of-terminus', bossIds: ['xr-81', 'ender-blossom', 'devolver', 'moo-mua'] },
  { encounterId: 'calebrena', bossIds: ['calebrena-world-builder', 'calebrena-world-breaker'] },
  { encounterId: 'invader', bossIds: ['invader', 'deconstructor'] },
];

function assertBossShape(): void {
  if (import.meta.env.PROD) return;
  const listed = bossGroups.flatMap((g) => g.bossIds);
  for (const b of bosses) {
    if (!rogueAIs.some((r) => r.id === b.encounterId)) console.warn(`[universe] boss "${b.id}" has unknown encounter "${b.encounterId}".`);
    if (listed.filter((id) => id === b.id).length !== 1) console.warn(`[universe] boss "${b.id}" must appear exactly once in bossGroups.`);
  }
  for (const id of listed) if (!bosses.some((b) => b.id === id)) console.warn(`[universe] bossGroups lists unknown boss "${id}".`);
}
assertBossShape();

/* Only the core box is described today: the others exist but have not been named to the site, and inventing names here would put fictional products in front of buyers (see the three-level note above Box in types.ts). */
export const boxes: Box[] = [
  {
    id: 'core-box',
    name: 'Core box',
    summary: '40 characters + LuX · 140 programs · 6 environment shards',
    relatedBrandIds: ['endless-chain'],
  },
];

/* Prices here are CAMPAIGN pricing, not MSRP, and the storefront is the authority on price and shipping, so fix them here and never in a template; a box that starts selling on its own gains a PRODUCT whose boxIds is that one box, never a flag on the box. */
export const products: Product[] = [
  {
    id: 'core-edition',
    name: 'Core Edition',
    kind: 'edition',
    status: 'available',
    price: '$65',
    boxCount: 1,
    boxIds: ['core-box'],
    extras: [],
    note: null,
    buyUrl: null,
  },
  {
    id: 'gameplay-complete-edition',
    name: 'Gameplay Complete Edition',
    kind: 'edition',
    status: 'available',
    price: '$170',
    /* One of the six IS the core box the Core Edition ships. */
    boxCount: 6,
    boxIds: ['core-box'],
    extras: [],
    note: null,
    buyUrl: null,
  },
  {
    id: 'architects-edition',
    name: "Architect's Edition",
    kind: 'edition',
    status: 'sold-out',
    price: null,
    boxCount: null,
    boxIds: [],
    extras: [],
    /* Deliberate wording: "may not be reprinted" is the fact and anything warmer reads as a promise, so do not soften it to "not currently available". */
    note: 'Sold out. It may not be reprinted.',
    buyUrl: null,
  },
];

/** `boxCount` is the claim and `boxIds` how much of it we can spell: under-listing is legal and is today's state, while over-listing and dangling ids are bugs. */
function assertProductShape(): void {
  if (import.meta.env.PROD) return;
  for (const { boxCount, boxIds, id } of products) {
    if (boxCount !== null && boxIds.length > boxCount) {
      console.warn(
        `[universe] product "${id}" claims ${boxCount} boxes but lists ${boxIds.length}.`,
      );
    }
    if (boxCount === null && boxIds.length) {
      console.warn(`[universe] product "${id}" lists boxes but declares no boxCount.`);
    }
    for (const boxId of boxIds) {
      if (!boxes.some((b) => b.id === boxId)) {
        console.warn(`[universe] product "${id}" points at unknown box "${boxId}".`);
      }
    }
  }
}
assertProductShape();

/** The core SKU: never index products[] by position. */
export const coreProduct = products.find((p) => p.id === 'core-edition') ?? products[0];

export const coreBox = boxes.find((b) => b.id === 'core-box') ?? boxes[0];

/* The chapter number drives the public `#ch-01` anchors; `boxIds` is empty on all three because which box carries which chapter is unsettled and guessing would print a purchase claim. */
export const chapters: Chapter[] = [
  {
    id: 'chapter-01',
    number: 1,
    title: '[PLACEHOLDER chapter title]',
    status: 'published',
    boxIds: [],
  },
  {
    id: 'chapter-02',
    number: 2,
    title: '[PLACEHOLDER chapter title]',
    status: 'published',
    boxIds: [],
  },
  {
    id: 'chapter-03',
    number: 3,
    title: '[PLACEHOLDER chapter title]',
    status: 'announced',
    boxIds: [],
  },
];

/** Story-graph nodes: pins come from castIds, with no separate map data. */
export const stories: Story[] = [
  { id: 'story-01', chapterId: 'chapter-01', title: '[PLACEHOLDER story 01]', castIds: ['hanbei', 'kodama'] },
  { id: 'story-02', chapterId: 'chapter-01', title: '[PLACEHOLDER story 02]', castIds: ['toshiro', 'archidex'] },
  { id: 'story-03', chapterId: 'chapter-02', title: '[PLACEHOLDER story 03]', castIds: ['magus', 'lux'] },
  { id: 'story-04', chapterId: 'chapter-02', title: '[PLACEHOLDER story 04]', castIds: ['character-12', 'character-16'] },
];

export const clips: Clip[] = [
  { id: 'one-turn', title: '[PLACEHOLDER — one turn]', kind: 'One turn', durationSec: 38, stillNote: '[ 9:16 still — one turn ]' },
  { id: 'stacking', title: '[PLACEHOLDER — stacking a deck]', kind: 'Deck', durationSec: 30, stillNote: '[ 9:16 still — stacking ]' },
  { id: 'clip-3', title: '[PLACEHOLDER — clip]', kind: '[ clip ]', durationSec: 45, stillNote: '[ 9:16 still ]' },
  { id: 'clip-4', title: '[PLACEHOLDER — clip]', kind: '[ clip ]', durationSec: 22, stillNote: '[ 9:16 still ]' },
  { id: 'clip-5', title: '[PLACEHOLDER — clip]', kind: '[ clip ]', durationSec: 41, stillNote: '[ 9:16 still ]' },
  { id: 'clip-6', title: '[PLACEHOLDER — clip]', kind: '[ clip ]', durationSec: 27, stillNote: '[ 9:16 still ]' },
].map((clip) => ({ ...clip, youTubeId: null, poster: { ...noArt } }));

export const videos: Video[] = [
  {
    id: 'first-game',
    title: '[PLACEHOLDER — your first game]',
    youTubeId: null,
    qrSlug: 'learn/first-game',
    captioned: true,
    presenter: null,
    durationSec: null,
  },
  {
    id: 'first-incursion',
    title: '[PLACEHOLDER — running an Incursion]',
    youTubeId: null,
    qrSlug: 'learn/first-incursion',
    captioned: true,
    presenter: null,
    durationSec: null,
  },
  {
    id: 'draft',
    title: '[PLACEHOLDER — drafting]',
    youTubeId: null,
    qrSlug: 'learn/draft',
    captioned: true,
    presenter: null,
    durationSec: null,
  },
];

export const newsCategories: NewsCategory[] = [
  { id: 'announcement', name: 'Announcements' },
  { id: 'upcoming', name: 'Upcoming' },
  { id: 'events', name: 'Events' },
  { id: 'errata', name: 'Errata' },
];

/* Generated: do not hand-edit. */
const pressCover = (id: string, alt: string, focal?: { x: number; y: number }): Art => ({
  src: `/press/covers/${id}-560.webp`,
  alt,
  artist: null,
  ...(focal ? { focal } : {}),
});

export const pressGroups: PressGroup[] = [
  {
    id: 'product-images',
    state: 'ready',
    files: 5,
    size: '1920 × 1080',
    formats: 'PNG / JPG',
    zipBytes: 12355223,
    cover: pressCover('product-images', 'The core set box, front and back, on a plain grey backdrop.'),
    fit: 'cover',
  },
  {
    id: 'key-art',
    state: 'ready',
    files: 3,
    size: '1920 × 1080',
    formats: 'PNG',
    zipBytes: 8713546,
    cover: pressCover('key-art', 'Four characters around a glowing table in a neon-lit room, with the Singularity.exe wordmark.'),
    fit: 'cover',
  },
  {
    id: 'banners',
    state: 'ready',
    files: 3,
    size: '1500 × 500',
    formats: 'PNG',
    zipBytes: 3714524,
    cover: pressCover('banners', 'A wall of screens behind the Singularity.exe wordmark.'),
    fit: 'contain',
  },
  {
    id: 'vertical',
    state: 'ready',
    files: 4,
    size: '1080 × 1920',
    formats: 'PNG',
    zipBytes: 11700536,
    cover: pressCover('vertical', 'Two characters mid-fight in a green jungle, wordmark at the top.', { x: 0.5, y: 0.22 }),
    fit: 'cover',
  },
  {
    id: 'event-materials',
    state: 'ready',
    files: 1,
    size: null,
    formats: 'PDF',
    zipBytes: null,
    /* Pictures the ruleset's pages: a new version needs a new cover under a new file name. */
    cover: pressCover('event-materials', 'The first two pages of the competition rules, laid on a dark grid.'),
    fit: 'cover',
    file: 'ruleset',
  },
  {
    id: 'logos',
    state: 'ready',
    files: 10,
    size: null,
    formats: 'PNG / SVG',
    zipBytes: 1506975,
    cover: pressCover('logos', 'The chrome Singularity.exe wordmark on a dark background.'),
    fit: 'cover',
  },
];

export const pressKit = { files: 25, zipBytes: 37991446, href: '/press/singularity-exe-press-kit.zip' };

export const wallpaperSizes = { desktop: '3840 × 2160', phone: '1290 × 2796' };

export const phoneWallpaper = (id: string) => `/community/wallpapers-phone/${id}-640.webp`;

/** The first of each kind is the one the gallery opens on. */
export const wallpapers: Wallpaper[] = [
  { id: 'obelisk', kind: 'desktop', name: 'The Obelisk', bytes: 2290008 },
  { id: 'celestial-bodies', kind: 'desktop', name: 'Meeting of the Celestial Bodies', bytes: 1894800 },
  { id: 'evolving-forest', kind: 'desktop', name: 'Evolving Forest', bytes: 2000480 },
  { id: 'night-at-the-club', kind: 'desktop', name: 'Night at the Club', bytes: 1693854 },
  { id: 'subnet-operations', kind: 'desktop', name: 'Subnet Operations', bytes: 2207127 },
  { id: 'shogunate-rivalry', kind: 'phone', name: 'Shogunate Rivalry', bytes: 904396 },
  { id: 'shred-vs-onibaba', kind: 'phone', name: 'Shred vs Onibaba', bytes: 1109179 },
  { id: 'chained-beast', kind: 'phone', name: 'Chained Beast', bytes: 955044 },
  { id: 'alley-showdown', kind: 'phone', name: 'Alley Showdown', bytes: 878928 },
  { id: '101', kind: 'phone', name: '101', bytes: 800653 },
];

export const avatars: { id: string; characterId?: string; bossId?: string; px: number; bytes: number; framed?: boolean }[] = [
  { id: 'joi', characterId: 'joi', px: 512, bytes: 329789 },
  { id: 'kagemusha', characterId: 'kagemusha', px: 512, bytes: 353589 },
  { id: 'mi-ko-1', characterId: 'mi-ko', px: 512, bytes: 364771 },
  { id: 'mi-ko-2', characterId: 'mi-ko', px: 512, bytes: 328290 },
  { id: 'moka', characterId: 'moka', px: 512, bytes: 283195 },
  { id: 'moo-mua', bossId: 'moo-mua', px: 512, bytes: 332840 },
  { id: 'zakhi-1', characterId: 'zakhi', px: 512, bytes: 328945 },
  { id: 'zakhi-2', characterId: 'zakhi', px: 512, bytes: 345537 },
  { id: 'zakhi-3', characterId: 'zakhi', px: 512, bytes: 392215 },
  { id: 'zaximus-defender', characterId: 'zaximus-defender', px: 256, bytes: 118907 },
  { id: 'mi-ko-framed', characterId: 'mi-ko', px: 184, bytes: 58753, framed: true },
  { id: 'naix-framed', characterId: 'naix', px: 184, bytes: 69231, framed: true },
  { id: 'scrapper-framed', characterId: 'scrapper', px: 184, bytes: 60891, framed: true },
  { id: 'scrapper-framed-alt', characterId: 'scrapper', px: 184, bytes: 67493, framed: true },
  { id: 'scrapper-framed-bright', characterId: 'scrapper', px: 184, bytes: 67102, framed: true },
  { id: 'sector-probe-framed', characterId: 'sector-probe', px: 184, bytes: 60836, framed: true },
];

export const avatarZip = { files: 16, zipBytes: 3564702, href: '/downloads/avatars/singularity-avatars.zip' };

/* Studio credit lives in one band on Community; per-artwork credit is `art.artist`, filled by the two art factories. */
/* The printed campaign credits in printed order: names, diacritics and artefact-style roles like "Box Server Illustration" are set as printed and are not typos to fix, and the two people credited twice are joined into one row each so the grid shows fifteen people not seventeen. */
export const team = [
  { id: 'team-matt-anderson', group: 'studio', name: 'Matt Anderson', role: 'Game and Creative Director · Design Director, Art Director, and Narrative Lead' },
  { id: 'team-alex-johnstone', group: 'studio', name: 'Alex Johnstone', role: 'Product Developer and Production Manager · Visual Identity Lead and Graphic Designer' },
  { id: 'team-logan-erickson', group: 'studio', name: 'Logan Erickson', role: 'Lead Game Designer and Publishing Manager' },
  { id: 'team-lance-tallman', group: 'studio', name: 'Lance Tallman', role: 'Narrative Designer and Game Designer' },
  { id: 'team-wyatt-sanders', group: 'studio', name: 'Wyatt Sanders', role: 'Senior Game Designer and Software Engineer' },
  { id: 'team-mahonri-white', group: 'studio', name: 'Mahonri White', role: 'Senior Game Designer' },
  { id: 'team-kimball-brooksby', group: 'studio', name: 'Kimball Brooksby', role: 'Associate Game Designer' },
  { id: 'team-alexander-falk', group: 'studio', name: 'Alexander Falk', role: 'Associate Game Designer' },
  { id: 'team-parker-hoot', group: 'studio', name: 'Parker Hoot', role: 'Associate Game Designer' },

  { id: 'team-hector-sevilla-lujan', group: 'artists', name: 'Héctor Sevilla Luján', role: 'Character, Environment, and Rulebook Illustrator', artTo: 'cards', artQuery: { type: 'characters', face: 'art' } },
  { id: 'team-josh-bruce', group: 'artists', name: 'Josh Bruce', role: 'Program & Token Illustrator', artTo: 'cards', artQuery: { type: 'programs', face: 'art' } },
  { id: 'team-cameron-brotzman', group: 'artists', name: 'Cameron Brotzman', role: 'Box Server Illustration' },//TODO artTo product images shown somewhere

  { id: 'team-casey-blandford', group: 'friends', name: 'Casey Blandford', role: 'Singularity Logo' },
  { id: 'team-joao-guisado', group: 'friends', name: 'João Guisado', role: 'Panda GM Project Manager' },
  { id: 'team-dylan-shaffer-murphy', group: 'friends', name: 'Dylan Shaffer Murphy', role: 'Assistant Producer' },
] as const;

export const teamGroups = ['studio', 'artists', 'friends'] as const;
export const teamOf = (group: string) => team.filter((member) => member.group === group);


export const factionById = (id: string) => factions.find((f) => f.id === id) ?? null;
export const brandById = (id: string) => brands.find((b) => b.id === id) ?? null;
export const characterById = (id: string) => characters.find((c) => c.id === id) ?? null;
export const programsOfBrand = (brandId: string) => programs.filter((p) => p.brandId === brandId);
export const programBySlug = (slug: string) => programs.find((p) => p.slug === slug) ?? null;
export const rogueAIById = (id: string) => rogueAIs.find((a) => a.id === id) ?? null;

export const printingsOf = (character: Character): Printing[] => [
  {
    id: 'standard',
    label: 'STANDARD',
    art: character.art,
    sceneArt: character.sceneArt,
    cardArt: character.cardArt,
  },
  ...(character.printings ?? []),
];

/* A rename, not new art, is what separates a different face from a re-skin, so it alone sets `isReflavour`. */
export function resolvePrinting(character: Character, printing: Printing) {
  return {
    id: printing.id,
    label: printing.label,
    name: printing.name ?? character.name,
    abilityName: printing.abilityName ?? character.abilityName,
    flavour: printing.flavour ?? character.flavour,
    art: printing.art,
    sceneArt: printing.sceneArt,
    cardArt: printing.cardArt,
    source: printing.source ?? null,
    licensor: printing.licensor ?? null,
    isReflavour: Boolean(printing.name),
  };
}
export const brandsOfFaction = (factionId: string) => brands.filter((b) => b.factionId === factionId);

/** Who plays this brand: matches `personalBrandId` as well as `brandIds`, so a vault's owner belongs in its own cast. */
export const charactersOfBrand = (brandId: string) =>
  characters.filter(
    (c) => c.brandIds.includes(brandId) || c.personalBrandId === brandId,
  );

/** Any-faction characters are exempt from the faction filter, not excluded. */
export const charactersOfFaction = (factionId: string) =>
  characters.filter((c) => c.factionIds === 'any' || c.factionIds.includes(factionId));

export const universalCharacters = () => characters.filter((c) => c.factionIds === 'any');

/** Empty for an any-faction character: it belongs to no faction in particular, not to every one. */
export const factionsOf = (character: Character): Faction[] =>
  character.factionIds === 'any'
    ? []
    : character.factionIds
        .map((id) => factionById(id))
        .filter((f): f is Faction => Boolean(f));

/** Every brand a character plays: `brandIds` in printed order, then `personalBrandId`, concatenated, not one in place of the other. */
export const brandsOf = (character: Character): Brand[] =>
  [...character.brandIds, ...(character.personalBrandId ? [character.personalBrandId] : [])]
    .map((id) => brandById(id))
    .filter((b): b is Brand => Boolean(b));

/** Strict, unlike `charactersOfFaction`: any-faction characters are left out. */
export const membersOfFaction = (factionId: string) =>
  characters.filter((c) => c.factionIds !== 'any' && c.factionIds.includes(factionId));

/** `active` is a faction id, `'universal'` for the any-faction characters alone, or null for no filter; any-faction characters are exempt from a faction filter, not excluded. */
export function matchesFactionFilter(character: Character, active: string | null): boolean {
  if (!active) return true;
  if (active === 'universal') return character.factionIds === 'any';
  return character.factionIds === 'any' || character.factionIds.includes(active);
}

/** Wraps at both ends, and `position.index` is 1-based. Null when `index` is outside the list; a one-item list is its own neighbour both ways, so a caller that must hide the links then checks the length. */
export function ringNeighbours<T>(
  list: readonly T[],
  index: number,
): { prev: T; next: T; position: { index: number; total: number } } | null {
  if (index < 0 || index >= list.length) return null;
  return {
    prev: list[(index - 1 + list.length) % list.length],
    next: list[(index + 1) % list.length],
    position: { index: index + 1, total: list.length },
  };
}
