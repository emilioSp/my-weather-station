// Prepare a reading's time coordinate for all history charts of its sensor.
import type { Measurement } from '@wx/shared';

export type ChartMeasurement = Measurement & { timestamp: number };

export const toChartMeasurement = (measurement: Measurement): ChartMeasurement => ({
  ...measurement,
  timestamp: Date.parse(measurement.measured_at),
});
