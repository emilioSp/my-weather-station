// Show the measurement summary immediately and mount the interactive plot near the viewport.
import * as React from 'react';

import type { MeasurementPlotProps } from '#components/measurement-history/MeasurementPlot.tsx';
import {
  plotAreaClass,
  touchReadoutAreaClass,
} from '#components/measurement-history/plot-layout.ts';
import {
  getRangeExtrema,
  type RangeExtrema,
} from '#components/measurement-history/utils/getRangeExtrema.util.ts';
import type { ChartMeasurement } from '#components/measurement-history/utils/toChartMeasurement.util.ts';
import { formatChartTime } from '#utils/formatChartTime.util.ts';
import { formatMeasurementValue } from '#utils/formatMeasurementValue.util.ts';
import { chartMetricDetails, type WeatherMetric } from '#utils/weather-metrics.ts';

const MeasurementPlot = React.lazy(async () => {
  const { MeasurementPlot } = await import('#components/measurement-history/MeasurementPlot.tsx');

  return { default: MeasurementPlot };
});

const plotPlaceholder = (
  <>
    <div className={touchReadoutAreaClass} />
    <div className={plotAreaClass} />
  </>
);

type HistoryChartProps = Omit<MeasurementPlotProps, 'extrema'>;

export const HistoryChart = (props: HistoryChartProps) => {
  const { measurements, metric } = props;

  const extrema = React.useMemo(
    () => getRangeExtrema({ measurements, metric }),
    [measurements, metric],
  );

  return (
    <ChartCard metric={metric} extrema={extrema}>
      {extrema === null ? (
        <div className="grid h-[310px] place-items-center text-sm text-[#9bad9e]">
          No measurements in this range.
        </div>
      ) : (
        <DeferredPlot {...props} extrema={extrema} />
      )}
    </ChartCard>
  );
};

const DeferredPlot = (props: MeasurementPlotProps) => {
  const container = React.useRef<HTMLDivElement>(null);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    const element = container.current;

    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          setReady(true);
        }
      },
      { rootMargin: '300px 0px' },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={container}>
      <React.Suspense fallback={plotPlaceholder}>
        {ready ? <MeasurementPlot {...props} /> : plotPlaceholder}
      </React.Suspense>
    </div>
  );
};

type ChartCardProps = {
  metric: WeatherMetric;
  extrema: RangeExtrema | null;
  children: React.ReactNode;
};

const ChartCard = ({ metric, extrema, children }: ChartCardProps) => {
  const details = chartMetricDetails[metric];

  return (
    <section className="rounded-2xl border border-[#2b3a38] bg-[#192524]/82 p-3 sm:p-[23px]">
      <div className="grid items-center gap-4 sm:grid-cols-[1fr_auto]">
        <div>
          <div className="text-[14px] font-semibold tracking-[-0.01em] text-[#9bad9e] capitalize">
            {details.label}
          </div>
        </div>
        <div className="grid grid-cols-[max-content_max-content] gap-4 sm:justify-end">
          <Extrema label="Low" metric={metric} measurement={extrema?.low ?? null} />
          <Extrema label="High" metric={metric} measurement={extrema?.high ?? null} />
        </div>
      </div>
      {children}
    </section>
  );
};

type ExtremaProps = {
  label: string;
  metric: WeatherMetric;
  measurement: ChartMeasurement | null;
};

const Extrema = ({ label, metric, measurement }: ExtremaProps) => (
  <div className="grid gap-[5px]">
    <div className="flex items-baseline gap-1 whitespace-nowrap">
      <span className="text-[14px] font-semibold tracking-[-0.01em] text-[#9bad9e] capitalize">
        {label}
      </span>
      <b className="text-[15px] tracking-[-0.05em]" data-testid={`${label.toLowerCase()}-value`}>
        {measurement === null
          ? '—'
          : formatMeasurementValue({ value: measurement[metric], metric })}
      </b>
    </div>
    {measurement !== null && (
      <time
        className="text-[13px] whitespace-nowrap text-[#9bad9e]"
        dateTime={measurement.measured_at}
      >
        {formatChartTime(measurement.timestamp).join(' · ')}
      </time>
    )}
  </div>
);
