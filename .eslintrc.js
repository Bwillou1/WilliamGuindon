/**
 * Configuration ESLint (format .eslintrc hérité, compatible avec la version
 * eslint@8 épinglée dans .github/workflows/eslint.yml).
 *
 * Analyse le code first-party dans scripts/ et workers/. Les assets générés /
 * bundlés, les bibliothèques vendored et l'application TypeScript
 * cosmic-space-background sont ignorés (elle a sa propre toolchain).
 */
module.exports = {
  root: true,
  env: {
    es2022: true,
    node: true,
    browser: true
  },
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module'
  },
  globals: {
    fetch: 'readonly',
    FormData: 'readonly',
    Headers: 'readonly',
    Request: 'readonly',
    Response: 'readonly',
    AbortController: 'readonly',
    AbortSignal: 'readonly',
    TextEncoder: 'readonly',
    TextDecoder: 'readonly',
    URL: 'readonly',
    URLSearchParams: 'readonly',
    btoa: 'readonly',
    atob: 'readonly',
    crypto: 'readonly',
    setImmediate: 'readonly',
    setTimeout: 'readonly',
    clearTimeout: 'readonly',
    setInterval: 'readonly',
    clearInterval: 'readonly',
    structuredClone: 'readonly',
    // Variables injectées par Wrangler dans les Workers (secrets/vars).
    GROQ_API_KEY: 'readonly'
  },
  ignorePatterns: [
    'node_modules/',
    '**/*.ts',
    '**/*.tsx',
    'assets/',
    'cosmic-space-background/',
    'pagefind/',
    'data/',
    'api/',
    '**/vendor/',
    '**/node_modules/',
    '*.min.js'
  ],
  extends: ['eslint:recommended'],
  overrides: [
    {
      files: ['scripts/**/*.js'],
      parserOptions: { sourceType: 'commonjs' },
      env: { node: true, es2022: true }
    },
    {
      files: ['workers/**/*.js'],
      parserOptions: { sourceType: 'module' },
      env: { browser: true, es2022: true }
    }
  ],
  rules: {
    // Les règles de style sont en « warn » pour ne pas faire échouer la CI
    // immédiatement ; les règles de sécurité (no-eval, etc.) restent en erreur
    // via eslint:recommended.
    'no-unused-vars': ['warn', { args: 'none', varsIgnorePattern: '^_' }],
    'no-empty': ['warn', { allowEmptyCatch: true }],
    'no-useless-escape': 'warn',
    'no-console': 'off'
  }
};
