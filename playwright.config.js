import { defineConfig, devices } from '@playwright/test';
const PORT = 5199;
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  workers: 1,                      // the studio's software-GPU render needs the CPU to itself
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'off', screenshot: 'only-on-failure' },
  webServer: { command: `node server.js`, env: { PORT: String(PORT) }, url: `http://localhost:${PORT}/`, reuseExistingServer: !process.env.CI, timeout: 30_000 },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }, testMatch: /home\.spec/ },
    // the 3D studio needs WebGL: CI runners have no GPU, so it runs on Chromium's software renderer
    { name: 'studio', timeout: 300_000, use: { ...devices['Desktop Chrome'], viewport: { width: 800, height: 450 }, launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } }, testMatch: /studio\.spec/ },
    { name: 'phone', use: { ...devices['Pixel 7'] }, grep: /@mobile/, testMatch: /home\.spec/ },
  ],
});
