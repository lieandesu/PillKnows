import { defineConfig } from '@playwright/test'
const publicDemo = process.env.TEST_PUBLIC === '1'
export default defineConfig({
  webServer: publicDemo ? {
    command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4185 --strictPort --outDir dist-public',
    url: 'http://127.0.0.1:4185',
  } : undefined,
  testMatch: 'pillknows.spec.mjs',
  outputDir: 'node_modules/.cache/pillknows-tests',
  use: {
    baseURL: publicDemo ? 'http://127.0.0.1:4185' : 'http://127.0.0.1:5173',
    launchOptions: {
      executablePath: process.env.TEST_BROWSER,
      args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
    },
  },
})
