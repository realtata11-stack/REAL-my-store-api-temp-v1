import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // The test files share one database, and some change its rows for a while.
    fileParallelism: false,
    globalSetup: ['./test/global-setup.ts'],
  },
});
