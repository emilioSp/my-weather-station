// Verify date formatting, extrema, and signal values during dashboard checks.

import { readFileSync } from 'node:fs';

import type { Measurement } from '@wx/shared';
import { describe, expect, it } from 'vitest';

import { getRangeExtrema } from '#components/measurement-history/utils/getRangeExtrema.util.ts';
import { toChartMeasurement } from '#components/measurement-history/utils/toChartMeasurement.util.ts';
import { formatChartTime } from '#utils/formatChartTime.util.ts';
import { formatMeasuredAt } from '#utils/formatMeasuredAt.util.ts';
import { formatMeasurementValue } from '#utils/formatMeasurementValue.util.ts';
import { getLatestTimestamp } from '#utils/getLatestTimestamp.util.ts';
import { getSignalPercentage } from '#utils/getSignalPercentage.util.ts';
import { WEATHER_METRICS } from '#utils/weather-metrics.ts';

type ExtremaFixture = {
  oldest: Measurement;
  older: Measurement;
  newer: Measurement;
  newest: Measurement;
};

type TemperaturePair = {
  earlier: Measurement;
  later: Measurement;
};

describe('weather dashboard utilities', () => {
  it('GIVEN a UTC timestamp WHEN formatting a measurement THEN returns Rome time including seconds', () => {
    expect(formatMeasuredAt(Date.parse('2026-01-01T12:34:56Z'))).toBe('01 Jan · 13:34:56');
  });

  it('GIVEN a UTC timestamp WHEN formatting a chart label THEN returns the Rome date and minute', () => {
    expect(formatChartTime(Date.parse('2026-01-01T12:34:56Z'))).toEqual(['01 Jan', '13:34']);
  });

  it.each([
    { label: 'humidity', value: 50.4, metric: WEATHER_METRICS.HUMIDITY, expected: '50%' },
    { label: 'temperature', value: 20, metric: WEATHER_METRICS.TEMPERATURE, expected: '20.0°C' },
  ])(
    'GIVEN a $label value WHEN formatting it THEN returns $expected',
    ({ value, metric, expected }) => {
      expect(formatMeasurementValue({ value, metric })).toBe(expected);
    },
  );

  describe.each([
    {
      label: 'winter midnight',
      measuredAt: '2026-01-06T23:35:59Z',
      date: '07 Jan',
      time: '00:35',
    },
    {
      label: 'summer midnight',
      measuredAt: '2026-07-06T23:35:59Z',
      date: '07 Jul',
      time: '01:35',
    },
    {
      label: 'spring daylight saving jump',
      measuredAt: '2026-03-29T01:35:59Z',
      date: '29 Mar',
      time: '03:35',
    },
    {
      label: 'autumn daylight saving rollback',
      measuredAt: '2026-10-25T01:35:59Z',
      date: '25 Oct',
      time: '02:35',
    },
  ])('Rome formatting: $label', ({ label, measuredAt, date, time }) => {
    it(`GIVEN ${label} WHEN formatting a measurement THEN shows the Rome date and time with seconds`, () => {
      expect(formatMeasuredAt(Date.parse(measuredAt))).toBe(`${date} · ${time}:59`);
    });

    it(`GIVEN ${label} WHEN formatting a chart label THEN shows the Rome date and minute`, () => {
      expect(formatChartTime(Date.parse(measuredAt))).toEqual([date, time]);
    });
  });

  it('GIVEN unordered readings WHEN finding the latest timestamp THEN returns 2 January at 06:00 UTC', () => {
    const { oldest, older, newer, newest }: ExtremaFixture = JSON.parse(
      readFileSync(
        new URL('../tests/fixtures/dashboard/unsorted-extrema.json', import.meta.url),
        'utf8',
      ),
    );

    expect(getLatestTimestamp([older, newest, oldest, newer])).toBe(
      Date.parse('2026-01-02T06:00:00Z'),
    );
  });

  it('GIVEN no readings WHEN finding the latest timestamp THEN returns null', () => {
    expect(getLatestTimestamp([])).toBeNull();
  });

  it('GIVEN no readings WHEN finding temperature extrema THEN returns null', () => {
    expect(getRangeExtrema({ measurements: [], metric: WEATHER_METRICS.TEMPERATURE })).toBeNull();
  });

  it('GIVEN unordered temperature readings with tied extremes WHEN finding extrema THEN returns the earliest low and high dates', () => {
    const { oldest, older, newer, newest }: ExtremaFixture = JSON.parse(
      readFileSync(
        new URL('../tests/fixtures/dashboard/unsorted-extrema.json', import.meta.url),
        'utf8',
      ),
    );

    expect(
      getRangeExtrema({
        measurements: [older, newest, oldest, newer].map(toChartMeasurement),
        metric: WEATHER_METRICS.TEMPERATURE,
      }),
    ).toMatchObject({
      low: { temperature: 10, measured_at: '2026-01-01T00:00:00Z' },
      high: { temperature: 30, measured_at: '2026-01-02T00:00:00Z' },
    });
  });

  it('GIVEN close temperatures WHEN finding extrema THEN compares unrounded values', () => {
    const { earlier, later }: TemperaturePair = JSON.parse(
      readFileSync(
        new URL('../tests/fixtures/dashboard/close-temperatures.json', import.meta.url),
        'utf8',
      ),
    );

    expect(
      getRangeExtrema({
        measurements: [earlier, later].map(toChartMeasurement),
        metric: WEATHER_METRICS.TEMPERATURE,
      }),
    ).toMatchObject({
      low: { temperature: 18.01, measured_at: later.measured_at },
      high: { temperature: 18.04, measured_at: earlier.measured_at },
    });
  });

  it.each([
    { label: 'temperature', metric: WEATHER_METRICS.TEMPERATURE, low: 18, high: 25 },
    { label: 'humidity', metric: WEATHER_METRICS.HUMIDITY, low: 40, high: 70 },
    { label: 'dew point', metric: WEATHER_METRICS.DEW_POINT, low: 8, high: 12 },
  ])(
    'GIVEN unordered tied $label readings WHEN finding extrema THEN selects the earliest low and high dates',
    ({ metric, low, high }) => {
      const measurements: Measurement[] = JSON.parse(
        readFileSync(
          new URL('../tests/fixtures/dashboard/unordered-metric-ties.json', import.meta.url),
          'utf8',
        ),
      );

      expect(
        getRangeExtrema({ measurements: measurements.map(toChartMeasurement), metric }),
      ).toMatchObject({
        low: { [metric]: low, measured_at: '2026-10-06T06:00:00Z' },
        high: { [metric]: high, measured_at: '2026-10-06T09:00:00Z' },
      });
    },
  );

  it.each([
    { label: 'weak', signal: -125, expected: 0 },
    { label: 'medium', signal: -75, expected: 50 },
    { label: 'strong', signal: -10, expected: 100 },
  ])(
    'GIVEN a $label signal WHEN calculating its percentage THEN returns $expected percent',
    ({ signal, expected }) => {
      expect(getSignalPercentage(signal)).toBe(expected);
    },
  );
});
