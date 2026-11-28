// Draw a historical measurement series and show pointer readouts once its plot is mounted.
import * as React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  type MouseHandlerDataParam,
  ResponsiveContainer,
  Tooltip,
  type TooltipContentProps,
  XAxis,
  YAxis,
} from 'recharts';

import {
  plotAreaClass,
  touchReadoutAreaClass,
} from '#components/measurement-history/plot-layout.ts';
import type { RangeExtrema } from '#components/measurement-history/utils/getRangeExtrema.util.ts';
import type { ChartMeasurement } from '#components/measurement-history/utils/toChartMeasurement.util.ts';
import { type ChartRange } from '#utils/chart-ranges.ts';
import { formatChartTime } from '#utils/formatChartTime.util.ts';
import { formatMeasuredAt } from '#utils/formatMeasuredAt.util.ts';
import { formatMeasurementValue } from '#utils/formatMeasurementValue.util.ts';
import { formatTemperature } from '#utils/formatTemperature.util.ts';
import type { MeterTheme } from '#utils/getMeterTheme.util.ts';
import { WEATHER_METRICS, chartMetricDetails, type WeatherMetric } from '#utils/weather-metrics.ts';

type GetYAxisDomainInput = {
  metric: WeatherMetric;
  extrema: RangeExtrema;
};

const getYAxisDomain = ({ metric, extrema }: GetYAxisDomainInput): [number, number] => {
  if (metric === WEATHER_METRICS.HUMIDITY) {
    return [
      Math.floor(extrema.low[metric] / 5) * 5 - 5,
      Math.ceil(extrema.high[metric] / 5) * 5 + 5,
    ];
  }

  return [Math.floor(extrema.low[metric] - 1), Math.ceil(extrema.high[metric] + 1)];
};

export type MeasurementPlotProps = {
  meterTheme: MeterTheme;
  metric: WeatherMetric;
  range: ChartRange;
  sensor: string;
  extrema: RangeExtrema;
  measurements: ChartMeasurement[];
};

export const MeasurementPlot = ({
  measurements,
  metric,
  sensor,
  range,
  meterTheme,
  extrema,
}: MeasurementPlotProps) => {
  const [touchTooltipActive, setTouchTooltipActive] = React.useState<boolean | null>(null);
  const [touchMeasurement, setTouchMeasurement] = React.useState<ChartMeasurement | null>(null);

  const handleTouchStart = () => {
    setTouchMeasurement(null);
    setTouchTooltipActive(true);
  };

  const handleTouchMove = ({ activeIndex }: MouseHandlerDataParam) => {
    const measurement =
      activeIndex === null || activeIndex === undefined
        ? null
        : (measurements[Number(activeIndex)] ?? null);

    setTouchMeasurement(measurement);
  };

  const handleTouchEnd = () => {
    setTouchMeasurement(null);
    setTouchTooltipActive(false);
  };

  return (
    <>
      <div
        className={`${touchReadoutAreaClass} grid rounded-md border border-[#53675e] bg-[#10191b] px-3 py-2.5 text-xs`}
        data-testid={`${sensor}-${metric}-touch-readout`}
      >
        {touchMeasurement === null ? (
          <span className="self-center text-[#9bad9e]">Touch and drag.</span>
        ) : (
          <ChartReadout metric={metric} measurement={touchMeasurement} />
        )}
      </div>
      <div className={plotAreaClass}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            aria-label={`Interactive ${chartMetricDetails[metric].label.toLowerCase()} chart for ${sensor} measurements in ${range.label.toLowerCase()}.`}
            data={measurements}
            margin={{ top: 20, right: 20, bottom: 50, left: 20 }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <CartesianGrid stroke="#2b3a38" />
            <XAxis
              dataKey="timestamp"
              domain={['dataMin', 'dataMax']}
              height={50}
              minTickGap={32}
              scale="time"
              stroke="#82948a"
              tickFormatter={(timestamp: number) => formatChartTime(timestamp).join(' ')}
              tickLine={false}
              type="number"
            />
            <YAxis
              domain={getYAxisDomain({ metric, extrema })}
              stroke="#82948a"
              tickCount={5}
              tickFormatter={(value: number) => formatMeasurementValue({ value, metric })}
              tickLine={false}
              width={70}
            />
            <Tooltip
              content={(tooltipProps) => (
                <div className={touchTooltipActive === true ? 'hidden sm:block' : ''}>
                  <ChartTooltip {...tooltipProps} metric={metric} sensor={sensor} />
                </div>
              )}
              active={touchTooltipActive ?? undefined}
              cursor={{ stroke: '#dce7df', strokeOpacity: 0.55 }}
              isAnimationActive={false}
            />
            <Line
              dataKey={metric}
              dot={false}
              isAnimationActive={false}
              name={sensor}
              stroke={meterTheme.chartColor}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={3}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </>
  );
};

const isNumericLabel = (label: unknown): label is number => typeof label === 'number';

type ChartTooltipProps = TooltipContentProps & {
  metric: WeatherMetric;
  sensor: string;
};

const ChartTooltip = ({ active, label, metric, payload, sensor }: ChartTooltipProps) => {
  // JUSTIFICATION: Recharts returns an entry from this chart's ChartMeasurement data array in the tooltip payload.
  const measurement = payload[0]?.payload as ChartMeasurement | undefined;

  if (!active || measurement === undefined || !isNumericLabel(label)) {
    return null;
  }

  return (
    <div
      className="min-w-44 rounded-md border border-[#53675e] bg-[#10191b] px-3 py-2.5 text-xs shadow-[0_10px_28px_rgb(0_0_0_/_0.3)]"
      data-testid={`${sensor}-${metric}-chart-tooltip`}
    >
      <ChartReadout metric={metric} measurement={measurement} />
    </div>
  );
};

type ChartReadoutProps = {
  metric: WeatherMetric;
  measurement: ChartMeasurement;
};

const ChartReadout = ({ metric, measurement }: ChartReadoutProps) => (
  <>
    <div className="mb-2 text-xs text-[#9bad9e]">{formatMeasuredAt(measurement.timestamp)}</div>
    <TooltipRow
      label={chartMetricDetails[metric].label}
      value={formatMeasurementValue({
        value: measurement[metric],
        metric,
      })}
    />
    {metric === WEATHER_METRICS.TEMPERATURE && (
      <TooltipRow label="Heat index" value={formatTemperature(measurement.heat_index)} />
    )}
  </>
);

type TooltipRowProps = {
  label: string;
  value: string;
};

const TooltipRow = ({ label, value }: TooltipRowProps) => (
  <div className="flex justify-between gap-2 py-0.5 text-[13px] text-[#9bad9e]">
    <span>{label}</span>
    <span className="font-bold text-[#eaf0e9]">{value}</span>
  </div>
);
