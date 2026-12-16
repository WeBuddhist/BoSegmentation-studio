import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/BoSegmentation-studio/',
  plugins: [react()],
  test: { include: ['src/**/*.test.ts'] },
})
