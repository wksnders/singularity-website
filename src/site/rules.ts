/* Every entry `id` is a published URL fragment (`/learn/rules#crash`): renaming one breaks every printed and pasted link. */

import { getCollection } from '@/content';
import { compileQuery, expandIcons, hasWord, isWordTerm, matchesQuery, parseQuery, termPattern } from '@/site/cardText';
import { programs } from '@/data/universe';
import { escapeRe } from '@/site/highlight';
import type { QueryTerm } from '@/site/cardText';

export const INTRO_ID = 'using-the-rules-reference';

export type BlockKind = 'text' | 'note' | 'rule' | 'example';

export type RuleClass =
  | 'procedure'
  | 'states'
  | 'tokens'
  | 'keyword'
  | 'typesAndZones'
  | 'timing';

export interface RuleSource {
  id: string;
  title: string;
  cls: RuleClass[];
  pointer?: boolean;
  /** Aliases are search synonyms only, never displayed. */
  aliases?: string[];
  related?: string[];

  todo?: string;
  blocks: { kind: BlockKind; text: string; items?: string[] }[];
}

export interface RuleSeg {
  key: number;
  kind: 'text' | 'token' | 'ref' | 'card' | 'guide';
  text: string;
  hit: boolean;
  word?: string;
  target?: string;
}

export interface RuleLine {
  segs: RuleSeg[];
  items: RuleSeg[][];
}

export interface RuleBlock extends RuleLine {
  kind: BlockKind;
}

export interface RuleEntry {
  id: string;
  title: string;

  token: string;

  bare: string;
  cls: RuleClass[];

  pointer: boolean;
  letter: string;
  blocks: RuleBlock[];
  related: { id: string; label: string }[];
  redirect: { id: string; label: string } | null;
  todo: string;
  aliases: string[];
  haystack: string;
  /** Title and aliases only: these are matched by word prefix, the body by whole word. */
  names: string;
}

const NEVER_LINK = new Set(['may', 'when', 'then', 'deal', 'lose', 'remove', 'spend', 'cycle']);

const REF_ALIASES: Record<string, string> = {
  'moving damage and other tokens': 'moving damage or other tokens',
  'initialize & update': 'initialize and update',
};

const GUIDE = /Learn to Play(?: Guide| book| guide)?/g;

const bareOf = (title: string) => title.replace(/\s*\[[A-Za-z]+\]/g, '').trim();
const tokenOf = (title: string) => (title.match(/\[[A-Za-z]+\]/) ?? [''])[0];

interface Span {
  s: number;
  e: number;
  kind: RuleSeg['kind'];
  word?: string;
  target?: string;
}

interface LinkedLine {
  text: string;
  spans: Span[];
}

export interface LinkedRule extends Omit<RuleEntry, 'blocks'> {
  blocks: { kind: BlockKind; line: LinkedLine; items: LinkedLine[] }[];
}

interface LinkCtx {

  refs: Map<string, string>;
  tokens: Map<string, string>;
  cards: Map<string, string>;

  self: string;
  linked: Set<string>;
}

function collect(text: string, ctx: LinkCtx): Span[] {
  const spans: Span[] = [];
  const claim = (s: number, e: number) => spans.every((sp) => e <= sp.s || s >= sp.e);

  for (const [name, id] of ctx.cards) {
    let at = text.indexOf(name);
    while (at !== -1) {
      if (claim(at, at + name.length)) spans.push({ s: at, e: at + name.length, kind: 'card', target: id });
      at = text.indexOf(name, at + name.length);
    }
  }

  for (const m of text.matchAll(GUIDE)) {
    const s = m.index ?? 0;
    if (claim(s, s + m[0].length)) spans.push({ s, e: s + m[0].length, kind: 'guide' });
  }

  for (const [name, id] of ctx.refs) {
    if (id === ctx.self) continue;

    const seeable = new RegExp(`(?:\\bsee\\s+(?:the\\s+)?['‘"]?)(${escapeRe(name)})`, 'gi');
    let linkedHere = ctx.linked.has(id);
    for (const m of text.matchAll(seeable)) {
      const s = (m.index ?? 0) + m[0].length - m[1].length;
      if (!claim(s, s + m[1].length)) continue;
      spans.push({ s, e: s + m[1].length, kind: 'ref', target: id });
      linkedHere = true;
    }
    if (linkedHere || NEVER_LINK.has(name) || !name.includes(' ')) continue;
    const plain = new RegExp(escapeRe(name), 'gi');
    for (const m of text.matchAll(plain)) {
      const s = m.index ?? 0;
      if (!claim(s, s + m[0].length)) continue;
      spans.push({ s, e: s + m[0].length, kind: 'ref', target: id });
      ctx.linked.add(id);
      break;
    }
  }

  for (const m of text.matchAll(/\[[A-Z]+\]/g)) {
    const s = m.index ?? 0;
    if (!claim(s, s + m[0].length)) continue;
    const word = expandIcons(m[0]);
    const owner = ctx.tokens.get(m[0]);
    spans.push({
      s,
      e: s + m[0].length,
      kind: 'token',
      word: word === m[0] ? undefined : word,
      target: owner && owner !== ctx.self ? owner : undefined,
    });
  }

  return spans.sort((a, b) => a.s - b.s);
}

function pieces(text: string, re: RegExp | null, base: Omit<Span, 's' | 'e'>, out: RuleSeg[]): void {
  const push = (value: string, hit: boolean) => {
    if (value) out.push({ key: out.length, kind: base.kind, text: value, hit, word: base.word, target: base.target });
  };
  if (!re) return push(text, false);
  let at = 0;
  /* Whichever branch of `hitRe` fired is the hit, and the edge `split` would swallow is ordinary text before it. */
  for (const m of text.matchAll(re)) {
    const hit = m[1] ?? m[2];
    if (!hit) continue;
    const start = (m.index ?? 0) + m[0].length - hit.length;
    if (start > at) push(text.slice(at, start), false);
    push(hit, true);
    at = start + hit.length;
  }
  if (at < text.length) push(text.slice(at), false);
}

function segment({ text, spans }: LinkedLine, re: RegExp | null): RuleSeg[] {
  const out: RuleSeg[] = [];
  let at = 0;
  for (const span of spans) {
    if (span.s > at) pieces(text.slice(at, span.s), re, { kind: 'text' }, out);
    const slice = text.slice(span.s, span.e);
    /* Never split a token: RuleText looks its glyph up by the whole text. */
    if (span.kind === 'token') {
      const hit = re !== null && slice.search(re) >= 0;
      out.push({ key: out.length, kind: span.kind, text: slice, hit, word: span.word, target: span.target });
    } else pieces(slice, re, span, out);
    at = span.e;
  }
  if (at < text.length) pieces(text.slice(at), re, { kind: 'text' }, out);
  return out;
}

const QUESTION = new Set('can could do does did explain how is are should what what\'s who which why will would'.split(' '));

/** "when", "then" and "may" are missing on purpose: each is a term with an entry of its own. */
const FILLER = new Set([
  ...QUESTION,
  ...`a an and get happen happens i if in it many me mean means much my of on the there there's to we whats when's
  work works you your`.split(/\s+/),
]);

const wordsOf = (query: string): string[] => query.match(/-?"[^"]*"?|\S+/g) ?? [];

function withoutFiller(words: string[]): string[] {
  const kept = words.filter((word) => !FILLER.has(word.toLowerCase()));
  /* "when can I swap" asks about swapping; "when" alone asks about the term. */
  return kept.length > 1 && kept[0].toLowerCase() === 'when' ? kept.slice(1) : kept;
}

export function askedTerms(query: string): string {
  const straight = query.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');
  const words = wordsOf(straight)
    .map((word) => (word.includes('"') ? word : word.replace(/^['(,.!?\u2026]+|['),.;:!?\u2026]+$/g, '')))
    .filter((word) => parseQuery(word).length);
  if (!words.some((word) => QUESTION.has(word.toLowerCase()))) return words.join(' ');
  const kept = withoutFiller(words);
  return (kept.length ? kept : words).join(' ');
}

let warned = false;

/** A pattern wider than `compileQuery`'s matching highlights words the search did not match. */
function hitRe(asked: string, loose: boolean): RegExp | null {
  const terms = parseQuery(asked).filter((term) => !term.exclude);
  const pattern = (term: QueryTerm) => termPattern(term, loose);
  if (loose) {
    const alts = terms.map(pattern).filter(Boolean);
    return alts.length ? new RegExp(`(${alts.join('|')})`, 'ig') : null;
  }
  const tokens = terms.filter((term) => !isWordTerm(term)).map(pattern).filter(Boolean);
  const words = terms.filter(isWordTerm).map(pattern).filter(Boolean);
  /* Group order is the contract `pieces` reads: tokens carry no edges, and a word's leading edge is CONSUMED rather than looked behind, because Safari only gained lookbehind in 16.4. */
  const branches = [
    tokens.length ? `(${tokens.join('|')})` : '',
    words.length ? `(?:^|[^a-z0-9])(${words.join('|')})(?![a-z0-9])` : '',
  ].filter(Boolean);
  return branches.length ? new RegExp(branches.join('|'), 'ig') : null;
}

/** A result kept outside a `computed` goes stale when the locale changes. */
export function linkRules(): LinkedRule[] {
  const sources = [...getCollection<RuleSource>('rules')].sort((a, b) =>
    a.id === INTRO_ID ? -1 : b.id === INTRO_ID ? 1 : bareOf(a.title).localeCompare(bareOf(b.title)),
  );

  const titles = new Map(sources.map((s) => [bareOf(s.title).toLowerCase(), s.id]));
  for (const [alias, actual] of Object.entries(REF_ALIASES)) {
    const id = titles.get(actual);
    if (id) titles.set(alias, id);
  }
  titles.delete(bareOf(sources.find((s) => s.id === INTRO_ID)?.title ?? '').toLowerCase());

  const refs = new Map(
    [...titles.keys()].sort((a, b) => b.length - a.length).map((k) => [k, titles.get(k) as string]),
  );
  const tokens = new Map(
    sources.filter((s) => tokenOf(s.title)).map((s) => [tokenOf(s.title), s.id]),
  );
  const cards = new Map(
    [...programs]
      .sort((a, b) => b.name.length - a.name.length)
      .map((p): [string, string] => [p.name, p.slug]),
  );

  const label = new Map(sources.map((s) => [s.id, bareOf(s.title)]));

  return sources.map((source): LinkedRule => {
    const ctx: LinkCtx = { refs, tokens, cards, self: source.id, linked: new Set() };
    const lines = source.blocks.flatMap((b) => [b.text, ...(b.items ?? [])]);
    const link = (text: string): LinkedLine => ({ text, spans: collect(text, ctx) });
    const blocks = source.blocks.map((block) => ({ kind: block.kind, line: link(block.text), items: (block.items ?? []).map(link) }));

    const pointer = source.pointer ? blocks[0]?.line.spans.find((s) => s.kind === 'ref') : undefined;

    return {
      id: source.id,
      title: source.title,
      token: tokenOf(source.title),
      bare: bareOf(source.title),
      cls: source.cls,
      pointer: Boolean(source.pointer),
      letter: bareOf(source.title).charAt(0).toUpperCase(),
      blocks,
      related: (source.related ?? []).map((id) => ({ id, label: label.get(id) ?? id })),
      redirect: pointer?.target ? { id: pointer.target, label: label.get(pointer.target) ?? '' } : null,
      todo: source.todo ?? '',
      aliases: (source.aliases ?? []).map((alias) => alias.toLowerCase()),
      haystack: fold([source.title, ...lines, ...(source.aliases ?? [])]),
      names: fold([source.title, ...(source.aliases ?? [])]),
    };
  });
}

const markRule = (rule: LinkedRule, re: RegExp | null): RuleEntry => ({
  ...rule,
  blocks: rule.blocks.map(({ kind, line, items }) => ({ kind, segs: segment(line, re), items: items.map((item) => segment(item, re)) })),
});

export function markRules(rules: LinkedRule[], asked: string, loose: boolean): RuleEntry[] {
  const re = hitRe(asked, loose);
  return rules.map((rule) => markRule(rule, re));
}

const fold = (parts: string[]) =>
  parts
    .map((part) => `${part} ${expandIcons(part)}`)
    .join(' ')
    .toLowerCase();

export interface RulesFound {
  ids: Set<string>;
  asked: string;
  /** Only when the wider pass found something, or an empty list would be blamed on the query. */
  widened: boolean;
  /** Some words match nothing, so `asked` holds only the ones that name a rule. */
  partial: boolean;
}

export function searchRules(index: LinkedRule[], query: string): RulesFound {
  const matching = (asked: string, loose = false) => {
    const test = compileQuery(asked, loose);
    return new Set(index.filter((entry) => entry.id !== INTRO_ID && test(entry.haystack, entry.names)).map((entry) => entry.id));
  };

  const asked = askedTerms(query);
  const strict = matching(asked);
  if (strict.size) return { ids: strict, asked, widened: false, partial: false };

  const loose = matching(asked, true);
  if (loose.size) return { ids: loose, asked, widened: true, partial: false };

  const named = wordsOf(asked)
    .filter((word) => index.some((entry) => matchesQuery(entry.names, word)))
    .join(' ');
  const ids = named && named !== asked ? matching(named) : strict;
  return ids.size ? { ids, asked: named, widened: false, partial: true } : { ids, asked, widened: false, partial: false };
}

export interface RuleAnswer {
  id: string;
  title: string;
  segs: RuleSeg[];
}

const NEAR = { title: 0, titleStart: 1, alias: 2, titleWord: 3, aliasStart: 4, phrase: 5, someName: 6, mention: 7 };

function nearness(entry: LinkedRule, phrase: string): number {
  const named = (text: string, words: string) => hasWord(text, termPattern({ text: words, phrase: false, exclude: false }));
  const title = entry.bare.toLowerCase();
  /* A question loses its filler, so a title with "a" or "and" in it must match without them too. */
  const titles = [title, withoutFiller(wordsOf(title)).join(' ')];
  if (titles.includes(phrase)) return NEAR.title;
  if (titles.some((text) => text.startsWith(phrase))) return NEAR.titleStart;
  if (entry.aliases.includes(phrase)) return NEAR.alias;
  if (titles.some((text) => named(text, phrase))) return NEAR.titleWord;
  if (entry.aliases.some((alias) => alias.startsWith(phrase))) return NEAR.aliasStart;
  if (entry.haystack.includes(phrase)) return NEAR.phrase;
  return phrase.split(' ').some((word) => named(entry.names, word)) ? NEAR.someName : NEAR.mention;
}

export interface RuleAnswers {
  answers: RuleAnswer[];
  /** Can exceed the answers even under the limit, because a pointer and its target share one. */
  total: number;
  /** The words that were searched, when some had to be dropped. */
  partial: string;
}

export function answerRules(index: LinkedRule[], query: string, limit: number): RuleAnswers {
  const { ids, asked, widened, partial } = searchRules(index, query);
  const phrase = parseQuery(asked).filter((term) => !term.exclude).map((term) => term.text).join(' ');
  const byId = new Map(index.map((entry) => [entry.id, entry]));
  const mentions = (entry: LinkedRule) => index.filter((other) => other.haystack.includes(entry.bare.toLowerCase())).length;

  const near = new Map<string, number>();
  for (const id of ids) {
    const hit = byId.get(id);
    if (!hit) continue;
    const answer = hit.redirect?.id ?? id;
    near.set(answer, Math.min(nearness(hit, phrase), near.get(answer) ?? NEAR.mention));
  }
  const best = [...near]
    .flatMap(([id, far]) => {
      const entry = byId.get(id);
      return entry ? [{ entry, far, mentions: mentions(entry) }] : [];
    })
    .sort((a, b) => a.far - b.far || b.mentions - a.mentions)
    .slice(0, limit);

  const re = hitRe(asked, widened);
  const answers = best.map(({ entry }) => {
    const rules = markRule(entry, re).blocks.filter((block) => block.kind !== 'example');
    const marks = (block: RuleBlock) => block.segs.filter((seg) => seg.hit).length;
    const titled = [NEAR.title, NEAR.titleStart, NEAR.titleWord].includes(nearness(entry, phrase));
    const rule = titled ? rules[0] : rules.reduce((a, b) => (marks(b) > marks(a) ? b : a), rules[0]);
    return { id: entry.id, title: entry.bare, segs: rule?.segs ?? [] };
  });
  return { answers, total: ids.size, partial: partial ? asked : '' };
}

export interface RuleLetter {

  id: string;
  letter: string;
  entries: RuleEntry[];
}

export function rulesLetters(entries: RuleEntry[]): RuleLetter[] {
  const bands: RuleLetter[] = [];
  for (const entry of entries) {
    if (entry.id === INTRO_ID) continue;
    const last = bands[bands.length - 1];
    if (last && last.letter === entry.letter) last.entries.push(entry);
    else bands.push({ id: `letter-${entry.letter.toLowerCase()}`, letter: entry.letter, entries: [entry] });
  }
  return bands;
}

export const CLASS_ORDER: RuleClass[] = [
  'procedure',
  'states',
  'tokens',
  'keyword',
  'typesAndZones',
  'timing',
];

/** Dev-only: ids must be unique and every `related` id must resolve to a real entry, or anchors and chips break silently. */
export function assertRulesShape(entries: RuleEntry[]): void {
  if (!import.meta.env.DEV || warned) return;
  warned = true;

  const seen = new Set<string>();
  for (const entry of entries) {
    const where = `rules.json#${entry.id || '(no id)'}`;
    if (!entry.id) console.warn('[rules] an entry has no id');
    else if (seen.has(entry.id)) console.warn(`[rules] ${where}: duplicate id`);
    else seen.add(entry.id);

    if (!entry.title) console.warn(`[rules] ${where}: no title`);
    if (!entry.blocks.length) console.warn(`[rules] ${where}: no blocks`);
    if (entry.id !== INTRO_ID && !entry.cls.length) {
      console.warn(`[rules] ${where}: on no shelf`);
    }
    if (entry.pointer && !entry.redirect) {
      console.warn(`[rules] ${where}: a pointer whose text names no known entry`);
    }
    for (const related of entry.related) {
      if (!entries.some((e) => e.id === related.id)) {
        console.warn(`[rules] ${where}: related "${related.id}" is not an entry`);
      }
    }
  }

  const needRelated = entries.filter((e) => e.id !== INTRO_ID && !e.related.length);
  if (needRelated.length) {
    console.warn(
      `[rules] ${needRelated.length} entries need related[]: ${needRelated.map((e) => e.id).join(', ')}`,
    );
  }

  const todo = entries.filter((e) => e.todo).length;
  if (todo) console.warn(`[rules] ${todo} of ${entries.length} records still carry a todo`);
}
