<script setup lang="ts">
/* The closed line sits where the open plate's top edge lands: keep --tab-left and its top in step with ChamferPlate. */
import { computed, nextTick, ref } from 'vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import ChamferPlate from '@/components/atoms/ChamferPlate.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import { t } from '@/content';
import { modes } from '@/data/universe';

const COLUMNS = ['duel', 'ffa', 'teams'];
const ROWS = ['players', 'first', 'battery', 'turns', 'win'];
const BASE = COLUMNS[0];
const REGION_ID = 'modes-compare';

const open = ref(false);
const lid = ref<HTMLButtonElement | null>(null);
const tab = ref<HTMLButtonElement | null>(null);

const columns = computed(() =>
  COLUMNS.map((id) => ({ id, name: modes.find((mode) => mode.id === id)?.name ?? id })),
);

const rows = computed(() =>
  ROWS.map((row) => {
    const base = t(`modes.compare.rows.${row}.${BASE}`);
    return {
      row,
      label: t(`modes.compare.rows.${row}.label`),
      cells: columns.value.map((column) => {
        const value = t(`modes.compare.rows.${row}.${column.id}`);
        return { id: column.id, name: column.name, value, quiet: column.id === BASE || value === base };
      }),
    };
  }),
);

async function toggle(event: MouseEvent) {
  const hadFocus = document.activeElement === event.currentTarget;
  open.value = !open.value;
  if (!hadFocus) return;
  await nextTick();
  (open.value ? tab.value : lid.value)?.focus();
}
</script>

<template>
  <div class="c-compare" :class="{ 'is-open': open }">
    <button
      v-show="!open"
      ref="lid"
      type="button"
      class="c-compare__lid"
      :aria-expanded="open"
      :aria-controls="REGION_ID"
      @click="toggle"
    >
      <span class="c-compare__line" aria-hidden="true"><span class="c-compare__notch" /></span>
      <MonoLabel as="span" tone="accent" size="xs" class="c-compare__label"
        >{{ t('modes.compare.label') }} <span aria-hidden="true">▾</span></MonoLabel
      >
    </button>

    <div v-show="open" :id="REGION_ID" class="c-compare__region">
      <ChamferPlate class="c-compare__plate" sheen>
        <button
          ref="tab"
          type="button"
          class="c-plate__tab c-compare__tab"
          :aria-expanded="open"
          :aria-controls="REGION_ID"
          @click="toggle"
        >
          <MonoLabel as="span" tone="accent" size="xs" class="c-compare__label-text"
            >{{ t('modes.compare.label') }} <span aria-hidden="true">▴</span></MonoLabel
          >
        </button>
        <div class="c-compare__scroll">
          <table class="c-compare__table">
            <thead>
              <tr>
                <th><span class="l-sr-only">{{ t('modes.compare.rowHead') }}</span></th>
                <th v-for="column in columns" :key="column.id" scope="col" :class="{ 'is-base': column.id === BASE }">
                  {{ column.name }}
                  <MonoLabel v-if="column.id === BASE" as="small" tone="faint" class="c-compare__sub">{{
                    t('modes.compare.baseGame')
                  }}</MonoLabel>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in rows" :key="row.row">
                <th scope="row"><MonoLabel as="span" tone="faint" size="xs" class="c-compare__rowlabel">{{ row.label }}</MonoLabel></th>
                <td v-for="cell in row.cells" :key="cell.id" :data-column="cell.name" :class="{ 'is-quiet': cell.quiet }">
                  {{ cell.value }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </ChamferPlate>
      <p class="c-compare__note">
        {{ t('modes.compare.note') }}
        <BaseLink class="c-compare__draft" :to="{ hash: '#draft' }">{{ t('modes.compare.draftLink') }} <span aria-hidden="true">↓</span></BaseLink>
      </p>
    </div>
  </div>
</template>

<style>
.c-compare {
  --tab-left: 1.125rem;
  --line-top: 1.375rem;

  margin-top: var(--space-7);
}

.c-compare,
.c-compare__plate {
  --tab-width: min(11rem, 100% - 2 * var(--tab-left));
}

.c-compare__lid {
  position: relative;
  display: block;
  width: 100%;
  height: 2.75rem;
  margin-top: calc(var(--line-top) * -1);
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
}

.c-compare__line {
  position: absolute;
  inset: var(--line-top) 0 auto;
  height: 1.0625rem;
  opacity: 0.45;
  transition: opacity var(--dur-2) var(--ease-out);
  background:
    linear-gradient(var(--color-accent), var(--color-accent)) 0 0 / var(--tab-left) 1px no-repeat,
    linear-gradient(to right, var(--color-accent), rgba(var(--rgb-accent), 0.35) 50%, transparent)
      100% 0 / calc(100% - var(--tab-left) - var(--tab-width)) 1px no-repeat;
}

.c-compare__notch {
  position: absolute;
  top: 0;
  left: var(--tab-left);
  width: var(--tab-width);
  height: 100%;
  background: var(--color-accent);
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 176 17' preserveAspectRatio='none'%3E%3Cpolyline points='0,.5 16,16.5 160,16.5 176,.5' fill='none' stroke='%23000' vector-effect='non-scaling-stroke'/%3E%3C/svg%3E") 0 0 / 100% 100% no-repeat;
}

.c-compare__label {
  position: absolute;
  top: calc(var(--line-top) / 2);
  left: var(--tab-left);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.35em;
  width: var(--tab-width);
  height: var(--line-top);
  white-space: nowrap;
  transition: color var(--dur-2) var(--ease-out);
}

.c-compare__lid:hover .c-compare__line {
  opacity: 0.85;
}

.c-compare__lid:hover .c-compare__label,
.c-compare__tab:hover .c-compare__label-text {
  color: var(--color-ink);
}

.c-compare__lid:focus-visible {
  outline: none;
  box-shadow: none;
}

.c-compare__lid:focus-visible .c-compare__label {
  outline: 0.125rem solid var(--color-bg);
  box-shadow:
    0 0 0 0.125rem var(--color-bg),
    0 0 0 0.25rem var(--color-accent);
  border-radius: 0.375rem;
}

.c-compare__plate {
  padding: var(--space-8) clamp(0.75rem, 2.5vw, 1.5rem) var(--space-3);
}

.c-compare.is-open .c-compare__plate {
  animation: c-compare-open var(--dur-3) var(--ease-out);
}

@keyframes c-compare-open {
  from {
    clip-path: inset(-1rem 0 calc(100% - 2.25rem) 0);
  }

  to {
    clip-path: inset(-1rem 0 0 0);
  }
}

.c-compare__tab {
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}

.c-compare__label-text {
  display: flex;
  align-items: center;
  gap: 0.35em;
  white-space: nowrap;
  transition: color var(--dur-2) var(--ease-out);
}

.c-compare__scroll {
  overflow-x: auto;
}

.c-compare__table {
  width: 100%;
  min-width: 30rem;
  border-collapse: collapse;
}

.c-compare__table th,
.c-compare__table td {
  padding: 0.7rem var(--space-3);
  text-align: left;
  vertical-align: baseline;
  white-space: nowrap;
  border-bottom: 1px solid var(--color-line);
}

.c-compare__table tr:last-child > * {
  border-bottom: 0;
}

.c-compare__table thead th {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 1.15rem;
  color: var(--color-ink);
}

.c-compare__table thead th:first-child,
.c-compare__table tbody th {
  padding-left: 0;
}

.c-compare__table thead .is-base {
  color: var(--color-ink-muted);
}

.c-compare__sub {
  display: block;
  margin-top: 0.15rem;
  font-size: 0.625rem;
}

.c-compare__table tbody th {
  width: 1%;
}

.c-compare__rowlabel {
  font-size: var(--size-xs);
}

.c-compare__table td {
  font-size: var(--size-body);
  color: var(--color-ink);
}

.c-compare__table td.is-quiet {
  color: var(--color-ink-soft);
}

.c-compare__note {
  margin-top: var(--space-3);
  font-size: var(--size-body-s);
  line-height: 1.55;
  color: var(--color-ink-soft);
}

.c-compare__draft {
  font-weight: 600;
  color: var(--color-accent-text);
  text-decoration: underline;
  text-decoration-color: rgba(var(--rgb-accent-text), 0.35);
  text-underline-offset: 0.1875rem;
}

@media (max-width: 34em) {
  .c-compare__table {
    min-width: 0;
  }

  .c-compare__table thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .c-compare__table tbody tr {
    display: grid;
    grid-template-columns: 6.5rem 1fr;
    align-items: baseline;
    gap: 0.2rem var(--space-3);
    padding: 0.8rem 0;
    border-bottom: 1px solid var(--color-line);
  }

  .c-compare__table tbody tr:last-child {
    border-bottom: 0;
  }

  .c-compare__table tbody th {
    grid-column: 1 / -1;
    width: auto;
    padding: 0 0 var(--space-1);
    border: 0;
  }

  .c-compare__table td {
    display: contents;
    white-space: normal;
  }

  .c-compare__table td::before {
    content: attr(data-column);
    font-family: var(--font-label);
    font-weight: 600;
    font-size: var(--size-xs);
    letter-spacing: var(--track-label);
    text-transform: uppercase;
    color: var(--color-ink-faint);
  }
}

/* Large browser text on a phone: the tab can be too narrow for its name on one line. */
@media (max-width: 18em) {
  .c-compare,
  .c-compare .c-compare__plate {
    --tab-left: 0.875rem;
  }

  .c-compare__label,
  .c-compare__label-text {
    display: block;
    line-height: 1.1;
    text-align: center;
    text-wrap: balance;
    white-space: normal;
  }

  .c-compare__label {
    top: var(--line-top);
    height: auto;
    translate: 0 -50%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-compare.is-open .c-compare__plate {
    animation: none;
  }

  .c-compare__line,
  .c-compare__label,
  .c-compare__label-text {
    transition: none;
  }
}
</style>
