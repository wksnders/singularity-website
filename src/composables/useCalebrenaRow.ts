import { inject, provide, shallowRef } from 'vue';
import type { InjectionKey, ShallowRef } from 'vue';
import type { HandKey } from '@/data/universe';

/** One end of the Hands' row: its element, one element per seat in seat order, and a switch that hides it while the flight carries the row. */
export interface RowEnd {
  root: HTMLElement;
  seats: HTMLElement[];
  setAway: (away: boolean) => void;
}

/** The bastion's end, which also gives the flight each seat's landing box in seat order and the line, in px from the window's top, where the flight ends. */
export interface RackEnd extends RowEnd {
  landing: () => { seats: DOMRect[]; top: number };
}

/** Shared by CalebrenaHero, CalebrenaFlight and CalebrenaBastion, each end registering itself while mounted. */
export interface CalebrenaRow {
  crashed: ShallowRef<ReadonlySet<HandKey>>;
  /** True once her last bastion token is gone and she shows World Breaker. */
  turned: ShallowRef<boolean>;
  hero: ShallowRef<RowEnd | null>;
  rack: ShallowRef<RackEnd | null>;
}

const KEY: InjectionKey<CalebrenaRow> = Symbol('calebrena-row');

const newRow = (): CalebrenaRow => ({ crashed: shallowRef(new Set()), turned: shallowRef(false), hero: shallowRef(null), rack: shallowRef(null) });

/** Provided by the view that holds both the hero and the page. */
export function provideCalebrenaRow(): CalebrenaRow {
  const row = newRow();
  provide(KEY, row);
  return row;
}

/** Without a provider, a component gets a row of its own that nothing else reads. */
export function useCalebrenaRow(): CalebrenaRow {
  return inject(KEY, null) ?? newRow();
}
