import { getCollection, t } from '@/content';

/** The welcome before chapter 1; it has no number. */
export const LEARN_PREAMBLE = 'what';

export const LEARN_CHAPTERS = ['cards', 'setup', 'turn', 'end'] as const;

export type LearnChapter = typeof LEARN_PREAMBLE | (typeof LEARN_CHAPTERS)[number];

export const TURN_PHASES = ['startup', 'activation', 'refresh'] as const;

export type TurnPhase = (typeof TURN_PHASES)[number];

export interface StepBlock {
  /** `list` is numbered, for items that happen in order; `bullets` is for items in no particular order. */
  kind: 'p' | 'lead' | 'item' | 'list' | 'bullets' | 'jump' | 'goal';
  text?: string;
  n?: number;
  items?: string[];

  steps?: string[];
}

export interface StepSource {
  id: string;
  key: string;
  chapter: LearnChapter;
  /** Set on every turn-chapter step except its intro. */
  phase?: TurnPhase;
  title: string;
  /** Leaves the title off the step's plate when the chapter heading above already says it; the phone step list and bar still use it. */
  hideTitle?: boolean;
  /** The step's name in the phone step list, where the title alone would repeat ("Reset a character" three times). */
  listTitle?: string;
  blocks: StepBlock[];
}

export interface LearnStep extends StepSource {
  /** 1-based within its chapter. */
  index: number;
  count: number;
  /** 1-based; 0 in the preamble. */
  chapterIndex: number;
}

export const chapterNumber = (chapter: LearnChapter): number => (LEARN_CHAPTERS as readonly string[]).indexOf(chapter) + 1;

export function learnSteps(): LearnStep[] {
  const sources = getCollection<StepSource>('learn-play');
  return sources.map((source) => {
    const siblings = sources.filter((s) => s.chapter === source.chapter);
    return {
      ...source,
      index: siblings.indexOf(source) + 1,
      count: siblings.length,
      chapterIndex: chapterNumber(source.chapter),
    };
  });
}

export type InlineSegment =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'term'; id: string; text: string }
  | { kind: 'brand'; id: string }
  | { kind: 'owed'; text: string };

const INLINE = /\*\*(.+?)\*\*|\{([a-z-]+)\|([^}]+)\}|\[CMN\]|\[PLACEHOLDER\]/g;

/* Glyph tokens such as [RAM] stay inside text segments: CardText draws them. */
export function inlineSegments(text: string): InlineSegment[] {
  const out: InlineSegment[] = [];
  let at = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > at) out.push({ kind: 'text', text: text.slice(at, match.index) });
    if (match[1] !== undefined) out.push({ kind: 'bold', text: match[1] });
    else if (match[2] !== undefined) out.push({ kind: 'term', id: match[2], text: match[3] });
    else if (match[0] === '[CMN]') out.push({ kind: 'brand', id: 'common' });
    else out.push({ kind: 'owed', text: match[0] });
    at = match.index + match[0].length;
  }
  if (at < text.length) out.push({ kind: 'text', text: text.slice(at) });
  return out;
}

export const listLabel = (step: LearnStep): string => step.listTitle ?? step.title;

export interface QuickLine {
  key: string;
  label: string;
  /** Set only in Start-Up and Refresh, whose steps happen in order. */
  n?: number;
}

export interface QuickGroup {
  heading?: string;
  lines: QuickLine[];
}

export interface QuickPlate {
  title: string;
  groups: QuickGroup[];
}

const line = (key: string, n?: number): QuickLine => ({ key, label: t(`learnPlay.quick.lines.${key}`), n });

export function quickReference(): QuickPlate[] {
  return [
    { title: t('learnPlay.quick.setup'), groups: [{ lines: ['setup', 'first', 'reveal'].map((k) => line(k)) }] },
    {
      title: t('learnPlay.quick.turn'),
      groups: [
        { heading: t('learnPlay.quick.startup'), lines: ['gain', 'ready', 'overload', 'init'].map((k, i) => line(k, i + 1)) },
        { heading: t('learnPlay.quick.activation'), lines: ['activate', 'patchfx', 'swap1', 'reset1', 'battery'].map((k) => line(k)) },
        { heading: t('learnPlay.quick.refresh'), lines: ['rready', 'rupdate', 'rram'].map((k, i) => line(k, i + 1)) },
      ],
    },
    { title: t('learnPlay.quick.cards'), groups: [{ lines: ['brands', 'cost', 'command'].map((k) => line(k)) }] },
    { title: t('learnPlay.quick.end'), groups: [{ lines: ['crash1', 'win'].map((k) => line(k)) }] },
  ];
}
