<script setup lang="ts">
import { computed, onMounted } from "vue";
import ChamferPlate from "@/components/atoms/ChamferPlate.vue";
import FactionBoard from "@/components/atoms/FactionBoard.vue";
import TextLink from "@/components/atoms/TextLink.vue";
import UiButton from "@/components/atoms/UiButton.vue";
import LinkedText from "@/components/molecules/LinkedText.vue";
import ScrollSpyRail from "@/components/molecules/ScrollSpyRail.vue";
import CompetitionHero from "@/components/organisms/CompetitionHero.vue";
import { t } from "@/content";
import { provideSections } from "@/composables/useSections";
import { assertRulesetShape, pdfMeta, ruleset } from "@/site/competition";
import { asset, to } from "@/site/links";
import { learnTexture } from "@/site/patterns";
import type { SectionEntry } from "@/site/sections";

const texture = learnTexture();

const doc = computed(ruleset);

const sections = computed<SectionEntry[]>(() =>
  doc.value.sections.map((section) => ({
    id: section.id,
    label: section.railLabel,
  })),
);

provideSections(sections);

onMounted(assertRulesetShape);
</script>

<template>
  <div class="competition" :style="texture">
    <CompetitionHero />

    <ScrollSpyRail :sections="sections" />

    <div class="l-wrap competition__walk">
      <div class="competition__column">
        <ChamferPlate
          v-for="section in doc.sections"
          :id="section.id"
          :key="section.id"
          as="article"
          :tabbed="false"
          sheen
          tabindex="-1"
          :aria-labelledby="`${section.id}-h`"
          class="competition__plate"
        >
          <div class="competition__head">
            <FactionBoard neutral />
            <h2 :id="`${section.id}-h`" class="competition__heading">
              {{ section.title }}
            </h2>
          </div>

          <div class="competition__flow">
            <template v-for="(block, b) in section.blocks" :key="b">
              <p v-if="block.kind === 'text'">
                <LinkedText :text="block.text" />
              </p>
              <ul v-else class="competition__list">
                <li v-for="(item, n) in block.items" :key="n">
                  <b v-if="item.term" class="competition__term">{{
                    item.term
                  }}</b>
                  <LinkedText :text="item.text" />
                  <ul
                    v-if="item.items?.length"
                    class="competition__list competition__list--sub"
                  >
                    <li v-for="(line, s) in item.items" :key="s">
                      <LinkedText :text="line" />
                    </li>
                  </ul>
                </li>
              </ul>
            </template>
          </div>
        </ChamferPlate>

        <div class="competition__foot">
          <UiButton variant="primary" :href="asset(doc.pdf.href)">
            <span aria-hidden="true">↓&nbsp;</span
            >{{ t("competition.foot.download") }}
            <span class="competition__foot-meta">{{ pdfMeta(doc.pdf) }}</span>
          </UiButton>
          <TextLink :to="to('rules')" tone="accent" size="l" arrow>{{
            t("competition.foot.reference")
          }}</TextLink>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
.competition__walk {
  padding-block: clamp(2.5rem, 6vw, 4rem) 6rem;
}

.competition__column {
  max-width: 46rem;
  margin-inline: auto;
}

.competition__plate {
  --pad-x: clamp(1.25rem, 3vw, 2rem);
  padding: 1px var(--pad-x) var(--space-7);
}

.competition__plate + .competition__plate {
  margin-top: 3.5rem;
}

.competition__head {
  position: relative;
  margin: 0 calc(1px - var(--pad-x));
  padding: clamp(1.5rem, 4vw, 2.25rem) var(--pad-x);
  border-bottom: 1px solid var(--color-line-strong);
  clip-path: polygon(
    var(--chamfer) 0,
    calc(100% - var(--chamfer)) 0,
    100% var(--chamfer),
    100% 100%,
    0 100%,
    0 var(--chamfer)
  );
}

.competition__heading {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.9rem;
  margin: 0;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: clamp(1.375rem, 4vw, 1.875rem);
  line-height: 1.1;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  text-align: center;
  text-wrap: balance;
}

.competition__heading::before,
.competition__heading::after {
  content: "";
  flex: 0 0 clamp(1rem, 4vw, 2.5rem);
  height: 1px;
  background: rgba(var(--rgb-accent), 0.55);
}

.competition__flow {
  margin-top: var(--space-6);
  font-size: var(--size-body-l);
  line-height: 1.55;
  color: var(--color-ink-muted);
}

.competition__flow > * {
  margin: 0;
}

.competition__flow > * + * {
  margin-top: var(--space-5);
}

.competition__term {
  font-weight: 600;
  color: var(--color-ink);
}

.competition__list {
  padding-left: var(--space-7);
  list-style: none;
}

.competition__list > li {
  position: relative;
}

.competition__list > li + li {
  margin-top: var(--space-4);
}

.competition__list > li::before {
  content: "›";
  position: absolute;
  left: -1.5rem;
  color: var(--color-accent-text);
}

.competition__list--sub {
  margin-top: var(--space-3);
}

.competition__list--sub > li + li {
  margin-top: 0.6rem;
}

.competition__list--sub > li::before {
  content: "–";
  color: var(--color-ink-faint);
}

.competition__foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: var(--space-4) var(--space-8);
  margin-top: 3.5rem;
}

.competition__foot-meta {
  margin-left: var(--space-2);
  font-weight: 500;
  opacity: 0.7;
}

@media (max-width: 30em) {
  .competition__list {
    padding-left: var(--space-5);
  }

  .competition__list > li::before {
    left: -1.1rem;
  }
}
</style>
