import { getCollection } from '@/content';
import { glyphs } from '@/site/glyphs';
import type { GlyphName } from '@/site/glyphs';
import type { RuleSource } from '@/site/rules';

/** `terms` holds the rollovers' texts, keyed by the id in `{id|words}`. */
export type LearnChapter = 'top' | 'cards' | 'setup' | 'turn' | 'end' | 'terms';

export interface LearnBlock {
  /** `lead` comes before a row's numbered lines and `item` is one of them; `list` is numbered too, inside a rollover; `example` is set apart and `note` sits last, under a rule. `targets` is the attach targets, never written in the content file. */
  kind: 'p' | 'lead' | 'item' | 'list' | 'example' | 'note' | 'targets';
  text?: string;
  items?: string[];
}

export interface LearnRecord {
  id: string;
  key: string;
  chapter: LearnChapter;
  title?: string;
  blocks: LearnBlock[];
}

/** By chapter as well as key: `ready` is both a step and a rollover. */
export function learnRecord(chapter: LearnChapter, key: string): LearnRecord | null {
  const record = getCollection<LearnRecord>('learn-play').find((r) => r.chapter === chapter && r.key === key);
  if (!record && import.meta.env.DEV) throw new Error(`[learn] no "${key}" in the ${chapter} chapter of learn-play.json`);
  return record ?? null;
}

export const learnTexts = (chapter: LearnChapter, key: string, kind: LearnBlock['kind'] = 'p'): string[] =>
  (learnRecord(chapter, key)?.blocks ?? []).flatMap((block) => (block.kind === kind && block.text ? [block.text] : []));

/** For a record with one text of its kind: a second would never show. */
export function learnText(chapter: LearnChapter, key: string): string {
  const texts = learnTexts(chapter, key);
  if (texts.length !== 1 && import.meta.env.DEV) throw new Error(`[learn] "${key}" in the ${chapter} chapter of learn-play.json needs one paragraph, not ${texts.length}`);
  return texts[0] ?? '';
}

/** Reads rules.json by position: moving a block in an entry used here changes what the Learn and deck building pages say. */
export function ruleBlock(entry: string, index: number): RuleSource['blocks'][number] | null {
  const block = getCollection<RuleSource>('rules').find((r) => r.id === entry)?.blocks[index];
  if (!block && import.meta.env.DEV) throw new Error(`[learn] rules.json "${entry}" has no block ${index}`);
  return block ?? null;
}

/** The rules reference's line already says "health" beside its symbol, so the symbol is made silent. */
function crashRule(): string {
  const text = ruleBlock('crash', 0)?.text ?? '';
  if (import.meta.env.DEV && !text.includes('[H]')) throw new Error('[learn] the crash line in rules.json moved');
  return text.replace('[H]', '[~health]');
}

function attachTargets(): string[] {
  /* Self, Ally, Any and Crashed Ally; the last is left out. Counted, not read, as the words are translated. */
  const lines = ruleBlock('target-and-targeting', 3)?.items ?? [];
  if (import.meta.env.DEV && lines.length !== 4) throw new Error('[learn] the attach target lines in rules.json moved');
  return lines.slice(0, 3);
}

export function termBlocks(id: string): LearnBlock[] {
  if (id === 'attach-target') return [{ kind: 'targets', items: attachTargets() }];
  if (id === 'crashed') return [{ kind: 'p', text: crashRule() }];
  return learnRecord('terms', id)?.blocks ?? [];
}

export type InlineSegment =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'term'; id: string; text: string }
  | { kind: 'brand'; id: string; silent?: boolean }
  /** A glyph beside the words that name it, so it has no spoken word of its own. */
  | { kind: 'glyph'; name: GlyphName; text: '' }
  | { kind: 'owed'; text: string };

const INLINE = /\*\*(.+?)\*\*|\{([a-z-]+)\|([^}]+)\}|\[~?CMN\]|\[~([a-z-]+)\]|\[PLACEHOLDER\]/g;

function silentGlyph(name: string): InlineSegment {
  if (!(name in glyphs)) {
    if (import.meta.env.DEV) throw new Error(`[learn] no glyph named "${name}"`);
    return { kind: 'text', text: '' };
  }
  return { kind: 'glyph', name: name as GlyphName, text: '' };
}

/* Glyph tokens such as [RAM] stay inside text segments: CardText draws them. */
export function inlineSegments(text: string): InlineSegment[] {
  const out: InlineSegment[] = [];
  let at = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > at) out.push({ kind: 'text', text: text.slice(at, match.index) });
    if (match[1] !== undefined) out.push({ kind: 'bold', text: match[1] });
    else if (match[2] !== undefined) out.push({ kind: 'term', id: match[2], text: match[3] });
    else if (match[4] !== undefined) out.push(silentGlyph(match[4]));
    else if (match[0] === '[CMN]') out.push({ kind: 'brand', id: 'common' });
    else if (match[0] === '[~CMN]') out.push({ kind: 'brand', id: 'common', silent: true });
    else out.push({ kind: 'owed', text: match[0] });
    at = match.index + match[0].length;
  }
  if (at < text.length) out.push({ kind: 'text', text: text.slice(at) });
  return out;
}

export interface InlineRun {
  nowrap: boolean;
  segments: InlineSegment[];
}

const NBSP = '\u00a0';

/** Keeps a glyph on the line of the word before it: a browser can break beside an inline picture even at a no-break space. The run starts at the last ordinary space, or is the whole rollover word when one comes straight before the glyph. */
export function inlineRuns(text: string): InlineRun[] {
  const runs: InlineRun[] = [];
  let open: InlineSegment[] = [];
  const flush = () => {
    if (open.length) runs.push({ nowrap: false, segments: open });
    open = [];
  };
  for (const segment of inlineSegments(text)) {
    const last = open[open.length - 1];
    if (segment.kind !== 'glyph' || last?.kind !== 'text' || !last.text.endsWith(NBSP)) {
      open.push(segment);
      continue;
    }
    open.pop();
    const kept: InlineSegment[] = [last, segment];
    const before = open[open.length - 1];
    if (last.text === NBSP && before?.kind === 'term') {
      open.pop();
      kept.unshift(before);
    } else {
      const cut = last.text.lastIndexOf(' ') + 1;
      if (cut) open.push({ kind: 'text', text: last.text.slice(0, cut) });
      kept[0] = { kind: 'text', text: last.text.slice(cut) };
    }
    flush();
    runs.push({ nowrap: true, segments: kept });
  }
  flush();
  return runs;
}
