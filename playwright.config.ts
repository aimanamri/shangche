import { defineConfig, devices } from '@playwright/test';

// Two runs at the same time need two ports.
const port = Number(process.env.TEST_PORT ?? 4174);

export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: true,
  reporter: [['list']],
  // Malaysian time, so "today" and the sky are the same on each computer.
  use: { baseURL: `http://127.0.0.1:${port}/`, timezoneId: 'Asia/Kuala_Lumpur', locale: 'en-GB', trace: 'retain-on-failure' },
  // Vite allows one preview server for each project. The tests only read dist/ on their own port, so a second one is safe.
  webServer: { command: `npm run preview -- --host 127.0.0.1 --port ${port} --strictPort --bypass-lock`, url: `http://127.0.0.1:${port}/`, reuseExistingServer: false },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // The engine of Safari, with the size and the touch screen of an iPhone.
    { name: 'webkit', use: { ...devices['iPhone 13 Mini'] } },
  ],
});
