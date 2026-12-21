import js from '@eslint/js';
import babelParser from '@babel/eslint-parser';
import eslintConfigPrettier from 'eslint-config-prettier';

export default [
  {
    ignores: ['dist/**', 'node_modules/**', 'js/vendor/**'],
  },
  {
    files: ['**/*.{js,mjs,ts}'],
    languageOptions: {
      parser: babelParser,
      parserOptions: {
        requireConfigFile: false,
        sourceType: 'module',
        babelOptions: {
          plugins: [['@babel/plugin-syntax-typescript', { isTSX: false }]],
        },
      },
    },
    rules: {
      ...js.configs.recommended.rules,
      // These scripts share globals at runtime across files.
      'no-undef': 'off',
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-redeclare': 'off',
      'no-useless-assignment': 'off',
      'preserve-caught-error': 'off',
    },
  },
  {
    files: ['**/*.tsx'],
    languageOptions: {
      parser: babelParser,
      parserOptions: {
        requireConfigFile: false,
        sourceType: 'module',
        babelOptions: {
          plugins: [
            '@babel/plugin-syntax-jsx',
            ['@babel/plugin-syntax-typescript', { isTSX: true, disallowAmbiguousJSXLike: false }],
          ],
        },
      },
    },
    rules: {
      ...js.configs.recommended.rules,
      'no-undef': 'off',
      'no-unused-vars': 'off',
    },
  },
  {
    files: ['**/*.ts'],
    rules: {
      // The Babel parser handles TypeScript syntax but does not provide TS-aware variable usage checks.
      'no-unused-vars': 'off',
    },
  },
  {
    files: ['src/**/*.{js,ts}'],
    rules: {
      // Some application globals (such as net) are assigned by another classic script.
      'no-unassigned-vars': 'off',
    },
  },
  {
    files: ['src/qrcode.js'],
    rules: {
      // Vendored QR implementation is kept in sync as a standalone source file.
      'no-unused-vars': 'off',
    },
  },
  eslintConfigPrettier,
];
