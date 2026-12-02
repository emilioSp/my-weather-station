// Compare the populated dashboard with reference screenshots in the pinned Linux container.
import { readFileSync } from 'node:fs';

import { expect } from '@playwright/test';
import type { Measurement } from '@wx/shared';
import { loadEnv } from 'vite';

import { test } from '#tests/utils/test.ts';

type ConfiguredDevice = {
  deviceName: string;
};

type DashboardFixture = {
  initial: Measurement[];
  changed: Measurement[];
};

const fixture: DashboardFixture = JSON.parse(
  readFileSync(
    new URL('../fixtures/weather-station/current-and-refreshed-readings.json', import.meta.url),
    'utf8',
  ),
);

// Freeze browser time so the header clock cannot change between runs.
const clockTime = Date.parse('2026-10-06T12:00:00Z');

// JUSTIFICATION: Development devices have string deviceName fields, as required by environment.ts.
const devices = JSON.parse(
  loadEnv('development', process.cwd(), '').VITE_DEVICES ?? '[]',
) as ConfiguredDevice[];

const latest = Object.fromEntries(
  devices.map(({ deviceName }, index) => [
    deviceName,
    { ...fixture.changed[index], device_name: deviceName },
  ]),
);

const history = Object.fromEntries(
  devices.map(({ deviceName }, index) => [
    deviceName,
    [fixture.initial[index], fixture.changed[index]].map((row) => ({
      ...row,
      device_name: deviceName,
    })),
  ]),
);

test.use({
  colorScheme: 'dark',
  locale: 'en-GB',
  timezoneId: 'Europe/Rome',
  contextOptions: { reducedMotion: 'reduce' },
});

for (const viewport of [
  { label: 'desktop', width: 1280, height: 700 },
  { label: 'tablet', width: 1024, height: 714 },
  { label: 'smartphone', width: 390, height: 844 },
]) {
  test(
    `GIVEN fixed readings at ${viewport.label} size WHEN viewing the dashboard THEN matches the reference screenshot`,
    { tag: '@visual' },
    async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      // Fix Date while keeping real timers, so the header clock is stable and charts still load.
      await page.clock.setFixedTime(clockTime);

      // Use the app's fallback fonts so network availability cannot change the baseline.
      await page.route('https://fonts.googleapis.com/**', async (route) => {
        await route.abort();
      });
      await page.route('**/get-latest-measure?*', async (route) => {
        await route.fulfill({ json: latest });
      });
      await page.route('**/get-chart-history?*', async (route) => {
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify(history),
        });
      });

      await page.goto('/');

      await expect(page.getByLabel('Current readings').locator('article')).toHaveCount(
        devices.length,
      );
      await expect(page.locator('header strong')).toContainText('17:00:00');
      await expect(page.getByLabel('Loading chart')).toHaveCount(0);

      for (const card of await page.locator('[id^="history-"] section').all()) {
        await card.scrollIntoViewIfNeeded();
        await expect(card.locator('.recharts-cartesian-grid')).toBeVisible();
      }

      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(page.locator('.recharts-cartesian-grid')).toHaveCount(devices.length * 3);
      await page.evaluate(async () => {
        await document.fonts.ready;
      });

      await expect(page).toHaveScreenshot(`dashboard-${viewport.label}.png`, {
        fullPage: true,
        animations: 'disabled',
      });
    },
  );
}
