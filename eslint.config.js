const js = require('@eslint/js'),
      globals = require('globals'),
      reactHooks = require('eslint-plugin-react-hooks'),
      reactRefresh = require('eslint-plugin-react-refresh').default,
      { defineConfig, globalIgnores } = require('eslint/config');

module.exports = defineConfig([
    globalIgnores(['build', 'coverage', 'infra/cdk.out']),
    {
        files: ['src/**/*.{js,jsx}'],
        extends: [
            js.configs.recommended,
            reactHooks.configs.flat.recommended,
            reactRefresh.configs.vite
        ],
        languageOptions: {
            globals: globals.browser,
            parserOptions: {
                ecmaFeatures: { jsx: true }
            }
        },
        rules: {
            'react-refresh/only-export-components': ['error', { extraHOCs: ['connect'] }]
        }
    },
    {
        files: ['src/index.jsx'],
        rules: {
            'react-refresh/only-export-components': 'off'
        }
    },
    {
        files: ['server/**/*.js', 'eslint.config.js'],
        extends: [js.configs.recommended],
        languageOptions: {
            sourceType: 'commonjs',
            globals: globals.node
        }
    },
    {
        files: ['server/**/*.test.js'],
        languageOptions: {
            sourceType: 'module'
        }
    },
    {
        files: ['vite.config.mjs'],
        extends: [js.configs.recommended],
        languageOptions: {
            globals: globals.node
        }
    }
]);
