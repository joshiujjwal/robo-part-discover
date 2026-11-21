module.exports = {
  root: true,
  env: { es2022: true, node: true, browser: true },
  parser: '@typescript-eslint/parser',
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  plugins: ['@typescript-eslint', 'jsdoc'],
  extends: ['eslint:recommended', 'plugin:@typescript-eslint/recommended'],
  ignorePatterns: ['node_modules/', '**/dist/', '**/coverage/'],
  settings: { jsdoc: { mode: 'typescript' } },
  rules: {
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
    '@typescript-eslint/no-empty-object-type': [
      'error',
      { allowInterfaces: 'with-single-extends' },
    ],
    'no-console': 'error',
    'no-restricted-imports': [
      'error',
      { paths: [{ name: 'react', importNames: ['default', '*'] }] },
    ],
  },
  overrides: [
    {
      files: ['packages/*/src/**/*.{ts,tsx}'],
      excludedFiles: ['**/*.test.{ts,tsx}'],
      rules: {
        'jsdoc/require-jsdoc': [
          'error',
          {
            publicOnly: true,
            require: {
              FunctionDeclaration: true,
              FunctionExpression: false,
              ArrowFunctionExpression: false,
              ClassDeclaration: true,
              MethodDefinition: false,
            },
            contexts: ['TSInterfaceDeclaration', 'TSTypeAliasDeclaration'],
          },
        ],
      },
    },
    {
      files: ['packages/ui/src/**/*.{ts,tsx}'],
      rules: {
        'no-restricted-syntax': [
          'error',
          {
            selector: 'ExportDefaultDeclaration',
            message: 'Use named exports for UI modules.',
          },
          {
            selector: 'JSXAttribute[name.name="style"]',
            message: 'Use Tailwind classes instead of inline styles.',
          },
        ],
      },
    },
  ],
};
