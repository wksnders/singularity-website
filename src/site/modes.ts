// A mode `id` is the public URL `/learn/modes#<id>` and the key shared by `modes` in data/universe.ts, `learn.modes.<id>` in ui.json and content/<locale>/modes.json

import type { RouteLocationRaw } from 'vue-router';
import { getCollection, t } from '@/content';
import { modes } from '@/data/universe';
import { asset, to } from '@/site/links';
import { LINK_MARK, isLinkTarget } from '@/site/textLinks';

export interface GuideItem {
  text: string;
  items?: string[];
}

export type GuideBlock =
  | { kind: 'text'; text: string }
  | { kind: 'note'; text: string }
  | { kind: 'strategy'; title?: string; text: string }
  | { kind: 'steps'; items: GuideItem[] }
  | { kind: 'points'; items: GuideItem[] }
  /** A rulebook diagram: `id` keys MODE_FIGURES; at most one per part. */
  | { kind: 'figure'; id: string; alt: string; caption?: string };

/** Image files stay out of the content JSON, which holds only the words. */
export const MODE_FIGURES: Record<string, { src: string; width: number; height: number }> = {
  'draft-setup': { src: '/learn/modes/draft-setup-720.webp', width: 2031, height: 3319 },
};

export const MODE_TOKENS: Record<string, string> = {
  'ffa|Battery Tokens': 'battery',
  'teams|Battery Tokens': 'battery',
  'ffa|Overload': 'overload',
};

export const TOKEN_WIDTHS = [240, 480];

interface TokenSources {
  src: string;
  srcset: string;
}

const tokenFiles = (stem: string, widths: number[]): TokenSources => ({
  src: asset(`/tokens/${stem}-${widths[0]}.webp`),
  srcset: widths.map((w) => `${asset(`/tokens/${stem}-${w}.webp`)} ${w}w`).join(', '),
});

export const tokenSources = (name: string): TokenSources => tokenFiles(`${name}-chit`, TOKEN_WIDTHS);

export type RamFace = 'unspent' | 'spent' | 'virtual';

export const ramTokenSources = (face: RamFace): TokenSources => tokenFiles(`ram-${face}`, [48, 96]);
export const damageTokenSources = (worth: number): TokenSources => tokenFiles(`damage-${worth}`, [64, 128]);

const DAMAGE_TOKENS = [5, 3, 1];

/** The fewest damage tokens that make `amount`, largest first. */
export function damageTokens(amount: number): number[] {
  const out: number[] = [];
  let left = amount;
  for (const worth of DAMAGE_TOKENS) {
    for (; left >= worth; left -= worth) out.push(worth);
  }
  return out;
}

export interface GuidePart {
  /** Printed rule name, which other rules cite: never recase it. */
  title?: string;
  blocks: GuideBlock[];
}

export interface GuideSource {
  id: string;
  intro: string[];
  parts: GuidePart[];
}

export interface ModeGuide extends GuideSource {
  name: string;
  players: string;
}

export function modeGuides(): ModeGuide[] {
  const sources = new Map(getCollection<GuideSource>('modes').map((source) => [source.id, source]));
  return modes.flatMap((mode) => {
    const source = sources.get(mode.id);
    if (!source) return [];
    return [{ ...source, name: mode.name, players: mode.players || t(`learn.modes.${mode.id}.players`) }];
  });
}

export function guideLinks(): Map<string, RouteLocationRaw> {
  return new Map(modeGuides().map((guide) => [guide.id, to('modes', {}, { hash: `#${guide.id}` })]));
}

const KINDS = new Set(['text', 'note', 'strategy', 'steps', 'points', 'figure']);

export function assertModesShape(): void {
  if (!import.meta.env.DEV) return;

  const known = new Set(modes.map((mode) => mode.id));
  const titled = new Set<string>();
  const checkLinks = (at: string, text: string | undefined) => {
    for (const match of (text ?? '').matchAll(LINK_MARK)) {
      if (!isLinkTarget(match[2])) console.warn(`[modes] ${at}: unknown link target "${match[2]}"`);
    }
  };
  for (const source of getCollection<GuideSource>('modes')) {
    const where = `modes.json#${source.id || '(no id)'}`;
    if (!known.has(source.id)) console.warn(`[modes] ${where}: not a mode in data/universe.ts`);
    if (!source.parts?.length) console.warn(`[modes] ${where}: no parts`);
    for (const text of source.intro ?? []) checkLinks(`${where} intro`, text);

    for (const part of source.parts ?? []) {
      const at = `${where} "${part.title ?? '(untitled)'}"`;
      if (part.title) titled.add(`${source.id}|${part.title}`);
      if (!part.blocks?.length) console.warn(`[modes] ${at}: no blocks`);
      for (const block of part.blocks ?? []) {
        if ('text' in block) checkLinks(at, block.text);
        if ('items' in block) for (const item of block.items ?? []) [item.text, ...(item.items ?? [])].forEach((text) => checkLinks(at, text));
        if (!KINDS.has(block.kind)) console.warn(`[modes] ${at}: unknown kind "${block.kind}"`);
        else if (block.kind === 'steps' || block.kind === 'points') {
          if (!block.items?.length) console.warn(`[modes] ${at}: an empty list`);
        } else if (block.kind === 'figure') {
          if (!MODE_FIGURES[block.id]) console.warn(`[modes] ${at}: no figure "${block.id}" in MODE_FIGURES`);
          if (!block.alt) console.warn(`[modes] ${at}: a figure with no alt`);
        } else if (!block.text) console.warn(`[modes] ${at}: a ${block.kind} block with no text`);
      }
    }
  }
  for (const key of Object.keys(MODE_TOKENS)) {
    if (!titled.has(key)) console.warn(`[modes] MODE_TOKENS "${key}": no part with that title in modes.json`);
  }
}
