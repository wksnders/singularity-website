<script lang="ts">
/** Exported so the character view can restore focus to a slot's button by id after clearing. */
export const slotButtonId = (index: number) => `slot-btn-${index}`;
</script>

<script setup lang="ts">
import CardImage from '@/components/atoms/CardImage.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import { t } from '@/content';
import { useCopy } from '@/composables/useCopy';
import type { StackSeed } from '@/data/starterStacks';
import type { Program } from '@/data/types';
import { brandById } from '@/data/universe';

export interface StackSlot {
  key: string;
  index: number;
  label: string;
  program: Program | null;
  armed: boolean;
}

defineProps<{
  slots: StackSlot[];
  count: number;
  seeds: StackSeed[];
  seedId: string | null;
  dropped: number;
  say: string;
}>();

const emit = defineEmits<{
  choose: [index: number];
  remove: [index: number];
  load: [seed: StackSeed];
  clear: [];
}>();



function originOf(seed: StackSeed): string {
  if (seed.brandId) return t('deckBuilding.decks.expansion', { name: brandById(seed.brandId)!.name });
  return t(seed.kind === 'starter' ? 'character.seedInBox' : 'character.seedInBook');
}

const { copied, copy } = useCopy();

/* A stack's only memory is its address, so copying the link is the save. */
function copyLink(): void {
  const url = new URL(window.location.href);
  url.hash = 'stack';
  void copy(url.toString());
}
</script>

<template>
  <div id="stack" tabindex="-1" class="c-stack">
    <div class="c-stack__credit">
      <div class="c-stack__seeds">
        <MonoLabel v-if="seeds.length" tone="faint" as="p" class="c-stack__seeds-label">
          {{ t('character.seedGroupLabel') }}
        </MonoLabel>
        <div
          v-if="seeds.length"
          role="group"
          :aria-label="t('character.seedGroupAria')"
          class="c-stack__seed-chips"
        >
          <button
            v-for="seed in seeds"
            :key="seed.deckId"
            type="button"
            class="c-stack__seed"
            :aria-current="seed.deckId === seedId ? 'true' : undefined"
            @click="emit('load', seed)"
          >
            {{ seed.deckName }}
            <MonoLabel tone="muted" as="span">
              {{ originOf(seed) }}
            </MonoLabel>
          </button>
        </div>
        <button
          v-if="seeds.length && count"
          type="button"
          class="c-stack__clear"
          @click="emit('clear')"
        >
          {{ t('character.stackClear') }}
        </button>
      </div>
    </div>

    <div class="c-stack__row">
      <div class="c-stack__owner"><slot name="owner" /></div>

      <ol class="c-stack__slots">
        <li
          v-for="slot in slots"
          :key="slot.key"
          class="c-stack__slot"
          :class="{ 'is-filled': Boolean(slot.program), 'is-armed': slot.armed }"
          @click="emit('choose', slot.index)"
        >
          <div class="c-stack__slot-head">
            <MonoLabel size="xs" class="c-stack__slot-label">
              {{ slot.label }}
              <span v-if="slot.armed" class="c-stack__armed">
                {{ t('character.slotArmed') }}
              </span>
            </MonoLabel>
            <button
              v-if="slot.program"
              type="button"
              class="c-stack__remove"
              :aria-label="
                t('character.slotRemove', {
                  name: slot.program.name,
                  slot: slot.label.toLowerCase(),
                })
              "
              @click.stop="emit('remove', slot.index)"
            >
              <span aria-hidden="true">&times;</span>
            </button>
          </div>

          <button
            v-if="slot.program"
            :id="slotButtonId(slot.index)"
            type="button"
            class="c-stack__face"
            :aria-pressed="slot.armed"
            :aria-label="
              t('character.slotChangeAria', {
                slot: slot.label.toLowerCase(),
                name: slot.program.name,
              })
            "
            @click.stop="emit('choose', slot.index)"
          >
            <CardImage :art="slot.program.cardArt" :placeholder="t('pool.cardPlaceholder')" />
          </button>

          <button
            v-else
            :id="slotButtonId(slot.index)"
            type="button"
            class="c-stack__choose"
            :aria-pressed="slot.armed"
            :aria-label="t('character.slotChooseAria', { slot: slot.label.toLowerCase() })"
            @click.stop="emit('choose', slot.index)"
          >
            <span class="c-stack__choose-box" aria-hidden="true">+</span>
          </button>
        </li>
      </ol>
    </div>

    <!-- Announced, never shown: the slots themselves are the visible record of a change. -->
    <p class="l-sr-only" aria-live="polite">{{ say }}</p>

    <p v-if="dropped" class="c-stack__dropped">
      {{
        dropped === 1
          ? t('character.stackDroppedOne')
          : t('character.stackDroppedMany', { n: dropped })
      }}
    </p>

    <div class="c-stack__share">
      <MonoLabel tone="faint" as="p">{{ t('character.stackShareLabel') }}</MonoLabel>
      <div class="c-stack__share-row">
        <button
          type="button"
          class="c-stack__copy"
          aria-describedby="stack-save-note"
          @click="copyLink()"
        >
          {{ copied ? t('character.stackCopied') : t('character.stackCopyLink') }}
        </button>
        <p id="stack-save-note" class="c-stack__note">{{ t('character.stackSaveNote') }}</p>
      </div>
    </div>
  </div>
</template>

<style>
.c-stack {
  position: relative;
  margin-top: var(--space-6);
  scroll-margin-top: var(--scroll-offset);
}

.c-stack__credit {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-5);
  align-items: center;
  justify-content: space-between;
}

.c-stack__seeds {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-3);
  align-items: center;
}

.c-stack__seeds-label {
  white-space: nowrap;
}

.c-stack__seed-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.c-stack__seed {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  align-content: center;
  gap: 0 var(--space-2);
  max-width: 100%;
  min-height: 2.75rem;
  padding: var(--space-1) var(--space-4);
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--color-ink);
  font-size: var(--size-m);
  cursor: pointer;
  white-space: nowrap;
}

.c-stack__seed[aria-current] {
  border-color: rgba(var(--rgb-accent), 0.6);
  background: rgba(var(--rgb-accent), 0.16);
}

.c-stack__seed:hover {
  border-color: rgba(var(--rgb-accent), 0.6);
}

.c-stack__clear {
  min-width: 2.75rem;
  min-height: 2.75rem;
  padding-inline: var(--space-4);
  border: 0;
  background: transparent;
  color: var(--color-accent-text);
  font-size: var(--size-m);
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
}

.c-stack__clear:hover {
  color: var(--color-ink);
}


.c-stack__row {
  margin-top: var(--space-4);
  display: flex;
  flex-direction: column;
  gap: clamp(0.625rem, 1.6dvw, 1.25rem);
  align-items: stretch;
}

.c-stack__owner {
  flex: 0 0 auto;
  align-self: flex-start;
  width: min(100%, 11.875rem);
  min-width: 0;
  padding: 1px;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-m);
  background: var(--color-surface);
}

.c-stack__slots {
  flex: 1 1 auto;
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: 1fr;
  gap: clamp(0.5rem, 1.4dvw, 1rem);
}

.c-stack__slot {
  min-width: 0;
  padding: var(--space-3);
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-m);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  cursor: pointer;
  transition:
    border-color var(--dur-2) var(--ease-out),
    background var(--dur-2) var(--ease-linear);
}

.c-stack__slot.is-filled {
  border-color: rgba(var(--rgb-accent), 0.5);
  background: var(--color-surface-raised);
}

.c-stack__slot.is-armed {
  border-color: var(--color-accent);
  box-shadow: 0 0 1.375rem rgba(var(--rgb-accent), 0.22);
}

.c-stack__slot:not(.is-filled).is-armed {
  background: rgba(var(--rgb-accent), 0.08);
}

.c-stack__slot-head {
  display: flex;
  gap: var(--space-2);
  align-items: center;
  justify-content: space-between;
  min-height: 1.75rem;
}

.c-stack__slot-label {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 1.75rem;
  white-space: nowrap;
}

.c-stack__armed {
  color: var(--color-accent);
}

.c-stack__remove {
  flex: 0 0 auto;
  margin: -0.5rem -0.5rem -0.5rem 0;
  width: 2.75rem;
  height: 2.75rem;
  display: grid;
  place-items: center;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.c-stack__remove > span {
  display: grid;
  place-items: center;
  width: 1.625rem;
  height: 1.625rem;
  border-radius: var(--radius-pill);
  border: 1px solid var(--color-line-dashed);
  background: var(--color-bg);
  color: var(--color-ink);
  font-size: var(--size-m);
  line-height: 1;
}

.c-stack__remove:hover > span {
  border-color: var(--color-accent);
  color: var(--color-ink-bright);
}

.c-stack__face {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  border-radius: var(--radius-s);
  background: transparent;
  cursor: pointer;
}

.c-stack__choose {
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  display: flex;
  flex-direction: row;
  gap: var(--space-3);
  align-items: center;
  text-align: left;
}

.c-stack__choose-box {
  flex: 0 0 auto;
  width: 5.25rem;
  aspect-ratio: var(--ratio-card);
  display: grid;
  place-items: center;
  border: 1px dashed var(--color-line-dashed);
  border-radius: var(--radius-s);
  background: rgba(var(--rgb-ink), 0.02);
  color: var(--color-ink-faint);
  font-size: 1.5rem;
  line-height: 1;
}


.c-stack__choose:hover .c-stack__choose-box {
  border-color: var(--color-accent);
  color: var(--color-ink);
}


.c-stack__dropped {
  margin-top: var(--space-2);
  max-width: 62ch;
  padding: var(--space-3) var(--space-4);
  border-left: 0.125rem solid rgba(var(--rgb-accent), 0.5);
  background: rgba(var(--rgb-accent), 0.07);
  font-size: var(--size-m);
  line-height: 1.6;
  color: var(--color-ink-muted);
}

.c-stack__share {
  margin-top: var(--space-5);
}

.c-stack__share-row {
  margin-top: var(--space-3);
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-5);
  align-items: center;
}

.c-stack__copy {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding-inline: var(--space-5);
  border: 1px solid rgba(var(--rgb-accent), 0.55);
  border-radius: var(--radius-pill);
  background: rgba(var(--rgb-accent), 0.12);
  color: var(--color-ink);
  font-size: var(--size-m);
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
}

.c-stack__copy:hover {
  background: rgba(var(--rgb-accent), 0.22);
}

.c-stack__note {
  flex: 1 1 16.25rem;
  min-width: 0;
  max-width: 48ch;
  font-size: var(--size-s);
  line-height: 1.5;
  color: var(--color-ink-soft);
}

@media (min-width: 35em) {
  .c-stack__row {
    flex-direction: row;
  }

  .c-stack__owner {
    width: clamp(9.375rem, 17dvw, 13.125rem);
  }

  .c-stack__slots {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .c-stack__choose {
    flex-direction: column;
    align-items: stretch;
  }

  .c-stack__choose-box {
    width: 100%;
  }
}
</style>
