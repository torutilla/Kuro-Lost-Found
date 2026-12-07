import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    exclude: ['src/**', 'dist/**'],

    coverage: {
      provider: 'v8',
    },
  },
  resolve: {
    alias: {
      '@routes': 'src/routes',
      '@features': 'src/features',
      '@shared': 'src/shared',
      '@config': 'src/config',
      '@middleware': 'src/middleware',
      '@sockets': 'src/sockets',
      '@': 'src',
    },
  },
})