import { defineConfig } from 'oxlint'

export default defineConfig({
    ignorePatterns: ['**/dist/**', '**/.astro/**', 'packages/create/templates/**'],
    plugins: ['typescript', 'unicorn', 'oxc', 'import'],
    categories: {
        correctness: 'error',
        suspicious: 'error',
    },
    rules: {
        'no-shadow': 'off',
        eqeqeq: ['error', 'always'],
        // Every body in braces, one statement per line: guards and callbacks included.
        curly: ['error', 'all'],
        'arrow-body-style': ['error', 'always'],
        'typescript/consistent-type-imports': 'error',
        'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', fix: { imports: 'safe-fix' } }],
        'import/no-unassigned-import': ['error', { allow: ['**/*.css'] }],
        // A module that reads a virtual module references the file declaring it, so a
        // project that type-checks the published sources gets the declarations too.
        'typescript/triple-slash-reference': ['error', { path: 'always', types: 'prefer-import', lib: 'always' }],
    },
    overrides: [
        {
            files: ['packages/core/**'],
            rules: {
                'no-restricted-imports': [
                    'error',
                    {
                        patterns: [
                            {
                                group: [
                                    'astro',
                                    'astro/*',
                                    'astro:*',
                                    '@astrojs/*',
                                    'react',
                                    'react/*',
                                    'react-dom',
                                    'react-dom/*',
                                    '@jaamd/astro',
                                    '@jaamd/astro/*',
                                    '@jaamd/react',
                                    '@jaamd/react/*',
                                    '@jaamd/site',
                                    '@jaamd/site/*',
                                ],
                                message: 'core is framework-agnostic and sits below the adapters.',
                            },
                        ],
                    },
                ],
            },
        },
        {
            files: ['packages/site/src/content/**'],
            rules: {
                'no-restricted-imports': [
                    'error',
                    {
                        patterns: [
                            {
                                group: ['**/shell/**', '**/setup/**', '**/*.css', '**/*.woff2'],
                                message: 'the content layer serves projects with their own pages: no look, no setup.',
                            },
                        ],
                    },
                ],
            },
        },
        {
            files: ['**/tests/**'],
            rules: { 'unicorn/consistent-function-scoping': 'off' },
        },
    ],
})
