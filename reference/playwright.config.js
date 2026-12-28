import { defineConfig } from '@playwright/test'

const channel = process.env.PLAYWRIGHT_CHANNEL === 'none'
  ? undefined
  : (process.env.PLAYWRIGHT_CHANNEL || 'msedge')

export default defineConfig({
  testDir: './tests',
  timeout: 30000,
  fullyParallel: false,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel,
    headless: true,
    viewport: { width: 1280, height: 900 }
  },
  webServer: {
    command: 'npm run preview',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
    timeout: 120000
  }
})
