import babelParser from '@babel/eslint-parser'
import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'

/**
 * typescript-eslint 8.x refuses to load under TypeScript 7 (`pnpm typecheck` runs
 * tsc 7.0.2), so TS/TSX is parsed by Babel instead. That means there is no
 * type-aware linting yet; `tsc --noEmit` stays the type checker.
 */

/**
 * react-hooks 7 ships React Compiler-era rules (set-state-in-effect, refs, purity,
 * immutability). This codebase predates them, so only the two correctness rules
 * block the build; the rest report as warnings until the refactor happens.
 */
const BLOCKING_HOOKS_RULES = new Set(['react-hooks/rules-of-hooks', 'react-hooks/exhaustive-deps'])

const hooksRules = Object.fromEntries(
  Object.entries(reactHooks.configs.recommended.rules).map(([rule, severity]) => [
    rule,
    BLOCKING_HOOKS_RULES.has(rule) ? severity : 'warn',
  ]),
)

const languageOptions = {
  parser: babelParser,
  ecmaVersion: 2022,
  sourceType: 'module',
  globals: { ...globals.browser, __APP_VERSION__: 'readonly' },
}

const rules = {
  // A Babel AST carries no type information, so these core rules read every type
  // annotation and type-only import as undefined or unused. `tsc --noEmit` already
  // enforces both through strict + noUnusedLocals + noUnusedParameters.
  'no-undef': 'off',
  'no-unused-vars': 'off',
  ...hooksRules,
  'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
}

const plugins = { 'react-hooks': reactHooks, 'react-refresh': reactRefresh }

const babelOptions = { requireConfigFile: false }

export default [
  {
    // The Android project holds a copy of the web build (cap sync) and Gradle output.
    ignores: [
      'site/**',
      'dist',
      'coverage',
      'node_modules',
      'android/app/src/main/assets/public',
      'android/.gradle',
      'android/build',
      'android/app/build',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: {
      ...languageOptions,
      parserOptions: { ...babelOptions, babelOptions: { presets: ['@babel/preset-typescript'] } },
    },
    plugins,
    rules,
  },
  {
    files: ['**/*.tsx'],
    languageOptions: {
      ...languageOptions,
      parserOptions: {
        ...babelOptions,
        babelOptions: {
          presets: ['@babel/preset-typescript', ['@babel/preset-react', { runtime: 'automatic' }]],
        },
      },
    },
    plugins,
    rules,
  },
  {
    files: ['tests/**/*.ts', 'vite.config.ts'],
    languageOptions: { globals: globals.node },
  },
  {
    // The service worker is plain script for the worker context; the icon script runs in Node.
    files: ['src/pwa/service-worker.js'],
    languageOptions: { globals: globals.serviceworker },
  },
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: { globals: globals.node },
  },
  prettier,
]
