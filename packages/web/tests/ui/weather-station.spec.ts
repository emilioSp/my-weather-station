// Verify partial readings and delayed history using controlled HTTP responses in a real browser.
import { readFileSync } from 'node:fs';

import { expect } from '@playwright/test';
import type { Measurement } from '@wx/shared';

import { devices } from '#tests/utils/dashboard-scenario.ts';
import { test } from '#tests/utils/test.ts';

const fixture: { initial: Measurement[] } = JSON.parse(
  readFileSync(
    new URL('../fixtures/weather-station/current-and-refreshed-readings.json', import.meta.url),
    'utf8',
  ),
);

const initialReadings = devices.map(({ deviceName }, index) => ({
  ...fixture.initial[index],
  device_name: deviceName,
}));

const primaryDevice = devices[0].deviceName;

const history = Object.fromEntries(initialReadings.map((row) => [row.device_name, [row]]));

const latest = Object.fromEntries(initialReadings.map((row) => [row.device_name, row]));

test('GIVEN one reporting meter and other empty meters WHEN opening the dashboard THEN shows its reading and empty cards for the others', async ({
  page,
}) => {
  await page.route('**/get-latest-measure?*', async (route) => {
    const onlyPrimaryReports = Object.fromEntries(
      initialReadings.map((row) => [
        row.device_name,
        row.device_name === primaryDevice ? row : null,
      ]),
    );

    await route.fulfill({ json: onlyPrimaryReports });
  });
  await page.route('**/get-chart-history?*', async (route) => {
    await route.fulfill({
      json: { [primaryDevice]: [initialReadings[0]] },
    });
  });

  await page.goto('/');

  await expect(page.getByText('No readings available.')).toHaveCount(devices.length - 1);
  await expect(page.getByLabel('Current readings')).toContainText('20.0°C');
  await expect(
    page.getByLabel(
      `Interactive temperature chart for ${primaryDevice} measurements in last 3 days.`,
      { exact: true },
    ),
  ).toBeVisible();
  await expect(page.locator('[id^="history-"]')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Refresh readings' })).toBeEnabled();
});

test('GIVEN history for an unconfigured meter WHEN opening the dashboard THEN renders history only for configured meters', async ({
  page,
}) => {
  await page.route('**/get-latest-measure?*', async (route) => {
    await route.fulfill({ json: latest });
  });
  await page.route('**/get-chart-history?*', async (route) => {
    await route.fulfill({ json: { ...history, 'unconfigured-device': [initialReadings[0]] } });
  });

  await page.goto('/');

  await expect(page.locator('[id^="history-"]')).toHaveCount(devices.length);
  await expect(
    page.getByLabel(
      `Interactive temperature chart for ${primaryDevice} measurements in last 3 days.`,
      { exact: true },
    ),
  ).toBeVisible();
  await expect(page.locator('[id="history-unconfigured-device"]')).toHaveCount(0);
});

test('GIVEN a distant chart WHEN scrolling to it and back THEN its plot mounts once approached and remains available', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 714 });
  await page.route('**/get-latest-measure?*', (route) => route.fulfill({ json: latest }));
  await page.route('**/get-chart-history?*', (route) => route.fulfill({ json: history }));
  await page.goto('/');
  const card = page.locator('[id^="history-"] section').last();
  const plot = card.locator('.recharts-cartesian-grid');
  await expect(card.getByTestId('high-value')).toBeVisible();
  await expect(plot).toHaveCount(0);
  await card.scrollIntoViewIfNeeded();
  await expect(plot).toBeInViewport();
  await page.getByLabel('Current readings').scrollIntoViewIfNeeded();
  await expect(plot).not.toBeInViewport();
  await expect(plot).toHaveCount(1);
});

for (const { motion, label, animation, outcome } of [
  {
    motion: 'no-preference',
    label: 'motion enabled',
    animation: 'range-reveal',
    outcome: 'is revealed with a wipe',
  },
  {
    motion: 'reduce',
    label: 'reduced motion enabled',
    animation: 'none',
    outcome: 'appears without animation',
  },
] as const) {
  test(`GIVEN ${label} WHEN zooming into the chart THEN the new plot ${outcome}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await page.route('**/get-latest-measure?*', (route) => route.fulfill({ json: latest }));
    await page.route('**/get-chart-history?*', (route) => route.fulfill({ json: history }));
    await page.goto('/');

    await page.getByRole('button', { name: 'Zoom in' }).click();

    const chart = page.getByLabel(
      `Interactive temperature chart for ${primaryDevice} measurements in last day.`,
      { exact: true },
    );

    const plot = page.locator('.recharts-wrapper').filter({ has: chart });
    await expect(plot).toBeVisible();
    await expect(plot).toHaveCSS('animation-name', animation);
  });
}

test('GIVEN a delayed history response WHEN opening the dashboard THEN shows placeholders followed by the loaded chart', async ({
  page,
}) => {
  const { promise: historyReady, resolve: releaseHistory } = Promise.withResolvers<void>();
  await page.route('**/get-latest-measure?*', async (route) => {
    await route.fulfill({ json: latest });
  });
  await page.route('**/get-chart-history?*', async (route) => {
    await historyReady;
    await route.fulfill({ json: history });
  });

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByLabel('Loading chart')).toHaveCount(devices.length * 3);
  releaseHistory();

  await expect(
    page.getByLabel(
      `Interactive temperature chart for ${primaryDevice} measurements in last 3 days.`,
      { exact: true },
    ),
  ).toBeVisible();
  await expect(page.getByLabel('Current readings')).toContainText('20.0°C');
  await expect(page.getByLabel('Current readings')).toContainText('-101 dBm');
  await expect(page.getByLabel('Current readings')).toContainText('1 dBm');
});
