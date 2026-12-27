/* How the Learn page arranges the steps in learn-play.json: which make a tab, a row and a numbered line. */
import { t } from '@/content';
import { characterById, programBySlug } from '@/data/universe';
import type { Character, Program } from '@/data/types';
import { cardBySlug } from '@/site/cards';
import type { CardRow } from '@/site/cards';
import { learnRecord, learnTexts } from '@/site/learnPlay';

/** The page's sections, in order: these ids are public addresses (`/learn#setup`). */
export const LEARN_SECTIONS = ['read', 'setup', 'turn', 'end', 'move', 'try', 'rules'] as const;

export type LearnSection = (typeof LEARN_SECTIONS)[number];

export type LessonChapter = 'setup' | 'turn' | 'end';

/** Each row is a list of step keys: one for a row of its own words, more for a row whose lines are numbered. */
interface TabPlan {
  /** Names the tab from `learnPlay.phases`; otherwise its row's title does, and the row is shown without one. */
  phase?: 'startup' | 'activation' | 'refresh';
  /** The step whose text leads the rows. */
  lead?: string;
  /** Rows that happen in order. */
  numbered?: boolean;
  rows: string[][];
}

const LESSONS: Record<LessonChapter, TabPlan[]> = {
  setup: [{ rows: [['setup']] }, { rows: [['lowest']] }, { rows: [['stacks']] }],
  turn: [
    { phase: 'startup', numbered: true, rows: [['ready'], ['init']] },
    {
      phase: 'activation',
      lead: 'activation',
      rows: [['activate'], ['patchfx'], ['swap1', 'swap2', 'swap3', 'swap4'], ['reset1', 'reset2', 'reset3'], ['battery']],
    },
    { phase: 'refresh', numbered: true, rows: [['rready'], ['rupdate'], ['rram']] },
  ],
  end: [{ rows: [['crash1', 'crash2', 'crash3', 'crash4']] }, { rows: [['win']] }],
};

/** A numbered line inside a row; `key` is its board. */
export interface LessonLine {
  key: string;
  text: string;
}

export interface LessonRow {
  /** The board a row with no numbered lines shows. */
  key: string;
  /** Null on a tab with one row, whose words show directly under the tab's name. */
  title: string | null;
  texts: string[];
  lines: LessonLine[];
}

export interface LessonTab {
  key: string;
  name: string;
  lead: string | null;
  numbered: boolean;
  rows: LessonRow[];
}

export function lesson(chapter: LessonChapter): LessonTab[] {
  return LESSONS[chapter].map((tab) => {
    const own = learnRecord(chapter, tab.rows[0][0])?.title ?? '';
    return {
      key: tab.phase ?? tab.rows[0][0],
      name: tab.phase ? t(`learnPlay.phases.${tab.phase}`) : own,
      lead: tab.lead ? (learnTexts(chapter, tab.lead)[0] ?? null) : null,
      numbered: Boolean(tab.numbered),
      rows: tab.rows.map((keys) => ({
        key: keys[0],
        title: tab.phase ? (learnRecord(chapter, keys[0])?.title ?? '') : null,
        texts: [...learnTexts(chapter, keys[0], 'lead'), ...learnTexts(chapter, keys[0])],
        lines: keys.flatMap((key) => learnTexts(chapter, key, 'item').map((text) => ({ key, text }))),
      })),
    };
  });
}

/** One stop of Back and Next. */
export interface LessonSpot {
  tab: number;
  row: number;
  line: number;
}

/** Every named row once, and each numbered line of a row that has no name. */
export const lessonSpots = (tabs: LessonTab[]): LessonSpot[] =>
  tabs.flatMap(({ rows }, tab) =>
    rows.flatMap(({ title, lines }, row) =>
      title === null && lines.length ? lines.map((_, line) => ({ tab, row, line })) : [{ tab, row, line: 0 }],
    ),
  );

/* "Your move": three stacks, top program first, each program with the damage it does here. Every order of presses must crash the opponent before an `under` program comes up, as none is recorded with its damage. Bass Drop Jutsu costs more than the RAM there is, so its 0 is never used. */
const MOVE: { foe: string; damage: number; ram: number; stacks: { character: string; programs: [string, number][]; under: string[] }[] } = {
  foe: 'snap-dragon-lily',
  damage: 5,
  ram: 4,
  stacks: [
    { character: 'toshiro', programs: [['jab', 2], ['backhand', 1]], under: ['bamboo-splitter'] },
    { character: 'shred', programs: [['folded-steel-strike', 4]], under: ['irritant-scratch', 'maul'] },
    { character: 'benobasa', programs: [['bass-drop-jutsu', 0]], under: ['stone-hands', 'dragon-feet'] },
  ],
};

export interface PracticeProgram {
  program: Program;
  damage: number;
}

export interface PracticeTurn {
  foe: Character;
  foeCard: CardRow;
  damage: number;
  ram: number;
  stacks: { character: Character; programs: PracticeProgram[]; under: Program[] }[];
}

function need<T>(card: T | null | undefined, name: string): T {
  if (!card) throw new Error(`[learn] the practice turn's card "${name}" is not in the card data`);
  return card;
}

export const practiceTurn = (): PracticeTurn => ({
  foe: need(characterById(MOVE.foe), MOVE.foe),
  foeCard: need(cardBySlug(MOVE.foe), MOVE.foe),
  damage: MOVE.damage,
  ram: MOVE.ram,
  stacks: MOVE.stacks.map(({ character, programs, under }) => ({
    character: need(characterById(character), character),
    programs: programs.map(([slug, damage]) => ({ program: need(programBySlug(slug), slug), damage })),
    under: under.map((slug) => need(programBySlug(slug), slug)),
  })),
});
