// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/coverage/**',
      '**/node_modules/**',
      // Projets natifs générés par Capacitor (Android / iOS)
      'apps/game/android/**',
      'apps/game/ios/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  {
    // Le moteur doit rester pur et déterministe (voir docs/04-engine-architecture.md)
    files: ['packages/engine/src/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Utilise le RNG injecté (déterminisme).' },
        { object: 'Date', property: 'now', message: 'Le temps doit être injecté (déterminisme).' },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Le moteur ne fait pas d’I/O.' },
        { name: 'window', message: 'Le moteur ne dépend pas du DOM.' },
        { name: 'document', message: 'Le moteur ne dépend pas du DOM.' },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
);
