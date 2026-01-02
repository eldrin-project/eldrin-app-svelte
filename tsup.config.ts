import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
  },
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  external: ['svelte', 'svelte/store', 'single-spa-svelte'],
  treeshake: true,
  minify: false,
});
