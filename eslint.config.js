import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import vue from 'eslint-plugin-vue';
import tseslint from 'typescript-eslint';

/* Scoped to these files on purpose: widening it flags the rest of the site at once. */
const FILES = ['src/site/invaderEntrance/**/*.ts', 'src/components/organisms/InvaderHero.vue'];
const VUE_FILES = FILES.filter((file) => file.endsWith('.vue'));

export default defineConfig([
  {
    files: FILES,
    /* Vue's comes after TypeScript's so that its parser, not TypeScript's, reads the .vue files. */
    extends: [js.configs.recommended, tseslint.configs.recommended, vue.configs['flat/essential']],
  },
  {
    files: VUE_FILES,
    languageOptions: { parserOptions: { parser: tseslint.parser } },
    rules: tseslint.configs.eslintRecommended.rules,
  },
  {
    files: FILES,
    rules: {
      /* vue-tsc already checks every name is declared, and knows the browser's globals. */
      'no-undef': 'off',
      'no-shadow': 'off',
      '@typescript-eslint/no-shadow': 'error',
    },
  },
]);
