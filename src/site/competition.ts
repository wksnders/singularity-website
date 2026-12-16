// A section `id` is the public URL `/learn/competition#<id>`. A new version needs a new PDF file name: the CDN caches each file for a year.
import { getCollection, t } from '@/content';
import type { Art } from '@/data/types';
import { kb } from '@/site/format';
import { LINK_MARK, isLinkTarget } from '@/site/textLinks';

export interface RulesetItem {
  /** Carries its own colon: the view adds only a space. */
  term?: string;
  text: string;
  items?: string[];
}

export type RulesetBlock = { kind: 'text'; text: string } | { kind: 'list'; items: RulesetItem[] };

export interface RulesetSection {
  id: string;
  title: string;
  railLabel: string;
  blocks: RulesetBlock[];
}

export interface RulesetPdf {
  href: string;
  bytes: number;
  pages: number;
}

export interface Ruleset {
  id: string;
  version: string;
  pdf: RulesetPdf;
  sections: RulesetSection[];
}

export function ruleset(): Ruleset {
  return getCollection<Ruleset>('competition')[0];
}

export const pdfMeta = (pdf: RulesetPdf): string => t('competition.doc.pdfMeta', { pages: pdf.pages, size: kb(pdf.bytes) });

/** The hero's paintings, left to right; HERO_ART_WIDTHS ladders under /competition/. */
export function competitionArt(): Art[] {
  return [
    { src: '/competition/shred-vs-onibaba-2560.webp', alt: t('competition.art.shredVsOnibaba'), focal: { x: 0.5, y: 0.3 } },
    { src: '/competition/shogunate-rivalry-2560.webp', alt: t('competition.art.shogunateRivalry'), focal: { x: 0.5, y: 0.3 } },
  ];
}

export function assertRulesetShape(): void {
  if (!import.meta.env.DEV) return;

  const record = getCollection<Partial<Ruleset> & { id: string }>('competition')[0];
  if (!record) {
    console.warn('[competition] competition.json has no record');
    return;
  }
  if (!record.version) console.warn('[competition] no version');
  if (!record.pdf?.href || !record.pdf.bytes || !record.pdf.pages) console.warn('[competition] no pdf, or one without href, bytes or pages');
  else if (record.version && !record.pdf.href.endsWith(`-v${record.version}.pdf`)) {
    console.warn(`[competition] pdf "${record.pdf.href}" is not named for version ${record.version}`);
  }
  if (!record.sections?.length) console.warn('[competition] no sections');

  for (const section of record.sections ?? []) {
    const at = `competition.json#${section.id || '(no id)'}`;
    if (!section.title || !section.railLabel || !section.blocks?.length) console.warn(`[competition] ${at}: a title, railLabel or blocks is missing`);
    const texts = (section.blocks ?? []).flatMap((block) =>
      block.kind === 'text' ? [block.text] : block.items.flatMap((item) => [item.text, ...(item.items ?? [])]),
    );
    for (const text of texts) {
      for (const match of text.matchAll(LINK_MARK)) {
        if (!isLinkTarget(match[2])) console.warn(`[competition] ${at}: unknown link target "${match[2]}"`);
      }
    }
  }
}
