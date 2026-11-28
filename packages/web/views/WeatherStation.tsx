// Render WeatherStation when displaying the weather dashboard.

import { CurrentReadings } from '#components/current-readings/CurrentReadings.tsx';
import { WeatherStationError } from '#components/dashboard/WeatherStationError.tsx';
import { WeatherStationHeader } from '#components/dashboard/WeatherStationHeader.tsx';
import { WeatherStationLoading } from '#components/dashboard/WeatherStationLoading.tsx';
import { MeasurementHistory } from '#components/measurement-history/MeasurementHistory.tsx';
import { useWeatherStation } from '#hooks/useWeatherStation.ts';

export const WeatherStation = () => {
  const {
    currentMeasurements,
    currentRange,
    isRefreshing,
    latestMeasuredAt,
    latestError,
    historyError,
    isHistoryLoading,
    measurementsByDeviceName,
    rangeIndex,
    revealRangeChange,
    refreshMeasurements,
    changeRange,
  } = useWeatherStation();

  return (
    <main className="mx-auto max-w-[1440px] px-3 pt-[22px] pb-12 sm:px-[clamp(20px,4vw,64px)]">
      <WeatherStationHeader
        isRefreshing={isRefreshing}
        latestMeasuredAt={latestMeasuredAt}
        onRefresh={refreshMeasurements}
      />
      <div className="pt-4">
        {currentMeasurements === null && latestError === null && <WeatherStationLoading />}
        {latestError !== null && <WeatherStationError message={latestError} />}
        {currentMeasurements !== null && (
          <>
            <CurrentReadings measurementsByDeviceName={currentMeasurements} />
            <MeasurementHistory
              isRefreshing={isRefreshing}
              error={historyError}
              measurementsByDeviceName={measurementsByDeviceName}
              isLoading={isHistoryLoading}
              range={currentRange}
              rangeIndex={rangeIndex}
              revealRangeChange={revealRangeChange}
              onRangeIndexChange={changeRange}
            />
          </>
        )}
      </div>
    </main>
  );
};
