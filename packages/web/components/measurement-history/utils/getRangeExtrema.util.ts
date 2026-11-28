// Select metric extrema and earliest tied dates for dashboard history charts.
import type { ChartMeasurement } from '#components/measurement-history/utils/toChartMeasurement.util.ts';
import type { WeatherMetric } from '#utils/weather-metrics.ts';

export type RangeExtrema = {
  low: ChartMeasurement;
  high: ChartMeasurement;
};

type GetRangeExtremaInput = {
  measurements: ChartMeasurement[];
  metric: WeatherMetric;
};

export const getRangeExtrema = ({
  measurements,
  metric,
}: GetRangeExtremaInput): RangeExtrema | null => {
  if (measurements.length === 0) return null;

  let low = measurements[0];
  let high = measurements[0];

  for (const row of measurements) {
    if (row[metric] < low[metric] || (row[metric] === low[metric] && row.timestamp < low.timestamp))
      low = row;

    if (
      row[metric] > high[metric] ||
      (row[metric] === high[metric] && row.timestamp < high.timestamp)
    )
      high = row;
  }

  return { low, high };
};
