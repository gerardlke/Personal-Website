import { defineConfig } from '@playwright/test';
import config from './playwright.config';

const port = Number(process.env.PLAYWRIGHT_PREVIEW_PORT || 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PLAYWRIGHT_PREVIEW_PORT must be a valid port number');
const baseURL = `http://127.0.0.1:${port}`;

/** Build first. Source-module import tests still require the development config. */
export default defineConfig({
  ...config,
  timeout: 90000,
  expect: { timeout: 20000 },
  use: {
    ...config.use,
    baseURL,
    launchOptions: { args: process.env.PLAYWRIGHT_DISABLE_WEBGL === '1' ? ['--disable-webgl'] : [] },
  },
  webServer: {
    command: `npm.cmd run preview -- --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: true,
  },
});
