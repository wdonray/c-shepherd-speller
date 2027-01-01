import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.mts'],
    css: false,
    // bombadil/ is property-testing tooling (spec + seed script), not app
    // code; it runs against a live server in its own CI job, so it stays
    // out of the unit suite and the coverage gate.
    exclude: ['e2e/**', 'bombadil/**', 'node_modules/**'],
    coverage: {
      provider: 'v8',
      exclude: ['bombadil/**'],
      // 100% across the board. CI fails if coverage drops.
      // Thresholds only go up; never lower them.
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
      },
    },
  },
})
