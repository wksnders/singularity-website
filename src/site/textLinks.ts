// `[phrase](target)` links inside content strings, rendered by LinkedText.vue and, in FAQ answers, by faq.ts. A target key is written into content/<locale>/*.json, so renaming one breaks those strings.

import type { RouteLocationRaw } from 'vue-router';
import { game } from '@/data/universe';
import { mailTo, outbound, to } from '@/site/links';
import type { ResolvedLink } from '@/site/links';

interface LinkTarget {
  link: () => ResolvedLink;
  /** Fills the phrase's `{name}` placeholders. */
  phrase?: () => Record<string, string>;
  address?: boolean;
}

const route = (target: () => RouteLocationRaw) => (): ResolvedLink => ({ to: target(), external: false });

const LINK_TARGETS: Record<string, LinkTarget> = {
  learnPlay: { link: route(() => to('learn')) },
  learnPaths: { link: route(() => to('deckBuilding')) },
  rules: { link: route(() => to('rules')) },
  pressEmail: { link: () => mailTo(game.enquiriesEmail), phrase: () => ({ email: game.enquiriesEmail }), address: true },
  youtube: { link: () => outbound('youtube') },
  discord: { link: () => outbound('discord') },
  rulebook: { link: () => outbound('rulebook') },
  boardgamegeek: { link: () => outbound('boardgamegeek') },
};

export type TextSegment = { text: string; link?: ResolvedLink; address?: boolean };

export const LINK_MARK = /\[([^\]]+)\]\((\w+)\)/g;

export const isLinkTarget = (key: string): boolean => key in LINK_TARGETS;

export function linkSegments(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK_MARK)) {
    if (match.index > last) segments.push({ text: text.slice(last, match.index) });
    const target = LINK_TARGETS[match[2]];
    const values = target?.phrase?.() ?? {};
    const phrase = match[1].replace(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole);
    segments.push(target ? { text: phrase, link: target.link(), address: target.address } : { text: phrase });
    last = match.index + match[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last) });
  return segments;
}
