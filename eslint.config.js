import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/components.d.ts'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  // Angular directives are classes whose whole behaviour is in the decorator and constructor.
  { files: ['packages/angular/**/*.ts'], rules: { '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }] } },
  // Stencil's JSX factory is `h`, not React.
  { files: ['packages/element/**/*.tsx'], languageOptions: { parserOptions: { jsxPragma: 'h' } } },
  { files: ['**/*.spec.{ts,tsx}'], rules: { '@typescript-eslint/no-non-null-assertion': 'off' } },
);
