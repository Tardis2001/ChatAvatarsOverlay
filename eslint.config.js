import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', 'public/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    rules: {
      // Parâmetros com _ no início são intencionalmente ignorados (ex.: assinatura de callbacks)
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }]
    }
  },
  {
    // Código do jogo roda no navegador: `location` e `console` são globais aqui
    files: ['src/**/*.ts'],
    languageOptions: {
      globals: { location: 'readonly', console: 'readonly' }
    }
  },
  {
    // Os mocks do Phaser são propositalmente soltos: imitam uma API externa grande
    files: ['tests/support/**/*.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' }
  }
);
