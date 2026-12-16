import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    {
      // tsup inlines `.ejs` imports as text at build time; mirror that for vitest.
      name: 'ejs-text',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('.ejs')) {
          return { code: `export default ${JSON.stringify(code)};`, map: null };
        }
      },
    },
  ],
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
