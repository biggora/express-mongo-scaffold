import { readFileSync } from 'node:fs';
import { defineConfig } from 'tsup';

const { version } = JSON.parse(readFileSync('package.json', 'utf-8')) as { version: string };

export default defineConfig([
  {
    entry: { index: 'src/index.ts' },
    format: ['esm', 'cjs'],
    dts: true,
    sourcemap: true,
    clean: true,
    loader: { '.ejs': 'text' },
    define: { __VERSION__: JSON.stringify(version) },
  },
  {
    entry: { 'cli/index': 'src/cli/index.ts' },
    format: ['esm'],
    dts: false,
    sourcemap: false,
    banner: { js: '#!/usr/bin/env node' },
    loader: { '.ejs': 'text' },
    define: { __VERSION__: JSON.stringify(version) },
  },
]);
