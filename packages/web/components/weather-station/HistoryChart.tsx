// Show the measurement summary immediately and mount the interactive plot near the viewport.
import * as React from 'react';

import {
  MeasurementPlot,
  type MeasurementPlotProps,
  plotAreaClass,
  touchReadoutAreaClass,
} from '#components/weather-station/MeasurementPlot.tsx';
import { formatChartTime } from '#utils/formatChartTime.util.ts';
import { formatMeasurementValue } from '#utils/formatMeasurementValue.util.ts';
import { getRangeExtrema, type RangeExtrema } from '#utils/getRangeExtrema.util.ts';
import { chartMetricDetails, type WeatherMetric } from '#utils/weather-metrics.ts';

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
      {ready ? (
        <MeasurementPlot {...props} />
      ) : (
        <>
          <div className={touchReadoutAreaClass} />
          <div className={plotAreaClass} />
        </>
      )}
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
          <Extrema
            label="Low"
            metric={metric}
            value={extrema?.low ?? null}
            measuredAt={extrema?.lowMeasuredAt ?? null}
          />
          <Extrema
            label="High"
            metric={metric}
            value={extrema?.high ?? null}
            measuredAt={extrema?.highMeasuredAt ?? null}
          />
        </div>
      </div>
      {children}
    </section>
  );
};

type ExtremaProps = {
  label: string;
  metric: WeatherMetric;
  value: number | null;
  measuredAt: string | null;
};

const Extrema = ({ label, metric, value, measuredAt }: ExtremaProps) => (
  <div className="grid gap-[5px]">
    <div className="flex items-baseline gap-1 whitespace-nowrap">
      <span className="text-[14px] font-semibold tracking-[-0.01em] text-[#9bad9e] capitalize">
        {label}
      </span>
      <b className="text-[15px] tracking-[-0.05em]" data-testid={`${label.toLowerCase()}-value`}>
        {value === null ? '—' : formatMeasurementValue({ value, metric })}
      </b>
    </div>
    {measuredAt !== null && (
      <time className="text-[13px] whitespace-nowrap text-[#9bad9e]" dateTime={measuredAt}>
        {formatChartTime(Date.parse(measuredAt)).join(' · ')}
      </time>
    )}
  </div>
);
