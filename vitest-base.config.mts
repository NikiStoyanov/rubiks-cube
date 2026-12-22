import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    pool: 'threads',
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      exclude: ['src/**/*.spec.ts', 'src/main.ts', 'src/**/*.worker.ts'],
    },
  },
});
