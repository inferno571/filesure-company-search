import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative links, so the built page works from any folder.
  base: './',
  test: { include: ['tests/**/*.test.ts'] },
})
