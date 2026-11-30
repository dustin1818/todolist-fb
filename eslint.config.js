import { defineConfig, globalIgnores } from 'eslint/config'
import tsParser from '@typescript-eslint/parser'
import globals from 'globals'
import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting'

export default defineConfig([
  {
    name: 'app/files-to-lint',
    files: ['**/*.{js,mjs,jsx,vue}'],
  },

  globalIgnores(['**/dist/**', '**/dist-ssr/**', '**/coverage/**']),

  {
    languageOptions: {
      globals: {
        ...globals.browser,
      },
    },
  },

  js.configs.recommended,
  ...pluginVue.configs['flat/essential'],
  { files: ['**/*.vue'], languageOptions: { parserOptions: { parser: { ts: tsParser } } } },
  {
    files: ['**/*.ts'],
    languageOptions: { parser: tsParser },
    rules: { 'no-unused-vars': 'off', 'no-undef': 'off' },
  },
  {
    files: ['.qa/**/*.cjs'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  skipFormatting,
])
